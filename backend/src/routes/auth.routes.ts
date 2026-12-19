import { Router } from 'express';
import * as ctrl from '../controllers/auth.controller';
import * as v from '../validators/auth.validator';
import * as uv from '../validators/user.validator';
import validate from '../middlewares/validate.middleware';
import { authenticate } from '../middlewares/auth.middleware';
import { authLimiter, sessionLimiter, otpLimiter, loginLimiter, forgotPasswordLimiter } from '../middlewares/rateLimit.middleware';

const router = Router();

// API giữ phiên: đặt TRƯỚC authLimiter để không tính chung với giới hạn chặt bên dưới
router.post('/refresh', sessionLimiter, v.refreshToken, validate, ctrl.refresh);
router.post('/logout', sessionLimiter, authenticate, v.logout, validate, ctrl.logout);
router.get('/me', sessionLimiter, authenticate, ctrl.me);

// General Rate Limiter for the remaining auth routes
router.use(authLimiter);

// Auth endpoints with dedicated strict rate limiters
router.post('/register', otpLimiter, v.register, validate, ctrl.register);
router.post('/verify', v.verifyRegister, validate, ctrl.verifyRegister);
router.post('/resend-code', otpLimiter, v.resendCode, validate, ctrl.resendCode);
router.post('/login', loginLimiter, v.login, validate, ctrl.login);
router.post('/admin/login', loginLimiter, v.login, validate, ctrl.adminLogin);
router.post('/forgot-password', forgotPasswordLimiter, v.forgotPassword, validate, ctrl.forgotPassword);
router.post('/reset-password', forgotPasswordLimiter, v.resetPassword, validate, ctrl.resetPassword);

router.put('/me', authenticate, uv.updateProfile, validate, ctrl.updateMe);
router.put('/change-password', authenticate, uv.changePassword, validate, ctrl.changePassword);

// --- Google OAuth ---
// GET /api/auth/google           → Trả về { url } để frontend redirect người dùng đến Google
// GET /api/auth/google/callback  → Google redirect về đây sau khi user đồng ý, backend xử lý rồi redirect frontend kèm one-time code
// POST /api/auth/google/exchange → Frontend gửi one-time code để lấy tokens (tránh để lộ token trên URL query string)
router.get('/google', ctrl.googleRedirect);
router.get('/google/callback', ctrl.googleCallback);
router.post('/google/exchange', v.googleExchange, validate, ctrl.googleExchange);

export default router;
