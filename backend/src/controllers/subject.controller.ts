import { Request, Response } from 'express';
import asyncHandler from '../utils/asyncHandler';
import { success } from '../utils/response';
import * as examService from '../services/exam.service';

export const getSubjects = asyncHandler(async (_req: Request, res: Response) => {
  const data = await examService.getSubjects();
  success(res, data);
});
