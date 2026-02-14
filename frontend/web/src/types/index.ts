export type Role = 'org_owner' | 'teacher' | 'student' | 'admin';

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  organizationIds: string[];
  avatar?: string;
  phone?: string;
  isVerified: boolean;
  createdAt: string;
}

export interface Organization {
  id: string;
  name: string;
  slug: string;
  description?: string;
  logo?: string;
  ownerId: string;
  category: string;
  isActive: boolean;
  memberCount: number;
  createdAt: string;
}

export interface ClassItem {
  id: string;
  title: string;
  slug: string;
  description?: string;
  organizationId: string;
  teacherId: string;
  teacherName?: string;
  subject?: string;
  category?: string;
  thumbnail?: string;
  schedule: {
    startDate: string;
    endDate?: string;
    daysOfWeek: number[];
    startTime: string;
    endTime: string;
    timezone: string;
  };
  settings: {
    maxStudents: number;
    isPublic: boolean;
    allowRecording: boolean;
    enableChat: boolean;
    enableWhiteboard: boolean;
  };
  stats: {
    enrolledCount: number;
    sessionsCompleted: number;
    averageAttendance: number;
  };
  status: 'draft' | 'active' | 'completed' | 'archived';
  createdAt: string;
}

export interface ClassSession {
  id: string;
  classId: string;
  title: string;
  status: 'scheduled' | 'live' | 'completed' | 'cancelled';
  scheduledStart: string;
  scheduledEnd: string;
  actualStart?: string;
  actualEnd?: string;
  whiteboardRoomId?: string;
  videoRoomId?: string;
  chatRoomId?: string;
}

export interface Notification {
  id: string;
  type: string;
  title: string;
  message: string;
  isRead: boolean;
  actionUrl?: string;
  createdAt: string;
}

export interface Subscription {
  id: string;
  planId: string;
  status: 'active' | 'expired' | 'cancelled' | 'pending';
  startDate: string;
  endDate: string;
  billingCycle: 'monthly' | 'quarterly' | 'yearly';
}

export interface SubscriptionPlan {
  id: string;
  name: string;
  description?: string;
  price: number;
  currency: string;
  billingCycle: 'monthly' | 'quarterly' | 'yearly';
  features: string[];
  maxStudents: number;
  isActive: boolean;
}

export interface ApiResponse<T = unknown> {
  success: boolean;
  message?: string;
  data?: T;
  errors?: Array<{ field: string; message: string }>;
}
