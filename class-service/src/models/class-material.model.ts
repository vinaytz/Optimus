import mongoose, { Schema, Document } from "mongoose";

export interface IClassMaterial extends Document {
  classId: mongoose.Types.ObjectId;
  organizationId: mongoose.Types.ObjectId;
  uploadedBy: mongoose.Types.ObjectId;
  title: string;
  description: string;
  type: "pdf" | "video" | "image" | "link" | "document" | "other";
  /** URL to the file (S3 / cloud storage) or external link */
  url: string;
  fileSize?: number;
  /** Optional: tie material to a specific session */
  sessionId?: mongoose.Types.ObjectId;
  sortOrder: number;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const classMaterialSchema = new Schema<IClassMaterial>(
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
    uploadedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    title: { type: String, required: true, trim: true, maxlength: 200 },
    description: { type: String, default: "", maxlength: 1000 },
    type: {
      type: String,
      enum: ["pdf", "video", "image", "link", "document", "other"],
      required: true,
    },
    url: { type: String, required: true },
    fileSize: { type: Number },
    sessionId: { type: Schema.Types.ObjectId, ref: "ClassSession" },
    sortOrder: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

classMaterialSchema.index({ classId: 1, sortOrder: 1 });

export default mongoose.model<IClassMaterial>(
  "ClassMaterial",
  classMaterialSchema
);
