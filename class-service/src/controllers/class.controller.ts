import { Request, Response } from "express";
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

export const createClass = async (req: Request, res: Response) => {
  try {
    const cls = await classService.createClass({
      ...req.body,
      teacherId: req.user!.userId,
    });
    res.status(201).json({
      success: true,
      message: "Class created successfully",
      data: { class: cls },
    });
  } catch (err) {
    handleError(res, err);
  }
};

export const getClassById = async (req: Request, res: Response) => {
  try {
    const cls = await classService.getClassById(req.params.classId);
    res.json({ success: true, data: { class: cls } });
  } catch (err) {
    handleError(res, err);
  }
};

export const getClassBySlug = async (req: Request, res: Response) => {
  try {
    const cls = await classService.getClassBySlug(req.params.slug);
    res.json({ success: true, data: { class: cls } });
  } catch (err) {
    handleError(res, err);
  }
};

export const updateClass = async (req: Request, res: Response) => {
  try {
    const cls = await classService.updateClass(
      req.params.classId,
      req.user!.userId,
      req.body
    );
    res.json({
      success: true,
      message: "Class updated",
      data: { class: cls },
    });
  } catch (err) {
    handleError(res, err);
  }
};

export const deactivateClass = async (req: Request, res: Response) => {
  try {
    await classService.deactivateClass(
      req.params.classId,
      req.user!.userId,
      req.user!.role
    );
    res.json({ success: true, message: "Class deactivated" });
  } catch (err) {
    handleError(res, err);
  }
};

export const listClasses = async (req: Request, res: Response) => {
  try {
    const result = await classService.listClasses(req.query as any);
    res.json({ success: true, data: result });
  } catch (err) {
    handleError(res, err);
  }
};

export const getTeacherClasses = async (req: Request, res: Response) => {
  try {
    const classes = await classService.getTeacherClasses(
      req.user!.userId,
      req.query.organizationId as string | undefined
    );
    res.json({ success: true, data: { classes } });
  } catch (err) {
    handleError(res, err);
  }
};

/* ------------------------------------------------------------------ */
/*  MATERIALS                                                          */
/* ------------------------------------------------------------------ */

export const addMaterial = async (req: Request, res: Response) => {
  try {
    const cls = await classService.getClassById(req.params.classId);
    const material = await classService.addMaterial({
      ...req.body,
      classId: req.params.classId,
      organizationId: cls.organizationId.toString(),
      uploadedBy: req.user!.userId,
    });
    res.status(201).json({
      success: true,
      message: "Material added",
      data: { material },
    });
  } catch (err) {
    handleError(res, err);
  }
};

export const listMaterials = async (req: Request, res: Response) => {
  try {
    const materials = await classService.listMaterials(
      req.params.classId,
      req.query.sessionId as string | undefined
    );
    res.json({ success: true, data: { materials } });
  } catch (err) {
    handleError(res, err);
  }
};

export const removeMaterial = async (req: Request, res: Response) => {
  try {
    await classService.removeMaterial(
      req.params.materialId,
      req.user!.userId
    );
    res.json({ success: true, message: "Material removed" });
  } catch (err) {
    handleError(res, err);
  }
};
