import { Request, Response, NextFunction } from 'express';

export interface PublicUser {
  id: number;
  email: string;
  phone: string | null;
  fullName: string;
  avatarUrl: string | null;
  birthDate: string | null;
  gender: 'MALE' | 'FEMALE' | 'OTHER' | null;
  grade: number | null;
  school: string | null;
  province: string | null;
  targetExam: 'THPT' | 'DGNL_HCM' | 'DGNL_HN' | 'DGTD_BK' | null;
  role: 'STUDENT' | 'ADMIN';
  isActive?: boolean;
  createdAt: string;
}

declare global {
  namespace Express {
    interface Request {
      user?: PublicUser;
    }
  }
}

export type AsyncHandler = (req: Request, res: Response, next: NextFunction) => Promise<void>;
