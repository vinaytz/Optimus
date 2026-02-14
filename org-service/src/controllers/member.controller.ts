import { Request, Response } from "express";
import * as memberService from "../services/member.service";
import { AppError } from "../utils/app-error";

const handleError = (res: Response, error: unknown) => {
  if (error instanceof AppError) {
    return res
      .status(error.statusCode)
      .json({ success: false, message: error.message });
  }
  console.error(error);
  return res
    .status(500)
    .json({ success: false, message: "Internal server error" });
};

/* ------------------------------------------------------------------ */

export const addTeacher = async (req: Request, res: Response) => {
  try {
    const authHeader = req.headers.authorization || "";
    const token = authHeader.replace("Bearer ", "");

    const member = await memberService.addTeacher({
      organizationId: req.params.orgId,
      name: req.body.name,
      email: req.body.email,
      subjects: req.body.subjects,
      bio: req.body.bio,
      invitedByUserId: req.user!.userId,
      authToken: token,
    });

    res.status(201).json({
      success: true,
      message: "Teacher invited successfully",
      data: { member },
    });
  } catch (err) {
    handleError(res, err);
  }
};

export const removeTeacher = async (req: Request, res: Response) => {
  try {
    await memberService.removeTeacher(
      req.params.orgId,
      req.params.memberId,
      req.user!.userId
    );
    res.json({ success: true, message: "Teacher removed" });
  } catch (err) {
    handleError(res, err);
  }
};

export const listTeachers = async (req: Request, res: Response) => {
  try {
    const result = await memberService.listTeachers(
      req.params.orgId,
      Number(req.query.page) || 1,
      Number(req.query.limit) || 20
    );
    res.json({ success: true, data: result });
  } catch (err) {
    handleError(res, err);
  }
};

export const getTeacherDetail = async (req: Request, res: Response) => {
  try {
    const member = await memberService.getTeacherDetail(
      req.params.orgId,
      req.params.memberId
    );
    res.json({ success: true, data: { member } });
  } catch (err) {
    handleError(res, err);
  }
};

export const updateTeacherProfile = async (req: Request, res: Response) => {
  try {
    const member = await memberService.updateTeacherProfile(
      req.params.orgId,
      req.user!.userId,
      req.body
    );
    res.json({
      success: true,
      message: "Profile updated",
      data: { member },
    });
  } catch (err) {
    handleError(res, err);
  }
};

export const getMyMemberships = async (req: Request, res: Response) => {
  try {
    const memberships = await memberService.getUserMemberships(
      req.user!.userId
    );
    res.json({ success: true, data: { memberships } });
  } catch (err) {
    handleError(res, err);
  }
};
