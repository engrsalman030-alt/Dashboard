import React, { useState } from 'react';
import { Plus, Search, Filter, Trash2, Edit, MessageSquare, Clock, ChevronDown, ChevronUp, X, ListTodo } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { getLocalAvatar } from '../utils/avatarUtils';
import Pagination from '../components/common/Pagination';
import type { Task, TaskStatus, Priority } from '../data/types';

export default function TasksPage() {
    const { currentUser, canManageTasks } = useAuth();
    const { tasks, users, createTask, updateTask, deleteTask, addComment, dataLoading } = useData();

    const [search, setSearch] = useState('');
    const [filterStatus, setFilterStatus] = useState<string>('all');
    const [filterPriority, setFilterPriority] = useState<string>('all');
    const [showModal, setShowModal] = useState(false);
    const [editingTask, setEditingTask] = useState<Task | null>(null);
    const [expandedTask, setExpandedTask] = useState<string | null>(null);
    const [commentText, setCommentText] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    const itemsPerPage = 5;

    // Form state
    const [formTitle, setFormTitle] = useState('');
    const [formDesc, setFormDesc] = useState('');
    const [formAssignee, setFormAssignee] = useState('');
    const [formPriority, setFormPriority] = useState<Priority>('medium');
    const [formDueDate, setFormDueDate] = useState('');

    const isAdminOrSenior = canManageTasks;

    // Filter tasks based on role
    const roleFiltered = isAdminOrSenior ? tasks : tasks.filter(t => t.assignedTo === currentUser?.id);

    const filteredTasks = roleFiltered
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
        .filter(t => {
            const matchesSearch = t.title.toLowerCase().includes(search.toLowerCase()) ||
                t.description.toLowerCase().includes(search.toLowerCase());
            const matchesStatus = filterStatus === 'all' || t.status === filterStatus;
            const matchesPriority = filterPriority === 'all' || t.priority === filterPriority;
            return matchesSearch && matchesStatus && matchesPriority;
        });

    // Reset page when filters change
    React.useEffect(() => {
        setCurrentPage(1);
    }, [search, filterStatus, filterPriority]);

    // Pagination logic
    const indexOfLastItem = currentPage * itemsPerPage;
    const indexOfFirstItem = indexOfLastItem - itemsPerPage;
    const currentTasks = filteredTasks.slice(indexOfFirstItem, indexOfLastItem);


    const openCreateModal = () => {
        setEditingTask(null);
        setFormTitle('');
        setFormDesc('');
        setFormAssignee('');
        setFormPriority('medium');
        setFormDueDate('');
        setShowModal(true);
    };

    const openEditModal = (task: Task) => {
        setEditingTask(task);
        setFormTitle(task.title);
        setFormDesc(task.description);
        setFormAssignee(task.assignedTo);
        setFormPriority(task.priority);
        setFormDueDate(task.dueDate);
        setShowModal(true);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (editingTask) {
            await updateTask(editingTask.id, {
                title: formTitle,
                description: formDesc,
                assignedTo: formAssignee,
                priority: formPriority,
                dueDate: formDueDate,
            }, `Task updated by ${currentUser?.name}`);
        } else {
            await createTask({
                title: formTitle,
                description: formDesc,
                assignedTo: formAssignee,
                assignedBy: currentUser!.id,
                priority: formPriority,
                status: 'pending',
                dueDate: formDueDate,
            });
        }
        setShowModal(false);
    };

    const handleStatusChange = async (task: Task, newStatus: TaskStatus) => {
        await updateTask(task.id, { status: newStatus }, `Status changed from ${task.status} to ${newStatus} by ${currentUser?.name}`);
    };

    const handleDelete = async (taskId: string) => {
        if (confirm('Are you sure you want to delete this task?')) {
            await deleteTask(taskId);
        }
    };

    const handleAddComment = async (taskId: string) => {
        if (!commentText.trim()) return;
        await addComment(taskId, commentText);
        setCommentText('');
    };

    const getUserName = (userId: string) => users.find(u => u.id === userId)?.name || 'Unknown';
    const formatDate = (date: string) => new Date(date).toLocaleDateString();
    const formatDateTime = (date: string) => new Date(date).toLocaleString();

    const getPriorityClass = (priority: string) => `priority-badge priority-badge--${priority}`;
    const getStatusClass = (status: string) => `status-badge status-badge--${status}`;

    if (dataLoading) {
        return <div className="page-loading"><div className="spinner" /> Loading tasks...</div>;
    }

    return (
        <div className="tasks-page">
            <div className="page-header">
                <div>
                    <h1 className="page-title">Tasks</h1>
                    <p className="page-subtitle">{filteredTasks.length} task{filteredTasks.length !== 1 ? 's' : ''} found</p>
                </div>
                {isAdminOrSenior && (
                    <button className="btn btn--primary" onClick={openCreateModal}>
                        <Plus size={18} /> New Task
                    </button>
                )}
            </div>

            {/* Filters */}
            <div className="filters-bar">
                <div className="filters-bar__search">
                    <Search size={18} />
                    <input type="text" placeholder="Search tasks..." value={search} onChange={e => setSearch(e.target.value)} />
                </div>
                <div className="filters-bar__selects">
                    <div className="filter-select">
                        <Filter size={16} />
                        <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)}>
                            <option value="all">All Status</option>
                            <option value="pending">Pending</option>
                            <option value="in-progress">In Progress</option>
                            <option value="completed">Completed</option>
                        </select>
                    </div>
                    <div className="filter-select">
                        <select value={filterPriority} onChange={e => setFilterPriority(e.target.value)}>
                            <option value="all">All Priority</option>
                            <option value="low">Low</option>
                            <option value="medium">Medium</option>
                            <option value="high">High</option>
                            <option value="urgent">Urgent</option>
                        </select>
                    </div>
                </div>
            </div>

            {/* Task List */}
            <div className="task-list">
                {currentTasks.map(task => (
                    <div key={task.id} className="task-card">
                        <div className="task-card__header" onClick={() => setExpandedTask(expandedTask === task.id ? null : task.id)}>
                            <div className="task-card__left">
                                <span className={getPriorityClass(task.priority)}>{task.priority}</span>
                                <h3 className="task-card__title">{task.title}</h3>
                            </div>
                            <div className="task-card__right">
                                <span className={getStatusClass(task.status)}>{task.status.replace('-', ' ')}</span>
                                {expandedTask === task.id ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                            </div>
                        </div>

                        <div className="task-card__meta">
                            <span>Assigned to: <strong>{getUserName(task.assignedTo)}</strong></span>
                            <span>Due: <strong>{formatDate(task.dueDate)}</strong></span>
                            <span>By: <strong>{getUserName(task.assignedBy)}</strong></span>
                        </div>

                        {/* Status Change */}
                        <div className="task-card__actions">
                            <select
                                className="task-status-select"
                                value={task.status}
                                onChange={e => handleStatusChange(task, e.target.value as TaskStatus)}
                            >
                                <option value="pending">Pending</option>
                                <option value="in-progress">In Progress</option>
                                <option value="completed">Completed</option>
                            </select>

                            {isAdminOrSenior && (
                                <div className="task-card__buttons">
                                    <button className="btn-icon" onClick={() => openEditModal(task)} title="Edit">
                                        <Edit size={16} />
                                    </button>
                                    <button className="btn-icon btn-icon--danger" onClick={() => handleDelete(task.id)} title="Delete">
                                        <Trash2 size={16} />
                                    </button>
                                </div>
                            )}
                        </div>

                        {/* Expanded Details */}
                        {expandedTask === task.id && (
                            <div className="task-card__expanded">
                                <p className="task-card__desc">{task.description}</p>

                                {/* Comments */}
                                <div className="task-comments">
                                    <h4><MessageSquare size={16} /> Comments ({task.comments?.length || 0})</h4>
                                    <div className="task-comments__list">
                                        {task.comments?.map(comment => {
                                            const avatarUrl = getLocalAvatar(comment.userId);
                                            return (
                                                <div key={comment.id} className="comment-item">
                                                    <div className="comment-item__avatar" style={{ overflow: 'hidden' }}>
                                                        {avatarUrl ? (
                                                            <img src={avatarUrl} alt="Avatar" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                                        ) : (
                                                            getUserName(comment.userId).charAt(0)
                                                        )}
                                                    </div>
                                                    <div className="comment-item__content">
                                                        <div className="comment-item__header">
                                                            <strong>{getUserName(comment.userId)}</strong>
                                                            <span>{formatDate(comment.createdAt)}</span>
                                                        </div>
                                                        <p>{comment.text}</p>
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>
                                    <div className="task-comments__add">
                                        <input
                                            type="text"
                                            placeholder="Add a comment..."
                                            value={commentText}
                                            onChange={e => setCommentText(e.target.value)}
                                            onKeyDown={e => e.key === 'Enter' && handleAddComment(task.id)}
                                        />
                                        <button className="btn btn--primary btn--sm" onClick={() => handleAddComment(task.id)}>Send</button>
                                    </div>
                                </div>

                                {/* History */}
                                <div className="task-history">
                                    <h4><Clock size={16} /> History</h4>
                                    <div className="task-history__list">
                                        {task.history?.map(entry => (
                                            <div key={entry.id} className="history-item">
                                                <div className="history-item__dot" />
                                                <div className="history-item__content">
                                                    <span className="history-item__action">{entry.details}</span>
                                                    <span className="history-item__time">{formatDateTime(entry.timestamp)}</span>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                ))}

                {filteredTasks.length === 0 && (
                    <div className="empty-state">
                        <ListTodo size={48} />
                        <h3>No tasks found</h3>
                        <p>Try adjusting your filters or create a new task.</p>
                    </div>
                )}
            </div>

            {/* Create/Edit Modal */}
            {showModal && (
                <div className="modal-overlay" onClick={() => setShowModal(false)}>
                    <div className="modal" onClick={e => e.stopPropagation()}>
                        <div className="modal__header">
                            <h2>{editingTask ? 'Edit Task' : 'Create New Task'}</h2>
                            <button className="modal__close" onClick={() => setShowModal(false)}><X size={20} /></button>
                        </div>
                        <form onSubmit={handleSubmit} className="modal__form">
                            <div className="form-group">
                                <label className="form-label">Title</label>
                                <input className="form-input" value={formTitle} onChange={e => setFormTitle(e.target.value)} required />
                            </div>
                            <div className="form-group">
                                <label className="form-label">Description</label>
                                <textarea className="form-textarea" value={formDesc} onChange={e => setFormDesc(e.target.value)} rows={3} required />
                            </div>
                            <div className="form-row">
                                <div className="form-group">
                                    <label className="form-label">Assign To</label>
                                    <select className="form-input" value={formAssignee} onChange={e => setFormAssignee(e.target.value)} required>
                                        <option value="">Select member...</option>
                                        {users.map(u => (
                                            <option key={u.id} value={u.id}>{u.name} ({u.role})</option>
                                        ))}
                                    </select>
                                </div>
                                <div className="form-group">
                                    <label className="form-label">Priority</label>
                                    <select className="form-input" value={formPriority} onChange={e => setFormPriority(e.target.value as Priority)}>
                                        <option value="low">Low</option>
                                        <option value="medium">Medium</option>
                                        <option value="high">High</option>
                                        <option value="urgent">Urgent</option>
                                    </select>
                                </div>
                            </div>
                            <div className="form-group">
                                <label className="form-label">Due Date</label>
                                <input type="date" className="form-input" value={formDueDate} onChange={e => setFormDueDate(e.target.value)} required />
                            </div>
                            <div className="modal__actions">
                                <button type="button" className="btn btn--outline" onClick={() => setShowModal(false)}>Cancel</button>
                                <button type="submit" className="btn btn--primary">{editingTask ? 'Update Task' : 'Create Task'}</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
            <Pagination
                totalItems={filteredTasks.length}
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
