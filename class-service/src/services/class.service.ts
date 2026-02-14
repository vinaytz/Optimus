import Class, { IClass } from "../models/class.model";
import Enrollment from "../models/enrollment.model";
import ClassMaterial from "../models/class-material.model";
import ClassSession from "../models/class-session.model";
import { AppError } from "../utils/app-error";
import logger from "../config/logger";

/* ================================================================== */
/*  CREATE CLASS                                                       */
/* ================================================================== */

interface CreateClassInput {
  organizationId: string;
  title: string;
  description: string;
  subject: string;
  tags?: string[];
  thumbnail?: string;
  teacherId: string;
  teacherName: string;
  allowedPlanIds?: string[];
  settings?: Partial<IClass["settings"]>;
  schedule?: Partial<IClass["schedule"]>;
  isPublic?: boolean;
}

export const createClass = async (input: CreateClassInput): Promise<IClass> => {
  const { organizationId, ...data } = input;

  const existing = await Class.findOne({
    organizationId,
    title: { $regex: new RegExp(`^${data.title}$`, "i") },
    isActive: true,
  });
  if (existing) {
    throw new AppError(
      "A class with this title already exists in this organization",
      409
    );
  }

  const cls = await Class.create({ organizationId, ...data });
  logger.info(`Class created: "${cls.title}" (${cls._id}) in org ${organizationId}`);
  return cls;
};

/* ================================================================== */
/*  GET CLASS BY ID / SLUG                                             */
/* ================================================================== */

export const getClassById = async (classId: string): Promise<IClass> => {
  const cls = await Class.findById(classId);
  if (!cls || !cls.isActive) {
    throw new AppError("Class not found", 404);
  }
  return cls;
};

export const getClassBySlug = async (slug: string): Promise<IClass> => {
  const cls = await Class.findOne({ slug, isActive: true });
  if (!cls) {
    throw new AppError("Class not found", 404);
  }
  return cls;
};

/* ================================================================== */
/*  UPDATE CLASS                                                       */
/* ================================================================== */

interface UpdateClassInput {
  title?: string;
  description?: string;
  subject?: string;
  tags?: string[];
  thumbnail?: string;
  allowedPlanIds?: string[];
  settings?: Partial<IClass["settings"]>;
  schedule?: Partial<IClass["schedule"]>;
  isPublic?: boolean;
}

export const updateClass = async (
  classId: string,
  userId: string,
  updates: UpdateClassInput
): Promise<IClass> => {
  const cls = await Class.findById(classId);
  if (!cls || !cls.isActive) {
    throw new AppError("Class not found", 404);
  }
  if (cls.teacherId.toString() !== userId) {
    throw new AppError("Only the assigned teacher can update this class", 403);
  }

  // Merge nested objects
  if (updates.settings) {
    const current = (cls.settings as any).toObject ? (cls.settings as any).toObject() : cls.settings;
    cls.settings = { ...current, ...updates.settings } as IClass["settings"];
    delete (updates as any).settings;
  }
  if (updates.schedule) {
    const current = (cls.schedule as any).toObject ? (cls.schedule as any).toObject() : cls.schedule;
    cls.schedule = { ...current, ...updates.schedule } as IClass["schedule"];
    delete (updates as any).schedule;
  }

  Object.assign(cls, updates);
  await cls.save();
  logger.info(`Class updated: ${classId}`);
  return cls;
};

/* ================================================================== */
/*  DEACTIVATE CLASS                                                   */
/* ================================================================== */

export const deactivateClass = async (
  classId: string,
  userId: string,
  userRole: string
): Promise<void> => {
  const cls = await Class.findById(classId);
  if (!cls) {
    throw new AppError("Class not found", 404);
  }

  // Teacher who owns the class OR the org owner can deactivate
  const isTeacher = cls.teacherId.toString() === userId;
  const isOwner = userRole === "org_owner";
  if (!isTeacher && !isOwner) {
    throw new AppError("Not authorized to deactivate this class", 403);
  }

  cls.isActive = false;
  await cls.save();

  // Cancel all upcoming sessions
  await ClassSession.updateMany(
    { classId, status: "scheduled" },
    { status: "cancelled" }
  );

  logger.info(`Class deactivated: ${classId}`);
};

/* ================================================================== */
/*  LIST CLASSES (public browse & org-scoped)                          */
/* ================================================================== */

interface ListClassesQuery {
  organizationId?: string;
  teacherId?: string;
  subject?: string;
  search?: string;
  page?: number;
  limit?: number;
  sortBy?: "createdAt" | "enrolledCount" | "avgRating" | "title";
  sortOrder?: "asc" | "desc";
}

export const listClasses = async (query: ListClassesQuery) => {
  const {
    organizationId,
    teacherId,
    subject,
    search,
    page = 1,
    limit = 12,
    sortBy = "createdAt",
    sortOrder = "desc",
  } = query;

  const filter: Record<string, any> = { isActive: true, isPublic: true };

  if (organizationId) filter.organizationId = organizationId;
  if (teacherId) filter.teacherId = teacherId;
  if (subject) filter.subject = { $regex: new RegExp(subject, "i") };
  if (search) filter.$text = { $search: search };

  const sortField =
    sortBy === "enrolledCount"
      ? "stats.enrolledCount"
      : sortBy === "avgRating"
        ? "stats.avgRating"
        : sortBy;
  const sort: Record<string, 1 | -1> = {
    [sortField]: sortOrder === "asc" ? 1 : -1,
  };

  const skip = (page - 1) * limit;

  const [classes, total] = await Promise.all([
    Class.find(filter)
      .sort(sort)
      .skip(skip)
      .limit(limit)
      .select(
        "title slug description subject thumbnail teacherName tags stats organizationId schedule createdAt"
      )
      .lean(),
    Class.countDocuments(filter),
  ]);

  return {
    classes,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
      hasNext: skip + classes.length < total,
    },
  };
};

/* ================================================================== */
/*  TEACHER'S OWN CLASSES                                              */
/* ================================================================== */

export const getTeacherClasses = async (teacherId: string, orgId?: string) => {
  const filter: Record<string, any> = { teacherId, isActive: true };
  if (orgId) filter.organizationId = orgId;
  return Class.find(filter).sort({ createdAt: -1 }).lean();
};

/* ================================================================== */
/*  STAT HELPERS                                                       */
/* ================================================================== */

export const incrementClassStat = async (
  classId: string,
  field: keyof IClass["stats"],
  value: number = 1
): Promise<void> => {
  await Class.findByIdAndUpdate(classId, {
    $inc: { [`stats.${field}`]: value },
  });
};

/* ================================================================== */
/*  MATERIALS                                                          */
/* ================================================================== */

interface AddMaterialInput {
  classId: string;
  organizationId: string;
  uploadedBy: string;
  title: string;
  description?: string;
  type: string;
  url: string;
  fileSize?: number;
  sessionId?: string;
  sortOrder?: number;
}

export const addMaterial = async (input: AddMaterialInput) => {
  return ClassMaterial.create(input);
};

export const listMaterials = async (classId: string, sessionId?: string) => {
  const filter: Record<string, any> = { classId, isActive: true };
  if (sessionId) filter.sessionId = sessionId;
  return ClassMaterial.find(filter).sort({ sortOrder: 1 }).lean();
};

export const removeMaterial = async (
  materialId: string,
  userId: string
): Promise<void> => {
  const mat = await ClassMaterial.findById(materialId);
  if (!mat) throw new AppError("Material not found", 404);
  if (mat.uploadedBy.toString() !== userId) {
    throw new AppError("Not authorized to remove this material", 403);
  }
  mat.isActive = false;
  await mat.save();
};
