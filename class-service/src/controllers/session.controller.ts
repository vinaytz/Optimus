import { Request, Response } from "express";
import * as sessionService from "../services/session.service";
import * as enrollmentService from "../services/enrollment.service";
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

/* ================================================================== */
/*  SESSION CONTROLLERS                                                */
/* ================================================================== */

export const scheduleSession = async (req: Request, res: Response) => {
  try {
    const session = await sessionService.scheduleSession({
      classId: req.params.classId,
      organizationId: req.body.organizationId,
      teacherId: req.user!.userId,
      title: req.body.title,
      scheduledAt: new Date(req.body.scheduledAt),
      durationMinutes: req.body.durationMinutes,
      notes: req.body.notes,
    });
    res.status(201).json({
      success: true,
      message: "Session scheduled",
      data: { session },
    });
  } catch (err) {
    handleError(res, err);
  }
};

export const startSession = async (req: Request, res: Response) => {
  try {
    const session = await sessionService.startSession(
      req.params.sessionId,
      req.user!.userId
    );
    res.json({
      success: true,
      message: "Session is now live",
      data: { session },
    });
  } catch (err) {
    handleError(res, err);
  }
};

export const endSession = async (req: Request, res: Response) => {
  try {
    const session = await sessionService.endSession(
      req.params.sessionId,
      req.user!.userId
    );
    res.json({
      success: true,
      message: "Session ended",
      data: { session },
    });
  } catch (err) {
    handleError(res, err);
  }
};

export const cancelSession = async (req: Request, res: Response) => {
  try {
    await sessionService.cancelSession(
      req.params.sessionId,
      req.user!.userId
    );
    res.json({ success: true, message: "Session cancelled" });
  } catch (err) {
    handleError(res, err);
  }
};

export const listSessions = async (req: Request, res: Response) => {
  try {
    const result = await sessionService.listSessions({
      classId: req.params.classId,
      status: req.query.status as string | undefined,
      from: req.query.from ? new Date(req.query.from as string) : undefined,
      to: req.query.to ? new Date(req.query.to as string) : undefined,
      page: Number(req.query.page) || 1,
      limit: Number(req.query.limit) || 20,
    });
    res.json({ success: true, data: result });
  } catch (err) {
    handleError(res, err);
  }
};

export const getSessionById = async (req: Request, res: Response) => {
  try {
    const session = await sessionService.getSessionById(req.params.sessionId);
    res.json({ success: true, data: { session } });
  } catch (err) {
    handleError(res, err);
  }
};

export const joinSession = async (req: Request, res: Response) => {
  try {
    // Verify enrollment for students
    if (req.user!.role === "student") {
      const session = await sessionService.getSessionById(req.params.sessionId);
      const enrolled = await enrollmentService.isEnrolled(
        session.classId.toString(),
        req.user!.userId
      );
      if (!enrolled) {
        res.status(403).json({
          success: false,
          message: "You must be enrolled in this class to join",
        });
        return;
      }
      // Track attendance
      await enrollmentService.recordAttendance(
        session.classId.toString(),
        req.user!.userId
      );
    }

    const session = await sessionService.joinSession(
      req.params.sessionId,
      req.user!.userId
    );
    res.json({
      success: true,
      message: "Joined session",
      data: {
        session: {
          _id: session._id,
          title: session.title,
          rooms: session.rooms,
          status: session.status,
        },
      },
    });
  } catch (err) {
    handleError(res, err);
  }
};

export const leaveSession = async (req: Request, res: Response) => {
  try {
    await sessionService.leaveSession(
      req.params.sessionId,
      req.user!.userId
    );
    res.json({ success: true, message: "Left session" });
  } catch (err) {
    handleError(res, err);
  }
};

export const getLiveSession = async (req: Request, res: Response) => {
  try {
    const session = await sessionService.getLiveSession(req.params.classId);
    res.json({
      success: true,
      data: { session: session || null, isLive: !!session },
    });
  } catch (err) {
    handleError(res, err);
  }
};
