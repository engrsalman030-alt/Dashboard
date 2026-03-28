import { useState, useEffect } from 'react';
import { Search, Mail, Phone, Calendar, Shield, Users as UsersIcon, Plus, Edit, Trash2 } from 'lucide-react';
import { useData } from '../context/DataContext';
import { useAuth } from '../context/AuthContext';
import UserModal from '../components/UserModal';
import { getLocalAvatar } from '../utils/avatarUtils';
import Pagination from '../components/common/Pagination';
import type { User } from '../data/types';

export default function TeamPage() {
    const { users, tasks, dataLoading, deleteUser } = useData();
    const { isAdmin, currentUser } = useAuth();
    const [search, setSearch] = useState('');
    const [filterRole, setFilterRole] = useState('all');
    const [currentPage, setCurrentPage] = useState(1);
    const itemsPerPage = 8;

    // Modal state
    const [showModal, setShowModal] = useState(false);
    const [editingUser, setEditingUser] = useState<User | null>(null);

    const filteredUsers = users.filter(u => {
        const matchesSearch = u.name.toLowerCase().includes(search.toLowerCase()) ||
            u.email.toLowerCase().includes(search.toLowerCase());
        const matchesRole = filterRole === 'all' || u.role === filterRole;
        return matchesSearch && matchesRole;
    });

    // Reset page when filters change
    useEffect(() => {
        setCurrentPage(1);
    }, [search, filterRole]);

    // Pagination logic
    const indexOfLastItem = currentPage * itemsPerPage;
    const indexOfFirstItem = indexOfLastItem - itemsPerPage;
    const currentUsers = filteredUsers.slice(indexOfFirstItem, indexOfLastItem);

    const formatDate = (date: string) => new Date(date).toLocaleDateString();

    const getTaskCount = (userId: string) => tasks.filter(t => t.assignedTo === userId).length;
    const getCompletedCount = (userId: string) => tasks.filter(t => t.assignedTo === userId && t.status === 'completed').length;

    const getRoleColor = (role: string) => {
        switch (role) {
            case 'admin': return 'var(--color-error)';
            case 'senior': return 'var(--color-warning)';
            default: return 'var(--color-primary)';
        }
    };

    const handleAddMember = () => {
        setEditingUser(null);
        setShowModal(true);
    };

    const handleEditUser = (user: User) => {
        setEditingUser(user);
        setShowModal(true);
    };

    const handleDeleteUser = async (user: User) => {
        if (user.id === currentUser?.id) {
            alert("You cannot delete your own account.");
            return;
        }

        if (window.confirm(`Are you sure you want to delete ${user.name}? This action cannot be undone.`)) {
            try {
                await deleteUser(user.id);
            } catch (error) {
                console.error("Failed to delete user:", error);
                alert("Failed to delete member. Please try again.");
            }
        }
    };

    if (dataLoading) {
        return <div className="page-loading"><div className="spinner" /> Loading team...</div>;
    }

    return (
        <div className="team-page">
            <div className="page-header">
                <div>
                    <h1 className="page-title">Team Members</h1>
                    <p className="page-subtitle">{filteredUsers.length} member{filteredUsers.length !== 1 ? 's' : ''}</p>
                </div>
                {isAdmin && (
                    <button className="btn btn--primary" onClick={handleAddMember}>
                        <Plus size={18} /> New Member
                    </button>
                )}
            </div>

            {/* Filters */}
            <div className="filters-bar">
                <div className="filters-bar__search">
                    <Search size={18} />
                    <input type="text" placeholder="Search members..." value={search} onChange={e => setSearch(e.target.value)} />
                </div>
                <div className="filters-bar__selects">
                    <div className="filter-select">
                        <select value={filterRole} onChange={e => setFilterRole(e.target.value)}>
                            <option value="all">All Roles</option>
                            <option value="admin">Admin</option>
                            <option value="senior">Senior</option>
                            <option value="member">Member</option>
                        </select>
                    </div>
                </div>
            </div>

            {/* Team Grid */}
            <div className="team-grid">
                {currentUsers.map(user => {
                    const avatarUrl = getLocalAvatar(user.id);
                    return (
                        <div key={user.id} className="team-card">
                            <div className="team-card__header">
                                <div className="team-card__avatar" style={{ borderColor: getRoleColor(user.role), overflow: 'hidden' }}>
                                    {avatarUrl ? (
                                        <img src={avatarUrl} alt="Avatar" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                    ) : (
                                        user.name.charAt(0)
                                    )}
                                </div>
                                <div className="team-card__badge" style={{ background: getRoleColor(user.role) }}>
                                    {user.role}
                                </div>
                                {isAdmin && (
                                    <div className="team-card__actions">
                                        <button
                                            className="team-card__action-btn team-card__action-btn--edit"
                                            onClick={() => handleEditUser(user)}
                                            title="Edit Member"
                                        >
                                            <Edit size={14} />
                                        </button>
                                        <button
                                            className="team-card__action-btn team-card__action-btn--delete"
                                            onClick={() => handleDeleteUser(user)}
                                            title="Delete Member"
                                        >
                                            <Trash2 size={14} />
                                        </button>
                                    </div>
                                )}
                            </div>
                            <div className="team-card__body">
                                <h3 className="team-card__name">{user.name}</h3>
                                <p className="team-card__designation">{user.designation}</p>

                                <div className="team-card__details">
                                    <div className="team-card__detail">
                                        <Mail size={14} /> <span>{user.email}</span>
                                    </div>
                                    <div className="team-card__detail">
                                        <Phone size={14} /> <span>{user.phone}</span>
                                    </div>
                                    <div className="team-card__detail">
                                        <Shield size={14} /> <span>{user.department}</span>
                                    </div>
                                    <div className="team-card__detail">
                                        <Calendar size={14} /> <span>Joined {formatDate(user.joinDate)}</span>
                                    </div>
                                </div>

                                <div className="team-card__stats">
                                    <div className="team-card__stat">
                                        <span className="team-card__stat-value">{getTaskCount(user.id)}</span>
                                        <span className="team-card__stat-label">Tasks</span>
                                    </div>
                                    <div className="team-card__stat">
                                        <span className="team-card__stat-value">{getCompletedCount(user.id)}</span>
                                        <span className="team-card__stat-label">Done</span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    )
                }
                )}

                {filteredUsers.length === 0 && (
                    <div className="empty-state">
                        <UsersIcon size={48} />
                        <h3>No members found</h3>
                    </div>
                )}
            </div>

            <Pagination
                totalItems={filteredUsers.length}
                itemsPerPage={itemsPerPage}
                currentPage={currentPage}
                onPageChange={(page) => {
                    setCurrentPage(page);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
            />

            <UserModal
                isOpen={showModal}
                onClose={() => setShowModal(false)}
                editingUser={editingUser}
            />
        </div>
    );
}
