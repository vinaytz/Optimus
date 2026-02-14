export interface UserPayload {
  userId: string;
  email: string;
  name?: string;
  role: 'teacher' | 'student' | 'admin';
  organizationId?: string;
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
