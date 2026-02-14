export interface UserPayload {
  userId: string;
  email?: string;
  role: 'teacher' | 'student';
  name?: string;
}

export interface JoinRoomPayload {
  roomId: string;
  classId: string;
  userId: string;
  userName: string;
  role: 'teacher' | 'student';
}

export interface PermissionUpdatePayload {
  roomId: string;
  targetUserId: string;
  permission: 'read-only' | 'read-write';
  grantedBy: string;
}

export interface WhiteboardMessage {
  type: 'update' | 'permission-change' | 'user-joined' | 'user-left' | 'snapshot-saved';
  data: any;
  timestamp: number;
  userId?: string;
}

export interface RoomInfo {
  roomId: string;
  classId: string;
  participantCount: number;
  participants: {
    userId: string;
    userName: string;
    role: string;
    permission: string;
    isActive: boolean;
  }[];
}
