import { body, param, query } from 'express-validator';

export const analyticsQuery = [
  query('subject')
    .trim()
    .notEmpty()
    .withMessage('Vui lòng chọn môn học')
    .toUpperCase(),
];

/** POST /api/learning/generate-plan — các ràng buộc của học sinh đều tùy chọn */
export const generatePlan = [
  body('subject').trim().notEmpty().withMessage('Vui lòng chọn môn học').toUpperCase(),
  body('days')
    .optional({ values: 'null' })
    .isInt({ min: 3, max: 30 })
    .withMessage('Số ngày của lộ trình phải từ 3 đến 30')
    .toInt(),
  body('minutesPerDay')
    .optional({ values: 'falsy' })
    .isInt({ min: 15, max: 300 })
    .withMessage('Thời gian học mỗi ngày phải từ 15 đến 300 phút')
    .toInt(),
  body('examDate')
    .optional({ values: 'falsy' })
    .isISO8601({ strict: true })
    .withMessage('Ngày thi không hợp lệ (định dạng YYYY-MM-DD)')
    .bail()
    .custom((value: string) => {
      const exam = new Date(`${value.slice(0, 10)}T00:00:00`);
      const now = new Date();
      const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      return exam.getTime() > today.getTime();
    })
    .withMessage('Ngày thi phải sau hôm nay'),
  body('targetScore')
    .optional({ values: 'null' })
    .isFloat({ min: 0, max: 10 })
    .withMessage('Điểm mục tiêu phải từ 0 đến 10')
    .toFloat(),
  body('note')
    .optional({ values: 'null' })
    .isString()
    .trim()
    .isLength({ max: 300 })
    .withMessage('Ghi chú tối đa 300 ký tự'),
  body('refresh').optional().isBoolean().toBoolean(),
  body('nextPhase').optional().isBoolean().withMessage('nextPhase phải là true hoặc false').toBoolean(),
];

/** PATCH /api/learning/plans/:id/progress — các ngày đã hoàn thành */
export const updatePlanProgress = [
  param('id').isInt({ min: 1 }).withMessage('Mã lộ trình không hợp lệ').toInt(),
  body('doneDays').isArray({ max: 30 }).withMessage('doneDays phải là mảng số thứ tự ngày'),
  body('doneDays.*').isInt({ min: 1, max: 30 }).withMessage('Ngày phải từ 1 đến 30').toInt(),
];
