import { Request, Response } from 'express';
import asyncHandler from '../utils/asyncHandler';
import { success } from '../utils/response';
import * as topicService from '../services/topic.service';

/** GET /api/topics?subject=TOAN (công khai) */
export const getTopics = asyncHandler(async (req: Request, res: Response) => {
  const subject = req.query.subject ? String(req.query.subject) : undefined;
  const sortBy = req.query.sortBy ? String(req.query.sortBy) : undefined;
  const sortOrder = req.query.sortOrder ? String(req.query.sortOrder) : undefined;
  const data = await topicService.getTopics(subject, { sortBy, sortOrder });
  success(res, data);
});

/** POST /api/topics (ADMIN) */
export const createTopic = asyncHandler(async (req: Request, res: Response) => {
  const data = await topicService.createTopic(req.body);
  success(res, data, 'Tạo chủ đề thành công', 201);
});

/** PUT /api/topics/:id (ADMIN) */
export const updateTopic = asyncHandler(async (req: Request, res: Response) => {
  const id = Number(req.params.id);
  const { name } = req.body;
  const data = await topicService.updateTopic(id, name);
  success(res, data, 'Cập nhật chủ đề thành công');
});

/** DELETE /api/topics/:id (ADMIN) */
export const deleteTopic = asyncHandler(async (req: Request, res: Response) => {
  const id = Number(req.params.id);
  await topicService.deleteTopic(id);
  success(res, null, 'Đã xoá chủ đề');
});
