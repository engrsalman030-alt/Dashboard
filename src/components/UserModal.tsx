import React, { useState, useEffect } from 'react';
import { X } from 'lucide-react';
import { useData } from '../context/DataContext';
import type { User, Role } from '../data/types';

interface UserModalProps {
    isOpen: boolean;
    onClose: () => void;
    editingUser: User | null;
}

export default function UserModal({ isOpen, onClose, editingUser }: UserModalProps) {
    const { createUser, updateUser } = useData();

    // Form state
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [role, setRole] = useState<Role>('member');
    const [designation, setDesignation] = useState('');
    const [phone, setPhone] = useState('');
    const [department, setDepartment] = useState('');
    const [submitting, setSubmitting] = useState(false);

    useEffect(() => {
        if (editingUser) {
            setName(editingUser.name);
            setEmail(editingUser.email);
            setPassword(editingUser.password);
            setRole(editingUser.role);
            setDesignation(editingUser.designation);
            setPhone(editingUser.phone);
            setDepartment(editingUser.department);
        } else {
            setName('');
            setEmail('');
            setPassword('');
            setRole('member');
            setDesignation('');
            setPhone('');
            setDepartment('');
        }
    }, [editingUser, isOpen]);

    if (!isOpen) return null;

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setSubmitting(true);
        try {
            if (editingUser) {
                await updateUser(editingUser.id, {
                    name,
                    email,
                    password,
                    role,
                    designation,
                    phone,
                    department,
                });
            } else {
                await createUser({
                    name,
                    email,
                    password,
                    role,
                    designation,
                    phone,
                    department,
                    avatar: '',
                    joinDate: new Date().toISOString().split('T')[0],
                    isActive: true,
                });
            }
            onClose();
        } catch (err) {
            console.error('Failed to save user:', err);
            alert('Failed to save user. Please try again.');
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="modal" onClick={e => e.stopPropagation()}>
                <div className="modal__header">
                    <h2>{editingUser ? 'Edit Member' : 'Add New Member'}</h2>
                    <button className="modal__close" onClick={onClose}><X size={20} /></button>
                </div>
                <form onSubmit={handleSubmit} className="modal__form">
                    <div className="form-group">
                        <label className="form-label">Full Name</label>
                        <input
                            className="form-input"
                            value={name}
                            onChange={e => setName(e.target.value)}
                            placeholder="e.g. John Doe"
                            required
                        />
                    </div>
                    <div className="form-row">
                        <div className="form-group">
                            <label className="form-label">Email Address</label>
                            <input
                                type="email"
                                className="form-input"
                                value={email}
                                onChange={e => setEmail(e.target.value)}
                                placeholder="john@example.com"
                                required
                            />
                        </div>
                        {!editingUser && (
                            <div className="form-group">
                                <label className="form-label">Password</label>
                                <input
                                    type="password"
                                    className="form-input"
                                    value={password}
                                    onChange={e => setPassword(e.target.value)}
                                    required
                                />
                            </div>
                        )}
                        {editingUser && (
                            <div className="form-group">
                                <label className="form-label">Password</label>
                                <input
                                    type="text"
                                    className="form-input"
                                    value={password}
                                    onChange={e => setPassword(e.target.value)}
                                    required
                                />
                            </div>
                        )}
                    </div>
                    <div className="form-row">
                        <div className="form-group">
                            <label className="form-label">Role</label>
                            <select
                                className="form-input"
                                value={role}
                                onChange={e => setRole(e.target.value as Role)}
                            >
                                <option value="member">Member</option>
                                <option value="senior">Senior</option>
                                <option value="admin">Admin</option>
                            </select>
                        </div>
                        <div className="form-group">
                            <label className="form-label">Designation</label>
                            <input
                                className="form-input"
                                value={designation}
                                onChange={e => setDesignation(e.target.value)}
                                placeholder="e.g. Developer"
                                required
                            />
                        </div>
                    </div>
                    <div className="form-row">
                        <div className="form-group">
                            <label className="form-label">Phone Number</label>
                            <input
                                className="form-input"
                                value={phone}
                                onChange={e => setPhone(e.target.value)}
                                placeholder="+92 300 1234567"
                                required
                            />
                        </div>
                        <div className="form-group">
                            <label className="form-label">Department</label>
                            <input
                                className="form-input"
                                value={department}
                                onChange={e => setDepartment(e.target.value)}
                                placeholder="e.g. Engineering"
                                required
                            />
                        </div>
                    </div>
                    <div className="modal__actions">
                        <button type="button" className="btn btn--outline" onClick={onClose} disabled={submitting}>Cancel</button>
                        <button type="submit" className="btn btn--primary" disabled={submitting}>
                            {submitting ? 'Saving...' : editingUser ? 'Update Member' : 'Add Member'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
