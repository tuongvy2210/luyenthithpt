import { Request, Response } from 'express';
import asyncHandler from '../utils/asyncHandler';
import { success } from '../utils/response';
import ApiError from '../utils/ApiError';
import * as authService from '../services/auth';
import * as userService from '../services/user.service';
import * as userModel from '../models/user.model';
import env from '../config/env';

export const register = asyncHandler(async (req: Request, res: Response) => {
  const data = await authService.register(req.body);
  success(res, data, 'Mã OTP xác thực đã được gửi đến email của bạn. Vui lòng xác thực để hoàn tất đăng ký', 201);
});

export const verifyRegister = asyncHandler(async (req: Request, res: Response) => {
  const data = await authService.verifyRegister(req.body);
  success(res, data, 'Xác minh email thành công', 201);
});

export const resendCode = asyncHandler(async (req: Request, res: Response) => {
  const data = await authService.resendVerificationCode(req.body);
  success(res, data, 'Mã OTP xác thực đã được gửi lại thành công');
});

// POST /api/auth/login – Cổng đăng nhập dành cho học sinh
export const login = asyncHandler(async (req: Request, res: Response) => {
  const { identifier, password } = req.body;
  const data = await authService.login({ identifier, password, portal: 'student' });
  success(res, data, 'Đăng nhập thành công');
});

// POST /api/auth/admin/login – Cổng đăng nhập riêng dành cho quản trị viên
export const adminLogin = asyncHandler(async (req: Request, res: Response) => {
  const { identifier, password } = req.body;
  const data = await authService.login({ identifier, password, portal: 'admin' });
  success(res, data, 'Đăng nhập quản trị thành công');
});

export const forgotPassword = asyncHandler(async (req: Request, res: Response) => {
  const data = await authService.forgotPassword(req.body);
  success(res, data, data.message);
});

export const resetPassword = asyncHandler(async (req: Request, res: Response) => {
  const data = await authService.resetPassword(req.body);
  success(res, null, data.message);
});

export const refresh = asyncHandler(async (req: Request, res: Response) => {
  const data = await authService.refresh(req.body.refreshToken);
  success(res, data, 'Token refreshed successfully');
});

// Chi coi la "dang xuat moi thiet bi" khi client gui dung true (boolean) hoac chuoi "true"/"1".
// Boolean("false") === true nen khong dung Boolean() truc tiep (BUG-01).
export const parseAllDevices = (value: unknown): boolean =>
  value === true || value === 1 || value === 'true' || value === '1';

export const logout = asyncHandler(async (req: Request, res: Response) => {
  const [scheme, token] = (req.headers.authorization || '').split(' ');
  const accessToken = scheme === 'Bearer' ? token : '';
  const { refreshToken, allDevices } = req.body || {};
  const userId = req.user?.id;
  const result = await authService.logout({
    accessToken,
    refreshToken,
    userId,
    allDevices: parseAllDevices(allDevices),
  });
  success(res, null, result.message);
});

export const me = asyncHandler(async (req: Request, res: Response) => {
  success(res, { user: req.user });
});

export const updateMe = asyncHandler(async (req: Request, res: Response) => {
  const { fullName, phone, birthDate, gender, school, province, targetExam } = req.body;
  const row = await userService.updateProfile(req.user!.id, {
    fullName,
    phone,
    birthDate,
    gender,
    school,
    province,
    targetExam,
  });
  success(res, { user: row ? userModel.toPublic(row) : null }, 'Cập nhật hồ sơ thành công');
});

export const changePassword = asyncHandler(async (req: Request, res: Response) => {
  const { currentPassword, newPassword } = req.body;
  await userService.changePassword(req.user!.id, { currentPassword, newPassword });
  success(res, null, 'Đổi mật khẩu thành công');
});

/**
 * GET /api/auth/google
 * Trả về URL để frontend redirect người dùng đến trang đăng nhập Google.
 */
export const googleRedirect = asyncHandler(async (_req: Request, res: Response) => {
  const url = authService.getGoogleAuthUrl();
  success(res, { url }, 'URL xác thực Google');
});

/**
 * GET /api/auth/google/callback
 * Google redirect về đây với ?code=... sau khi người dùng đồng ý.
 * Backend đổi code lấy thông tin user, tạo/cập nhật tài khoản, tạo short-lived one-time code rồi redirect về frontend.
 * Token KHÔNG bao giờ được truyền trực tiếp qua URL query string để tránh rò rỉ qua log/history/Referer.
 */
export const googleCallback = asyncHandler(async (req: Request, res: Response) => {
  const code = req.query.code as string | undefined;
  const error = req.query.error as string | undefined;
  const frontendUrl = (env.corsOrigins[0] || 'http://localhost:5173');

  // Người dùng từ chối cấp quyền
  if (error || !code) {
    return res.redirect(`${frontendUrl}/login?error=google_denied`);
  }

  try {
    const googleUser = await authService.getGoogleUserFromCode(code);
    const authResult = await authService.loginOrRegisterWithGoogle(googleUser);

    // Tạo short-lived one-time exchange code (TTL 60s)
    const exchangeCode = authService.createOAuthExchangeCode(authResult);

    // Redirect về frontend chỉ kèm mã trao đổi code, hoàn toàn không có JWT token trên URL
    return res.redirect(`${frontendUrl}/auth/google/callback?code=${encodeURIComponent(exchangeCode)}`);
  } catch (err: any) {
    let errorParam = 'google_failed';
    if (err?.statusCode === 403 || err?.status === 403) errorParam = 'account_locked';
    return res.redirect(`${frontendUrl}/login?error=${errorParam}`);
  }
});

/**
 * POST /api/auth/google/exchange
 * Frontend gửi one-time code nhận được từ URL redirect để nhận accessToken, refreshToken và thông tin user.
 * Mã chỉ sử dụng được 1 lần duy nhất và hết hạn sau 60 giây.
 */
export const googleExchange = asyncHandler(async (req: Request, res: Response) => {
  const { code } = req.body;
  const authResult = authService.exchangeOAuthCode(code);
  if (!authResult) {
    throw new ApiError(400, 'Mã xác thực Google không hợp lệ hoặc đã hết hạn');
  }
  success(res, authResult, 'Đăng nhập Google thành công');
});
