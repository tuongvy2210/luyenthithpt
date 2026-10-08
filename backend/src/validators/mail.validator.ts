import { body } from 'express-validator';

export const sendTestMail = [
  body('to').trim().toLowerCase().isEmail().withMessage('Email nhận (to) không hợp lệ'),
  body('subject').optional().isString().trim(),
  body('html').optional().isString(),
  body('text').optional().isString(),
  body('smtpUser').optional().trim().isEmail().withMessage('smtpUser phải là email hợp lệ'),
  body('smtpPass').optional().isString(),
];
