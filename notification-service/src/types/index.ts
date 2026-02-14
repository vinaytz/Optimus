export interface UserPayload {
  userId: string;
  email: string;
  role: "org_owner" | "teacher" | "student" | "admin";
  organizationIds?: string[];
}

declare global {
  namespace Express {
    interface Request {
      user?: UserPayload;
    }
  }
}
