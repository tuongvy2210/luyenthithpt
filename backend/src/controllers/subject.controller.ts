import { Request, Response } from 'express';
import asyncHandler from '../utils/asyncHandler';
import { success } from '../utils/response';
import * as examService from '../services/exam.service';

export const getSubjects = asyncHandler(async (req: Request, res: Response) => {
  const { sortBy, sortOrder } = req.query;
  const data = await examService.getSubjects({
    sortBy: sortBy ? String(sortBy) : undefined,
    sortOrder: sortOrder ? String(sortOrder) : undefined,
  });
  success(res, data);
});

export const createSubject = asyncHandler(async (req: Request, res: Response) => {
  const data = await examService.createSubject(req.body);
  success(res, data, 'Tạo môn học thành công', 201);
});

export const updateSubject = asyncHandler(async (req: Request, res: Response) => {
  const code = String(req.params.code);
  const data = await examService.updateSubject(code, req.body);
  success(res, data, 'Cập nhật môn học thành công');
});

export const deleteSubject = asyncHandler(async (req: Request, res: Response) => {
  const code = String(req.params.code);
  await examService.deleteSubject(code);
  success(res, null, 'Đã xoá môn học');
});
