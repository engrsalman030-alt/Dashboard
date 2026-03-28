import { useState, useEffect, useRef } from 'react';
import { Menu, Bell, Search, Sun, Moon, MessageSquareReply, Send, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useData } from '../../context/DataContext';
import { useTheme } from '../../context/ThemeContext';
import { getLocalAvatar } from '../../utils/avatarUtils';

interface HeaderProps {
    onMenuToggle: () => void;
}

export default function Header({ onMenuToggle }: HeaderProps) {
    const { currentUser } = useAuth();
    const { activities, users, markActivitiesAsRead, addComment } = useData();
    const { theme, toggleTheme } = useTheme();
    const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
    const [showNotifications, setShowNotifications] = useState(false);
    const [replyingToId, setReplyingToId] = useState<string | null>(null);
    const [replyText, setReplyText] = useState('');
    const [sendingReply, setSendingReply] = useState(false);

    const dropdownRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (currentUser) {
            setAvatarUrl(getLocalAvatar(currentUser.id));
        }

        const handleAvatarUpdate = () => {
            if (currentUser) {
                setAvatarUrl(getLocalAvatar(currentUser.id));
            }
        };

        const handleClickOutside = (event: MouseEvent) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
                setShowNotifications(false);
                setReplyingToId(null);
            }
        };

        window.addEventListener('avatarUpdate', handleAvatarUpdate);
        document.addEventListener('mousedown', handleClickOutside);
        return () => {
            window.removeEventListener('avatarUpdate', handleAvatarUpdate);
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, [currentUser]);

    const filteredActivities = activities.filter(a => {
        const diff = Date.now() - new Date(a.timestamp).getTime();
        const isRecent = diff < 24 * 60 * 60 * 1000;

        if (!isRecent || !currentUser) return false;

        // ONLY show notifications that are explicitly targeted to this user
        return a.targetUserId === currentUser.id;
    });

    const unreadCount = filteredActivities.filter(a => !a.isRead).length;

    const handleToggleNotifications = () => {
        const nextShow = !showNotifications;
        setShowNotifications(nextShow);

        if (nextShow && unreadCount > 0) {
            const unreadIds = filteredActivities.filter(a => !a.isRead).map(a => a.id);
            markActivitiesAsRead(unreadIds);
        }
    };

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

    const getUserName = (userId: string) => users.find(u => u.id === userId)?.name || 'Unknown';

    const formatTime = (timestamp: string) => {
        const diff = Date.now() - new Date(timestamp).getTime();
        const hours = Math.floor(diff / 3600000);
        const days = Math.floor(hours / 24);
        if (days > 0) return `${days}d ago`;
        if (hours > 0) return `${hours}h ago`;
        if (Math.floor(diff / 60000) > 0) return `${Math.floor(diff / 60000)}m ago`;
        return 'Just now';
    };

    return (
        <header className="header">
            <div className="header__left">
                <button className="header__menu-btn" onClick={onMenuToggle}>
                    <Menu size={22} />
                </button>
                <div className="header__search">
                    <Search size={18} />
                    <input type="text" placeholder="Search..." className="header__search-input" />
                </div>
            </div>
            <div className="header__right">
                <button
                    className="header__notification"
                    onClick={toggleTheme}
                    title={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
                >
                    {theme === 'light' ? <Moon size={20} /> : <Sun size={20} />}
                </button>
                <div className="header__notification-container" style={{ position: 'relative' }} ref={dropdownRef}>
                    <button className="header__notification" onClick={handleToggleNotifications}>
                        <Bell size={20} />
                        {unreadCount > 0 && <span className="header__badge">{unreadCount}</span>}
                    </button>
                    {showNotifications && (
                        <div className="notification-dropdown" style={{
                            position: 'absolute', top: '100%', right: 0, marginTop: '0.5rem', width: '320px',
                            background: 'var(--color-bg-card)', border: '1px solid var(--color-border)', borderRadius: '0.5rem',
                            boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05)', zIndex: 9999, padding: '1rem'
                        }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                                <h4 style={{ margin: 0, fontSize: '0.875rem', fontWeight: 600, color: 'var(--color-text)' }}>
                                    Notifications
                                </h4>
                                {unreadCount > 0 && <span style={{ fontSize: '0.75rem', color: 'var(--color-primary)' }}>{unreadCount} new</span>}
                            </div>
                            <div className="notification-list" style={{ maxHeight: '400px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                                {filteredActivities.length > 0 ? (
                                    filteredActivities.map(activity => (
                                        <div key={activity.id} className="notification-item-container">
                                            <div className="notification-item" style={{ fontSize: '0.875rem', position: 'relative' }}>
                                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                                                    <div style={{ fontWeight: 600, color: 'var(--color-text)', flex: 1 }}>{activity.action}</div>
                                                    {activity.action === 'Added Comment' && activity.resourceId && (
                                                        <button
                                                            className={`notification-reply-btn ${replyingToId === activity.id ? 'active' : ''}`}
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                if (replyingToId === activity.id) {
                                                                    setReplyingToId(null);
                                                                    setReplyText('');
                                                                } else {
                                                                    setReplyingToId(activity.id);
                                                                    setReplyText('');
                                                                }
                                                            }}
                                                            style={{
                                                                background: 'none', border: 'none', padding: '4px', cursor: 'pointer',
                                                                color: replyingToId === activity.id ? 'var(--color-primary)' : 'var(--color-text-dim)',
                                                                display: 'flex', alignItems: 'center', transition: 'color 0.2s'
                                                            }}
                                                            title="Reply directly"
                                                        >
                                                            <MessageSquareReply size={14} />
                                                        </button>
                                                    )}
                                                </div>
                                                <div style={{ color: 'var(--color-text-dim)', marginTop: '0.25rem', paddingRight: '20px' }}>{activity.details}</div>
                                                <div style={{ color: 'var(--color-text-muted)', fontSize: '0.75rem', marginTop: '0.4rem', display: 'flex', justifyContent: 'space-between' }}>
                                                    <span>{formatTime(activity.timestamp)} • by {getUserName(activity.userId)}</span>
                                                </div>
                                            </div>

                                            {replyingToId === activity.id && (
                                                <div className="notification-reply-box anim-fade-in" style={{ marginTop: '0.5rem', padding: '0.5rem', background: 'rgba(255,255,255,0.03)', borderRadius: '0.25rem', border: '1px solid rgba(99,102,241,0.2)' }}>
                                                    <textarea
                                                        className="notification-reply-input"
                                                        placeholder="Write a reply..."
                                                        value={replyText}
                                                        onChange={(e) => setReplyText(e.target.value)}
                                                        autoFocus
                                                        style={{
                                                            width: '100%', minHeight: '60px', background: 'transparent', border: 'none',
                                                            color: 'var(--color-text)', fontSize: '0.8rem', outline: 'none', resize: 'none'
                                                        }}
                                                    />
                                                    <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', marginTop: '0.25rem' }}>
                                                        <button
                                                            onClick={() => setReplyingToId(null)}
                                                            style={{ background: 'none', border: 'none', color: 'var(--color-text-dim)', cursor: 'pointer', display: 'flex', alignItems: 'center' }}
                                                            disabled={sendingReply}
                                                        >
                                                            <X size={14} />
                                                        </button>
                                                        <button
                                                            onClick={() => handleSendReply(activity.resourceId!)}
                                                            style={{
                                                                background: 'var(--color-primary)', border: 'none', color: 'white', borderRadius: '4px',
                                                                padding: '4px 8px', cursor: 'pointer', fontSize: '0.75rem', display: 'flex', alignItems: 'center', gap: '4px'
                                                            }}
                                                            disabled={sendingReply || !replyText.trim()}
                                                        >
                                                            <Send size={12} /> {sendingReply ? '...' : 'Reply'}
                                                        </button>
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    ))
                                ) : (
                                    <div style={{ color: 'var(--color-text-muted)', fontSize: '0.875rem', textAlign: 'center', padding: '1rem 0' }}>
                                        No new notifications
                                    </div>
                                )}
                            </div>
                        </div>
                    )}
                </div>
                <div className="header__profile">
                    <div className="header__avatar" style={{ overflow: 'hidden' }}>
                        {avatarUrl ? (
                            <img src={avatarUrl} alt="Avatar" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                        ) : (
                            currentUser?.name?.charAt(0) || 'U'
                        )}
                    </div>
                    <div className="header__info">
                        <span className="header__name">{currentUser?.name}</span>
                        <span className="header__role">{currentUser?.designation}</span>
                    </div>
                </div>
            </div>
        </header>
    );
}
