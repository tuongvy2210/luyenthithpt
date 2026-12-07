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

/**
 * POST /api/learning/generate-plan (cần đăng nhập)
 * body: { subject, days?, minutesPerDay?, examDate?, targetScore?, note?, refresh?, nextPhase? } — đã kiểm tra ở validator
 */
export const generatePlan = asyncHandler(async (req: Request, res: Response) => {
  const userId = (req as any).user.id;
  const b = req.body ?? {};
  const options: recommendationService.PlanOptions = {
    days: typeof b.days === 'number' ? b.days : undefined,
    minutesPerDay: typeof b.minutesPerDay === 'number' ? b.minutesPerDay : undefined,
    examDate: typeof b.examDate === 'string' && b.examDate ? b.examDate.slice(0, 10) : undefined,
    targetScore: typeof b.targetScore === 'number' ? b.targetScore : undefined,
    note: typeof b.note === 'string' && b.note.trim() ? b.note.trim() : undefined,
    refresh: b.refresh === true,
    nextPhase: b.nextPhase === true,
  };
  const data = await recommendationService.generatePlan(userId, String(b.subject || ''), options);
  success(res, data);
});

/** GET /api/learning/plan?subject=TOAN — lộ trình gần nhất đã lưu (null nếu chưa tạo) */
export const getLatestPlan = asyncHandler(async (req: Request, res: Response) => {
  const userId = (req as any).user.id;
  const data = await recommendationService.getLatestPlan(userId, String(req.query.subject || ''));
  success(res, data);
});

/** PATCH /api/learning/plans/:id/progress  body: { doneDays: number[] } */
export const updatePlanProgress = asyncHandler(async (req: Request, res: Response) => {
  const userId = (req as any).user.id;
  const doneDays = (req.body?.doneDays as unknown[]).map(Number);
  const data = await recommendationService.updatePlanProgress(userId, Number(req.params.id), doneDays);
  success(res, data);
});
