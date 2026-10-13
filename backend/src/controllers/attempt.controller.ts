import { Request, Response } from 'express';
import asyncHandler from '../utils/asyncHandler';
import { success } from '../utils/response';
import * as attemptService from '../services/attempt.service';

export const getAttemptDetail = asyncHandler(async (req: Request, res: Response) => {
  const attemptId = Number(req.params.attemptId);
  const data = await attemptService.getAttemptDetail(attemptId, req.user!.id, req.user?.role);
  success(res, data);
});

export const getMyAttempts = asyncHandler(async (req: Request, res: Response) => {
  const { subject, page, size } = req.query;
  const data = await attemptService.getMyAttempts(req.user!.id, {
    subject: subject ? String(subject) : undefined,
    page: page !== undefined ? Number(page) : undefined,
    size: size !== undefined ? Number(size) : undefined,
  });
  success(res, data);
});

export const getMyStats = asyncHandler(async (req: Request, res: Response) => {
  const data = await attemptService.getMyStats(req.user!.id);
  success(res, data);
});
