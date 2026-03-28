// src/utils/avatarUtils.ts
const AVATAR_KEY = 'dashboard_avatars';

export function saveLocalAvatar(userId: string, dataUrl: string) {
    try {
        const stored = localStorage.getItem(AVATAR_KEY);
        const avatars = stored ? JSON.parse(stored) : {};
        avatars[userId] = dataUrl;
        localStorage.setItem(AVATAR_KEY, JSON.stringify(avatars));
    } catch (error) {
        console.error('Failed to save avatar to localStorage:', error);
    }
}

export function getLocalAvatar(userId: string | undefined): string | null {
    if (!userId) return null;
    try {
        const stored = localStorage.getItem(AVATAR_KEY);
        if (stored) {
            const avatars = JSON.parse(stored);
            return avatars[userId] || null;
        }
    } catch (error) {
        console.error('Failed to load avatar from localStorage:', error);
    }
    return null;
}
