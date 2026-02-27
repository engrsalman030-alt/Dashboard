import React, { createContext, useContext, useState, useEffect, useCallback, type ReactNode } from 'react';
import type { User, Task, Expense, ActivityLog } from '../data/types';
import * as db from '../data/db';
import { useAuth } from './AuthContext';

interface DataContextType {
    // Users
    users: User[];
    refreshUsers: () => Promise<void>;
    createUser: (data: Omit<User, 'id'>) => Promise<User>;
    updateUser: (id: string, data: Partial<User>) => Promise<void>;
    // Tasks
    tasks: Task[];
    refreshTasks: () => Promise<void>;
    createTask: (data: Omit<Task, 'id' | 'createdAt' | 'updatedAt' | 'comments' | 'history'>) => Promise<Task>;
    updateTask: (id: string, data: Partial<Task>, actionDetails?: string) => Promise<void>;
    deleteTask: (id: string) => Promise<void>;
    addComment: (taskId: string, text: string) => Promise<void>;
    // Expenses
    expenses: Expense[];
    refreshExpenses: () => Promise<void>;
    createExpense: (data: Omit<Expense, 'id' | 'createdAt' | 'status'>) => Promise<Expense>;
    updateExpenseStatus: (id: string, status: 'approved' | 'rejected') => Promise<void>;
    // Activities
    activities: ActivityLog[];
    refreshActivities: () => Promise<void>;
    addActivity: (data: Omit<ActivityLog, 'id'>) => Promise<void>;
    // Loading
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

    const refreshUsers = useCallback(async () => {
        const data = await db.getUsers();
        setUsers(data);
    }, []);

    const refreshTasks = useCallback(async () => {
        const data = await db.getTasks();
        setTasks(data);
    }, []);

    const refreshExpenses = useCallback(async () => {
        const data = await db.getExpenses();
        setExpenses(data);
    }, []);

    const refreshActivities = useCallback(async () => {
        const data = await db.getActivities();
        setActivities(data);
    }, []);

    useEffect(() => {
        if (!currentUser) {
            console.log('ℹ️ No current user, skipping data load');
            setDataLoading(false);
            return;
        }
        const loadAll = async () => {
            console.log('📡 [Data] Starting to load all data for user:', currentUser.id);
            setDataLoading(true);
            try {
                await Promise.all([
                    refreshUsers().catch(e => console.error('❌ [Data] Error refreshing users:', e)),
                    refreshTasks().catch(e => console.error('❌ [Data] Error refreshing tasks:', e)),
                    refreshExpenses().catch(e => console.error('❌ [Data] Error refreshing expenses:', e)),
                    refreshActivities().catch(e => console.error('❌ [Data] Error refreshing activities:', e))
                ]);
                console.log('✅ [Data] All data loaded successfully');
            } catch (error) {
                console.error('❌ [Data] Critical error during data load:', error);
            } finally {
                setDataLoading(false);
            }
        };
        loadAll();
    }, [currentUser, refreshUsers, refreshTasks, refreshExpenses, refreshActivities]);

    const createTask = async (data: Omit<Task, 'id' | 'createdAt' | 'updatedAt' | 'comments' | 'history'>) => {
        const task = await db.createTask(data);
        const assignee = users.find(u => u.id === data.assignedTo);
        await db.addActivity({
            userId: currentUser!.id,
            action: 'Created Task',
            details: `Assigned "${data.title}" to ${assignee?.name || 'Unknown'}`,
            timestamp: new Date().toISOString(),
            type: 'task',
        });
        await Promise.all([refreshTasks(), refreshActivities()]);
        return task;
    };

    const updateTask = async (id: string, data: Partial<Task>, actionDetails?: string) => {
        await db.updateTask(id, data, currentUser!.id, actionDetails);
        if (data.status) {
            await db.addActivity({
                userId: currentUser!.id,
                action: 'Updated Task',
                details: actionDetails || `Task status changed to ${data.status}`,
                timestamp: new Date().toISOString(),
                type: 'task',
            });
        }
        await Promise.all([refreshTasks(), refreshActivities()]);
    };

    const createUser = async (data: Omit<User, 'id'>) => {
        const user = await db.createUser(data);
        await db.addActivity({
            userId: currentUser!.id,
            action: 'Added Team Member',
            details: `Added "${data.name}" as ${data.role}`,
            timestamp: new Date().toISOString(),
            type: 'profile',
        });
        await refreshUsers();
        return user;
    };

    const updateUser = async (id: string, data: Partial<User>) => {
        await db.updateUser(id, data);
        const name = data.name || users.find(u => u.id === id)?.name || 'Unknown';
        await db.addActivity({
            userId: currentUser!.id,
            action: 'Updated Profile',
            details: `Updated ${name}'s profile`,
            timestamp: new Date().toISOString(),
            type: 'profile',
        });
        await refreshUsers();
    };

    const deleteTask = async (id: string) => {
        const task = tasks.find(t => t.id === id);
        await db.deleteTask(id);
        await db.addActivity({
            userId: currentUser!.id,
            action: 'Deleted Task',
            details: `Deleted "${task?.title || 'Unknown'}"`,
            timestamp: new Date().toISOString(),
            type: 'task',
        });
        await Promise.all([refreshTasks(), refreshActivities()]);
    };

    const addComment = async (taskId: string, text: string) => {
        await db.addTaskComment(taskId, currentUser!.id, text);
        await db.addActivity({
            userId: currentUser!.id,
            action: 'Added Comment',
            details: `Commented on task`,
            timestamp: new Date().toISOString(),
            type: 'task',
        });
        await Promise.all([refreshTasks(), refreshActivities()]);
    };

    const createExpense = async (data: Omit<Expense, 'id' | 'createdAt' | 'status'>) => {
        const expense = await db.createExpense(data);
        await db.addActivity({
            userId: currentUser!.id,
            action: 'Submitted Expense',
            details: `${data.description} — Rs. ${data.amount.toLocaleString()}`,
            timestamp: new Date().toISOString(),
            type: 'expense',
        });
        await Promise.all([refreshExpenses(), refreshActivities()]);
        return expense;
    };

    const updateExpenseStatus = async (id: string, status: 'approved' | 'rejected') => {
        await db.updateExpenseStatus(id, status, currentUser!.id);
        const expense = expenses.find(e => e.id === id);
        const user = users.find(u => u.id === expense?.userId);
        await db.addActivity({
            userId: currentUser!.id,
            action: status === 'approved' ? 'Approved Expense' : 'Rejected Expense',
            details: `${status === 'approved' ? 'Approved' : 'Rejected'} ${user?.name}'s expense`,
            timestamp: new Date().toISOString(),
            type: 'expense',
        });
        await Promise.all([refreshExpenses(), refreshActivities()]);
    };

    const addActivity = async (data: Omit<ActivityLog, 'id'>) => {
        await db.addActivity(data);
        await refreshActivities();
    };

    return (
        <DataContext.Provider value={{
            users, refreshUsers, createUser, updateUser,
            tasks, refreshTasks, createTask, updateTask, deleteTask, addComment,
            expenses, refreshExpenses, createExpense, updateExpenseStatus,
            activities, refreshActivities, addActivity,
            dataLoading,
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
