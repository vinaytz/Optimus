import mongoose, { Schema, Document } from "mongoose";

export interface IOrder extends Document {
  userId: mongoose.Types.ObjectId;
  organizationId: mongoose.Types.ObjectId;
  planId: mongoose.Types.ObjectId;
  /** Razorpay order ID */
  razorpayOrderId: string;
  amount: number;
  currency: string;
  status: "created" | "attempted" | "paid" | "failed" | "refunded";
  /** What the order is for */
  description: string;
  /** Additional metadata */
  metadata: {
    planName?: string;
    classIds?: string[];
    billingCycle?: string;
    durationDays?: number;
  };
  attempts: number;
  paidAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const orderSchema = new Schema<IOrder>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    organizationId: { type: Schema.Types.ObjectId, ref: "Organization", required: true, index: true },
    planId: { type: Schema.Types.ObjectId, ref: "SubscriptionPlan", required: true },
    razorpayOrderId: { type: String, unique: true, sparse: true },
    amount: { type: Number, required: true, min: 0 },
    currency: { type: String, default: "INR", enum: ["INR", "USD"] },
    status: {
      type: String,
      enum: ["created", "attempted", "paid", "failed", "refunded"],
      default: "created",
      index: true,
    },
    description: { type: String, default: "" },
    metadata: {
      planName: String,
      classIds: [String],
      billingCycle: String,
      durationDays: Number,
    },
    attempts: { type: Number, default: 0 },
    paidAt: Date,
  },
  { timestamps: true }
);

orderSchema.index({ userId: 1, status: 1 });
orderSchema.index({ razorpayOrderId: 1 });

export default mongoose.model<IOrder>("Order", orderSchema);
