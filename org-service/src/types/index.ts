import { Types } from "mongoose";

export interface UserPayload {
  userId: string;
  email: string;
  role: "org_owner" | "teacher" | "student" | "admin";
  organizationIds?: string[];
  iat?: number;
  exp?: number;
}

declare global {
  namespace Express {
    interface Request {
      user?: UserPayload;
    }
  }
}
