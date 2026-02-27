import { createContext, useContext, useState, useEffect, type ReactNode } from 'react';
import type { User } from '../data/types';
import { loginUser as dbLogin, seedDatabase, getUserById } from '../data/db';

interface AuthContextType {
    currentUser: User | null;
    loading: boolean;
    login: (email: string, password: string) => Promise<{ success: boolean; error?: string }>;
    logout: () => void;
    setCurrentUser: (user: User) => void;
    isAdmin: boolean;
    isSenior: boolean;
    isMember: boolean;
    canManageTasks: boolean;
    canReviewExpenses: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
    const [currentUser, setCurrentUser] = useState<User | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const init = async () => {
            console.log('🔄 [Auth] Initializing authentication...');
            try {
                // Seeding and timeout are now handled inside seedDatabase() via withFallback
                await seedDatabase();
                console.log('✅ [Auth] Database initialization complete');
            } catch (err) {
                console.warn('⚠️ [Auth] Database initialization warning (falling back):', err);
            }

            const storedUser = localStorage.getItem('dashboard_user');
            if (storedUser) {
                try {
                    console.log('📡 [Auth] Verifying stored user with database...');
                    const user = JSON.parse(storedUser);
                    // fetch user from db to sync state (this will also use fallback if needed)
                    const dbUser = await getUserById(user.id);
                    if (dbUser) {
                        setCurrentUser(dbUser);
                        console.log('✅ [Auth] User session restored:', dbUser.name);
                    } else {
                        console.warn('⚠️ [Auth] Stored user not found in database, logging out.');
                        setCurrentUser(null);
                        localStorage.removeItem('dashboard_user');
                    }
                } catch (e) {
                    console.error('❌ [Auth] Failed to restore session:', e);
                    setCurrentUser(null);
                }
            } else {
                console.log('ℹ️ [Auth] No stored session found.');
                setCurrentUser(null);
            }
            setLoading(false);
        };
        init();
    }, []);

    const login = async (email: string, password: string) => {
        try {
            const user = await dbLogin(email, password);
            if (user) {
                setCurrentUser(user);
                localStorage.setItem('dashboard_user', JSON.stringify(user));
                return { success: true };
            }
            return { success: false, error: 'Invalid email or password' };
        } catch {
            return { success: false, error: 'Login failed. Please try again.' };
        }
    };

    const logout = () => {
        setCurrentUser(null);
        localStorage.removeItem('dashboard_user');
    };

    const isAdmin = currentUser?.role === 'admin';
    const isSenior = currentUser?.role === 'senior';
    const isMember = currentUser?.role === 'member';
    const canManageTasks = isAdmin || isSenior;
    const canReviewExpenses = isAdmin || isSenior;

    return (
        <AuthContext.Provider value={{
            currentUser, loading, login, logout, setCurrentUser,
            isAdmin, isSenior, isMember, canManageTasks, canReviewExpenses,
        }}>
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth(): AuthContextType {
    const context = useContext(AuthContext);
    if (!context) throw new Error('useAuth must be used within AuthProvider');
    return context;
}
