import { Request, Response } from 'express';
import asyncHandler from '../utils/asyncHandler';
import { success } from '../utils/response';
import * as learningService from '../services/learning.service';

/** GET /api/learning/analytics?subject=TOAN (cần đăng nhập) */
export const getAnalytics = asyncHandler(async (req: Request, res: Response) => {
  const userId = (req as any).user.id;
  const subjectCode = String(req.query.subject || '');
  const data = await learningService.getLearningAnalytics(userId, subjectCode);
  success(res, data);
});

/** GET /api/learning/weak-topics?subject=TOAN (cần đăng nhập) */
export const getWeakTopics = asyncHandler(async (req: Request, res: Response) => {
  const userId = (req as any).user.id;
  const subjectCode = String(req.query.subject || '');
  const data = await learningService.getWeakTopics(userId, subjectCode);
  success(res, data);
});
