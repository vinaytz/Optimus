import mongoose, { Schema, Document } from 'mongoose';

export interface IParticipantLog extends Document {
  roomId: string;
  odekId: string;
  username: string;
  role: 'teacher' | 'student';
  joinedAt: Date;
  leftAt?: Date;
  duration?: number; // in seconds
  metadata?: Record<string, any>;
}

const participantLogSchema = new Schema<IParticipantLog>(
  {
    roomId: {
      type: String,
      required: true,
      index: true,
    },
    odekId: {
      type: String,
      required: true,
    },
    username: {
      type: String,
      required: true,
    },
    role: {
      type: String,
      enum: ['teacher', 'student'],
      required: true,
    },
    joinedAt: {
      type: Date,
      default: Date.now,
    },
    leftAt: {
      type: Date,
    },
    duration: {
      type: Number,
    },
    metadata: {
      type: Schema.Types.Mixed,
      default: {},
    },
  },
  { timestamps: true }
);

// Index for queries
participantLogSchema.index({ roomId: 1, odekId: 1 });

export default mongoose.model<IParticipantLog>('ParticipantLog', participantLogSchema);
