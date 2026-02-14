import axios from "axios";
import OrgMember, { IOrgMember } from "../models/org-member.model";
import Organization from "../models/organization.model";
import { config } from "../config";
import { AppError } from "../utils/app-error";
import { incrementStat } from "./organization.service";
import logger from "../config/logger";

/* ================================================================== */
/*  ADD TEACHER (calls auth-service to create user + invite)           */
/* ================================================================== */

interface AddTeacherInput {
  organizationId: string;
  name: string;
  email: string;
  subjects?: string[];
  bio?: string;
  invitedByUserId: string;
  authToken: string; // JWT of the org owner
}

export const addTeacher = async (
  input: AddTeacherInput
): Promise<IOrgMember> => {
  const {
    organizationId,
    name,
    email,
    subjects,
    bio,
    invitedByUserId,
    authToken,
  } = input;

  // 1. Verify org exists and requester is owner
  const org = await Organization.findById(organizationId);
  if (!org) {
    throw new AppError("Organization not found", 404);
  }
  if (org.ownerId.toString() !== invitedByUserId) {
    throw new AppError("Only the org owner can add teachers", 403);
  }

  // 2. Check for duplicate membership
  const existing = await OrgMember.findOne({
    organizationId,
    email: email.toLowerCase(),
  });
  if (existing) {
    if (existing.isActive) {
      throw new AppError("This teacher is already in your organization", 409);
    }
    // Reactivate
    existing.isActive = true;
    existing.name = name;
    existing.subjects = subjects;
    existing.bio = bio;
    await existing.save();
    await incrementStat(organizationId, "teacherCount", 1);
    return existing;
  }

  // 3. Call auth-service to create teacher user + send invite email
  let userId: string;
  try {
    const response = await axios.post(
      `${config.authServiceUrl}/api/auth/invite-teacher`,
      { name, email, organizationId },
      {
        headers: {
          Authorization: `Bearer ${authToken}`,
          "Content-Type": "application/json",
        },
        timeout: 10000,
      }
    );
    userId = response.data.data.userId;
    logger.info(
      `Auth service created teacher user: ${userId} for org ${organizationId}`
    );
  } catch (error: any) {
    const msg =
      error.response?.data?.message || "Failed to create teacher account";
    throw new AppError(msg, error.response?.status || 500);
  }

  // 4. Create org membership record
  const member = await OrgMember.create({
    organizationId,
    userId,
    role: "teacher",
    email: email.toLowerCase(),
    name,
    subjects,
    bio,
    isActive: true,
    invitedBy: invitedByUserId,
  });

  // 5. Increment teacher count
  await incrementStat(organizationId, "teacherCount", 1);

  logger.info(
    `Teacher ${email} added to org ${org.name} (${organizationId})`
  );

  return member;
};

/* ================================================================== */
/*  REMOVE TEACHER                                                     */
/* ================================================================== */

export const removeTeacher = async (
  organizationId: string,
  memberId: string,
  requesterId: string
): Promise<void> => {
  const org = await Organization.findById(organizationId);
  if (!org) {
    throw new AppError("Organization not found", 404);
  }
  if (org.ownerId.toString() !== requesterId) {
    throw new AppError("Only the org owner can remove teachers", 403);
  }

  const member = await OrgMember.findOne({
    _id: memberId,
    organizationId,
    role: "teacher",
  });
  if (!member) {
    throw new AppError("Teacher not found in this organization", 404);
  }

  member.isActive = false;
  await member.save();

  await incrementStat(organizationId, "teacherCount", -1);

  logger.info(
    `Teacher ${member.email} removed from org ${organizationId}`
  );
};

/* ================================================================== */
/*  LIST TEACHERS                                                      */
/* ================================================================== */

export const listTeachers = async (
  organizationId: string,
  page: number = 1,
  limit: number = 20
) => {
  const skip = (page - 1) * limit;

  const [teachers, total] = await Promise.all([
    OrgMember.find({
      organizationId,
      role: "teacher",
      isActive: true,
    })
      .sort({ joinedAt: -1 })
      .skip(skip)
      .limit(limit)
      .select("userId name email subjects bio joinedAt")
      .lean(),
    OrgMember.countDocuments({
      organizationId,
      role: "teacher",
      isActive: true,
    }),
  ]);

  return {
    teachers,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
};

/* ================================================================== */
/*  GET TEACHER DETAIL                                                 */
/* ================================================================== */

export const getTeacherDetail = async (
  organizationId: string,
  memberId: string
): Promise<IOrgMember> => {
  const member = await OrgMember.findOne({
    _id: memberId,
    organizationId,
    isActive: true,
  });
  if (!member) {
    throw new AppError("Teacher not found", 404);
  }
  return member;
};

/* ================================================================== */
/*  UPDATE TEACHER PROFILE (teacher updates their own bio/subjects)    */
/* ================================================================== */

export const updateTeacherProfile = async (
  organizationId: string,
  userId: string,
  updates: { subjects?: string[]; bio?: string }
): Promise<IOrgMember> => {
  const member = await OrgMember.findOneAndUpdate(
    { organizationId, userId, role: "teacher", isActive: true },
    { $set: updates },
    { new: true, runValidators: true }
  );
  if (!member) {
    throw new AppError("Teacher membership not found", 404);
  }
  return member;
};

/* ================================================================== */
/*  GET ALL ORGS A USER BELONGS TO                                     */
/* ================================================================== */

export const getUserMemberships = async (userId: string) => {
  return OrgMember.find({ userId, isActive: true })
    .populate("organizationId", "name slug logo category")
    .sort({ joinedAt: -1 })
    .lean();
};
