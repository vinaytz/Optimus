import mongoose, { Schema, Document } from "mongoose";

export interface IPayment extends Document {
  orderId: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  organizationId: mongoose.Types.ObjectId;
  /** Razorpay identifiers */
  razorpayPaymentId: string;
  razorpayOrderId: string;
  razorpaySignature: string;
  amount: number;
  currency: string;
  method: string;
  status: "captured" | "failed" | "refunded" | "partially_refunded";
  refundedAmount: number;
  /** Razorpay fee + tax */
  fee: number;
  tax: number;
  email: string;
  contact: string;
  /** Raw Razorpay payload for audit */
  rawPayload?: Record<string, any>;
  createdAt: Date;
  updatedAt: Date;
}

const paymentSchema = new Schema<IPayment>(
  {
    orderId: { type: Schema.Types.ObjectId, ref: "Order", required: true, index: true },
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    organizationId: { type: Schema.Types.ObjectId, ref: "Organization", required: true },
    razorpayPaymentId: { type: String, unique: true, required: true },
    razorpayOrderId: { type: String, required: true },
    razorpaySignature: { type: String, required: true },
    amount: { type: Number, required: true },
    currency: { type: String, default: "INR" },
    method: { type: String, default: "" },
    status: {
      type: String,
      enum: ["captured", "failed", "refunded", "partially_refunded"],
      default: "captured",
      index: true,
    },
    refundedAmount: { type: Number, default: 0 },
    fee: { type: Number, default: 0 },
    tax: { type: Number, default: 0 },
    email: { type: String, default: "" },
    contact: { type: String, default: "" },
    rawPayload: { type: Schema.Types.Mixed },
  },
  { timestamps: true }
);

paymentSchema.index({ razorpayPaymentId: 1 });
paymentSchema.index({ userId: 1, createdAt: -1 });

export default mongoose.model<IPayment>("Payment", paymentSchema);
