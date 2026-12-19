import rateLimit from 'express-rate-limit';

/**
 * General rate limiter for Auth APIs
 */
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 30, // Max 30 requests per IP per 15 minutes
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Quá nhiều yêu cầu xác thực. Vui lòng thử lại sau 15 phút',
  },
});

/**
 * Giới hạn cho các API giữ phiên (/me, /refresh, /logout): mỗi lần tải trang đều gọi, và cả lớp có thể
 * dùng chung 1 IP (wifi trường) nên phải rộng hơn nhiều so với các API đăng nhập / OTP.
 */
export const sessionLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 1500, // Max 1500 requests per IP per 15 minutes
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Quá nhiều yêu cầu. Vui lòng thử lại sau ít phút',
  },
});

/**
 * Strict rate limiter for OTP sending (Register / Resend Code)
 */
export const otpLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 10, // Max 10 OTP requests per IP per 15 minutes
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Quá nhiều yêu cầu OTP. Vui lòng thử lại sau 15 phút',
  },
});

/**
 * Rate limiter for Login to prevent password brute-force attacks
 */
export const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 10, // Max 10 login attempts per IP per 15 minutes
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Quá nhiều lần đăng nhập. Vui lòng thử lại sau 15 phút',
  },
});

/**
 * Rate limiter for Password Reset requests (Forgot Password & Reset Password)
 */
export const forgotPasswordLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5, // Max 5 password reset attempts per IP per 15 minutes
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Quá nhiều yêu cầu đặt lại mật khẩu. Vui lòng thử lại sau 15 phút',
  },
});

/**
 * Rate limiter cho API sinh lộ trình (có thể gọi LLM tốn chi phí)
 */
export const planLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 20, // Max 20 plan requests per IP per 15 minutes
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Bạn tạo lộ trình quá nhiều lần. Vui lòng thử lại sau 15 phút',
  },
});
