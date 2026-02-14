import mongoose, { Document, Schema, Types } from "mongoose";

/* ------------------------------------------------------------------ */
/*  Interface                                                          */
/* ------------------------------------------------------------------ */

export type MemberRole = "owner" | "admin" | "teacher";

export interface IOrgMember extends Document {
  _id: Types.ObjectId;
  organizationId: Types.ObjectId;
  userId: Types.ObjectId;
  role: MemberRole;
  email: string;
  name: string;

  // Teacher-specific
  subjects?: string[];
  bio?: string;

  isActive: boolean;
  joinedAt: Date;
  invitedBy?: Types.ObjectId;

  createdAt: Date;
  updatedAt: Date;
}

/* ------------------------------------------------------------------ */
/*  Schema                                                             */
/* ------------------------------------------------------------------ */

const orgMemberSchema = new Schema<IOrgMember>(
  {
    organizationId: {
      type: Schema.Types.ObjectId,
      ref: "Organization",
      required: true,
      index: true,
    },
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    role: {
      type: String,
      enum: ["owner", "admin", "teacher"],
      required: true,
    },
    email: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },

    // Teacher profile
    subjects: [{ type: String, trim: true }],
    bio: {
      type: String,
      maxlength: 500,
    },

    isActive: { type: Boolean, default: true },
    joinedAt: { type: Date, default: Date.now },
    invitedBy: { type: Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true }
);

/* ------------------------------------------------------------------ */
/*  Compound index: one membership per user per org                    */
/* ------------------------------------------------------------------ */

orgMemberSchema.index({ organizationId: 1, userId: 1 }, { unique: true });
orgMemberSchema.index({ organizationId: 1, role: 1, isActive: 1 });

export default mongoose.model<IOrgMember>("OrgMember", orgMemberSchema);
