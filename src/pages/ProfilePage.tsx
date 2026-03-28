import { useState, useEffect } from 'react';
import { Save, User, Mail, Phone, Shield, Briefcase, Calendar } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { updateUser } from '../data/db';
import { saveLocalAvatar, getLocalAvatar } from '../utils/avatarUtils';

export default function ProfilePage() {
    const { currentUser, setCurrentUser } = useAuth();
    const { tasks, expenses, refreshUsers } = useData();

    const [name, setName] = useState('');
    const [designation, setDesignation] = useState('');
    const [phone, setPhone] = useState('');
    const [department, setDepartment] = useState('');
    const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
    const [saving, setSaving] = useState(false);
    const [saved, setSaved] = useState(false);

    useEffect(() => {
        if (currentUser) {
            setName(currentUser.name);
            setDesignation(currentUser.designation);
            setPhone(currentUser.phone);
            setDepartment(currentUser.department);
            setAvatarUrl(getLocalAvatar(currentUser.id));
        }
    }, [currentUser]);

    const handleSave = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!currentUser) return;
        setSaving(true);
        try {
            await updateUser(currentUser.id, { name, designation, phone, department });
            const updatedUser = { ...currentUser, name, designation, phone, department };
            setCurrentUser(updatedUser);
            localStorage.setItem('dashboard_user', JSON.stringify(updatedUser));
            await refreshUsers();
            setSaved(true);
            setTimeout(() => setSaved(false), 3000);
        } catch (error) {
            console.error('Failed to save profile:', error);
        }
        setSaving(false);
    };

    const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file || !currentUser) return;

        const reader = new FileReader();
        reader.onloadend = () => {
            const dataUrl = reader.result as string;
            setAvatarUrl(dataUrl);
            saveLocalAvatar(currentUser.id, dataUrl);
            // Dispatch a custom event so other components (Header, Sidebar) can update
            window.dispatchEvent(new Event('avatarUpdate'));
        };
        reader.readAsDataURL(file);
    };

    // User stats
    const myTasks = tasks.filter(t => t.assignedTo === currentUser?.id);
    const myExpenses = expenses.filter(e => e.userId === currentUser?.id);
    const completedTasks = myTasks.filter(t => t.status === 'completed').length;
    const totalAmount = myExpenses.reduce((sum, e) => sum + e.amount, 0);

    const formatCurrency = (amount: number) => `Rs. ${amount.toLocaleString()}`;
    const formatDate = (date: string | undefined) => date ? new Date(date).toLocaleDateString() : 'N/A';

    return (
        <div className="profile-page">
            <div className="page-header">
                <div>
                    <h1 className="page-title">My Profile</h1>
                    <p className="page-subtitle">Manage your personal information</p>
                </div>
            </div>

            <div className="profile-grid">
                {/* Profile Card */}
                <div className="profile-card">
                    <div className="profile-card__avatar-section">
                        <label className="profile-card__avatar" style={{ cursor: 'pointer', overflow: 'hidden' }} title="Click to change profile picture">
                            {avatarUrl ? (
                                <img src={avatarUrl} alt="Avatar" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                            ) : (
                                currentUser?.name?.charAt(0) || 'U'
                            )}
                            <input type="file" accept="image/*" style={{ display: 'none' }} onChange={handleAvatarChange} />
                        </label>
                        <h2 className="profile-card__name">{currentUser?.name}</h2>
                        <span className="profile-card__role-badge" data-role={currentUser?.role}>
                            {currentUser?.role}
                        </span>
                    </div>

                    <div className="profile-card__info">
                        <div className="profile-card__info-row">
                            <Mail size={16} /> {currentUser?.email}
                        </div>
                        <div className="profile-card__info-row">
                            <Phone size={16} /> {currentUser?.phone}
                        </div>
                        <div className="profile-card__info-row">
                            <Shield size={16} /> {currentUser?.department}
                        </div>
                        <div className="profile-card__info-row">
                            <Briefcase size={16} /> {currentUser?.designation}
                        </div>
                        <div className="profile-card__info-row">
                            <Calendar size={16} /> Joined {formatDate(currentUser?.joinDate)}
                        </div>
                    </div>

                    <div className="profile-card__stats">
                        <div className="profile-card__stat">
                            <span className="profile-card__stat-value">{myTasks.length}</span>
                            <span className="profile-card__stat-label">Tasks</span>
                        </div>
                        <div className="profile-card__stat">
                            <span className="profile-card__stat-value">{completedTasks}</span>
                            <span className="profile-card__stat-label">Done</span>
                        </div>
                        <div className="profile-card__stat">
                            <span className="profile-card__stat-value">{formatCurrency(totalAmount)}</span>
                            <span className="profile-card__stat-label">Expenses</span>
                        </div>
                    </div>
                </div>

                {/* Edit Form */}
                <div className="profile-edit">
                    <h3 className="profile-edit__title"><User size={18} /> Edit Profile</h3>
                    {saved && <div className="profile-edit__success">Profile updated successfully!</div>}
                    <form onSubmit={handleSave} className="profile-edit__form">
                        <div className="form-group">
                            <label className="form-label">Full Name</label>
                            <input className="form-input" value={name} onChange={e => setName(e.target.value)} required />
                        </div>
                        <div className="form-group">
                            <label className="form-label">Email</label>
                            <input className="form-input" value={currentUser?.email || ''} disabled />
                        </div>
                        <div className="form-row">
                            <div className="form-group">
                                <label className="form-label">Designation</label>
                                <input className="form-input" value={designation} onChange={e => setDesignation(e.target.value)} />
                            </div>
                            <div className="form-group">
                                <label className="form-label">Department</label>
                                <input className="form-input" value={department} onChange={e => setDepartment(e.target.value)} />
                            </div>
                        </div>
                        <div className="form-group">
                            <label className="form-label">Phone</label>
                            <input className="form-input" value={phone} onChange={e => setPhone(e.target.value)} />
                        </div>
                        <div className="form-group">
                            <label className="form-label">Role</label>
                            <input className="form-input" value={currentUser?.role || ''} disabled />
                        </div>
                        <button type="submit" className="btn btn--primary" disabled={saving}>
                            <Save size={18} /> {saving ? 'Saving...' : 'Save Changes'}
                        </button>
                    </form>
                </div>
            </div>
        </div>
    );
}
