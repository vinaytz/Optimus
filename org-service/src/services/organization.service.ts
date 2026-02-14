import Organization, { IOrganization } from "../models/organization.model";
import OrgMember from "../models/org-member.model";
import SubscriptionPlan from "../models/subscription-plan.model";
import { AppError } from "../utils/app-error";
import logger from "../config/logger";

/* ================================================================== */
/*  CREATE ORGANIZATION                                                */
/* ================================================================== */

interface CreateOrgInput {
  name: string;
  description: string;
  category: string;
  contactEmail: string;
  ownerId: string;
  logo?: string;
  banner?: string;
  tags?: string[];
  website?: string;
  contactPhone?: string;
  address?: Record<string, string>;
  socialLinks?: Record<string, string>;
}

export const createOrganization = async (
  input: CreateOrgInput
): Promise<IOrganization> => {
  const { ownerId, ...orgData } = input;

  // Check if owner already has an org with same name
  const existing = await Organization.findOne({
    ownerId,
    name: { $regex: new RegExp(`^${orgData.name}$`, "i") },
  });
  if (existing) {
    throw new AppError("You already have an organization with this name", 409);
  }

  const org = await Organization.create({
    ...orgData,
    ownerId,
    teacherCount: 0,
    studentCount: 0,
    classCount: 0,
  });

  // Add owner as a member too
  await OrgMember.create({
    organizationId: org._id,
    userId: ownerId,
    role: "owner",
    email: orgData.contactEmail,
    name: orgData.name, // will be updated
    isActive: true,
  });

  logger.info(`Organization created: ${org.name} (${org._id}) by ${ownerId}`);
  return org;
};

/* ================================================================== */
/*  GET ORGANIZATION BY ID OR SLUG                                     */
/* ================================================================== */

export const getOrganizationById = async (
  id: string
): Promise<IOrganization> => {
  const org = await Organization.findById(id);
  if (!org) {
    throw new AppError("Organization not found", 404);
  }
  return org;
};

export const getOrganizationBySlug = async (
  slug: string
): Promise<IOrganization> => {
  const org = await Organization.findOne({ slug, isActive: true });
  if (!org) {
    throw new AppError("Organization not found", 404);
  }
  return org;
};

/* ================================================================== */
/*  UPDATE ORGANIZATION                                                */
/* ================================================================== */

interface UpdateOrgInput {
  name?: string;
  description?: string;
  logo?: string;
  banner?: string;
  category?: string;
  tags?: string[];
  website?: string;
  contactEmail?: string;
  contactPhone?: string;
  address?: Record<string, string>;
  socialLinks?: Record<string, string>;
  isPublic?: boolean;
}

export const updateOrganization = async (
  orgId: string,
  userId: string,
  updates: UpdateOrgInput
): Promise<IOrganization> => {
  const org = await Organization.findById(orgId);
  if (!org) {
    throw new AppError("Organization not found", 404);
  }

  if (org.ownerId.toString() !== userId) {
    throw new AppError("Only the organization owner can update it", 403);
  }

  Object.assign(org, updates);
  await org.save(); // triggers slug regeneration if name changed

  logger.info(`Organization updated: ${org._id}`);
  return org;
};

/* ================================================================== */
/*  DELETE (SOFT) ORGANIZATION                                         */
/* ================================================================== */

export const deactivateOrganization = async (
  orgId: string,
  userId: string
): Promise<void> => {
  const org = await Organization.findById(orgId);
  if (!org) {
    throw new AppError("Organization not found", 404);
  }
  if (org.ownerId.toString() !== userId) {
    throw new AppError("Only the owner can deactivate this organization", 403);
  }

  org.isActive = false;
  await org.save();

  // Deactivate all members
  await OrgMember.updateMany({ organizationId: orgId }, { isActive: false });
  // Deactivate all plans
  await SubscriptionPlan.updateMany({ organizationId: orgId }, { isActive: false });

  logger.info(`Organization deactivated: ${orgId}`);
};

/* ================================================================== */
/*  LIST / SEARCH ORGANIZATIONS (public)                               */
/* ================================================================== */

interface ListOrgsQuery {
  page?: number;
  limit?: number;
  category?: string;
  search?: string;
  sortBy?: "rating" | "studentCount" | "createdAt" | "name";
  sortOrder?: "asc" | "desc";
}

export const listOrganizations = async (query: ListOrgsQuery) => {
  const {
    page = 1,
    limit = 12,
    category,
    search,
    sortBy = "rating",
    sortOrder = "desc",
  } = query;

  const filter: Record<string, any> = {
    isActive: true,
    isPublic: true,
  };

  if (category) {
    filter.category = category;
  }

  if (search) {
    filter.$text = { $search: search };
  }

  const sort: Record<string, 1 | -1> = {
    [sortBy]: sortOrder === "asc" ? 1 : -1,
  };

  const skip = (page - 1) * limit;

  const [organizations, total] = await Promise.all([
    Organization.find(filter)
      .sort(sort)
      .skip(skip)
      .limit(limit)
      .select(
        "name slug description logo category tags rating reviewCount studentCount teacherCount createdAt"
      )
      .lean(),
    Organization.countDocuments(filter),
  ]);

  return {
    organizations,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
      hasNext: skip + organizations.length < total,
    },
  };
};

/* ================================================================== */
/*  GET MY ORGANIZATIONS (for org_owner)                               */
/* ================================================================== */

export const getMyOrganizations = async (userId: string) => {
  return Organization.find({ ownerId: userId, isActive: true })
    .sort({ createdAt: -1 })
    .lean();
};

/* ================================================================== */
/*  STATS HELPERS (called by other services)                           */
/* ================================================================== */

export const incrementStat = async (
  orgId: string,
  field: "teacherCount" | "studentCount" | "classCount",
  value: number = 1
): Promise<void> => {
  await Organization.findByIdAndUpdate(orgId, { $inc: { [field]: value } });
};
