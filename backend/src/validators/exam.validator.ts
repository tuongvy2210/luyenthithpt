import { body, param, query } from 'express-validator';

const EXAM_TYPES = ['THPT', 'DGNL_HCM', 'DGNL_HN', 'DGTD_BK'];

// Subject Validators
export const createSubject = [
  body('code')
    .trim()
    .toUpperCase()
    .matches(/^[A-Z0-9_]{2,10}$/)
    .withMessage('Mã môn chỉ gồm chữ in hoa/số, 2-10 ký tự'),
  body('name')
    .trim()
    .notEmpty()
    .withMessage('Vui lòng nhập tên môn học')
    .isLength({ max: 100 })
    .withMessage('Tên môn học không được vượt quá 100 ký tự'),
  body('hot')
    .optional()
    .isBoolean()
    .withMessage('Trường hot phải có kiểu boolean')
    .toBoolean(),
];

export const updateSubject = [
  param('code')
    .trim()
    .toUpperCase()
    .matches(/^[A-Z0-9_]{2,10}$/)
    .withMessage('Mã môn không hợp lệ'),
  body('name')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Tên môn học không được để trống')
    .isLength({ max: 100 })
    .withMessage('Tên môn học không được vượt quá 100 ký tự'),
  body('hot')
    .optional()
    .isBoolean()
    .withMessage('Trường hot phải có kiểu boolean')
    .toBoolean(),
];

export const deleteSubject = [
  param('code')
    .trim()
    .toUpperCase()
    .matches(/^[A-Z0-9_]{2,10}$/)
    .withMessage('Mã môn không hợp lệ'),
];

// Exam Validators
export const createExam = [
  body('title')
    .trim()
    .notEmpty()
    .withMessage('Vui lòng nhập tên đề thi')
    .isLength({ max: 255 })
    .withMessage('Tên đề thi không vượt quá 255 ký tự'),
  body('subjectCode')
    .trim()
    .notEmpty()
    .withMessage('Vui lòng chọn môn học'),
  body('examType')
    .optional()
    .isIn(EXAM_TYPES)
    .withMessage(`Loại kỳ thi phải thuộc: ${EXAM_TYPES.join(', ')}`),
  body('durationMinutes')
    .optional()
    .isInt({ min: 1, max: 300 })
    .withMessage('Thời lượng thi phải từ 1 đến 300 phút')
    .toInt(),
  body('description')
    .optional()
    .isString(),
  body('totalScore')
    .optional()
    .isFloat({ min: 1, max: 100 })
    .withMessage('Tổng điểm không hợp lệ')
    .toFloat(),
];

export const updateExam = [
  param('id')
    .isInt({ min: 1 })
    .withMessage('ID đề thi không hợp lệ')
    .toInt(),
  body('title')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Tên đề thi không được để trống')
    .isLength({ max: 255 })
    .withMessage('Tên đề thi không vượt quá 255 ký tự'),
  body('subjectCode')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Vui lòng chọn môn học'),
  body('examType')
    .optional()
    .isIn(EXAM_TYPES)
    .withMessage(`Loại kỳ thi phải thuộc: ${EXAM_TYPES.join(', ')}`),
  body('durationMinutes')
    .optional()
    .isInt({ min: 1, max: 300 })
    .withMessage('Thời lượng thi phải từ 1 đến 300 phút')
    .toInt(),
  body('description')
    .optional()
    .isString(),
  body('totalScore')
    .optional()
    .isFloat({ min: 1, max: 100 })
    .withMessage('Tổng điểm không hợp lệ')
    .toFloat(),
  body('isPublished')
    .optional()
    .isBoolean({ strict: true })
    .withMessage('Trường isPublished phải là true hoặc false')
    .toBoolean(),
];

export const setExamVisibility = [
  param('id')
    .isInt({ min: 1 })
    .withMessage('ID đề thi không hợp lệ')
    .toInt(),
  body('isPublished')
    .exists()
    .withMessage('Thiếu trường isPublished')
    .bail()
    .isBoolean({ strict: true })
    .withMessage('Trường isPublished phải là true hoặc false')
    .toBoolean(),
];

export const listExamsForAdmin = [
  query('status')
    .optional({ values: 'falsy' })
    .isIn(['published', 'hidden'])
    .withMessage('Trạng thái phải là published hoặc hidden'),
];

export const deleteExam = [
  param('id')
    .isInt({ min: 1 })
    .withMessage('ID đề thi không hợp lệ')
    .toInt(),
];

export const importQuestions = [
  param('id')
    .isInt({ min: 1 })
    .withMessage('ID đề thi không hợp lệ')
    .toInt(),
];

export const updateQuestion = [
  param('questionId')
    .isInt({ min: 1 })
    .withMessage('ID câu hỏi không hợp lệ')
    .toInt(),
  body('content')
    .optional()
    .isString()
    .trim()
    .notEmpty()
    .withMessage('Nội dung câu hỏi không được để trống'),
  body('imageUrl')
    .optional({ nullable: true })
    .isString()
    .isLength({ max: 500 })
    .withMessage('Đường dẫn ảnh không hợp lệ'),
  body('options')
    .optional()
    .isArray()
    .withMessage('Danh sách phương án phải là mảng'),
  body('statements')
    .optional()
    .isArray()
    .withMessage('Danh sách mệnh đề phải là mảng'),
  body('points')
    .optional()
    .isFloat({ min: 0, max: 10 })
    .withMessage('Điểm câu hỏi phải từ 0 đến 10')
    .toFloat(),
  body('explanation')
    .optional({ nullable: true })
    .isString(),
];
