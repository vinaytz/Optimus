import mongoose, { Schema, Document } from 'mongoose';

export interface IVideoRoom extends Document {
  roomId: string;
  classId: string;
  teacherId: string;
  teacherName: string;
  isActive: boolean;
  startedAt: Date;
  endedAt?: Date;
  maxParticipants: number;
  totalParticipantsJoined: number;
  settings: {
    allowStudentVideo: boolean;
    allowStudentAudio: boolean;
    allowStudentScreenShare: boolean;
    isRecording: boolean;
  };
  metadata?: Record<string, any>;
}

const videoRoomSchema = new Schema<IVideoRoom>(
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
    startedAt: {
      type: Date,
      default: Date.now,
    },
    endedAt: {
      type: Date,
    },
    maxParticipants: {
      type: Number,
      default: 50,
    },
    totalParticipantsJoined: {
      type: Number,
      default: 0,
    },
    settings: {
      allowStudentVideo: {
        type: Boolean,
        default: true,
      },
      allowStudentAudio: {
        type: Boolean,
        default: true,
      },
      allowStudentScreenShare: {
        type: Boolean,
        default: false,
      },
      isRecording: {
        type: Boolean,
        default: false,
      },
    },
    metadata: {
      type: Schema.Types.Mixed,
      default: {},
    },
  },
  { timestamps: true }
);

// Indexes
videoRoomSchema.index({ isActive: 1, classId: 1 });
videoRoomSchema.index({ teacherId: 1, isActive: 1 });

export default mongoose.model<IVideoRoom>('VideoRoom', videoRoomSchema);
