import { Request, Response } from 'express';
import asyncHandler from '../utils/asyncHandler';
import { success } from '../utils/response';
import ApiError from '../utils/ApiError';
import * as examService from '../services/exam.service';
import * as attemptService from '../services/attempt.service';
import { parseExamExcelBuffer } from '../utils/excelParser.util';

export const getExams = asyncHandler(async (req: Request, res: Response) => {
  const { subject, subjectCode, grade, examType, keyword, page, size } = req.query;
  const filterSubject = subject || subjectCode;
  const data = await examService.getExams({
    subject: filterSubject ? String(filterSubject) : undefined,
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

export const createExam = asyncHandler(async (req: Request, res: Response) => {
  const data = await examService.createExam(req.body);
  success(res, data, 'Tạo đề thi thành công', 201);
});

export const updateExam = asyncHandler(async (req: Request, res: Response) => {
  const id = Number(req.params.id);
  const data = await examService.updateExam(id, req.body);
  success(res, data, 'Cập nhật đề thi thành công');
});

export const deleteExam = asyncHandler(async (req: Request, res: Response) => {
  const id = Number(req.params.id);
  await examService.deleteExam(id);
  success(res, null, 'Đã xoá đề thi');
});

export const importQuestions = asyncHandler(async (req: Request, res: Response) => {
  const id = Number(req.params.id);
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
