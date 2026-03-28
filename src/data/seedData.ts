import type { User, Task, Expense, ActivityLog, ChatMessage, Conversation } from './types';

export const seedUsers: User[] = [
    {
        id: 'user-admin-001',
        email: 'admin@team.com',
        password: 'admin123',
        name: 'Izhar-Ahmad yousufzai',
        role: 'admin',
        designation: 'Project Manager',
        phone: '+92 300 1234567',
        department: 'Management',
        avatar: '',
        joinDate: '2024-01-15',
        isActive: true,
    },
    {
        id: 'user-senior-001',
        email: 'senior@team.com',
        password: 'senior123',
        name: 'Izhar-ul-Haq',
        role: 'senior',
        designation: 'Team Lead',
        phone: '+92 301 2345678',
        department: 'Engineering',
        avatar: '',
        joinDate: '2024-03-10',
        isActive: true,
    },
    {
        id: 'user-member-001',
        email: 'member@team.com',
        password: 'member456',
        name: 'Salman Khan',
        role: 'member',
        designation: 'Developer',
        phone: '+92 302 3456789',
        department: 'Engineering',
        avatar: '',
        joinDate: '2024-06-01',
        isActive: true,
    },
    {
        id: 'user-member-002',
        email: 'member2@team.com',
        password: 'member123',
        name: 'Syed Nadeem Shah',
        role: 'member',
        designation: 'Backend Developer',
        phone: '+92 303 4567890',
        department: 'Engineering',
        avatar: '',
        joinDate: '2024-04-20',
        isActive: true,
    },
    {
        id: 'user-member-003',
        email: 'member3@team.com',
        password: 'member789',
        name: 'Qasim Ahmad Mian',
        role: 'member',
        designation: 'UI/UX Designer',
        phone: '+92 304 5678901',
        department: 'Design',
        avatar: '',
        joinDate: '2024-07-15',
        isActive: true,
    },
];

export const seedTasks: Task[] = [];

export const seedExpenses: Expense[] = [
    {
        id: 'exp-001',
        userId: 'user-member-001',
        amount: 2500,
        category: 'travel',
        description: 'Taxi to client meeting',
        date: '2026-02-20',
        status: 'approved',
        reviewedBy: 'user-admin-001',
        reviewedAt: '2026-02-21T10:00:00Z',
        createdAt: '2026-02-20T18:00:00Z',
    },
    {
        id: 'exp-002',
        userId: 'user-member-001',
        amount: 4500,
        category: 'software',
        description: 'Figma Pro subscription (monthly)',
        date: '2026-02-15',
        status: 'approved',
        reviewedBy: 'user-senior-001',
        reviewedAt: '2026-02-16T09:00:00Z',
        createdAt: '2026-02-15T12:00:00Z',
    },
    {
        id: 'exp-003',
        userId: 'user-senior-001',
        amount: 8000,
        category: 'hardware',
        description: 'Mechanical keyboard for development',
        date: '2026-02-22',
        status: 'pending',
        createdAt: '2026-02-22T14:00:00Z',
    },
    {
        id: 'exp-004',
        userId: 'user-member-001',
        amount: 1200,
        category: 'food',
        description: 'Team lunch meeting',
        date: '2026-02-24',
        status: 'pending',
        createdAt: '2026-02-24T13:00:00Z',
    },
    {
        id: 'exp-005',
        userId: 'user-senior-001',
        amount: 15000,
        category: 'travel',
        description: 'Flight tickets for conference',
        date: '2026-02-10',
        status: 'rejected',
        reviewedBy: 'user-admin-001',
        reviewedAt: '2026-02-12T11:00:00Z',
        createdAt: '2026-02-10T09:00:00Z',
    },
    {
        id: 'exp-006',
        userId: 'user-admin-001',
        amount: 3200,
        category: 'office',
        description: 'Office supplies and stationery',
        date: '2026-02-18',
        status: 'approved',
        reviewedBy: 'user-admin-001',
        reviewedAt: '2026-02-18T15:00:00Z',
        createdAt: '2026-02-18T14:00:00Z',
    },
];

export const seedActivities: ActivityLog[] = [
    { id: 'act-001', userId: 'user-admin-001', action: 'Created Task', details: 'Assigned "Design Landing Page" to Salman Khan', timestamp: '2026-02-20T10:00:00Z', type: 'task' },
    { id: 'act-002', userId: 'user-member-001', action: 'Updated Status', details: '"Design Landing Page" moved to In Progress', timestamp: '2026-02-21T08:30:00Z', type: 'task' },
    { id: 'act-003', userId: 'user-member-001', action: 'Submitted Expense', details: 'Taxi to client meeting — Rs. 2,500', timestamp: '2026-02-20T18:00:00Z', type: 'expense' },
    { id: 'act-004', userId: 'user-admin-001', action: 'Approved Expense', details: 'Approved Salman\'s taxi expense', timestamp: '2026-02-21T10:00:00Z', type: 'expense' },
    { id: 'act-005', userId: 'user-senior-001', action: 'Completed Task', details: '"Write API Documentation" marked as completed', timestamp: '2026-02-24T16:00:00Z', type: 'task' },
    { id: 'act-006', userId: 'user-admin-001', action: 'Created Task', details: 'Assigned "Security Audit Report" to Izhar-ul-Haq', timestamp: '2026-02-26T08:00:00Z', type: 'task' },
    { id: 'act-007', userId: 'user-senior-001', action: 'Submitted Expense', details: 'Mechanical keyboard — Rs. 8,000', timestamp: '2026-02-22T14:00:00Z', type: 'expense' },
    { id: 'act-008', userId: 'user-member-001', action: 'Added Comment', details: 'Commented on "Design Landing Page"', timestamp: '2026-02-21T09:00:00Z', type: 'task' },
];

export const seedConversations: Conversation[] = [
    {
        id: 'conv-001',
        participants: ['user-admin-001', 'user-member-001'],
        updatedAt: '2026-03-05T10:00:00Z',
        lastMessage: {
            id: 'msg-seed-003',
            conversationId: 'conv-001',
            senderId: 'user-admin-001',
            text: "I'll review it by end of the day. Thanks!",
            createdAt: '2026-03-05T10:00:00Z',
            isRead: true,
            type: 'text'
        }
    },
    {
        id: 'conv-002',
        participants: ['user-senior-001', 'user-member-001'],
        updatedAt: '2026-03-04T15:30:00Z',
        lastMessage: {
            id: 'msg-seed-004',
            conversationId: 'conv-002',
            senderId: 'user-member-001',
            text: 'Just pushed the latest UI changes.',
            createdAt: '2026-03-04T15:30:00Z',
            isRead: true,
            type: 'text'
        }
    }
];

export const seedMessages: ChatMessage[] = [
    {
        id: 'msg-seed-001',
        conversationId: 'conv-001',
        senderId: 'user-member-001',
        text: "Hi Izhar, I've completed the initial dashboard layout.",
        createdAt: '2026-03-05T09:45:00Z',
        isRead: true,
        type: 'text'
    },
    {
        id: 'msg-seed-002',
        conversationId: 'conv-001',
        senderId: 'user-admin-001',
        text: 'Great work Salman! Can you please share the design file link?',
        createdAt: '2026-03-05T09:50:00Z',
        isRead: true,
        type: 'text'
    },
    {
        id: 'msg-seed-003',
        conversationId: 'conv-001',
        senderId: 'user-admin-001',
        text: "I'll review it by end of the day. Thanks!",
        createdAt: '2026-03-05T10:00:00Z',
        isRead: true,
        type: 'text'
    },
    {
        id: 'msg-seed-004',
        conversationId: 'conv-002',
        senderId: 'user-member-001',
        text: 'Just pushed the latest UI changes.',
        createdAt: '2026-03-04T15:30:00Z',
        isRead: true,
        type: 'text'
    }
];

