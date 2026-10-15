import { Request, Response } from 'express';
import asyncHandler from '../utils/asyncHandler';
import { success } from '../utils/response';
import * as examService from '../services/exam.service';

export const getStats = asyncHandler(async (_req: Request, res: Response) => {
  const data = await examService.getAdminStats();
  success(res, data);
});
