'use client';

import { create } from 'zustand';
import api from '@/lib/api';
import type { User, ApiResponse } from '@/types';

interface AuthState {
  user: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;

  // Actions
  login: (email: string, password: string) => Promise<void>;
  register: (data: { name: string; email: string; password: string; role: 'org_owner' | 'student' }) => Promise<void>;
  verifyOtp: (email: string, otp: string) => Promise<void>;
  requestOtp: (email: string) => Promise<void>;
  forgotPassword: (email: string) => Promise<void>;
  resetPassword: (token: string, password: string) => Promise<void>;
  logout: () => void;
  fetchProfile: () => Promise<void>;
  setUser: (user: User | null) => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  isLoading: true,
  isAuthenticated: false,

  login: async (email, password) => {
    // Login only verifies password and sends OTP — does NOT return tokens
    await api.post('/api/auth/login', { email, password });
    // Caller (login-form) should redirect to /verify-otp?email=...
  },

  register: async (formData) => {
    await api.post('/api/auth/register', formData);
  },

  verifyOtp: async (email, otp) => {
    const { data } = await api.post<ApiResponse<{ user: User; accessToken: string; refreshToken: string }>>(
      '/api/auth/verify-otp',
      { email, otp },
    );
    const payload = data.data!;
    // Support both flat and nested response shapes
    const accessToken = payload.accessToken || (payload as any).tokens?.accessToken;
    const refreshToken = payload.refreshToken || (payload as any).tokens?.refreshToken;
    if (accessToken) localStorage.setItem('accessToken', accessToken);
    if (refreshToken) localStorage.setItem('refreshToken', refreshToken);
    set({ user: payload.user, isAuthenticated: true, isLoading: false });
  },

  requestOtp: async (email) => {
    await api.post('/api/auth/request-otp', { email });
  },

  forgotPassword: async (email) => {
    await api.post('/api/auth/forgot-password', { email });
  },

  resetPassword: async (token, password) => {
    await api.post('/api/auth/reset-password', { token, newPassword: password });
  },

  logout: () => {
    localStorage.removeItem('accessToken');
    localStorage.removeItem('refreshToken');
    set({ user: null, isAuthenticated: false, isLoading: false });
    window.location.href = '/login';
  },

  fetchProfile: async () => {
    try {
      const token = localStorage.getItem('accessToken');
      if (!token) { set({ isLoading: false }); return; }
      const { data } = await api.get<ApiResponse<User>>('/api/auth/me');
      set({ user: data.data!, isAuthenticated: true, isLoading: false });
    } catch {
      localStorage.removeItem('accessToken');
      localStorage.removeItem('refreshToken');
      set({ user: null, isAuthenticated: false, isLoading: false });
    }
  },

  setUser: (user) => set({ user, isAuthenticated: !!user }),
}));
