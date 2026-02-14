export interface UserPayload {
  userId: string;
  email: string;
  name?: string;
  role: 'teacher' | 'student' | 'admin';
  organizationId?: string;
}

export interface Message {
  messageId: string;
  conversationId: string;
  senderId: string;
  senderName: string;
  senderRole: 'teacher' | 'student' | 'admin';
  content: string;
  type: 'text' | 'file' | 'image' | 'system';
  metadata?: {
    fileName?: string;
    fileSize?: number;
    fileUrl?: string;
    mimeType?: string;
    width?: number;
    height?: number;
    replyTo?: string;
    editedAt?: Date;
    [key: string]: any;
  };
  readBy: Array<{
    userId: string;
    readAt: Date;
  }>;
  reactions?: Array<{
    userId: string;
    reaction: string;
    createdAt: Date;
  }>;
  isDeleted: boolean;
  deletedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface Conversation {
  conversationId: string;
  type: 'room' | 'direct';
  roomId?: string;
  classId?: string;
  name?: string;
  participants: string[];
  lastMessage?: {
    content: string;
    senderId: string;
    timestamp: Date;
  };
  unreadCount: { [userId: string]: number };
  createdBy: string;
  isActive: boolean;
  metadata?: {
    description?: string;
    avatar?: string;
    [key: string]: any;
  };
  createdAt: Date;
  updatedAt: Date;
}

export interface TypingIndicator {
  conversationId: string;
  userId: string;
  userName: string;
  timestamp: Date;
}

export interface OnlineUser {
  userId: string;
  socketId: string;
  name: string;
  role: string;
  lastSeen: Date;
}

declare global {
  namespace Express {
    interface Request {
      user?: UserPayload;
    }
  }
}
