import { cleanExpired as cleanPendingUsers } from '../models/pendingUser.model';
import { cleanExpired as cleanPasswordResets } from '../models/passwordReset.model';
import { cleanExpired as cleanRevokedTokens } from '../models/revokedToken.model';
import { cleanExpired as cleanRefreshTokens } from '../models/refreshToken.model';
import logger from '../utils/logger';

export interface CleanupResult {
  pendingUsers: number;
  passwordResets: number;
  revokedTokens: number;
  refreshTokens: number;
  total: number;
}

/**
 * Thực thi một lượt dọn dẹp các bản ghi hết hạn trên cả 4 bảng:
 * - pending_users: Mã OTP đăng ký và tài khoản chờ hết hạn.
 * - password_resets: Mã OTP và yêu cầu đặt lại mật khẩu hết hạn.
 * - revoked_tokens: JTI blacklist của access token đã hết hạn.
 * - refresh_tokens: Refresh token đã hết hạn hoặc đã thu hồi quá thời hạn sống.
 */
export async function runCleanupJob(): Promise<CleanupResult> {
  try {
    const [pendingUsers, passwordResets, revokedTokens, refreshTokens] = await Promise.all([
      cleanPendingUsers(),
      cleanPasswordResets(),
      cleanRevokedTokens(),
      cleanRefreshTokens(),
    ]);

    const total = pendingUsers + passwordResets + revokedTokens + refreshTokens;
    if (total > 0) {
      logger.info('Dọn dẹp bản ghi hết hạn thành công', {
        pendingUsers,
        passwordResets,
        revokedTokens,
        refreshTokens,
        total,
      });
    }

    return {
      pendingUsers,
      passwordResets,
      revokedTokens,
      refreshTokens,
      total,
    };
  } catch (err) {
    logger.error('Lỗi khi thực thi cron dọn dẹp bản ghi hết hạn', err);
    throw err;
  }
}

/**
 * Khởi động cron job dọn dẹp định kỳ (mặc định mỗi 1 giờ)
 */
export function startCleanupCron(intervalMs = 60 * 60 * 1000): NodeJS.Timeout {
  return setInterval(() => {
    runCleanupJob().catch(() => {
      // Lỗi đã được ghi lại trong runCleanupJob qua logger.error
    });
  }, intervalMs);
}
