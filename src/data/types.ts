// ==================== ENUMS ====================

export type Role = 'admin' | 'senior' | 'member';
export type TaskStatus = 'pending' | 'in-progress' | 'completed';
export type Priority = 'low' | 'medium' | 'high' | 'urgent';
export type ExpenseStatus = 'pending' | 'approved' | 'rejected';
export type ExpenseCategory = 'travel' | 'food' | 'office' | 'software' | 'hardware' | 'other';

// ==================== INTERFACES ====================

export interface User {
  id: string;
  email: string;
  password: string;
  name: string;
  role: Role;
  designation: string;
  phone: string;
  department: string;
  avatar: string;
  joinDate: string;
  isActive: boolean;
}

export interface Task {
  id: string;
  title: string;
  description: string;
  assignedTo: string;       // user id
  assignedBy: string;       // user id
  priority: Priority;
  status: TaskStatus;
  dueDate: string;
  createdAt: string;
  updatedAt: string;
  comments: Comment[];
  history: TaskHistoryEntry[];
}

export interface Comment {
  id: string;
  taskId: string;
  userId: string;
  text: string;
  createdAt: string;
}

export interface TaskHistoryEntry {
  id: string;
  taskId: string;
  userId: string;
  action: string;
  details: string;
  timestamp: string;
}

export interface Expense {
  id: string;
  userId: string;
  amount: number;
  category: ExpenseCategory;
  description: string;
  date: string;
  receipt?: string;          // base64 or URL
  status: ExpenseStatus;
  reviewedBy?: string;       // user id
  reviewedAt?: string;
  createdAt: string;
}

export interface ActivityLog {
  id: string;
  userId: string;
  action: string;
  details: string;
  timestamp: string;
  type: 'task' | 'expense' | 'profile' | 'auth';
}
