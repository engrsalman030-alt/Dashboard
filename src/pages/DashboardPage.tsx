import { useState } from 'react';
import { ListTodo, CheckCircle2, Clock, Receipt, TrendingUp, Activity, MessageSquareReply, Send, X } from 'lucide-react';
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';

const COLORS = ['#6366f1', '#22c55e', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4'];

export default function DashboardPage() {
    const { currentUser, isAdmin, isSenior } = useAuth();
    const { tasks, expenses, activities, users, dataLoading, addComment } = useData();
    const [replyingToId, setReplyingToId] = useState<string | null>(null);
    const [replyText, setReplyText] = useState('');
    const [sendingReply, setSendingReply] = useState(false);

    if (dataLoading) {
        return <div className="page-loading"><div className="spinner" /> Loading dashboard...</div>;
    }

    // Filter tasks based on role
    const myTasks = isAdmin || isSenior ? tasks : tasks.filter(t => t.assignedTo === currentUser?.id);

    const totalTasks = myTasks.length;
    const completedTasks = myTasks.filter(t => t.status === 'completed').length;
    const pendingTasks = myTasks.filter(t => t.status === 'pending').length;
    const inProgressTasks = myTasks.filter(t => t.status === 'in-progress').length;

    // Expenses
    const myExpenses = isAdmin || isSenior ? expenses : expenses.filter(e => e.userId === currentUser?.id);
    const totalExpenseAmount = myExpenses.reduce((sum, e) => sum + e.amount, 0);

    // Pie chart data
    const taskPieData = [
        { name: 'Completed', value: completedTasks },
        { name: 'In Progress', value: inProgressTasks },
        { name: 'Pending', value: pendingTasks },
    ].filter(d => d.value > 0);

    // Bar chart - expenses by category
    const expenseByCategory: Record<string, number> = {};
    myExpenses.forEach(e => {
        expenseByCategory[e.category] = (expenseByCategory[e.category] || 0) + e.amount;
    });
    const expenseBarData = Object.entries(expenseByCategory).map(([category, amount]) => ({
        category: category.charAt(0).toUpperCase() + category.slice(1),
        amount,
    }));

    // Recent activities split
    const recentNonComments = activities.filter(a => a.action !== 'Added Comment').slice(0, 10);
    const recentComments = activities.filter(a => a.action === 'Added Comment' && (isAdmin || isSenior || a.userId === currentUser?.id || a.targetUserId === currentUser?.id)).slice(0, 10);

    const getUserName = (userId: string) => users.find(u => u.id === userId)?.name || 'Unknown';

    const formatTime = (timestamp: string) => {
        const diff = Date.now() - new Date(timestamp).getTime();
        const hours = Math.floor(diff / 3600000);
        const days = Math.floor(hours / 24);
        if (days > 0) return `${days}d ago`;
        if (hours > 0) return `${hours}h ago`;
        return 'Just now';
    };

    const formatCurrency = (amount: number) => `Rs. ${amount.toLocaleString()}`;

    const handleSendReply = async (resourceId: string) => {
        if (!replyText.trim()) return;
        setSendingReply(true);
        try {
            await addComment(resourceId, replyText);
            setReplyText('');
            setReplyingToId(null);
        } catch (error) {
            console.error('Failed to send reply:', error);
        } finally {
            setSendingReply(false);
        }
    };

    return (
        <div className="dashboard-page">
            <div className="page-header">
                <div>
                    <h1 className="page-title">Dashboard</h1>
                    <p className="page-subtitle">Welcome back, {currentUser?.name}!</p>
                </div>
            </div>

            {/* Stats Cards */}
            <div className="stats-grid">
                <div className="stat-card stat-card--blue">
                    <div className="stat-card__icon"><ListTodo size={24} /></div>
                    <div className="stat-card__info">
                        <span className="stat-card__label">Total Tasks</span>
                        <span className="stat-card__value">{totalTasks}</span>
                    </div>
                </div>
                <div className="stat-card stat-card--green">
                    <div className="stat-card__icon"><CheckCircle2 size={24} /></div>
                    <div className="stat-card__info">
                        <span className="stat-card__label">Completed</span>
                        <span className="stat-card__value">{completedTasks}</span>
                    </div>
                </div>
                <div className="stat-card stat-card--amber">
                    <div className="stat-card__icon"><Clock size={24} /></div>
                    <div className="stat-card__info">
                        <span className="stat-card__label">Pending</span>
                        <span className="stat-card__value">{pendingTasks}</span>
                    </div>
                </div>
                <div className="stat-card stat-card--purple">
                    <div className="stat-card__icon"><Receipt size={24} /></div>
                    <div className="stat-card__info">
                        <span className="stat-card__label">Total Expenses</span>
                        <span className="stat-card__value">{formatCurrency(totalExpenseAmount)}</span>
                    </div>
                </div>
            </div>

            {/* Charts Row */}
            <div className="charts-grid">
                <div className="chart-card">
                    <h3 className="chart-card__title"><TrendingUp size={18} /> Task Distribution</h3>
                    <div className="chart-card__body">
                        {taskPieData.length > 0 ? (
                            <ResponsiveContainer width="100%" height={250}>
                                <PieChart>
                                    <Pie data={taskPieData} cx="50%" cy="50%" innerRadius={60} outerRadius={90} paddingAngle={5} dataKey="value">
                                        {taskPieData.map((_entry, index) => (
                                            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                        ))}
                                    </Pie>
                                    <Tooltip contentStyle={{ background: '#1e1b4b', border: 'none', borderRadius: '8px', color: '#fff' }} />
                                </PieChart>
                            </ResponsiveContainer>
                        ) : (
                            <div className="chart-card__empty">No task data</div>
                        )}
                        <div className="chart-legend">
                            {taskPieData.map((entry, index) => (
                                <div key={entry.name} className="chart-legend__item">
                                    <span className="chart-legend__dot" style={{ background: COLORS[index] }} />
                                    <span>{entry.name}: {entry.value}</span>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>

                <div className="chart-card">
                    <h3 className="chart-card__title"><Receipt size={18} /> Expenses by Category</h3>
                    <div className="chart-card__body">
                        {expenseBarData.length > 0 ? (
                            <ResponsiveContainer width="100%" height={280}>
                                <BarChart data={expenseBarData}>
                                    <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                                    <XAxis dataKey="category" stroke="#94a3b8" fontSize={12} />
                                    <YAxis stroke="#94a3b8" fontSize={12} />
                                    <Tooltip
                                        contentStyle={{ background: '#1e1b4b', border: 'none', borderRadius: '8px', color: '#fff' }}
                                        formatter={(value: number) => [formatCurrency(value), 'Amount']}
                                    />
                                    <Bar dataKey="amount" fill="#6366f1" radius={[6, 6, 0, 0]} />
                                </BarChart>
                            </ResponsiveContainer>
                        ) : (
                            <div className="chart-card__empty">No expense data</div>
                        )}
                    </div>
                </div>
            </div>

            {/* Recent Activity Split */}
            <div className="charts-grid">
                <div className="activity-card">
                    <h3 className="chart-card__title"><Activity size={18} /> Recent Activity</h3>
                    <div className="activity-list">
                        {recentNonComments.map(activity => (
                            <div key={activity.id} className="activity-item-wrapper">
                                <div className="activity-item">
                                    <div className={`activity-item__dot activity-item__dot--${activity.type}`} />
                                    <div className="activity-item__content">
                                        <div className="activity-item__header">
                                            <span className="activity-item__user">{getUserName(activity.userId)}</span>
                                            <span className="activity-item__time">{formatTime(activity.timestamp)}</span>
                                        </div>
                                        <span className="activity-item__action">{activity.action}</span>
                                        <p className="activity-item__details">{activity.details}</p>
                                    </div>
                                </div>
                            </div>
                        ))}
                        {recentNonComments.length === 0 && (
                            <div className="activity-empty">No recent activity</div>
                        )}
                    </div>
                </div>

                <div className="activity-card">
                    <h3 className="chart-card__title"><MessageSquareReply size={18} /> Recent Comments</h3>
                    <div className="activity-list">
                        {recentComments.map(activity => (
                            <div key={activity.id} className="activity-item-wrapper">
                                <div className="activity-item">
                                    <div className={`activity-item__dot activity-item__dot--${activity.type}`} style={{ background: 'var(--color-primary)' }} />
                                    <div className="activity-item__content">
                                        <div className="activity-item__header">
                                            <span className="activity-item__user">{getUserName(activity.userId)}</span>
                                            <span className="activity-item__time">{formatTime(activity.timestamp)}</span>
                                        </div>
                                        <span className="activity-item__action">{activity.action}</span>
                                        <p className="activity-item__details">{activity.details}</p>
                                    </div>
                                    {activity.resourceId && (
                                        <button
                                            className={`activity-item__reply-btn ${replyingToId === activity.id ? 'active' : ''}`}
                                            onClick={() => {
                                                if (replyingToId === activity.id) {
                                                    setReplyingToId(null);
                                                    setReplyText('');
                                                } else {
                                                    setReplyingToId(activity.id);
                                                    setReplyText('');
                                                }
                                            }}
                                            title="Reply to comment"
                                        >
                                            <MessageSquareReply size={16} />
                                        </button>
                                    )}
                                </div>

                                {replyingToId === activity.id && (
                                    <div className="activity-reply-box anim-fade-in" style={{ padding: '0.5rem 0' }}>
                                        <textarea
                                            className="activity-reply-input"
                                            placeholder="Write a reply..."
                                            value={replyText}
                                            onChange={(e) => setReplyText(e.target.value)}
                                            autoFocus
                                            style={{
                                                width: '100%', padding: '0.65rem', background: 'var(--color-bg-input)', border: '1px solid var(--color-border)',
                                                borderRadius: 'var(--radius-md)', color: 'var(--color-text)', fontSize: '0.85rem', marginBottom: '0.5rem', outline: 'none'
                                            }}
                                        />
                                        <div className="activity-reply-actions" style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
                                            <button
                                                className="btn-icon btn-icon--sm"
                                                onClick={() => setReplyingToId(null)}
                                                disabled={sendingReply}
                                            >
                                                <X size={14} />
                                            </button>
                                            <button
                                                className="btn btn--primary btn--sm"
                                                onClick={() => handleSendReply(activity.resourceId!)}
                                                disabled={sendingReply || !replyText.trim()}
                                            >
                                                <Send size={14} /> {sendingReply ? 'Sending...' : 'Reply'}
                                            </button>
                                        </div>
                                    </div>
                                )}
                            </div>
                        ))}
                        {recentComments.length === 0 && (
                            <div className="activity-empty">No recent comments</div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}
