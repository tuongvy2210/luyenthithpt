import { escapeHtml } from '../utils/html.util';
import { AUTH_CONSTANTS } from '../constants/auth.constants';

export interface OtpEmailOptions {
  title: string;
  fullName: string;
  code: string;
  validityMinutes?: number;
  themeColor?: 'blue' | 'red';
  warningText?: string;
}

export function renderOtpEmailTemplate({
  title,
  fullName,
  code,
  validityMinutes = AUTH_CONSTANTS.OTP_EXPIRY_MINUTES,
  themeColor = 'blue',
  warningText = 'Nếu bạn không thực hiện yêu cầu này, vui lòng bỏ qua email này.',
}: OtpEmailOptions): string {
  const primaryColor = themeColor === 'red' ? '#dc2626' : '#2563eb';
  const bgColor = themeColor === 'red' ? '#fef2f2' : '#eff6ff';
  const borderColor = themeColor === 'red' ? '#dc2626' : '#2563eb';
  const textColor = themeColor === 'red' ? '#991b1b' : '#1d4ed8';

  return `<div style="font-family: Arial, sans-serif; padding: 20px; color: #333; max-width: 600px; border: 1px solid #e5e7eb; border-radius: 8px;">
    <h2 style="color: ${primaryColor}; margin-top: 0;">${title}</h2>
    <p>Xin chào <strong>${escapeHtml(fullName)}</strong>,</p>
    <p>Mã OTP xác thực của bạn là:</p>
    <div style="background: ${bgColor}; border: 1px dashed ${borderColor}; padding: 15px; border-radius: 8px; font-size: 28px; font-weight: bold; letter-spacing: 6px; color: ${textColor}; text-align: center; margin: 20px 0;">
      ${code}
    </div>
    <p>Mã xác thực này có hiệu lực trong <strong>${validityMinutes} phút</strong>.</p>
    <hr style="border: none; border-top: 1px solid #eee; margin: 20px 0;" />
    <p style="font-size: 12px; color: #6b7280;">${warningText}</p>
  </div>`;
}

export function getRegistrationOtpEmail(fullName: string, code: string): string {
  return renderOtpEmailTemplate({
    title: 'Xác thực tài khoản đăng ký THPT AI',
    fullName,
    code,
    themeColor: 'blue',
  });
}

export function getResendOtpEmail(fullName: string, code: string): string {
  return renderOtpEmailTemplate({
    title: 'Gửi lại Mã OTP Xác Minh Đăng Ký THPT AI',
    fullName,
    code,
    themeColor: 'blue',
  });
}

export function getPasswordResetOtpEmail(fullName: string, code: string): string {
  return renderOtpEmailTemplate({
    title: 'Mã OTP Đặt Lại Mật Khẩu THPT AI',
    fullName,
    code,
    themeColor: 'red',
    warningText: 'Nếu bạn không yêu cầu đặt lại mật khẩu, vui lòng bảo mật tài khoản của bạn ngay lập tức.',
  });
}
