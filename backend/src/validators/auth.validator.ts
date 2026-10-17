import { body } from 'express-validator';

const email = body('email').trim().toLowerCase().isEmail().withMessage('Email không hợp lệ').isLength({ max: 150 });

export const register = [
  body('fullName')
    .trim()
    .notEmpty()
    .withMessage('Họ và tên không được để trống')
    .isLength({ max: 100 })
    .withMessage('Họ tên không được vượt quá 100 ký tự'),

  email,

  body('phone')
    .optional({ nullable: true, checkFalsy: true })
    .matches(/^0[35789][0-9]{8}$/)
    .withMessage('Số điện thoại không hợp lệ'),

  body('password')
    .isString()
    .isLength({ min: 8, max: 64 })
    .withMessage('Mật khẩu phải từ 8 đến 64 ký tự'),

  body('grade')
    .optional({ nullable: true, checkFalsy: true })
    .isInt({ min: 10, max: 12 })
    .withMessage('Khối lớp phải là 10, 11 hoặc 12')
    .toInt(),
];

export const verifyRegister = [
  body('email').trim().toLowerCase().isEmail().withMessage('Email không hợp lệ'),
  body('code').trim().notEmpty().withMessage('Mã OTP xác thực là bắt buộc'),
];

export const resendCode = [
  body('email').trim().toLowerCase().isEmail().withMessage('Email không hợp lệ'),
];

export const login = [
  body('identifier')
    .trim()
    .notEmpty()
    .withMessage('Tài khoản email hoặc số điện thoại là bắt buộc')
    .custom((value: string) => {
      const val = value.trim();
      if (val.includes('@')) {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(val)) {
          throw new Error('Email không hợp lệ');
        }
      } else {
        const phoneRegex = /^0[35789][0-9]{8}$/;
        if (!phoneRegex.test(val)) {
          throw new Error('Số điện thoại không hợp lệ');
        }
      }
      return true;
    }),

  body('password')
    .isString()
    .notEmpty()
    .withMessage('Mật khẩu là bắt buộc'),
];

export const forgotPassword = [email];

export const resetPassword = [
  email,
  body('code').trim().notEmpty().withMessage('Mã OTP reset mật khẩu là bắt buộc'),
  body('newPassword').isString().isLength({ min: 8, max: 72 }).withMessage('Mật khẩu mới phải nằm trong khoảng 8-72 ký tự'),
];

export const refreshToken = [body('refreshToken').isString().notEmpty().withMessage('Refresh token là bắt buộc')];

export const logout = [
  body('refreshToken').optional().isString().withMessage('Refresh token không hợp lệ'),
  body('allDevices').optional().isBoolean().withMessage('allDevices phải là kiểu boolean'),
];

export const googleExchange = [
  body('code')
    .isString()
    .trim()
    .notEmpty()
    .withMessage('Mã xác thực Google (code) là bắt buộc')
    .isLength({ min: 16, max: 128 })
    .withMessage('Mã xác thực Google không hợp lệ'),
];

