import mongoose, { Schema, Document } from "mongoose";

export interface IEmailLog extends Document {
  to: string;
  subject: string;
  template: string;
  body: string;
  status: "queued" | "sent" | "failed";
  sentAt?: Date;
  error?: string;
  attempts: number;
  metadata?: Record<string, any>;
  createdAt: Date;
  updatedAt: Date;
}

const EmailLogSchema = new Schema<IEmailLog>(
  {
    to: { type: String, required: true, index: true },
    subject: { type: String, required: true },
    template: { type: String, required: true },
    body: { type: String, required: true },
    status: {
      type: String,
      enum: ["queued", "sent", "failed"],
      default: "queued",
    },
    sentAt: { type: Date },
    error: { type: String },
    attempts: { type: Number, default: 0 },
    metadata: { type: Schema.Types.Mixed },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        ret.id = ret._id;
        delete (ret as any)._id;
        delete (ret as any).__v;
        return ret;
      },
    },
  }
);

EmailLogSchema.index({ status: 1 });
EmailLogSchema.index({ createdAt: -1 });

export const EmailLog = mongoose.model<IEmailLog>("EmailLog", EmailLogSchema);
