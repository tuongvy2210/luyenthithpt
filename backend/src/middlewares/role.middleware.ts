import { Request, Response, NextFunction, RequestHandler } from 'express';
import ApiError from '../utils/ApiError';

// Dùng sau authenticate:  authorize('admin')
export const authorize =
  (...roles: string[]): RequestHandler =>
  (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user) return next(new ApiError(401, 'Unauthorized'));
    const upperRoles = roles.map((r) => r.toUpperCase());
    if (!upperRoles.includes(req.user.role.toUpperCase())) return next(new ApiError(403, 'Forbidden'));
    next();
  };
