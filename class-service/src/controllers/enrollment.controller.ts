import { Request, Response } from "express";
import * as enrollmentService from "../services/enrollment.service";
import * as classService from "../services/class.service";
import { AppError } from "../utils/app-error";

const handleError = (res: Response, error: unknown) => {
  if (error instanceof AppError) {
    return res
      .status(error.statusCode)
      .json({ success: false, message: error.message });
  }
  console.error(error);
  return res.status(500).json({ success: false, message: "Internal server error" });
};

/* ------------------------------------------------------------------ */

export const enrollStudent = async (req: Request, res: Response) => {
  try {
    const cls = await classService.getClassById(req.params.classId);
    const enrollment = await enrollmentService.enrollStudent({
      classId: req.params.classId,
      studentId: req.user!.userId,
      organizationId: cls.organizationId.toString(),
      planId: req.body.planId,
      paymentId: req.body.paymentId,
      expiresAt: req.body.expiresAt
        ? new Date(req.body.expiresAt)
        : undefined,
    });
    res.status(201).json({
      success: true,
      message: "Enrolled successfully",
      data: { enrollment },
    });
  } catch (err) {
    handleError(res, err);
  }
};

export const cancelEnrollment = async (req: Request, res: Response) => {
  try {
    await enrollmentService.cancelEnrollment(
      req.params.classId,
      req.user!.userId
    );
    res.json({ success: true, message: "Enrollment cancelled" });
  } catch (err) {
    handleError(res, err);
  }
};

export const checkEnrollment = async (req: Request, res: Response) => {
  try {
    const enrolled = await enrollmentService.isEnrolled(
      req.params.classId,
      req.user!.userId
    );
    res.json({ success: true, data: { enrolled } });
  } catch (err) {
    handleError(res, err);
  }
};

export const listEnrolledStudents = async (req: Request, res: Response) => {
  try {
    const result = await enrollmentService.listEnrolledStudents(
      req.params.classId,
      Number(req.query.page) || 1,
      Number(req.query.limit) || 20
    );
    res.json({ success: true, data: result });
  } catch (err) {
    handleError(res, err);
  }
};

export const getMyEnrollments = async (req: Request, res: Response) => {
  try {
    const enrollments = await enrollmentService.getStudentEnrollments(
      req.user!.userId,
      (req.query.status as string) || "active"
    );
    res.json({ success: true, data: { enrollments } });
  } catch (err) {
    handleError(res, err);
  }
};
