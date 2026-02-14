import mongoose, { Document, Schema, Types } from "mongoose";

/* ------------------------------------------------------------------ */
/*  Interfaces                                                         */
/* ------------------------------------------------------------------ */

export interface IOrgMembership {
  organizationId: Types.ObjectId;
  role: "owner" | "admin" | "teacher";
  joinedAt: Date;
  isActive: boolean;
}

export interface IUser extends Document {
  _id: Types.ObjectId;
  name: string;
  email: string;
  password: string;
  phone?: string;
  avatar?: string;
  role: "org_owner" | "teacher" | "student";
  isVerified: boolean;
  isActive: boolean;

  // Organization memberships (for org_owner & teacher)
  organizations: IOrgMembership[];

  // Teacher-specific: invited by org, must change temp password
  isInvited: boolean;
  mustChangePassword: boolean;
  invitedBy?: Types.ObjectId;

  // Student-specific: subscribed org IDs (managed by payment service)
  subscribedOrganizations: Types.ObjectId[];

  // Security
  passwordChangedAt?: Date;
  loginAttempts: number;
  lockUntil?: Date;

  createdAt: Date;
  updatedAt: Date;
}

/* ------------------------------------------------------------------ */
/*  Sub-schemas                                                        */
/* ------------------------------------------------------------------ */

const orgMembershipSchema = new Schema<IOrgMembership>(
  {
    organizationId: {
      type: Schema.Types.ObjectId,
      ref: "Organization",
      required: true,
    },
    role: {
      type: String,
      enum: ["owner", "admin", "teacher"],
      required: true,
    },
    joinedAt: {
      type: Date,
      default: Date.now,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { _id: false }
);

/* ------------------------------------------------------------------ */
/*  User Schema                                                        */
/* ------------------------------------------------------------------ */

const userSchema = new Schema<IUser>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 100,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    password: {
      type: String,
      required: true,
      minlength: 6,
    },
    phone: {
      type: String,
      trim: true,
    },
    avatar: {
      type: String,
    },
    role: {
      type: String,
      enum: ["org_owner", "teacher", "student"],
      required: true,
    },
    isVerified: {
      type: Boolean,
      default: false,
    },
    isActive: {
      type: Boolean,
      default: true,
    },

    // ─── Organization memberships ───────────────────
    organizations: {
      type: [orgMembershipSchema],
      default: [],
    },

    // ─── Teacher invite fields ──────────────────────
    isInvited: {
      type: Boolean,
      default: false,
    },
    mustChangePassword: {
      type: Boolean,
      default: false,
    },
    invitedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
    },

    // ─── Student subscriptions ──────────────────────
    subscribedOrganizations: [
      {
        type: Schema.Types.ObjectId,
        ref: "Organization",
      },
    ],

    // ─── Security ───────────────────────────────────
    passwordChangedAt: Date,
    loginAttempts: {
      type: Number,
      default: 0,
    },
    lockUntil: Date,
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete (ret as any).password;
        delete (ret as any).__v;
        return ret;
      },
    },
  }
);

/* ------------------------------------------------------------------ */
/*  Indexes                                                            */
/* ------------------------------------------------------------------ */

userSchema.index({ role: 1 });
userSchema.index({ "organizations.organizationId": 1 });
userSchema.index({ subscribedOrganizations: 1 });
userSchema.index({ isActive: 1, role: 1 });

/* ------------------------------------------------------------------ */
/*  Instance methods                                                   */
/* ------------------------------------------------------------------ */

userSchema.methods.isLocked = function (): boolean {
  return !!(this.lockUntil && this.lockUntil > new Date());
};

export default mongoose.model<IUser>("User", userSchema);
