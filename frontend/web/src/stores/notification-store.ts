'use client';

import { create } from 'zustand';
import api from '@/lib/api';
import type { Notification, ApiResponse } from '@/types';

interface NotificationState {
  notifications: Notification[];
  unreadCount: number;
  isLoading: boolean;

  fetch: (page?: number) => Promise<void>;
  fetchUnreadCount: () => Promise<void>;
  markRead: (id: string) => Promise<void>;
  markAllRead: () => Promise<void>;
}

export const useNotificationStore = create<NotificationState>((set, get) => ({
  notifications: [],
  unreadCount: 0,
  isLoading: false,

  fetch: async (page = 1) => {
    set({ isLoading: true });
    try {
      const { data } = await api.get<ApiResponse<{ notifications: Notification[]; unread: number }>>(
        '/api/notifications/me',
        { params: { page, limit: 20 } },
      );
      set({ notifications: data.data!.notifications, unreadCount: data.data!.unread, isLoading: false });
    } catch {
      set({ isLoading: false });
    }
  },

  fetchUnreadCount: async () => {
    try {
      const { data } = await api.get<ApiResponse<{ unread: number }>>('/api/notifications/me/unread-count');
      set({ unreadCount: data.data!.unread });
    } catch { /* silently fail */ }
  },

  markRead: async (id) => {
    await api.patch(`/api/notifications/${id}/read`);
    set((s) => ({
      notifications: s.notifications.map((n) => (n.id === id ? { ...n, isRead: true } : n)),
      unreadCount: Math.max(0, s.unreadCount - 1),
    }));
  },

  markAllRead: async () => {
    await api.patch('/api/notifications/read-all');
    set((s) => ({
      notifications: s.notifications.map((n) => ({ ...n, isRead: true })),
      unreadCount: 0,
    }));
  },
}));
