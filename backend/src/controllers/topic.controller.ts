import { Request, Response } from 'express';
import asyncHandler from '../utils/asyncHandler';
import { success } from '../utils/response';
import * as topicService from '../services/topic.service';

/** GET /api/topics?subject=TOAN (công khai; hỗ trợ phân trang khi có page/limit) */
export const getTopics = asyncHandler(async (req: Request, res: Response) => {
  const subject = req.query.subject ? String(req.query.subject) : undefined;
  const keyword = req.query.keyword ? String(req.query.keyword) : undefined;
  const sortBy = req.query.sortBy ? String(req.query.sortBy) : undefined;
  const sortOrder = req.query.sortOrder ? String(req.query.sortOrder) : undefined;

  // Nếu có truyền page hoặc limit thì trả về định dạng phân trang
  if (req.query.page !== undefined || req.query.limit !== undefined) {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.max(1, Number(req.query.limit) || 10);
    const { rows, total } = await topicService.getTopicsPaginated({
      page,
      limit,
      subjectCode: subject,
      keyword,
      sortBy,
      sortOrder,
    });
    return success(res, {
      items: rows,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  }

  // Mặc định không truyền page thì trả về mảng Topic[] đầy đủ để tương thích các nơi khác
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
