import mongoose, { Schema, Document } from "mongoose";

export interface IClass extends Document {
  organizationId: mongoose.Types.ObjectId;
  title: string;
  slug: string;
  description: string;
  subject: string;
  tags: string[];
  thumbnail: string;
  teacherId: mongoose.Types.ObjectId;
  teacherName: string;
  /** Which subscription plans grant access */
  allowedPlanIds: mongoose.Types.ObjectId[];
  /** Class-level settings */
  settings: {
    maxStudents: number;
    isRecordingEnabled: boolean;
    isWhiteboardEnabled: boolean;
    isChatEnabled: boolean;
    isScreenShareEnabled: boolean;
    /** "scheduled" = recurring schedule, "on_demand" = teacher starts anytime */
    mode: "scheduled" | "on_demand";
  };
  schedule: {
    /** Recurring days: 0=Sun … 6=Sat */
    days: number[];
    /** HH:mm in 24h format */
    startTime: string;
    /** HH:mm */
    endTime: string;
    timezone: string;
    /** Optional hard start/end dates for the class */
    startsFrom?: Date;
    endsOn?: Date;
  };
  stats: {
    enrolledCount: number;
    sessionsCompleted: number;
    totalDurationMinutes: number;
    avgRating: number;
    reviewCount: number;
  };
  isActive: boolean;
  isPublic: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const classSchema = new Schema<IClass>(
  {
    organizationId: {
      type: Schema.Types.ObjectId,
      ref: "Organization",
      required: true,
      index: true,
    },
    title: { type: String, required: true, trim: true, maxlength: 200 },
    slug: { type: String, unique: true, index: true },
    description: { type: String, required: true, trim: true, maxlength: 5000 },
    subject: { type: String, required: true, trim: true },
    tags: [{ type: String, trim: true }],
    thumbnail: { type: String, default: "" },
    teacherId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    teacherName: { type: String, required: true },
    allowedPlanIds: [{ type: Schema.Types.ObjectId, ref: "SubscriptionPlan" }],
    settings: {
      maxStudents: { type: Number, default: 100 },
      isRecordingEnabled: { type: Boolean, default: false },
      isWhiteboardEnabled: { type: Boolean, default: true },
      isChatEnabled: { type: Boolean, default: true },
      isScreenShareEnabled: { type: Boolean, default: true },
      mode: {
        type: String,
        enum: ["scheduled", "on_demand"],
        default: "scheduled",
      },
    },
    schedule: {
      days: [{ type: Number, min: 0, max: 6 }],
      startTime: { type: String },
      endTime: { type: String },
      timezone: { type: String, default: "Asia/Kolkata" },
      startsFrom: { type: Date },
      endsOn: { type: Date },
    },
    stats: {
      enrolledCount: { type: Number, default: 0 },
      sessionsCompleted: { type: Number, default: 0 },
      totalDurationMinutes: { type: Number, default: 0 },
      avgRating: { type: Number, default: 0 },
      reviewCount: { type: Number, default: 0 },
    },
    isActive: { type: Boolean, default: true },
    isPublic: { type: Boolean, default: true },
  },
  { timestamps: true }
);

/* Full-text search */
classSchema.index({ title: "text", description: "text", subject: "text", tags: "text" });
/* Browse/filter */
classSchema.index({ organizationId: 1, isActive: 1, isPublic: 1 });

/* Auto-generate slug from title */
classSchema.pre("save", function (next) {
  if (this.isModified("title") || !this.slug) {
    const base = this.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "");
    this.slug = `${base}-${Date.now().toString(36)}`;
  }
  next();
});

export default mongoose.model<IClass>("Class", classSchema);
