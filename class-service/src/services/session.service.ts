import crypto from "crypto";
import ClassSession, { IClassSession } from "../models/class-session.model";
import Class from "../models/class.model";
import redis from "../config/redis";
import { AppError } from "../utils/app-error";
import { incrementClassStat } from "./class.service";
import logger from "../config/logger";

/**
 * Generate a unique room ID for real-time services.
 */
const generateRoomId = (prefix: string, sessionId: string): string =>
  `${prefix}_${sessionId}_${Date.now().toString(36)}`;

/* ================================================================== */
/*  SCHEDULE SESSION                                                   */
/* ================================================================== */

interface ScheduleSessionInput {
  classId: string;
  organizationId: string;
  teacherId: string;
  title: string;
  scheduledAt: Date;
  durationMinutes: number;
  notes?: string;
}

export const scheduleSession = async (
  input: ScheduleSessionInput
): Promise<IClassSession> => {
  const cls = await Class.findById(input.classId);
  if (!cls || !cls.isActive) {
    throw new AppError("Class not found", 404);
  }
  if (cls.teacherId.toString() !== input.teacherId) {
    throw new AppError("Only the assigned teacher can schedule sessions", 403);
  }

  // Check for overlapping sessions
  const overlap = await ClassSession.findOne({
    classId: input.classId,
    status: { $in: ["scheduled", "live"] },
    scheduledAt: {
      $lt: new Date(
        new Date(input.scheduledAt).getTime() +
          input.durationMinutes * 60 * 1000
      ),
    },
    $expr: {
      $gt: [
        {
          $add: [
            "$scheduledAt",
            { $multiply: ["$durationMinutes", 60, 1000] },
          ],
        },
        new Date(input.scheduledAt),
      ],
    },
  });

  if (overlap) {
    throw new AppError(
      "There is already a session scheduled during this time slot",
      409
    );
  }

  const session = await ClassSession.create({
    ...input,
    status: "scheduled",
  });

  logger.info(
    `Session scheduled: "${session.title}" at ${session.scheduledAt} for class ${input.classId}`
  );
  return session;
};

/* ================================================================== */
/*  START SESSION (go live)                                            */
/* ================================================================== */

export const startSession = async (
  sessionId: string,
  teacherId: string
): Promise<IClassSession> => {
  const session = await ClassSession.findById(sessionId);
  if (!session) {
    throw new AppError("Session not found", 404);
  }
  if (session.teacherId.toString() !== teacherId) {
    throw new AppError("Only the assigned teacher can start a session", 403);
  }
  if (session.status === "live") {
    throw new AppError("Session is already live", 400);
  }
  if (session.status === "completed" || session.status === "cancelled") {
    throw new AppError(`Cannot start a ${session.status} session`, 400);
  }

  // Generate room IDs for real-time services
  const sid = session._id.toString();
  session.rooms = {
    videoRoomId: generateRoomId("video", sid),
    whiteboardRoomId: generateRoomId("wb", sid),
    chatRoomId: generateRoomId("chat", sid),
  };
  session.status = "live";
  session.startedAt = new Date();
  await session.save();

  // Cache live session in Redis for quick lookups
  await redis.set(
    `live_session:${sid}`,
    JSON.stringify({
      classId: session.classId.toString(),
      organizationId: session.organizationId.toString(),
      teacherId: session.teacherId.toString(),
      rooms: session.rooms,
      startedAt: session.startedAt.toISOString(),
    }),
    "EX",
    session.durationMinutes * 60 + 3600 // TTL = duration + 1h buffer
  );

  logger.info(`Session LIVE: ${sessionId} — rooms: ${JSON.stringify(session.rooms)}`);
  return session;
};

/* ================================================================== */
/*  END SESSION                                                        */
/* ================================================================== */

export const endSession = async (
  sessionId: string,
  teacherId: string
): Promise<IClassSession> => {
  const session = await ClassSession.findById(sessionId);
  if (!session) {
    throw new AppError("Session not found", 404);
  }
  if (session.teacherId.toString() !== teacherId) {
    throw new AppError("Only the assigned teacher can end a session", 403);
  }
  if (session.status !== "live") {
    throw new AppError("Session is not currently live", 400);
  }

  session.status = "completed";
  session.endedAt = new Date();

  // Calculate attendance stats
  if (session.attendees.length > 0) {
    const durations = session.attendees
      .filter((a) => a.durationMinutes != null)
      .map((a) => a.durationMinutes!);
    session.stats.totalJoined = session.attendees.length;
    session.stats.avgDurationMinutes =
      durations.length > 0
        ? Math.round(durations.reduce((a, b) => a + b, 0) / durations.length)
        : 0;
  }

  await session.save();

  // Update class-level stats
  const actualDuration = session.startedAt
    ? Math.round(
        (session.endedAt.getTime() - session.startedAt.getTime()) / 60000
      )
    : session.durationMinutes;

  await incrementClassStat(
    session.classId.toString(),
    "sessionsCompleted",
    1
  );
  await incrementClassStat(
    session.classId.toString(),
    "totalDurationMinutes",
    actualDuration
  );

  // Remove from Redis
  await redis.del(`live_session:${sessionId}`);

  logger.info(`Session ended: ${sessionId} — duration: ${actualDuration}min`);
  return session;
};

/* ================================================================== */
/*  CANCEL SESSION                                                     */
/* ================================================================== */

export const cancelSession = async (
  sessionId: string,
  teacherId: string
): Promise<void> => {
  const session = await ClassSession.findById(sessionId);
  if (!session) {
    throw new AppError("Session not found", 404);
  }
  if (session.teacherId.toString() !== teacherId) {
    throw new AppError("Only the assigned teacher can cancel", 403);
  }
  if (session.status === "completed") {
    throw new AppError("Cannot cancel a completed session", 400);
  }

  session.status = "cancelled";
  await session.save();
  await redis.del(`live_session:${sessionId}`);

  logger.info(`Session cancelled: ${sessionId}`);
};

/* ================================================================== */
/*  LIST SESSIONS                                                      */
/* ================================================================== */

interface ListSessionsQuery {
  classId: string;
  status?: string;
  from?: Date;
  to?: Date;
  page?: number;
  limit?: number;
}

export const listSessions = async (query: ListSessionsQuery) => {
  const { classId, status, from, to, page = 1, limit = 20 } = query;

  const filter: Record<string, any> = { classId };
  if (status) filter.status = status;
  if (from || to) {
    filter.scheduledAt = {};
    if (from) filter.scheduledAt.$gte = from;
    if (to) filter.scheduledAt.$lte = to;
  }

  const skip = (page - 1) * limit;

  const [sessions, total] = await Promise.all([
    ClassSession.find(filter)
      .sort({ scheduledAt: -1 })
      .skip(skip)
      .limit(limit)
      .select(
        "title scheduledAt durationMinutes status rooms startedAt endedAt stats notes"
      )
      .lean(),
    ClassSession.countDocuments(filter),
  ]);

  return {
    sessions,
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  };
};

/* ================================================================== */
/*  GET SESSION BY ID                                                  */
/* ================================================================== */

export const getSessionById = async (
  sessionId: string
): Promise<IClassSession> => {
  const session = await ClassSession.findById(sessionId);
  if (!session) {
    throw new AppError("Session not found", 404);
  }
  return session;
};

/* ================================================================== */
/*  JOIN SESSION (student/teacher attendance)                           */
/* ================================================================== */

export const joinSession = async (
  sessionId: string,
  userId: string
): Promise<IClassSession> => {
  const session = await ClassSession.findById(sessionId);
  if (!session) {
    throw new AppError("Session not found", 404);
  }
  if (session.status !== "live") {
    throw new AppError("Session is not currently live", 400);
  }

  // Check if already joined
  const existing = session.attendees.find(
    (a) => a.userId.toString() === userId
  );
  if (!existing) {
    session.attendees.push({
      userId: userId as any,
      joinedAt: new Date(),
    });
    // Update peak concurrent
    const currentCount = session.attendees.filter((a) => !a.leftAt).length;
    if (currentCount > session.stats.peakConcurrent) {
      session.stats.peakConcurrent = currentCount;
    }
    await session.save();
  }

  return session;
};

/* ================================================================== */
/*  LEAVE SESSION                                                      */
/* ================================================================== */

export const leaveSession = async (
  sessionId: string,
  userId: string
): Promise<void> => {
  const session = await ClassSession.findById(sessionId);
  if (!session) return;

  const attendee = session.attendees.find(
    (a) => a.userId.toString() === userId && !a.leftAt
  );
  if (attendee) {
    attendee.leftAt = new Date();
    attendee.durationMinutes = Math.round(
      (attendee.leftAt.getTime() - attendee.joinedAt.getTime()) / 60000
    );
    await session.save();
  }
};

/* ================================================================== */
/*  GET LIVE SESSION FOR A CLASS (Redis fast-path)                     */
/* ================================================================== */

export const getLiveSession = async (classId: string) => {
  // Check active sessions
  const session = await ClassSession.findOne({
    classId,
    status: "live",
  })
    .select("title rooms startedAt durationMinutes stats")
    .lean();

  return session;
};
