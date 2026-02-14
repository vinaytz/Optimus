import mongoose, { Schema, Document } from 'mongoose';

export interface IConversation extends Document {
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
  unreadCount: Map<string, number>;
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

const ConversationSchema = new Schema<IConversation>(
  {
    conversationId: { type: String, required: true, unique: true, index: true },
    type: { type: String, enum: ['room', 'direct'], required: true },
    roomId: { type: String, index: true },
    classId: { type: String, index: true },
    name: { type: String },
    participants: [{ type: String, required: true }],
    lastMessage: {
      content: { type: String },
      senderId: { type: String },
      timestamp: { type: Date },
    },
    unreadCount: {
      type: Map,
      of: Number,
      default: {},
    },
    createdBy: { type: String, required: true },
    isActive: { type: Boolean, default: true },
    metadata: {
      type: Schema.Types.Mixed,
      default: {},
    },
  },
  {
    timestamps: true,
  }
);

// Indexes for performance
ConversationSchema.index({ participants: 1, isActive: 1 });
ConversationSchema.index({ classId: 1, isActive: 1 });
ConversationSchema.index({ type: 1, isActive: 1 });
ConversationSchema.index({ 'lastMessage.timestamp': -1 });

const Conversation = mongoose.model<IConversation>('Conversation', ConversationSchema);

export default Conversation;
