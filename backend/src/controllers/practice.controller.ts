import { Request, Response } from 'express';
import asyncHandler from '../utils/asyncHandler';
import { success } from '../utils/response';
import ApiError from '../utils/ApiError';
import * as practiceService from '../services/practice.service';

/** GET /api/learning/practice?topic=3&difficulty=EASY&count=10 (cần đăng nhập) */
export const startPractice = asyncHandler(async (req: Request, res: Response) => {
  const topicId = Number(req.query.topic);
  if (!Number.isInteger(topicId) || topicId <= 0) {
    throw new ApiError(400, 'Dữ liệu không hợp lệ', { topic: 'Vui lòng chọn chủ đề' });
  }
  const data = await practiceService.startTopicPractice(
    (req as any).user.id,
    topicId,
    req.query.difficulty as string | undefined,
    req.query.count ? Number(req.query.count) : undefined
  );
  success(res, data);
});

/** POST /api/learning/practice/check  body: { topicId, ticket, answers: { [questionId]: answer } } */
export const checkPractice = asyncHandler(async (req: Request, res: Response) => {
  const userId = (req as any).user.id;
  const topicId = Number(req.body?.topicId);
  if (!Number.isInteger(topicId) || topicId <= 0) {
    throw new ApiError(400, 'Dữ liệu không hợp lệ', { topicId: 'Vui lòng chọn chủ đề' });
  }
  const data = await practiceService.checkTopicPractice(userId, topicId, req.body?.answers, req.body?.ticket);
  success(res, data);
});
