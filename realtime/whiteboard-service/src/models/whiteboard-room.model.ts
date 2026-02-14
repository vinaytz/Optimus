import mongoose, { Schema, Document } from 'mongoose';

export type PermissionLevel = 'read-only' | 'read-write' | 'admin';

export interface IParticipant {
  userId: string;
  userName: string;
  role: 'teacher' | 'student';
  permission: PermissionLevel;
  joinedAt: Date;
  isActive: boolean;
}

export interface IWhiteboardRoom extends Document {
  roomId: string;
  classId: string;
  teacherId: string;
  teacherName: string;
  isActive: boolean;
  participants: IParticipant[];
  createdAt: Date;
  endedAt?: Date;
  metadata?: {
    className?: string;
    organizationId?: string;
    [key: string]: any;
  };
}

const participantSchema = new Schema<IParticipant>(
  {
    userId: {
      type: String,
      required: true,
    },
    userName: {
      type: String,
      required: true,
    },
    role: {
      type: String,
      enum: ['teacher', 'student'],
      required: true,
    },
    permission: {
      type: String,
      enum: ['read-only', 'read-write', 'admin'],
      default: 'read-only',
    },
    joinedAt: {
      type: Date,
      default: Date.now,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { _id: false }
);

const whiteboardRoomSchema = new Schema<IWhiteboardRoom>(
  {
    roomId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    classId: {
      type: String,
      required: true,
      index: true,
    },
    teacherId: {
      type: String,
      required: true,
    },
    teacherName: {
      type: String,
      required: true,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    participants: [participantSchema],
    endedAt: {
      type: Date,
    },
    metadata: {
      type: Schema.Types.Mixed,
      default: {},
    },
  },
  { timestamps: true }
);

// Index for active rooms
whiteboardRoomSchema.index({ isActive: 1, classId: 1 });

export default mongoose.model<IWhiteboardRoom>('WhiteboardRoom', whiteboardRoomSchema);
