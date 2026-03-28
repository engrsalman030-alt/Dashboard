import React, { useState } from 'react';
import { Plus, Search, Filter, CheckCircle, XCircle, X, Receipt } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import Pagination from '../components/common/Pagination';
import ExpenseCharts from '../components/expenses/ExpenseCharts';
import type { ExpenseCategory } from '../data/types';

export default function ExpensesPage() {
    const { currentUser, canReviewExpenses } = useAuth();
    const { expenses, users, createExpense, updateExpenseStatus, dataLoading } = useData();

    const [search, setSearch] = useState('');
    const [filterStatus, setFilterStatus] = useState('all');
    const [filterCategory, setFilterCategory] = useState('all');
    const [showModal, setShowModal] = useState(false);
    const [currentPage, setCurrentPage] = useState(1);
    const itemsPerPage = 5;

    // Form state
    const [formAmount, setFormAmount] = useState('');
    const [formCategory, setFormCategory] = useState<ExpenseCategory>('other');
    const [formDesc, setFormDesc] = useState('');
    const [formDate, setFormDate] = useState('');

    // Filter expenses by role
    const roleFiltered = canReviewExpenses ? expenses : expenses.filter(e => e.userId === currentUser?.id);

    const filteredExpenses = roleFiltered.filter(e => {
        const matchesSearch = e.description.toLowerCase().includes(search.toLowerCase());
        const matchesStatus = filterStatus === 'all' || e.status === filterStatus;
        const matchesCategory = filterCategory === 'all' || e.category === filterCategory;
        return matchesSearch && matchesStatus && matchesCategory;
    }).sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    // Reset page when filters change
    React.useEffect(() => {
        setCurrentPage(1);
    }, [search, filterStatus, filterCategory]);

    // Pagination logic
    const indexOfLastItem = currentPage * itemsPerPage;
    const indexOfFirstItem = indexOfLastItem - itemsPerPage;
    const currentExpenses = filteredExpenses.slice(indexOfFirstItem, indexOfLastItem);


    const getUserName = (userId: string) => users.find(u => u.id === userId)?.name || 'Unknown';
    const formatCurrency = (amount: number) => `Rs. ${amount.toLocaleString()}`;
    const formatDate = (date: string) => new Date(date).toLocaleDateString();

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        await createExpense({
            userId: currentUser!.id,
            amount: parseFloat(formAmount),
            category: formCategory,
            description: formDesc,
            date: formDate,
        });
        setShowModal(false);
        setFormAmount('');
        setFormCategory('other');
        setFormDesc('');
        setFormDate('');
    };

    const handleApprove = async (id: string) => {
        await updateExpenseStatus(id, 'approved');
    };

    const handleReject = async (id: string) => {
        await updateExpenseStatus(id, 'rejected');
    };

    // Summary stats
    const totalAmount = filteredExpenses.reduce((sum, e) => sum + e.amount, 0);
    const approvedAmount = filteredExpenses.filter(e => e.status === 'approved').reduce((sum, e) => sum + e.amount, 0);
    const pendingAmount = filteredExpenses.filter(e => e.status === 'pending').reduce((sum, e) => sum + e.amount, 0);

    if (dataLoading) {
        return <div className="page-loading"><div className="spinner" /> Loading expenses...</div>;
    }

    return (
        <div className="expenses-page">
            <div className="page-header">
                <div>
                    <h1 className="page-title">Expenses</h1>
                    <p className="page-subtitle">{filteredExpenses.length} record{filteredExpenses.length !== 1 ? 's' : ''}</p>
                </div>
                <button className="btn btn--primary" onClick={() => setShowModal(true)}>
                    <Plus size={18} /> New Expense
                </button>
            </div>

            {/* Summary Stats */}
            <div className="expense-summary">
                <div className="expense-summary__card">
                    <span className="expense-summary__label">Total</span>
                    <span className="expense-summary__value">{formatCurrency(totalAmount)}</span>
                </div>
                <div className="expense-summary__card expense-summary__card--green">
                    <span className="expense-summary__label">Approved</span>
                    <span className="expense-summary__value">{formatCurrency(approvedAmount)}</span>
                </div>
                <div className="expense-summary__card expense-summary__card--amber">
                    <span className="expense-summary__label">Pending</span>
                    <span className="expense-summary__value">{formatCurrency(pendingAmount)}</span>
                </div>
            </div>

            {/* Charts Section */}
            <ExpenseCharts expenses={roleFiltered} />

            {/* Filters */}
            <div className="filters-bar">
                <div className="filters-bar__search">
                    <Search size={18} />
                    <input type="text" placeholder="Search expenses..." value={search} onChange={e => setSearch(e.target.value)} />
                </div>
                <div className="filters-bar__selects">
                    <div className="filter-select">
                        <Filter size={16} />
                        <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)}>
                            <option value="all">All Status</option>
                            <option value="pending">Pending</option>
                            <option value="approved">Approved</option>
                            <option value="rejected">Rejected</option>
                        </select>
                    </div>
                    <div className="filter-select">
                        <select value={filterCategory} onChange={e => setFilterCategory(e.target.value)}>
                            <option value="all">All Categories</option>
                            <option value="travel">Travel</option>
                            <option value="food">Food</option>
                            <option value="office">Office</option>
                            <option value="software">Software</option>
                            <option value="hardware">Hardware</option>
                            <option value="other">Other</option>
                        </select>
                    </div>
                </div>
            </div>

            {/* Expense List */}
            <div className="expense-list">
                {currentExpenses.map(expense => (
                    <div key={expense.id} className="expense-card">
                        <div className="expense-card__left">
                            <div className={`expense-card__category expense-card__category--${expense.category}`}>
                                <Receipt size={18} />
                            </div>
                            <div className="expense-card__info">
                                <h4 className="expense-card__desc">{expense.description}</h4>
                                <div className="expense-card__meta">
                                    <span>{getUserName(expense.userId)}</span>
                                    <span>•</span>
                                    <span>{expense.category}</span>
                                    <span>•</span>
                                    <span>{formatDate(expense.date)}</span>
                                </div>
                            </div>
                        </div>
                        <div className="expense-card__right">
                            <span className="expense-card__amount">{formatCurrency(expense.amount)}</span>
                            <span className={`status-badge status-badge--${expense.status}`}>{expense.status}</span>
                            {canReviewExpenses && expense.status === 'pending' && expense.userId !== currentUser?.id && (
                                <div className="expense-card__actions">
                                    <button className="btn-icon btn-icon--success" onClick={() => handleApprove(expense.id)} title="Approve">
                                        <CheckCircle size={18} />
                                    </button>
                                    <button className="btn-icon btn-icon--danger" onClick={() => handleReject(expense.id)} title="Reject">
                                        <XCircle size={18} />
                                    </button>
                                </div>
                            )}
                            {expense.reviewedBy && (
                                <span className="expense-card__reviewer">
                                    {expense.status === 'approved' ? <CheckCircle size={14} /> : <XCircle size={14} />}
                                    {getUserName(expense.reviewedBy)}
                                </span>
                            )}
                        </div>
                    </div>
                ))}

                {filteredExpenses.length === 0 && (
                    <div className="empty-state">
                        <Receipt size={48} />
                        <h3>No expenses found</h3>
                        <p>Try adjusting your filters or submit a new expense.</p>
                    </div>
                )}
            </div>

            {/* Create Modal */}
            {showModal && (
                <div className="modal-overlay" onClick={() => setShowModal(false)}>
                    <div className="modal" onClick={e => e.stopPropagation()}>
                        <div className="modal__header">
                            <h2>Submit Expense</h2>
                            <button className="modal__close" onClick={() => setShowModal(false)}><X size={20} /></button>
                        </div>
                        <form onSubmit={handleSubmit} className="modal__form">
                            <div className="form-row">
                                <div className="form-group">
                                    <label className="form-label">Amount (Rs.)</label>
                                    <input type="number" className="form-input" value={formAmount} onChange={e => setFormAmount(e.target.value)} required min="1" />
                                </div>
                                <div className="form-group">
                                    <label className="form-label">Category</label>
                                    <select className="form-input" value={formCategory} onChange={e => setFormCategory(e.target.value as ExpenseCategory)}>
                                        <option value="travel">Travel</option>
                                        <option value="food">Food</option>
                                        <option value="office">Office</option>
                                        <option value="software">Software</option>
                                        <option value="hardware">Hardware</option>
                                        <option value="other">Other</option>
                                    </select>
                                </div>
                            </div>
                            <div className="form-group">
                                <label className="form-label">Description</label>
                                <input className="form-input" value={formDesc} onChange={e => setFormDesc(e.target.value)} required />
                            </div>
                            <div className="form-group">
                                <label className="form-label">Date</label>
                                <input type="date" className="form-input" value={formDate} onChange={e => setFormDate(e.target.value)} required />
                            </div>
                            <div className="modal__actions">
                                <button type="button" className="btn btn--outline" onClick={() => setShowModal(false)}>Cancel</button>
                                <button type="submit" className="btn btn--primary">Submit Expense</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
            <Pagination
                totalItems={filteredExpenses.length}
                itemsPerPage={itemsPerPage}
                currentPage={currentPage}
                onPageChange={(page) => {
                    setCurrentPage(page);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
            />
        </div>
    );
}
