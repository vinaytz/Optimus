import { Request, Response } from "express";
import * as planService from "../services/plan.service";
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

export const createPlan = async (req: Request, res: Response) => {
  try {
    const plan = await planService.createPlan(
      { ...req.body, organizationId: req.params.orgId },
      req.user!.userId
    );
    res.status(201).json({
      success: true,
      message: "Subscription plan created",
      data: { plan },
    });
  } catch (err) {
    handleError(res, err);
  }
};

export const updatePlan = async (req: Request, res: Response) => {
  try {
    const plan = await planService.updatePlan(
      req.params.planId,
      req.user!.userId,
      req.body
    );
    res.json({
      success: true,
      message: "Plan updated",
      data: { plan },
    });
  } catch (err) {
    handleError(res, err);
  }
};

export const deactivatePlan = async (req: Request, res: Response) => {
  try {
    await planService.deactivatePlan(req.params.planId, req.user!.userId);
    res.json({ success: true, message: "Plan deactivated" });
  } catch (err) {
    handleError(res, err);
  }
};

export const listPlans = async (req: Request, res: Response) => {
  try {
    const includeInactive =
      req.query.includeInactive === "true" && req.user?.role === "org_owner";
    const plans = await planService.listPlans(
      req.params.orgId,
      includeInactive
    );
    res.json({ success: true, data: { plans } });
  } catch (err) {
    handleError(res, err);
  }
};

export const getPlanById = async (req: Request, res: Response) => {
  try {
    const plan = await planService.getPlanById(req.params.planId);
    res.json({ success: true, data: { plan } });
  } catch (err) {
    handleError(res, err);
  }
};
