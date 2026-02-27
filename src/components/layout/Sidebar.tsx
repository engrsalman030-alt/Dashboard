import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { LayoutDashboard, ListTodo, Receipt, Users, UserCircle, LogOut, X, Shield } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

interface SidebarProps {
    isOpen: boolean;
    onClose: () => void;
}

export default function Sidebar({ isOpen, onClose }: SidebarProps) {
    const { currentUser, logout, isAdmin, isSenior } = useAuth();
    const navigate = useNavigate();

    const handleLogout = () => {
        logout();
        navigate('/login');
    };

    const navItems = [
        { path: '/', icon: LayoutDashboard, label: 'Dashboard', show: true },
        { path: '/tasks', icon: ListTodo, label: 'Tasks', show: true },
        { path: '/expenses', icon: Receipt, label: 'Expenses', show: true },
        { path: '/team', icon: Users, label: 'Team', show: isAdmin || isSenior },
        { path: '/profile', icon: UserCircle, label: 'Profile', show: true },
    ];

    return (
        <aside className={`sidebar ${isOpen ? 'sidebar--open' : ''}`}>
            <div className="sidebar__header">
                <div className="sidebar__logo">
                    <div className="sidebar__logo-icon">
                        <Shield size={24} />
                    </div>
                    <span className="sidebar__logo-text">TeamHub</span>
                </div>
                <button className="sidebar__close" onClick={onClose}>
                    <X size={20} />
                </button>
            </div>

            <nav className="sidebar__nav">
                {navItems.filter(item => item.show).map(item => (
                    <NavLink
                        key={item.path}
                        to={item.path}
                        end={item.path === '/'}
                        className={({ isActive }) => `sidebar__link ${isActive ? 'sidebar__link--active' : ''}`}
                        onClick={onClose}
                    >
                        <item.icon size={20} />
                        <span>{item.label}</span>
                    </NavLink>
                ))}
            </nav>

            <div className="sidebar__footer">
                <div className="sidebar__user">
                    <div className="sidebar__user-avatar">
                        {currentUser?.name?.charAt(0) || 'U'}
                    </div>
                    <div className="sidebar__user-info">
                        <span className="sidebar__user-name">{currentUser?.name}</span>
                        <span className="sidebar__user-role">{currentUser?.role}</span>
                    </div>
                </div>
                <button className="sidebar__logout" onClick={handleLogout}>
                    <LogOut size={18} />
                    <span>Logout</span>
                </button>
            </div>
        </aside>
    );
}
