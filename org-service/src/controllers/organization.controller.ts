import { Request, Response } from "express";
import * as orgService from "../services/organization.service";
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

export const createOrganization = async (req: Request, res: Response) => {
  try {
    const org = await orgService.createOrganization({
      ...req.body,
      ownerId: req.user!.userId,
    });
    res.status(201).json({
      success: true,
      message: "Organization created successfully",
      data: { organization: org },
    });
  } catch (err) {
    handleError(res, err);
  }
};

export const getOrganizationById = async (req: Request, res: Response) => {
  try {
    const org = await orgService.getOrganizationById(req.params.orgId);
    res.json({ success: true, data: { organization: org } });
  } catch (err) {
    handleError(res, err);
  }
};

export const getOrganizationBySlug = async (req: Request, res: Response) => {
  try {
    const org = await orgService.getOrganizationBySlug(req.params.slug);
    res.json({ success: true, data: { organization: org } });
  } catch (err) {
    handleError(res, err);
  }
};

export const updateOrganization = async (req: Request, res: Response) => {
  try {
    const org = await orgService.updateOrganization(
      req.params.orgId,
      req.user!.userId,
      req.body
    );
    res.json({
      success: true,
      message: "Organization updated successfully",
      data: { organization: org },
    });
  } catch (err) {
    handleError(res, err);
  }
};

export const deactivateOrganization = async (req: Request, res: Response) => {
  try {
    await orgService.deactivateOrganization(
      req.params.orgId,
      req.user!.userId
    );
    res.json({ success: true, message: "Organization deactivated" });
  } catch (err) {
    handleError(res, err);
  }
};

export const listOrganizations = async (req: Request, res: Response) => {
  try {
    const result = await orgService.listOrganizations(req.query as any);
    res.json({ success: true, data: result });
  } catch (err) {
    handleError(res, err);
  }
};

export const getMyOrganizations = async (req: Request, res: Response) => {
  try {
    const orgs = await orgService.getMyOrganizations(req.user!.userId);
    res.json({ success: true, data: { organizations: orgs } });
  } catch (err) {
    handleError(res, err);
  }
};
