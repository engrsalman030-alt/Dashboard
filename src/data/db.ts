import {
    collection, doc, getDocs, getDoc, setDoc, updateDoc, deleteDoc, query, where, writeBatch,
} from 'firebase/firestore';
import { isFirebaseConfigured, db as firestoreDb } from '../firebase';
import type { User, Task, Expense, ActivityLog } from './types';
import { seedUsers, seedTasks, seedExpenses, seedActivities } from './seedData';

// ==================== HELPERS ====================
function generateId(): string {
    return Date.now().toString(36) + Math.random().toString(36).substr(2, 9);
}

// ==================== LOCALSTORAGE LAYER ====================
const LS_KEYS = {
    users: 'dashboard_users',
    tasks: 'dashboard_tasks',
    expenses: 'dashboard_expenses',
    activities: 'dashboard_activities',
};

function lsGet<T>(key: string): T[] {
    try {
        const data = localStorage.getItem(key);
        return data ? JSON.parse(data) : [];
    } catch {
        return [];
    }
}

function lsSet<T>(key: string, data: T[]): void {
    localStorage.setItem(key, JSON.stringify(data));
}

// ==================== MODE DETECTION & FALLBACK ====================
let forceLocalStorage = false;
let fallbackLogged = false;
let lastFirestoreFailure = 0;
const FALLBACK_RETRY_MS = 30000; // Retry Firestore after 30 seconds if it failed

const useFirestore = () => {
    if (!isFirebaseConfigured || firestoreDb === null) return false;
    if (forceLocalStorage) {
        // If it's been a while since the last failure, try again
        if (Date.now() - lastFirestoreFailure > FALLBACK_RETRY_MS) {
            console.log('🔄 [Database] Attempting to reconnect to Firestore...');
            forceLocalStorage = false;
            return true;
        }
        return false;
    }
    return true;
};

/**
 * Helper to run Firestore operations with an automatic fallback to localStorage 
 * if a connection error or critical failure occurs.
 */
async function withFallback<T>(firestoreOp: () => Promise<T>, localStorageOp: () => T | Promise<T>, operationName: string): Promise<T> {
    if (!useFirestore()) {
        console.log(`ℹ️ [Database] Using localStorage for: ${operationName}`);
        return await localStorageOp();
    }

    try {
        console.log(`📡 [Database] Attempting Firestore for: ${operationName}`);
        // Add a 5-second timeout to Firestore operations
        const timeoutPromise = new Promise<never>((_, reject) =>
            setTimeout(() => reject(new Error('Firestore timeout')), 5000)
        );
        const result = await Promise.race([firestoreOp(), timeoutPromise]);
        console.log(`✅ [Database] Firestore success: ${operationName}`);
        return result;
    } catch (error: any) {
        console.warn(`⚠️ [Database] Firestore failed/timed out for ${operationName}, falling back to localStorage:`, error.message || error);

        // If it's a specific Firestore error or timeout, we switch to fallback mode
        if (error.code === 'unavailable' || error.message.includes('timeout') || error.message.includes('CONNECTION_CLOSED') || error.message.includes('failed-precondition')) {
            if (!fallbackLogged) {
                console.error('📊 [Database] Critical connection failure. Switching to localStorage mode.');
                fallbackLogged = true;
            }
            forceLocalStorage = true;
            lastFirestoreFailure = Date.now();
        }

        return await localStorageOp();
    }
}

// ==================== SEED & SYNC ====================
export async function seedDatabase(): Promise<void> {
    const syncLocalToFirestore = async () => {
        const db = firestoreDb!;
        console.log('🔄 [Database] Checking for local data to sync...');

        // Sync Tasks
        const localTasks = lsGet<Task>(LS_KEYS.tasks);
        const remoteTasksSnap = await getDocs(collection(db, 'tasks'));
        const remoteTaskIds = new Set(remoteTasksSnap.docs.map(d => d.id));

        const tasksToSync = localTasks.filter(t => !remoteTaskIds.has(t.id));
        if (tasksToSync.length > 0) {
            console.log(`📡 [Database] Syncing ${tasksToSync.length} tasks to Firestore...`);
            const batch = writeBatch(db);
            tasksToSync.forEach(t => batch.set(doc(db, 'tasks', t.id), t as any));
            await batch.commit();
        }

        // Sync Expenses
        const localExpenses = lsGet<Expense>(LS_KEYS.expenses);
        const remoteExpensesSnap = await getDocs(collection(db, 'expenses'));
        const remoteExpenseIds = new Set(remoteExpensesSnap.docs.map(d => d.id));

        const expensesToSync = localExpenses.filter(e => !remoteExpenseIds.map(d => d.id).includes(e.id)); // actually remoteExpenseIds is a set
        // fixing logic error: remoteExpenseIds.has(e.id)
        const trueExpensesToSync = localExpenses.filter(e => !remoteExpenseIds.has(e.id));
        if (trueExpensesToSync.length > 0) {
            console.log(`📡 [Database] Syncing ${trueExpensesToSync.length} expenses to Firestore...`);
            const batch = writeBatch(db);
            trueExpensesToSync.forEach(e => batch.set(doc(db, 'expenses', e.id), e as any));
            await batch.commit();
        }

        // Sync Activities
        const localActivities = lsGet<ActivityLog>(LS_KEYS.activities);
        const remoteActivitiesSnap = await getDocs(collection(db, 'activities'));
        const remoteActivityIds = new Set(remoteActivitiesSnap.docs.map(d => d.id));
        const activitiesToSync = localActivities.filter(a => !remoteActivityIds.has(a.id));
        if (activitiesToSync.length > 0) {
            console.log(`📡 [Database] Syncing ${activitiesToSync.length} activities to Firestore...`);
            const batch = writeBatch(db);
            activitiesToSync.forEach(a => batch.set(doc(db, 'activities', a.id), a as any));
            await batch.commit();
        }

        // Sync Users (Profile Updates)
        const localUsers = lsGet<User>(LS_KEYS.users);
        const remoteUsersSnap = await getDocs(collection(db, 'users'));

        const usersToSync = localUsers.filter(u => {
            const remoteUser = remoteUsersSnap.docs.find(d => d.id === u.id)?.data() as User | undefined;
            if (!remoteUser) return true; // New user
            return remoteUser.name !== u.name ||
                remoteUser.designation !== u.designation ||
                remoteUser.phone !== u.phone ||
                remoteUser.department !== u.department;
        });

        if (usersToSync.length > 0) {
            console.log(`📡 [Database] Syncing ${usersToSync.length} profile updates to Firestore...`);
            const batch = writeBatch(db);
            usersToSync.forEach(u => batch.set(doc(db, 'users', u.id), u as any));
            await batch.commit();
        }
    };

    const firestoreSeed = async () => {
        const db = firestoreDb!;
        const usersSnap = await getDocs(collection(db, 'users'));

        // Always try to sync local data first if we have a connection
        await syncLocalToFirestore();

        if (!usersSnap.empty) return;

        console.log('📡 [Database] Firestore is empty, seeding initial data...');
        const batch = writeBatch(db);
        seedUsers.forEach(u => batch.set(doc(db, 'users', u.id), u as any));
        seedTasks.forEach(t => batch.set(doc(db, 'tasks', t.id), t as any));
        seedExpenses.forEach(e => batch.set(doc(db, 'expenses', e.id), e as any));
        seedActivities.forEach(a => batch.set(doc(db, 'activities', a.id), a as any));
        await batch.commit();
        console.log('✅ Firestore seeded');
    };

    const lsSeed = () => {
        if (lsGet(LS_KEYS.users).length === 0) {
            lsSet(LS_KEYS.users, seedUsers);
            lsSet(LS_KEYS.tasks, seedTasks);
            lsSet(LS_KEYS.expenses, seedExpenses);
            lsSet(LS_KEYS.activities, seedActivities);
            console.log('✅ localStorage seeded');
        }
    };

    await withFallback(firestoreSeed, lsSeed, 'Database Seeding & Sync');
}

// ==================== USERS ====================
export async function getUsers(): Promise<User[]> {
    return withFallback(
        async () => {
            const snap = await getDocs(collection(firestoreDb!, 'users'));
            return snap.docs.map(d => d.data() as User);
        },
        () => lsGet<User>(LS_KEYS.users),
        'Get Users'
    );
}

export async function getUserById(id: string): Promise<User | null> {
    return withFallback(
        async () => {
            const snap = await getDoc(doc(firestoreDb!, 'users', id));
            return snap.exists() ? (snap.data() as User) : null;
        },
        () => lsGet<User>(LS_KEYS.users).find(u => u.id === id) || null,
        `Get User: ${id}`
    );
}

export async function loginUser(email: string, password: string): Promise<User | null> {
    return withFallback(
        async () => {
            const db = firestoreDb!;
            const q = query(collection(db, 'users'), where('email', '==', email));
            const snap = await getDocs(q);
            if (snap.empty) return null;
            const user = snap.docs[0].data() as User;
            return user.password === password ? user : null;
        },
        () => {
            const users = lsGet<User>(LS_KEYS.users);
            const user = users.find(u => u.email === email);
            if (!user || user.password !== password) return null;
            return user;
        },
        'Login'
    );
}

export async function updateUser(id: string, data: Partial<User>): Promise<void> {
    await withFallback(
        async () => {
            await updateDoc(doc(firestoreDb!, 'users', id), data as any);
        },
        () => {
            const users = lsGet<User>(LS_KEYS.users);
            const idx = users.findIndex(u => u.id === id);
            if (idx >= 0) {
                users[idx] = { ...users[idx], ...data };
                lsSet(LS_KEYS.users, users);
            }
        },
        'Update User'
    );
}

export async function createUser(data: Omit<User, 'id'>): Promise<User> {
    const id = 'user-' + generateId();
    const user: User = { ...data, id };

    await withFallback(
        async () => {
            await setDoc(doc(firestoreDb!, 'users', id), user as any);
        },
        () => {
            const users = lsGet<User>(LS_KEYS.users);
            users.push(user);
            lsSet(LS_KEYS.users, users);
        },
        'Create User'
    );
    return user;
}

// ==================== TASKS ====================
export async function getTasks(): Promise<Task[]> {
    return withFallback(
        async () => {
            const snap = await getDocs(collection(firestoreDb!, 'tasks'));
            return snap.docs.map(d => d.data() as Task);
        },
        () => lsGet<Task>(LS_KEYS.tasks),
        'Get Tasks'
    );
}

export async function getTaskById(id: string): Promise<Task | null> {
    return withFallback(
        async () => {
            const snap = await getDoc(doc(firestoreDb!, 'tasks', id));
            return snap.exists() ? (snap.data() as Task) : null;
        },
        () => lsGet<Task>(LS_KEYS.tasks).find(t => t.id === id) || null,
        `Get Task: ${id}`
    );
}

export async function getTasksByUser(userId: string): Promise<Task[]> {
    return withFallback(
        async () => {
            const q = query(collection(firestoreDb!, 'tasks'), where('assignedTo', '==', userId));
            const snap = await getDocs(q);
            return snap.docs.map(d => d.data() as Task);
        },
        () => lsGet<Task>(LS_KEYS.tasks).filter(t => t.assignedTo === userId),
        `Get Tasks for User: ${userId}`
    );
}

export async function createTask(data: Omit<Task, 'id' | 'createdAt' | 'updatedAt' | 'comments' | 'history'>): Promise<Task> {
    const id = 'task-' + generateId();
    const now = new Date().toISOString();
    const task: Task = {
        ...data, id, createdAt: now, updatedAt: now, comments: [],
        history: [{
            id: 'h-' + generateId(), taskId: id, userId: data.assignedBy,
            action: 'created', details: 'Task created', timestamp: now,
        }],
    };

    await withFallback(
        async () => {
            await setDoc(doc(firestoreDb!, 'tasks', id), task as any);
        },
        () => {
            const tasks = lsGet<Task>(LS_KEYS.tasks);
            tasks.push(task);
            lsSet(LS_KEYS.tasks, tasks);
        },
        'Create Task'
    );
    return task;
}

export async function updateTask(id: string, data: Partial<Task>, userId: string, actionDetails?: string): Promise<void> {
    const now = new Date().toISOString();
    const existing = await getTaskById(id);
    if (!existing) return;

    const historyEntry = {
        id: 'h-' + generateId(), taskId: id, userId,
        action: 'updated', details: actionDetails || 'Task updated', timestamp: now,
    };
    const updatedHistory = [...(existing.history || []), historyEntry];
    const updateData = { ...data, updatedAt: now, history: updatedHistory };

    await withFallback(
        async () => {
            await updateDoc(doc(firestoreDb!, 'tasks', id), updateData as any);
        },
        () => {
            const tasks = lsGet<Task>(LS_KEYS.tasks);
            const idx = tasks.findIndex(t => t.id === id);
            if (idx >= 0) {
                tasks[idx] = { ...tasks[idx], ...updateData };
                lsSet(LS_KEYS.tasks, tasks);
            }
        },
        'Update Task'
    );
}

export async function addTaskComment(taskId: string, userId: string, text: string): Promise<void> {
    const existing = await getTaskById(taskId);
    if (!existing) return;

    const comment = {
        id: 'c-' + generateId(), taskId, userId, text, createdAt: new Date().toISOString(),
    };
    const updatedComments = [...(existing.comments || []), comment];

    await withFallback(
        async () => {
            await updateDoc(doc(firestoreDb!, 'tasks', taskId), { comments: updatedComments } as any);
        },
        () => {
            const tasks = lsGet<Task>(LS_KEYS.tasks);
            const idx = tasks.findIndex(t => t.id === taskId);
            if (idx >= 0) {
                tasks[idx].comments = updatedComments;
                lsSet(LS_KEYS.tasks, tasks);
            }
        },
        'Add Task Comment'
    );
}

export async function deleteTask(id: string): Promise<void> {
    await withFallback(
        async () => {
            await deleteDoc(doc(firestoreDb!, 'tasks', id));
        },
        () => {
            const tasks = lsGet<Task>(LS_KEYS.tasks);
            lsSet(LS_KEYS.tasks, tasks.filter(t => t.id !== id));
        },
        'Delete Task'
    );
}

// ==================== EXPENSES ====================
export async function getExpenses(): Promise<Expense[]> {
    return withFallback(
        async () => {
            const snap = await getDocs(collection(firestoreDb!, 'expenses'));
            return snap.docs.map(d => d.data() as Expense);
        },
        () => lsGet<Expense>(LS_KEYS.expenses),
        'Get Expenses'
    );
}

export async function getExpensesByUser(userId: string): Promise<Expense[]> {
    return withFallback(
        async () => {
            const q = query(collection(firestoreDb!, 'expenses'), where('userId', '==', userId));
            const snap = await getDocs(q);
            return snap.docs.map(d => d.data() as Expense);
        },
        () => lsGet<Expense>(LS_KEYS.expenses).filter(e => e.userId === userId),
        `Get Expenses for User: ${userId}`
    );
}

export async function createExpense(data: Omit<Expense, 'id' | 'createdAt' | 'status'>): Promise<Expense> {
    const id = 'exp-' + generateId();
    const expense: Expense = { ...data, id, status: 'pending', createdAt: new Date().toISOString() };

    await withFallback(
        async () => {
            await setDoc(doc(firestoreDb!, 'expenses', id), expense as any);
        },
        () => {
            const expenses = lsGet<Expense>(LS_KEYS.expenses);
            expenses.push(expense);
            lsSet(LS_KEYS.expenses, expenses);
        },
        'Create Expense'
    );
    return expense;
}

export async function updateExpenseStatus(id: string, status: 'approved' | 'rejected', reviewerId: string): Promise<void> {
    const updateData = { status, reviewedBy: reviewerId, reviewedAt: new Date().toISOString() };

    await withFallback(
        async () => {
            await updateDoc(doc(firestoreDb!, 'expenses', id), updateData as any);
        },
        () => {
            const expenses = lsGet<Expense>(LS_KEYS.expenses);
            const idx = expenses.findIndex(e => e.id === id);
            if (idx >= 0) {
                expenses[idx] = { ...expenses[idx], ...updateData };
                lsSet(LS_KEYS.expenses, expenses);
            }
        },
        'Update Expense Status'
    );
}

// ==================== ACTIVITY LOG ====================
export async function getActivities(): Promise<ActivityLog[]> {
    const data = await withFallback(
        async () => {
            const snap = await getDocs(collection(firestoreDb!, 'activities'));
            return snap.docs.map(d => d.data() as ActivityLog);
        },
        () => lsGet<ActivityLog>(LS_KEYS.activities),
        'Get Activities'
    );
    return data.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
}

export async function addActivity(data: Omit<ActivityLog, 'id'>): Promise<void> {
    const id = 'act-' + generateId();
    const activity: ActivityLog = { ...data, id };

    await withFallback(
        async () => {
            await setDoc(doc(firestoreDb!, 'activities', id), activity as any);
        },
        () => {
            const activities = lsGet<ActivityLog>(LS_KEYS.activities);
            activities.push(activity);
            lsSet(LS_KEYS.activities, activities);
        },
        'Add Activity'
    );
}
