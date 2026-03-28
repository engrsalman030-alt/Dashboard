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
  targetUserId?: string; // The user this activity is relevant to (e.g. assignee)
  resourceId?: string;   // The ID of the related task or expense
  resourceType?: 'task' | 'expense';
  isRead?: boolean;
}
// ==================== CHAT & CALLS ====================

export interface ChatMessage {
  id: string;
  conversationId: string;
  senderId: string;
  text: string;
  createdAt: string;
  isRead: boolean;
  type: 'text' | 'image' | 'video' | 'audio' | 'file' | 'system' | 'call_log';
  fileName?: string;
  fileUrl?: string;   // base64 data URL or remote URL
  fileType?: string;  // MIME type
  fileSize?: number;  // bytes
}

export interface Conversation {
  id: string;
  participants: string[]; // user ids
  lastMessage?: ChatMessage;
  updatedAt: string;
}

export interface CallSession {
  id: string;
  callerId: string;
  receiverId: string;
  type: 'voice' | 'video';
  status: 'offering' | 'ringing' | 'connected' | 'ended';
  offer?: any; // SDP offer
  answer?: any; // SDP answer
  iceCandidates?: any[];
  startedAt: string;
  endedAt?: string;
}
