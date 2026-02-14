import mongoose, { Document, Schema, Types } from "mongoose";

/* ------------------------------------------------------------------ */
/*  Interface                                                          */
/* ------------------------------------------------------------------ */

export type BillingCycle = "monthly" | "quarterly" | "yearly" | "one_time";

export interface ISubscriptionPlan extends Document {
  _id: Types.ObjectId;
  organizationId: Types.ObjectId;
  name: string;
  description: string;
  price: number;           // in smallest currency unit (paise for INR)
  currency: string;        // "INR", "USD"
  billingCycle: BillingCycle;
  durationDays: number;    // how many days the plan lasts (e.g., 30, 90, 365)

  features: string[];      // e.g., ["All live classes", "Recorded lectures", "Chat support"]
  maxStudents?: number;    // optional capacity limit

  isActive: boolean;
  isFeatured: boolean;
  sortOrder: number;

  // Razorpay plan ID (if recurring)
  razorpayPlanId?: string;

  createdAt: Date;
  updatedAt: Date;
}

/* ------------------------------------------------------------------ */
/*  Schema                                                             */
/* ------------------------------------------------------------------ */

const subscriptionPlanSchema = new Schema<ISubscriptionPlan>(
  {
    organizationId: {
      type: Schema.Types.ObjectId,
      ref: "Organization",
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: [true, "Plan name is required"],
      trim: true,
      minlength: 2,
      maxlength: 100,
    },
    description: {
      type: String,
      required: [true, "Plan description is required"],
      maxlength: 500,
    },
    price: {
      type: Number,
      required: [true, "Price is required"],
      min: [0, "Price cannot be negative"],
    },
    currency: {
      type: String,
      default: "INR",
      enum: ["INR", "USD"],
      uppercase: true,
    },
    billingCycle: {
      type: String,
      required: true,
      enum: ["monthly", "quarterly", "yearly", "one_time"],
    },
    durationDays: {
      type: Number,
      required: true,
      min: 1,
    },
    features: {
      type: [String],
      default: [],
    },
    maxStudents: {
      type: Number,
      min: 1,
    },

    isActive: { type: Boolean, default: true },
    isFeatured: { type: Boolean, default: false },
    sortOrder: { type: Number, default: 0 },

    razorpayPlanId: String,
  },
  { timestamps: true }
);

/* ------------------------------------------------------------------ */
/*  Indexes                                                            */
/* ------------------------------------------------------------------ */

subscriptionPlanSchema.index({ organizationId: 1, isActive: 1, sortOrder: 1 });

export default mongoose.model<ISubscriptionPlan>(
  "SubscriptionPlan",
  subscriptionPlanSchema
);
