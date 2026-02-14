import mongoose, { Schema, Document } from 'mongoose';

export interface IWhiteboardSnapshot extends Document {
  roomId: string;
  classId: string;
  snapshot: any; // Yjs document state (binary or JSON)
  version: number;
  createdBy: string;
  createdAt: Date;
  metadata?: {
    participantCount?: number;
    duration?: number;
    [key: string]: any;
  };
}

const whiteboardSnapshotSchema = new Schema<IWhiteboardSnapshot>(
  {
    roomId: {
      type: String,
      required: true,
      index: true,
    },
    classId: {
      type: String,
      required: true,
      index: true,
    },
    snapshot: {
      type: Schema.Types.Mixed,
      required: true,
    },
    version: {
      type: Number,
      required: true,
      default: 1,
    },
    createdBy: {
      type: String,
      required: true,
    },
    metadata: {
      type: Schema.Types.Mixed,
      default: {},
    },
  },
  { timestamps: true }
);

// Index for efficient querying
whiteboardSnapshotSchema.index({ roomId: 1, createdAt: -1 });
whiteboardSnapshotSchema.index({ classId: 1, createdAt: -1 });

export default mongoose.model<IWhiteboardSnapshot>('WhiteboardSnapshot', whiteboardSnapshotSchema);
