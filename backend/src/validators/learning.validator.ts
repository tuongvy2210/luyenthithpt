import { query } from 'express-validator';

export const analyticsQuery = [
  query('subject')
    .trim()
    .notEmpty()
    .withMessage('Vui lòng chọn môn học')
    .toUpperCase(),
];
