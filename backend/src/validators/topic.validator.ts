import { body, param, query } from 'express-validator';

export const getTopics = [
  query('subject')
    .optional()
    .trim()
    .toUpperCase(),
];

export const createTopic = [
  body('subjectCode')
    .trim()
    .notEmpty()
    .withMessage('Vui lòng chọn môn học')
    .toUpperCase(),
  body('name')
    .trim()
    .notEmpty()
    .withMessage('Vui lòng nhập tên chủ đề')
    .isLength({ max: 150 })
    .withMessage('Tên chủ đề không được vượt quá 150 ký tự'),
];

export const updateTopic = [
  param('id')
    .isInt({ min: 1 })
    .withMessage('ID chủ đề không hợp lệ')
    .toInt(),
  body('name')
    .trim()
    .notEmpty()
    .withMessage('Vui lòng nhập tên chủ đề')
    .isLength({ max: 150 })
    .withMessage('Tên chủ đề không được vượt quá 150 ký tự'),
];

export const deleteTopic = [
  param('id')
    .isInt({ min: 1 })
    .withMessage('ID chủ đề không hợp lệ')
    .toInt(),
];
