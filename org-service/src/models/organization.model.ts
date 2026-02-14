import mongoose, { Document, Schema, Types } from "mongoose";
import slugify from "slugify";

/* ------------------------------------------------------------------ */
/*  Interface                                                          */
/* ------------------------------------------------------------------ */

export interface IOrganization extends Document {
  _id: Types.ObjectId;
  name: string;
  slug: string;
  description: string;
  logo?: string;
  banner?: string;
  category: string;
  tags: string[];
  website?: string;
  contactEmail: string;
  contactPhone?: string;
  address?: {
    street?: string;
    city?: string;
    state?: string;
    country?: string;
    zip?: string;
  };

  // Owner
  ownerId: Types.ObjectId;

  // Stats (denormalized for fast listing)
  teacherCount: number;
  studentCount: number;
  classCount: number;
  rating: number;
  reviewCount: number;

  // Settings
  isPublic: boolean;
  isVerified: boolean;
  isActive: boolean;

  // Social
  socialLinks?: {
    youtube?: string;
    twitter?: string;
    linkedin?: string;
    instagram?: string;
  };

  createdAt: Date;
  updatedAt: Date;
}

/* ------------------------------------------------------------------ */
/*  Schema                                                             */
/* ------------------------------------------------------------------ */

const organizationSchema = new Schema<IOrganization>(
  {
    name: {
      type: String,
      required: [true, "Organization name is required"],
      trim: true,
      minlength: [2, "Name must be at least 2 characters"],
      maxlength: [150, "Name cannot exceed 150 characters"],
    },
    slug: {
      type: String,
      unique: true,
      lowercase: true,
      index: true,
    },
    description: {
      type: String,
      required: [true, "Description is required"],
      minlength: [20, "Description must be at least 20 characters"],
      maxlength: [2000, "Description cannot exceed 2000 characters"],
    },
    logo: String,
    banner: String,
    category: {
      type: String,
      required: [true, "Category is required"],
      enum: [
        "engineering",
        "medical",
        "business",
        "arts",
        "science",
        "technology",
        "language",
        "competitive_exams",
        "school",
        "other",
      ],
      index: true,
    },
    tags: {
      type: [String],
      default: [],
      validate: {
        validator: (v: string[]) => v.length <= 10,
        message: "Maximum 10 tags allowed",
      },
    },
    website: String,
    contactEmail: {
      type: String,
      required: [true, "Contact email is required"],
      lowercase: true,
      trim: true,
    },
    contactPhone: String,
    address: {
      street: String,
      city: String,
      state: String,
      country: String,
      zip: String,
    },

    // ─── Owner ──────────────────────────────────────
    ownerId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    // ─── Stats ──────────────────────────────────────
    teacherCount: { type: Number, default: 0 },
    studentCount: { type: Number, default: 0 },
    classCount: { type: Number, default: 0 },
    rating: { type: Number, default: 0, min: 0, max: 5 },
    reviewCount: { type: Number, default: 0 },

    // ─── Settings ───────────────────────────────────
    isPublic: { type: Boolean, default: true },
    isVerified: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true },

    // ─── Social ─────────────────────────────────────
    socialLinks: {
      youtube: String,
      twitter: String,
      linkedin: String,
      instagram: String,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

/* ------------------------------------------------------------------ */
/*  Indexes                                                            */
/* ------------------------------------------------------------------ */

organizationSchema.index({ name: "text", description: "text", tags: "text" });
organizationSchema.index({ isActive: 1, isPublic: 1, category: 1 });
organizationSchema.index({ rating: -1 });

/* ------------------------------------------------------------------ */
/*  Pre-save: generate slug                                            */
/* ------------------------------------------------------------------ */

organizationSchema.pre("save", async function (next) {
  if (this.isModified("name")) {
    let baseSlug = slugify(this.name, { lower: true, strict: true });
    let slug = baseSlug;
    let counter = 1;

    // Ensure uniqueness
    const Model = this.constructor as mongoose.Model<IOrganization>;
    while (await Model.findOne({ slug, _id: { $ne: this._id } })) {
      slug = `${baseSlug}-${counter}`;
      counter++;
    }

    this.slug = slug;
  }
  next();
});

export default mongoose.model<IOrganization>("Organization", organizationSchema);
