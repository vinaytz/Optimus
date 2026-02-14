import mongoose, { Schema, Document } from "mongoose";

export interface IEnrollment extends Document {
  classId: mongoose.Types.ObjectId;
  organizationId: mongoose.Types.ObjectId;
  studentId: mongoose.Types.ObjectId;
  /** The plan that granted this enrollment (for tracking) */
  planId?: mongoose.Types.ObjectId;
  /** Payment reference (from payment service) */
  paymentId?: string;
  status: "active" | "expired" | "cancelled" | "suspended";
  enrolledAt: Date;
  expiresAt?: Date;
  /** Progress tracking */
  progress: {
    sessionsAttended: number;
    lastAttendedAt?: Date;
  };
  createdAt: Date;
  updatedAt: Date;
}

const enrollmentSchema = new Schema<IEnrollment>(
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
    },
    studentId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    planId: { type: Schema.Types.ObjectId, ref: "SubscriptionPlan" },
    paymentId: { type: String },
    status: {
      type: String,
      enum: ["active", "expired", "cancelled", "suspended"],
      default: "active",
      index: true,
    },
    enrolledAt: { type: Date, default: Date.now },
    expiresAt: { type: Date },
    progress: {
      sessionsAttended: { type: Number, default: 0 },
      lastAttendedAt: { type: Date },
    },
  },
  { timestamps: true }
);

/** One student can only be enrolled once per class */
enrollmentSchema.index({ classId: 1, studentId: 1 }, { unique: true });
enrollmentSchema.index({ studentId: 1, status: 1 });

export default mongoose.model<IEnrollment>("Enrollment", enrollmentSchema);
