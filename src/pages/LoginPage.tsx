import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Shield, Eye, EyeOff } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getUsers } from '../data/db';
import type { User } from '../data/types';

export default function LoginPage() {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const [availableUsers, setAvailableUsers] = useState<User[]>([]);
    const { login } = useAuth();
    const navigate = useNavigate();

    React.useEffect(() => {
        const fetchUsers = async () => {
            const users = await getUsers();
            setAvailableUsers(users);
        };
        fetchUsers();
    }, []);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        setLoading(true);
        const result = await login(email, password);
        setLoading(false);
        if (result.success) {
            navigate('/');
        } else {
            setError(result.error || 'Login failed');
        }
    };

    const quickLogin = async (email: string, password: string) => {
        setEmail(email);
        setPassword(password);
        setError('');
        setLoading(true);
        const result = await login(email, password);
        setLoading(false);
        if (result.success) navigate('/');
        else setError(result.error || 'Login failed');
    };

    return (
        <div className="login-page">
            <div className="login-bg">
                <div className="login-bg__circle login-bg__circle--1" />
                <div className="login-bg__circle login-bg__circle--2" />
                <div className="login-bg__circle login-bg__circle--3" />
            </div>

            <div className="login-card">
                <div className="login-card__header">
                    <div className="login-card__logo">
                        <Shield size={32} />
                    </div>
                    <h1 className="login-card__title">TeamHub</h1>
                    <p className="login-card__subtitle">Sign in to your dashboard</p>
                </div>

                {error && <div className="login-card__error">{error}</div>}

                <form onSubmit={handleSubmit} className="login-form">
                    <div className="form-group">
                        <label className="form-label">Email</label>
                        <input
                            type="email"
                            className="form-input"
                            value={email}
                            onChange={e => setEmail(e.target.value)}
                            placeholder="Enter your email"
                            required
                        />
                    </div>
                    <div className="form-group">
                        <label className="form-label">Password</label>
                        <div className="form-input-wrapper">
                            <input
                                type={showPassword ? 'text' : 'password'}
                                className="form-input"
                                value={password}
                                onChange={e => setPassword(e.target.value)}
                                placeholder="Enter your password"
                                required
                            />
                            <button type="button" className="form-input-toggle" onClick={() => setShowPassword(!showPassword)}>
                                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                            </button>
                        </div>
                    </div>
                    <button type="submit" className="btn btn--primary btn--full" disabled={loading}>
                        {loading ? 'Signing in...' : 'Sign In'}
                    </button>
                </form>

                <div className="login-card__divider">
                    <span>Quick Login</span>
                </div>

                <div className="login-card__quick login-card__quick--grid">
                    {availableUsers.map(user => (
                        <button
                            key={user.id}
                            className="btn btn--outline btn--sm"
                            onClick={() => quickLogin(user.email, user.password)}
                            title={`${user.name} (${user.designation})`}
                        >
                            <span className={`role-dot role-dot--${user.role}`} /> {user.name}
                        </button>
                    ))}
                </div>
            </div>
        </div>
    );
}