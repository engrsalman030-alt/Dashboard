import { createContext, useContext, useState, useEffect, useCallback, type ReactNode } from 'react';
import type { User, Task, Expense, ActivityLog } from '../data/types';
import * as db from '../data/db';
import { useAuth } from './AuthContext';

interface DataContextType {
    users: User[];
    refreshUsers: () => Promise<void>;
    createUser: (data: Omit<User, 'id'>) => Promise<User>;
    updateUser: (id: string, data: Partial<User>) => Promise<void>;
    deleteUser: (id: string) => Promise<void>;
    tasks: Task[];
    refreshTasks: () => Promise<void>;
    createTask: (data: Omit<Task, 'id' | 'createdAt' | 'updatedAt' | 'comments' | 'history'>) => Promise<Task>;
    updateTask: (id: string, data: Partial<Task>, actionDetails?: string) => Promise<void>;
    deleteTask: (id: string) => Promise<void>;
    addComment: (taskId: string, text: string) => Promise<void>;
    expenses: Expense[];
    refreshExpenses: () => Promise<void>;
    createExpense: (data: Omit<Expense, 'id' | 'createdAt' | 'status'>) => Promise<Expense>;
    updateExpenseStatus: (id: string, status: 'approved' | 'rejected') => Promise<void>;
    activities: ActivityLog[];
    refreshActivities: () => Promise<void>;
    addActivity: (data: Omit<ActivityLog, 'id'>) => Promise<void>;
    markActivitiesAsRead: (ids: string[]) => Promise<void>;
    dataLoading: boolean;
}

const DataContext = createContext<DataContextType | undefined>(undefined);

export function DataProvider({ children }: { children: ReactNode }) {
    const { currentUser } = useAuth();
    const [users, setUsers] = useState<User[]>([]);
    const [tasks, setTasks] = useState<Task[]>([]);
    const [expenses, setExpenses] = useState<Expense[]>([]);
    const [activities, setActivities] = useState<ActivityLog[]>([]);
    const [dataLoading, setDataLoading] = useState(true);

    const safeCall = async (fn: any, fallback: any = []) => {
        try { if (!fn) return fallback; return await fn(); }
        catch (err) { console.error('DB error:', err); return fallback; }
    };

    const refreshUsers = useCallback(async () => { setUsers(await safeCall(db.getUsers)); }, []);
    const refreshTasks = useCallback(async () => { setTasks(await safeCall(db.getTasks)); }, []);
    const refreshExpenses = useCallback(async () => { setExpenses(await safeCall(db.getExpenses)); }, []);
    const refreshActivities = useCallback(async () => { setActivities(await safeCall(db.getActivities)); }, []);

    useEffect(() => {
        if (!currentUser) { setDataLoading(false); return; }
        const loadAll = async () => {
            setDataLoading(true);
            await Promise.all([refreshUsers(), refreshTasks(), refreshExpenses(), refreshActivities()]);
            setDataLoading(false);
        };
        loadAll();
    }, [currentUser, refreshUsers, refreshTasks, refreshExpenses, refreshActivities]);

    const logActivity = async (data: Omit<ActivityLog, 'id'>) => {
        try { await db.addActivity({ ...data, isRead: false }); await refreshActivities(); }
        catch (err) { console.error('Failed to log activity:', err); }
    };

    const createUser = async (data: Omit<User, 'id'>) => {
        const user = await db.createUser(data);
        await logActivity({ userId: currentUser!.id, action: 'Added Team Member', details: `Added "${data.name}"`, timestamp: new Date().toISOString(), type: 'profile', targetUserId: users.find(u => u.role === 'admin')?.id });
        await refreshUsers();
        return user;
    };

    const updateUser = async (id: string, data: Partial<User>) => {
        await db.updateUser(id, data);
        await logActivity({ userId: currentUser!.id, action: 'Updated User', details: `Updated user "${data.name || id}"`, timestamp: new Date().toISOString(), type: 'profile', targetUserId: users.find(u => u.role === 'admin')?.id });
        await refreshUsers();
    };

    const deleteUser = async (id: string) => {
        await db.deleteUser(id);
        await logActivity({ userId: currentUser!.id, action: 'Deleted User', details: `Deleted user "${id}"`, timestamp: new Date().toISOString(), type: 'profile', targetUserId: users.find(u => u.role === 'admin')?.id });
        await refreshUsers();
    };

    const createTask = async (data: any) => {
        const task = await db.createTask(data);
        await logActivity({ userId: currentUser!.id, action: 'Created Task', details: data.title, timestamp: new Date().toISOString(), type: 'task', targetUserId: data.assignedTo, resourceId: task.id, resourceType: 'task' });
        await refreshTasks();
        return task;
    };

    const updateTask = async (id: string, data: Partial<Task>, actionDetails?: string) => {
        await db.updateTask(id, data, currentUser!.id, actionDetails);
        const existing = await db.getTaskById(id);
        const adminUser = users.find(u => u.role === 'admin');
        const targetUserId = currentUser!.role === 'admin' ? existing?.assignedTo : adminUser?.id;
        await logActivity({ userId: currentUser!.id, action: 'Updated Task', details: actionDetails || 'Task updated', timestamp: new Date().toISOString(), type: 'task', targetUserId, resourceId: id, resourceType: 'task' });
        await refreshTasks();
    };

    const deleteTask = async (id: string) => {
        const existing = await db.getTaskById(id);
        const adminUser = users.find(u => u.role === 'admin');
        await db.deleteTask(id);
        await logActivity({ userId: currentUser!.id, action: 'Deleted Task', details: `Deleted task "${existing?.title || id}"`, timestamp: new Date().toISOString(), type: 'task', targetUserId: currentUser!.role === 'admin' ? existing?.assignedTo : adminUser?.id });
        await refreshTasks();
    };

    const addComment = async (taskId: string, text: string) => {
        await db.addTaskComment(taskId, currentUser!.id, text);
        const existing = await db.getTaskById(taskId);
        const adminUser = users.find(u => u.role === 'admin');
        await logActivity({ userId: currentUser!.id, action: 'Added Comment', details: `"${text}"`, timestamp: new Date().toISOString(), type: 'task', targetUserId: currentUser!.role === 'admin' ? existing?.assignedTo : adminUser?.id, resourceId: taskId, resourceType: 'task' });
        await refreshTasks();
    };

    const createExpense = async (data: any) => {
        const expense = await db.createExpense(data);
        const adminUser = users.find(u => u.role === 'admin');
        await logActivity({ userId: currentUser!.id, action: 'Submitted Expense', details: `${data.description} — Rs.${data.amount}`, timestamp: new Date().toISOString(), type: 'expense', targetUserId: adminUser?.id, resourceId: expense.id, resourceType: 'expense' });
        await refreshExpenses();
        return expense;
    };

    const updateExpenseStatus = async (id: string, status: 'approved' | 'rejected') => {
        const existing = (await db.getExpenses()).find(e => e.id === id);
        await db.updateExpenseStatus(id, status, currentUser!.id);
        await logActivity({ userId: currentUser!.id, action: status === 'approved' ? 'Approved Expense' : 'Rejected Expense', details: `Your expense was ${status}`, timestamp: new Date().toISOString(), type: 'expense', targetUserId: existing?.userId, resourceId: id, resourceType: 'expense' });
        await refreshExpenses();
    };

    const addActivity = async (data: Omit<ActivityLog, 'id'>) => { await logActivity(data); };

    const markActivitiesAsRead = async (ids: string[]) => {
        await db.markActivitiesAsRead(ids);
        await refreshActivities();
    };

    return (
        <DataContext.Provider value={{
            users, refreshUsers, createUser, updateUser, deleteUser,
            tasks, refreshTasks, createTask, updateTask, deleteTask, addComment,
            expenses, refreshExpenses, createExpense, updateExpenseStatus,
            activities, refreshActivities, addActivity, markActivitiesAsRead,
            dataLoading
        }}>
            {children}
        </DataContext.Provider>
    );
}

export function useData(): DataContextType {
    const context = useContext(DataContext);
    if (!context) throw new Error('useData must be used within DataProvider');
    return context;
}
