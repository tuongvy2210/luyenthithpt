import fs from 'fs';
import path from 'path';
import { Request, Response } from 'express';
import asyncHandler from '../utils/asyncHandler';
import { success } from '../utils/response';
import ApiError from '../utils/ApiError';
import * as examService from '../services/exam.service';
import * as attemptService from '../services/attempt.service';
import * as questionModel from '../models/question.model';
import { QUESTION_UPLOAD_DIR } from '../middlewares/upload.middleware';
import { parseExamExcelBuffer } from '../utils/excelParser.util';
import logger from '../utils/logger';

function cleanupOldQuestionImage(oldImageUrl?: string | null, newImageUrl?: string | null): void {
  if (!oldImageUrl || oldImageUrl === newImageUrl) return;
  if (!oldImageUrl.startsWith('/uploads/questions/')) return;
  const oldFilename = path.basename(oldImageUrl);
  const oldPath = path.join(QUESTION_UPLOAD_DIR, oldFilename);
  try {
    if (fs.existsSync(oldPath)) {
      fs.unlinkSync(oldPath);
    }
  } catch (err) {
    logger.error('Không thể xóa ảnh câu hỏi cũ', err, { oldPath });
  }
}

function parseExamQuery(query: Request['query']) {
  const { subject, subjectCode, examType, keyword, page, size, sortBy, sortOrder } = query;
  const filterSubject = subject || subjectCode;
  return {
    subject: filterSubject ? String(filterSubject) : undefined,
    examType: examType ? String(examType) : undefined,
    keyword: keyword ? String(keyword) : undefined,
    page: page !== undefined ? Number(page) : undefined,
    size: size !== undefined ? Number(size) : undefined,
    sortBy: sortBy ? String(sortBy) : undefined,
    sortOrder: sortOrder as ('ASC' | 'DESC' | 'asc' | 'desc') | undefined,
  };
}

export const getExams = asyncHandler(async (req: Request, res: Response) => {
  const data = await examService.getExams(parseExamQuery(req.query));
  success(res, data);
});

export const getExamsForAdmin = asyncHandler(async (req: Request, res: Response) => {
  const rawStatus = String(req.query.status || '');
  const status = rawStatus === 'published' || rawStatus === 'hidden' ? rawStatus : undefined;
  const data = await examService.getExamsForAdmin({ ...parseExamQuery(req.query), status });
  success(res, data);
});

function parsePositiveInt(raw: string | string[] | undefined, label = 'ID đề thi'): number {
  const str = Array.isArray(raw) ? raw[0] : raw;
  if (!str || !/^\d+$/.test(str)) {
    throw new ApiError(400, `${label} không hợp lệ`);
  }
  const num = Number(str);
  if (!Number.isSafeInteger(num) || num < 1) {
    throw new ApiError(400, `${label} không hợp lệ`);
  }
  return num;
}

export const getExamById = asyncHandler(async (req: Request, res: Response) => {
  const id = parsePositiveInt(req.params.id);
  const data = await examService.getExamById(id);
  success(res, data);
});

export const getExamByIdForAdmin = asyncHandler(async (req: Request, res: Response) => {
  const id = parsePositiveInt(req.params.id);
  const data = await examService.getExamByIdForAdmin(id);
  success(res, data);
});

export const setExamVisibility = asyncHandler(async (req: Request, res: Response) => {
  const id = parsePositiveInt(req.params.id);
  const isPublished = Boolean(req.body.isPublished);
  const data = await examService.setExamVisibility(id, isPublished);
  success(res, data, isPublished ? 'Đã công khai đề thi' : 'Đã ẩn đề thi');
});

export const getExamQuestions = asyncHandler(async (req: Request, res: Response) => {
  const id = parsePositiveInt(req.params.id);
  const data = await examService.getExamQuestions(id, req.user?.role === 'ADMIN');
  success(res, data);
});

export const submitExam = asyncHandler(async (req: Request, res: Response) => {
  const id = parsePositiveInt(req.params.id);
  const userId = req.user!.id;
  const data = await attemptService.submitExam(userId, id, req.body);
  success(res, data, 'Nộp bài thi thành công');
});

export const createExam = asyncHandler(async (req: Request, res: Response) => {
  const data = await examService.createExam(req.body);
  success(res, data, 'Tạo đề thi thành công', 201);
});

export const updateExam = asyncHandler(async (req: Request, res: Response) => {
  const id = parsePositiveInt(req.params.id);
  const data = await examService.updateExam(id, req.body);
  success(res, data, 'Cập nhật đề thi thành công');
});

export const deleteExam = asyncHandler(async (req: Request, res: Response) => {
  const id = parsePositiveInt(req.params.id);
  await examService.deleteExam(id);
  success(res, null, 'Đã xoá đề thi');
});

export const importQuestions = asyncHandler(async (req: Request, res: Response) => {
  const id = parsePositiveInt(req.params.id);
  let source = req.body?.source || req.body;

  // Nếu upload file Excel (.xlsx/.xls) qua form-data với key "file"
  if (req.file && req.file.buffer) {
    source = parseExamExcelBuffer(req.file.buffer);
  }

  if (!source || (!source.I && !source.II && !source.III)) {
    throw new ApiError(400, 'Dữ liệu câu hỏi không hợp lệ hoặc thiếu file Excel');
  }

  const data = await examService.importQuestions(id, source);
  success(res, data, 'Nhập câu hỏi thành công');
});

export const uploadQuestionImage = asyncHandler(async (req: Request, res: Response) => {
  if (!req.file) {
    throw new ApiError(400, 'Vui lòng chọn file ảnh để tải lên');
  }
  const imageUrl = `/uploads/questions/${req.file.filename}`;
  success(res, { imageUrl }, 'Tải ảnh câu hỏi thành công', 201);
});

export const setQuestionImage = asyncHandler(async (req: Request, res: Response) => {
  const questionId = Number(req.params.questionId);
  const existing = await questionModel.findQuestionById(questionId);
  if (!existing) {
    throw new ApiError(404, 'Không tìm thấy câu hỏi');
  }

  let imageUrl: string | null = null;

  if (req.file) {
    imageUrl = `/uploads/questions/${req.file.filename}`;
  } else if (req.body && 'imageUrl' in req.body) {
    imageUrl = req.body.imageUrl || null;
  }

  await questionModel.updateQuestionImage(questionId, imageUrl);
  cleanupOldQuestionImage(existing.imageUrl, imageUrl);

  success(res, { imageUrl }, imageUrl ? 'Cập nhật ảnh câu hỏi thành công' : 'Đã xoá ảnh câu hỏi');
});

export const removeQuestionImage = asyncHandler(async (req: Request, res: Response) => {
  const questionId = Number(req.params.questionId);
  const existing = await questionModel.findQuestionById(questionId);
  if (!existing) {
    throw new ApiError(404, 'Không tìm thấy câu hỏi');
  }

  await questionModel.updateQuestionImage(questionId, null);
  cleanupOldQuestionImage(existing.imageUrl, null);
  success(res, { imageUrl: null }, 'Đã xoá ảnh câu hỏi');
});

export const getExamQuestionsForAdmin = asyncHandler(async (req: Request, res: Response) => {
  const id = Number(req.params.id);
  const questions = await questionModel.findInternalQuestionsByExamId(id);
  success(res, questions);
});

export const updateQuestion = asyncHandler(async (req: Request, res: Response) => {
  const questionId = Number(req.params.questionId);
  const updated = await questionModel.updateQuestion(questionId, req.body);
  if (!updated) {
    throw new ApiError(404, 'Không tìm thấy câu hỏi');
  }
  success(res, updated, 'Cập nhật câu hỏi thành công');
});



