import Enrollment, { IEnrollment } from "../models/enrollment.model";
import Class from "../models/class.model";
import { AppError } from "../utils/app-error";
import { incrementClassStat } from "./class.service";
import logger from "../config/logger";

/* ================================================================== */
/*  ENROLL STUDENT                                                     */
/* ================================================================== */

interface EnrollInput {
  classId: string;
  studentId: string;
  organizationId: string;
  planId?: string;
  paymentId?: string;
  expiresAt?: Date;
}

export const enrollStudent = async (
  input: EnrollInput
): Promise<IEnrollment> => {
  const cls = await Class.findById(input.classId);
  if (!cls || !cls.isActive) {
    throw new AppError("Class not found", 404);
  }

  // Check max students
  if (
    cls.settings.maxStudents > 0 &&
    cls.stats.enrolledCount >= cls.settings.maxStudents
  ) {
    throw new AppError("Class is full", 400);
  }

  // Check for existing enrollment
  const existing = await Enrollment.findOne({
    classId: input.classId,
    studentId: input.studentId,
  });

  if (existing) {
    if (existing.status === "active") {
      throw new AppError("Already enrolled in this class", 409);
    }
    // Re-enroll if expired/cancelled
    existing.status = "active";
    existing.enrolledAt = new Date();
    existing.planId = input.planId as any;
    existing.paymentId = input.paymentId;
    existing.expiresAt = input.expiresAt;
    existing.progress = { sessionsAttended: 0 };
    await existing.save();

    await incrementClassStat(input.classId, "enrolledCount", 1);
    logger.info(
      `Student re-enrolled: ${input.studentId} → class ${input.classId}`
    );
    return existing;
  }

  const enrollment = await Enrollment.create({
    ...input,
    status: "active",
    enrolledAt: new Date(),
  });

  await incrementClassStat(input.classId, "enrolledCount", 1);
  logger.info(
    `Student enrolled: ${input.studentId} → class ${input.classId}`
  );
  return enrollment;
};

/* ================================================================== */
/*  UNENROLL / CANCEL                                                  */
/* ================================================================== */

export const cancelEnrollment = async (
  classId: string,
  studentId: string
): Promise<void> => {
  const enrollment = await Enrollment.findOne({
    classId,
    studentId,
    status: "active",
  });
  if (!enrollment) {
    throw new AppError("Active enrollment not found", 404);
  }

  enrollment.status = "cancelled";
  await enrollment.save();

  await incrementClassStat(classId, "enrolledCount", -1);
  logger.info(`Enrollment cancelled: ${studentId} from class ${classId}`);
};

/* ================================================================== */
/*  CHECK ENROLLMENT                                                   */
/* ================================================================== */

export const isEnrolled = async (
  classId: string,
  studentId: string
): Promise<boolean> => {
  const enrollment = await Enrollment.findOne({
    classId,
    studentId,
    status: "active",
  });
  return !!enrollment;
};

/* ================================================================== */
/*  LIST ENROLLED STUDENTS FOR A CLASS                                 */
/* ================================================================== */

export const listEnrolledStudents = async (
  classId: string,
  page: number = 1,
  limit: number = 20
) => {
  const skip = (page - 1) * limit;

  const [enrollments, total] = await Promise.all([
    Enrollment.find({ classId, status: "active" })
      .sort({ enrolledAt: -1 })
      .skip(skip)
      .limit(limit)
      .select("studentId enrolledAt progress")
      .lean(),
    Enrollment.countDocuments({ classId, status: "active" }),
  ]);

  return {
    enrollments,
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  };
};

/* ================================================================== */
/*  STUDENT'S ENROLLED CLASSES                                         */
/* ================================================================== */

export const getStudentEnrollments = async (
  studentId: string,
  status: string = "active"
) => {
  return Enrollment.find({ studentId, status })
    .populate("classId", "title slug subject thumbnail teacherName schedule stats organizationId")
    .sort({ enrolledAt: -1 })
    .lean();
};

/* ================================================================== */
/*  INCREMENT ATTENDANCE (called when student joins a session)          */
/* ================================================================== */

export const recordAttendance = async (
  classId: string,
  studentId: string
): Promise<void> => {
  await Enrollment.findOneAndUpdate(
    { classId, studentId, status: "active" },
    {
      $inc: { "progress.sessionsAttended": 1 },
      $set: { "progress.lastAttendedAt": new Date() },
    }
  );
};
