import { Request, Response } from 'express';
import asyncHandler from '../utils/asyncHandler';
import { success } from '../utils/response';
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

export const login = asyncHandler(async (req: Request, res: Response) => {
  const data = await authService.login(req.body);
  success(res, data, 'Đăng nhập thành công');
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

export const logout = asyncHandler(async (req: Request, res: Response) => {
  const [scheme, token] = (req.headers.authorization || '').split(' ');
  const accessToken = scheme === 'Bearer' ? token : '';
  const { refreshToken, allDevices } = req.body || {};
  const userId = req.user?.id;
  const result = await authService.logout({
    accessToken,
    refreshToken,
    userId,
    allDevices: Boolean(allDevices),
  });
  success(res, null, result.message);
});

export const me = asyncHandler(async (req: Request, res: Response) => {
  success(res, { user: req.user });
});

export const updateMe = asyncHandler(async (req: Request, res: Response) => {
  const { fullName, phone, birthDate, gender, grade, school, province, targetExam } = req.body;
  const row = await userService.updateProfile(req.user!.id, {
    fullName,
    phone,
    birthDate,
    gender,
    grade,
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
 * Backend đổi code lấy thông tin user, tạo/cập nhật tài khoản rồi redirect về frontend kèm token.
 */
export const googleCallback = asyncHandler(async (req: Request, res: Response) => {
  const code = req.query.code as string | undefined;
  const error = req.query.error as string | undefined;

  // Người dùng từ chối cấp quyền
  if (error || !code) {
    const frontendUrl = (env.corsOrigins[0] || 'http://localhost:5173');
    return res.redirect(`${frontendUrl}/login?error=google_denied`);
  }

  const googleUser = await authService.getGoogleUserFromCode(code);
  const authResult = await authService.loginOrRegisterWithGoogle(googleUser);

  // Redirect về frontend kèm token trong query string (frontend đọc và lưu vào localStorage)
  const frontendUrl = (env.corsOrigins[0] || 'http://localhost:5173');
  const params = new URLSearchParams({
    accessToken: authResult.accessToken,
    refreshToken: authResult.refreshToken,
    tokenType: authResult.tokenType,
    expiresIn: String(authResult.expiresIn),
  });
  return res.redirect(`${frontendUrl}/auth/google/callback?${params.toString()}`);
});
