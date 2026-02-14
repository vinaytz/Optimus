import mongoose, { Schema, Document } from 'mongoose';

export interface IMessage extends Document {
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

const MessageSchema = new Schema<IMessage>(
  {
    messageId: { type: String, required: true, unique: true, index: true },
    conversationId: { type: String, required: true, index: true },
    senderId: { type: String, required: true, index: true },
    senderName: { type: String, required: true },
    senderRole: { type: String, enum: ['teacher', 'student', 'admin'], required: true },
    content: { type: String, required: true },
    type: { 
      type: String, 
      enum: ['text', 'file', 'image', 'system'], 
      default: 'text' 
    },
    metadata: {
      type: Schema.Types.Mixed,
      default: {},
    },
    readBy: [
      {
        userId: { type: String, required: true },
        readAt: { type: Date, required: true },
      },
    ],
    reactions: [
      {
        userId: { type: String, required: true },
        reaction: { type: String, required: true },
        createdAt: { type: Date, default: Date.now },
      },
    ],
    isDeleted: { type: Boolean, default: false },
    deletedAt: { type: Date },
  },
  {
    timestamps: true,
  }
);

// Indexes for performance
MessageSchema.index({ conversationId: 1, createdAt: -1 });
MessageSchema.index({ senderId: 1, createdAt: -1 });
MessageSchema.index({ conversationId: 1, isDeleted: 1, createdAt: -1 });

const Message = mongoose.model<IMessage>('Message', MessageSchema);

export default Message;
