import { Request, Response } from 'express';
import asyncHandler from '../utils/asyncHandler';
import { success } from '../utils/response';
import * as examService from '../services/exam.service';
import * as attemptService from '../services/attempt.service';

export const getExams = asyncHandler(async (req: Request, res: Response) => {
  const { subject, grade, examType, keyword, page, size } = req.query;
  const data = await examService.getExams({
    subject: subject ? String(subject) : undefined,
    grade: grade !== undefined ? Number(grade) : undefined,
    examType: examType ? String(examType) : undefined,
    keyword: keyword ? String(keyword) : undefined,
    page: page !== undefined ? Number(page) : undefined,
    size: size !== undefined ? Number(size) : undefined,
  });
  success(res, data);
});

export const getExamById = asyncHandler(async (req: Request, res: Response) => {
  const id = Number(req.params.id);
  const data = await examService.getExamById(id);
  success(res, data);
});

export const getExamQuestions = asyncHandler(async (req: Request, res: Response) => {
  const id = Number(req.params.id);
  const data = await examService.getExamQuestions(id);
  success(res, data);
});

export const submitExam = asyncHandler(async (req: Request, res: Response) => {
  const id = Number(req.params.id);
  const userId = req.user!.id;
  const data = await attemptService.submitExam(userId, id, req.body);
  success(res, data, 'Nộp bài thi thành công');
});
