import { body, param, query } from 'express-validator';

const ROLES = ['STUDENT', 'ADMIN', 'student', 'admin'];
const GENDERS = ['MALE', 'FEMALE', 'OTHER'];
const TARGET_EXAMS = ['THPT', 'DGNL_HCM', 'DGNL_HN', 'DGTD_BK'];

const email = body('email').trim().toLowerCase().isEmail().withMessage('Email không hợp lệ').isLength({ max: 150 });

export const createUser = [
  body('fullName')
    .trim()
    .notEmpty()
    .withMessage('Cần điền đầy đủ họ tên')
    .isLength({ max: 100 })
    .withMessage('Họ tên không được vượt quá 100 ký tự'),
  email,
  body('password').isString().isLength({ min: 8, max: 72 }).withMessage('Mật khẩu phải nằm trong khoảng 8-72 ký tự'),
  body('role').optional().isIn(ROLES).withMessage(`Role must be one of: ${ROLES.join(', ')}`),
];

export const listUsers = [
  query('page').optional().isInt({ min: 1 }).toInt(),
  query('limit').optional().isInt({ min: 1, max: 100 }).toInt(),
  query('role').optional().isIn(ROLES),
  query('keyword').optional().isString().trim(),
  query('isActive').optional().isBoolean().toBoolean(),
  query('sortBy').optional().isString().trim(),
  query('sortOrder').optional().isIn(['ASC', 'DESC', 'asc', 'desc']),
];

export const getUserById = [
  param('id').isInt({ min: 1 }).withMessage('ID người dùng không hợp lệ').toInt(),
];

export const adminUpdateUser = [
  param('id').isInt({ min: 1 }).withMessage('ID người dùng không hợp lệ').toInt(),
  body('fullName')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Họ và tên không được để trống')
    .isLength({ max: 100 })
    .withMessage('Họ và tên không quá 100 ký tự'),
  body('phone')
    .optional({ nullable: true, checkFalsy: true })
    .matches(/^0[35789][0-9]{8}$/)
    .withMessage('Số điện thoại không hợp lệ (ví dụ: 0912345678)'),
  body('role')
    .optional()
    .isIn(ROLES)
    .withMessage(`Vai trò phải thuộc: ${ROLES.join(', ')}`),
  body('birthDate')
    .optional({ nullable: true, checkFalsy: true })
    .matches(/^\d{4}-\d{2}-\d{2}$/)
    .withMessage('Ngày sinh phải có định dạng YYYY-MM-DD'),
  body('gender')
    .optional({ nullable: true, checkFalsy: true })
    .isIn(GENDERS)
    .withMessage(`Giới tính phải thuộc: ${GENDERS.join(', ')}`),
  body('grade')
    .optional({ nullable: true, checkFalsy: true })
    .isInt({ min: 10, max: 12 })
    .withMessage('Khối lớp phải là 10, 11 hoặc 12')
    .toInt(),
  body('school')
    .optional({ nullable: true, checkFalsy: true })
    .isLength({ max: 150 })
    .withMessage('Tên trường học không quá 150 ký tự'),
  body('province')
    .optional({ nullable: true, checkFalsy: true })
    .isLength({ max: 100 })
    .withMessage('Tỉnh/thành phố không quá 100 ký tự'),
  body('targetExam')
    .optional({ nullable: true, checkFalsy: true })
    .isIn(TARGET_EXAMS)
    .withMessage(`Kỳ thi mục tiêu phải thuộc: ${TARGET_EXAMS.join(', ')}`),
  body('isActive')
    .optional()
    .isBoolean()
    .withMessage('Trường isActive phải là boolean')
    .toBoolean(),
];

export const updateStatus = [
  param('id').isInt({ min: 1 }).withMessage('ID người dùng không hợp lệ').toInt(),
  body('isActive')
    .notEmpty()
    .withMessage('Trường isActive không được để trống')
    .isBoolean()
    .withMessage('Trường isActive phải là boolean')
    .toBoolean(),
];

export const deleteUser = [
  param('id').isInt({ min: 1 }).withMessage('ID người dùng không hợp lệ').toInt(),
];

export const updateProfile = [
  body('fullName')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Họ và tên không được để trống')
    .isLength({ max: 100 })
    .withMessage('Họ và tên không quá 100 ký tự'),

  body('phone')
    .optional({ nullable: true, checkFalsy: true })
    .matches(/^0[35789][0-9]{8}$/)
    .withMessage('Số điện thoại không hợp lệ (ví dụ: 0912345678)'),

  body('birthDate')
    .optional({ nullable: true, checkFalsy: true })
    .matches(/^\d{4}-\d{2}-\d{2}$/)
    .withMessage('Ngày sinh phải có định dạng YYYY-MM-DD'),

  body('gender')
    .optional({ nullable: true, checkFalsy: true })
    .isIn(GENDERS)
    .withMessage(`Giới tính phải thuộc: ${GENDERS.join(', ')}`),

  body('grade')
    .optional({ nullable: true, checkFalsy: true })
    .isInt({ min: 10, max: 12 })
    .withMessage('Khối lớp phải là 10, 11 hoặc 12')
    .toInt(),

  body('school')
    .optional({ nullable: true, checkFalsy: true })
    .isLength({ max: 150 })
    .withMessage('Tên trường học không quá 150 ký tự'),

  body('province')
    .optional({ nullable: true, checkFalsy: true })
    .isLength({ max: 100 })
    .withMessage('Tỉnh/thành phố không quá 100 ký tự'),

  body('targetExam')
    .optional({ nullable: true, checkFalsy: true })
    .isIn(TARGET_EXAMS)
    .withMessage(`Kỳ thi mục tiêu phải thuộc: ${TARGET_EXAMS.join(', ')}`),
];

export const changePassword = [
  body('currentPassword')
    .isString()
    .notEmpty()
    .withMessage('Mật khẩu hiện tại không được để trống'),

  body('newPassword')
    .isString()
    .isLength({ min: 6, max: 64 })
    .withMessage('Mật khẩu mới phải từ 6 đến 64 ký tự'),
];
