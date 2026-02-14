import SubscriptionPlan, {
  ISubscriptionPlan,
} from "../models/subscription-plan.model";
import Organization from "../models/organization.model";
import { AppError } from "../utils/app-error";
import logger from "../config/logger";

/* ================================================================== */
/*  CREATE PLAN                                                        */
/* ================================================================== */

interface CreatePlanInput {
  organizationId: string;
  name: string;
  description: string;
  price: number;
  currency?: string;
  billingCycle: string;
  durationDays: number;
  features?: string[];
  maxStudents?: number;
  isFeatured?: boolean;
  sortOrder?: number;
}

export const createPlan = async (
  input: CreatePlanInput,
  userId: string
): Promise<ISubscriptionPlan> => {
  const { organizationId, ...planData } = input;

  // Verify ownership
  const org = await Organization.findById(organizationId);
  if (!org) {
    throw new AppError("Organization not found", 404);
  }
  if (org.ownerId.toString() !== userId) {
    throw new AppError("Only the org owner can manage plans", 403);
  }

  const plan = await SubscriptionPlan.create({
    organizationId,
    ...planData,
  });

  logger.info(
    `Plan created: "${plan.name}" for org ${organizationId} — ₹${plan.price / 100}`
  );
  return plan;
};

/* ================================================================== */
/*  UPDATE PLAN                                                        */
/* ================================================================== */

interface UpdatePlanInput {
  name?: string;
  description?: string;
  price?: number;
  features?: string[];
  maxStudents?: number;
  isActive?: boolean;
  isFeatured?: boolean;
  sortOrder?: number;
}

export const updatePlan = async (
  planId: string,
  userId: string,
  updates: UpdatePlanInput
): Promise<ISubscriptionPlan> => {
  const plan = await SubscriptionPlan.findById(planId).populate(
    "organizationId",
    "ownerId"
  );
  if (!plan) {
    throw new AppError("Plan not found", 404);
  }

  const org = plan.organizationId as any;
  if (org.ownerId?.toString() !== userId) {
    throw new AppError("Only the org owner can update plans", 403);
  }

  Object.assign(plan, updates);
  await plan.save();

  logger.info(`Plan updated: ${planId}`);
  return plan;
};

/* ================================================================== */
/*  DELETE PLAN (soft)                                                  */
/* ================================================================== */

export const deactivatePlan = async (
  planId: string,
  userId: string
): Promise<void> => {
  const plan = await SubscriptionPlan.findById(planId).populate(
    "organizationId",
    "ownerId"
  );
  if (!plan) {
    throw new AppError("Plan not found", 404);
  }

  const org = plan.organizationId as any;
  if (org.ownerId?.toString() !== userId) {
    throw new AppError("Only the org owner can delete plans", 403);
  }

  plan.isActive = false;
  await plan.save();

  logger.info(`Plan deactivated: ${planId}`);
};

/* ================================================================== */
/*  LIST PLANS FOR AN ORG (public)                                     */
/* ================================================================== */

export const listPlans = async (
  organizationId: string,
  includeInactive: boolean = false
) => {
  const filter: Record<string, any> = { organizationId };
  if (!includeInactive) {
    filter.isActive = true;
  }

  return SubscriptionPlan.find(filter)
    .sort({ sortOrder: 1, price: 1 })
    .lean();
};

/* ================================================================== */
/*  GET PLAN BY ID                                                     */
/* ================================================================== */

export const getPlanById = async (
  planId: string
): Promise<ISubscriptionPlan> => {
  const plan = await SubscriptionPlan.findById(planId);
  if (!plan) {
    throw new AppError("Plan not found", 404);
  }
  return plan;
};
