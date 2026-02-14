import mongoose, { Schema, Document } from "mongoose";

export interface IClassSession extends Document {
  classId: mongoose.Types.ObjectId;
  organizationId: mongoose.Types.ObjectId;
  teacherId: mongoose.Types.ObjectId;
  title: string;
  /** Scheduled start time */
  scheduledAt: Date;
  /** Scheduled duration in minutes */
  durationMinutes: number;
  /** Actual timestamps */
  startedAt?: Date;
  endedAt?: Date;
  status: "scheduled" | "live" | "completed" | "cancelled";
  /** Room IDs for real-time services — created when session starts */
  rooms: {
    videoRoomId?: string;
    whiteboardRoomId?: string;
    chatRoomId?: string;
  };
  /** Recording URL (populated after session ends) */
  recordingUrl?: string;
  /** Whiteboard snapshot URL */
  whiteboardSnapshotUrl?: string;
  /** Attendance tracking */
  attendees: {
    userId: mongoose.Types.ObjectId;
    joinedAt: Date;
    leftAt?: Date;
    durationMinutes?: number;
  }[];
  stats: {
    peakConcurrent: number;
    totalJoined: number;
    avgDurationMinutes: number;
  };
  notes: string;
  createdAt: Date;
  updatedAt: Date;
}

const classSessionSchema = new Schema<IClassSession>(
  {
    classId: {
      type: Schema.Types.ObjectId,
      ref: "Class",
      required: true,
      index: true,
    },
    organizationId: {
      type: Schema.Types.ObjectId,
      ref: "Organization",
      required: true,
      index: true,
    },
    teacherId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    title: { type: String, required: true, trim: true, maxlength: 200 },
    scheduledAt: { type: Date, required: true },
    durationMinutes: { type: Number, required: true, min: 5, max: 480 },
    startedAt: { type: Date },
    endedAt: { type: Date },
    status: {
      type: String,
      enum: ["scheduled", "live", "completed", "cancelled"],
      default: "scheduled",
      index: true,
    },
    rooms: {
      videoRoomId: { type: String },
      whiteboardRoomId: { type: String },
      chatRoomId: { type: String },
    },
    recordingUrl: { type: String },
    whiteboardSnapshotUrl: { type: String },
    attendees: [
      {
        userId: { type: Schema.Types.ObjectId, ref: "User" },
        joinedAt: { type: Date },
        leftAt: { type: Date },
        durationMinutes: { type: Number },
      },
    ],
    stats: {
      peakConcurrent: { type: Number, default: 0 },
      totalJoined: { type: Number, default: 0 },
      avgDurationMinutes: { type: Number, default: 0 },
    },
    notes: { type: String, default: "", maxlength: 2000 },
  },
  { timestamps: true }
);

/* Upcoming sessions query */
classSessionSchema.index({ classId: 1, scheduledAt: 1 });
classSessionSchema.index({ status: 1, scheduledAt: 1 });

export default mongoose.model<IClassSession>("ClassSession", classSessionSchema);
