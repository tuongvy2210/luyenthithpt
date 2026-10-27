import { Request, Response } from 'express';
import asyncHandler from '../utils/asyncHandler';
import { success } from '../utils/response';
import * as recommendationService from '../services/recommendation.service';

/** GET /api/learning/recommendations?subject=TOAN (cần đăng nhập) */
export const getRecommendations = asyncHandler(async (req: Request, res: Response) => {
  const userId = (req as any).user.id;
  const data = await recommendationService.getRecommendations(userId, String(req.query.subject || ''));
  success(res, data);
});

/** POST /api/learning/generate-plan  body: { subject } (cần đăng nhập) */
export const generatePlan = asyncHandler(async (req: Request, res: Response) => {
  const userId = (req as any).user.id;
  const data = await recommendationService.generatePlan(userId, String(req.body?.subject || ''));
  success(res, data);
});
