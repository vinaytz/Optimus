import mongoose, { Schema, Document } from "mongoose";

export interface ISubscription extends Document {
  userId: mongoose.Types.ObjectId;
  organizationId: mongoose.Types.ObjectId;
  planId: mongoose.Types.ObjectId;
  paymentId?: mongoose.Types.ObjectId;
  status: "active" | "expired" | "cancelled" | "pending";
  startDate: Date;
  endDate: Date;
  billingCycle: string;
  autoRenew: boolean;
  /** Razorpay subscription ID (if recurring) */
  razorpaySubscriptionId?: string;
  renewalCount: number;
  lastRenewedAt?: Date;
  cancelledAt?: Date;
  cancelReason?: string;
  createdAt: Date;
  updatedAt: Date;
}

const subscriptionSchema = new Schema<ISubscription>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    organizationId: { type: Schema.Types.ObjectId, ref: "Organization", required: true },
    planId: { type: Schema.Types.ObjectId, ref: "SubscriptionPlan", required: true },
    paymentId: { type: Schema.Types.ObjectId, ref: "Payment" },
    status: {
      type: String,
      enum: ["active", "expired", "cancelled", "pending"],
      default: "pending",
      index: true,
    },
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true, index: true },
    billingCycle: { type: String, default: "monthly" },
    autoRenew: { type: Boolean, default: false },
    razorpaySubscriptionId: { type: String, sparse: true },
    renewalCount: { type: Number, default: 0 },
    lastRenewedAt: Date,
    cancelledAt: Date,
    cancelReason: String,
  },
  { timestamps: true }
);

subscriptionSchema.index({ userId: 1, organizationId: 1, status: 1 });
subscriptionSchema.index({ endDate: 1, status: 1 }); // for expiry cron

export default mongoose.model<ISubscription>("Subscription", subscriptionSchema);
