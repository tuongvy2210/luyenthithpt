import { Request, Response } from 'express';
import asyncHandler from '../utils/asyncHandler';
import { success } from '../utils/response';
import * as progressService from '../services/progress.service';

/** GET /api/learning/progress?subject=TOAN (cần đăng nhập) */
export const getProgress = asyncHandler(async (req: Request, res: Response) => {
  const userId = (req as any).user.id;
  const data = await progressService.getProgress(userId, String(req.query.subject || ''));
  success(res, data);
});
