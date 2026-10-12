import crypto from 'crypto';
import { PoolConnection } from 'mysql2/promise';
import ApiError from '../../utils/ApiError';
import { AUTH_CONSTANTS } from '../../constants/auth.constants';

/**
 * Kiểm tra thời gian chờ cooldown giữa các yêu cầu gửi OTP
 */
export function checkCooldown(
  lastSentAt: Date | string | null | undefined,
  cooldownSeconds = AUTH_CONSTANTS.OTP_COOLDOWN_SECONDS
): { inCooldown: boolean; waitSeconds: number } {
  if (!lastSentAt) return { inCooldown: false, waitSeconds: 0 };
  const elapsed = (Date.now() - new Date(lastSentAt).getTime()) / 1000;
  if (elapsed >= 0 && elapsed < cooldownSeconds) {
    return { inCooldown: true, waitSeconds: Math.ceil(cooldownSeconds - elapsed) };
  }
  return { inCooldown: false, waitSeconds: 0 };
}

/**
 * Kiểm tra cooldown và ném lỗi ApiError(429) nếu vi phạm
 */
export function assertCooldown(
  lastSentAt: Date | string | null | undefined,
  cooldownSeconds = AUTH_CONSTANTS.OTP_COOLDOWN_SECONDS,
  actionText = 'yêu cầu mã OTP mới'
): void {
  const { inCooldown, waitSeconds } = checkCooldown(lastSentAt, cooldownSeconds);
  if (inCooldown) {
    throw new ApiError(429, `Vui lòng đợi ${waitSeconds} giây trước khi ${actionText}`);
  }
}

/**
 * Sinh mã OTP và thời gian hết hạn chuẩn
 */
export function generateOtp(validityMinutes = AUTH_CONSTANTS.OTP_EXPIRY_MINUTES): {
  code: string;
  expiresAt: Date;
} {
  const code = crypto.randomInt(100000, 1000000).toString();
  const expiresAt = new Date(Date.now() + validityMinutes * 60 * 1000);
  return { code, expiresAt };
}

/**
 * Xử lý đếm và tiêu thụ một lần thử OTP sai trong transaction:
 * - Tăng attempts lên 1.
 * - Nếu đạt ngưỡng tối đa (5 lần): vô hiệu hóa mã và đánh dấu hết hạn ngay lập tức.
 */
export async function consumeOtpAttempt(
  conn: PoolConnection,
  tableName: 'pending_users' | 'password_resets',
  email: string,
  currentAttempts: number,
  maxAttempts = AUTH_CONSTANTS.OTP_MAX_ATTEMPTS
): Promise<{ attemptsLeft: number; isInvalidated: boolean }> {
  const newAttempts = currentAttempts + 1;
  const isInvalidated = newAttempts >= maxAttempts;

  if (isInvalidated) {
    await conn.query(
      `UPDATE ${tableName} SET code = '', attempts = ?, expires_at = NOW() WHERE email = ?`,
      [maxAttempts, email]
    );
    return { attemptsLeft: 0, isInvalidated: true };
  }

  await conn.query(
    `UPDATE ${tableName} SET attempts = ? WHERE email = ?`,
    [newAttempts, email]
  );
  return { attemptsLeft: maxAttempts - newAttempts, isInvalidated: false };
}
