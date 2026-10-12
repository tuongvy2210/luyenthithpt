import bcrypt from 'bcryptjs';
import { ResultSetHeader } from 'mysql2';
import env from '../../config/env';
import ApiError from '../../utils/ApiError';
import { pool } from '../../config/db';
import * as userModel from '../../models/user.model';
import * as passwordResetModel from '../../models/passwordReset.model';
import * as refreshTokenModel from '../../models/refreshToken.model';
import * as mailService from '../mail.service';
import { hashSecret, timingSafeCompare } from '../../utils/crypto.util';
import { AUTH_CONSTANTS } from '../../constants/auth.constants';
import logger from '../../utils/logger';
import { getPasswordResetOtpEmail } from '../../templates/mail.templates';
import { checkCooldown, generateOtp, consumeOtpAttempt } from './otp.helpers';

export interface ForgotPasswordResult {
  email: string;
  message: string;
}

export interface ForgotPasswordParams {
  email: string;
}

export interface ResetPasswordParams {
  email: string;
  code: string;
  newPassword: string;
}

const GENERIC_FORGOT_PASSWORD_MSG = 'Mã OTP đặt lại mật khẩu đã được gửi đến hộp thư của bạn';

/**
 * Quên mật khẩu:
 * - Bảo vệ chống User Enumeration: Luôn trả về HTTP 200 và cùng một định dạng phản hồi cho cả email tồn tại và không tồn tại.
 * - Áp dụng cooldown 60 giây âm thầm (silent cooldown): nếu gọi lại trong vòng 60 giây cho cùng một email,
 *   hệ thống bỏ qua việc gửi mail tiếp nhưng vẫn trả về phản hồi thành công chung để không làm lộ sự tồn tại của email qua mã lỗi hoặc thời gian chờ.
 * - Gửi mã OTP đặt lại mật khẩu qua email khi hợp lệ.
 */
export async function forgotPassword({ email }: ForgotPasswordParams): Promise<ForgotPasswordResult> {
  const normalizedEmail = email.trim().toLowerCase();
  const user = await userModel.findByEmail(normalizedEmail);

  // User Enumeration Protection: Nếu người dùng không tồn tại, trả về phản hồi chung ngay lập tức
  if (!user) {
    return {
      email: normalizedEmail,
      message: GENERIC_FORGOT_PASSWORD_MSG,
    };
  }

  // Kiểm tra thời gian chờ cooldown âm thầm (silent cooldown)
  const existingReset = await passwordResetModel.findByEmail(normalizedEmail);
  const { inCooldown } = checkCooldown(existingReset?.last_sent_at);
  if (inCooldown) {
    return {
      email: normalizedEmail,
      message: GENERIC_FORGOT_PASSWORD_MSG,
    };
  }

  const { code, expiresAt } = generateOtp();
  const now = new Date();

  await passwordResetModel.upsert({
    email: normalizedEmail,
    code: hashSecret(code),
    expiresAt,
    lastSentAt: now,
  });

  // Gửi email đặt lại mật khẩu có cơ chế thử lại và ghi log có cấu trúc
  mailService
    .sendMailWithRetry({
      to: normalizedEmail,
      subject: 'Mã xác thực đặt lại mật khẩu THPT AI',
      html: getPasswordResetOtpEmail(user.full_name, code),
    })
    .catch((err: Error) => {
      logger.error('Gửi email đặt lại mật khẩu không thành công', err, { email: normalizedEmail });
    });

  return {
    email: normalizedEmail,
    message: GENERIC_FORGOT_PASSWORD_MSG,
  };
}

/**
 * Đặt lại mật khẩu với mã OTP:
 * - Sử dụng giao dịch MySQL với SELECT ... FOR UPDATE.
 * - Tối đa 5 lần thử trước khi mã OTP bị vô hiệu.
 * - Kiểm tra và xóa nguyên tử trên password_resets.
 * - Thu hồi tất cả token làm mới đang hoạt động để bảo mật.
 */
export async function resetPassword({ email, code, newPassword }: ResetPasswordParams): Promise<{ message: string }> {
  const normalizedEmail = email.trim().toLowerCase();
  const inputCode = String(code).trim();

  // Tính hash mật khẩu trước khi mở transaction để tránh giữ khóa hàng và connection pool trong lúc CPU xử lý
  const passwordHash = await bcrypt.hash(newPassword, env.bcryptRounds);

  const conn = await pool.getConnection();
  let committed = false;
  try {
    await conn.beginTransaction();

    const [rows] = await conn.query<passwordResetModel.PasswordResetRow[]>(
      'SELECT * FROM password_resets WHERE email = ? FOR UPDATE',
      [normalizedEmail]
    );
    const resetRecord = rows[0] || null;

    if (!resetRecord) {
      throw new ApiError(400, 'Không tìm thấy yêu cầu đặt lại mật khẩu hoặc email không hợp lệ');
    }

    if (resetRecord.attempts >= AUTH_CONSTANTS.OTP_MAX_ATTEMPTS || !resetRecord.code) {
      throw new ApiError(400, `Mã OTP đặt lại mật khẩu đã bị vô hiệu do ${AUTH_CONSTANTS.OTP_MAX_ATTEMPTS} lần nhập sai. Vui lòng yêu cầu mã mới`);
    }

    if (new Date(resetRecord.expires_at) < new Date()) {
      throw new ApiError(400, 'Mã OTP đặt lại mật khẩu đã hết hạn. Vui lòng yêu cầu mã mới');
    }

    if (!timingSafeCompare(resetRecord.code, hashSecret(inputCode))) {
      const { isInvalidated, attemptsLeft } = await consumeOtpAttempt(
        conn,
        'password_resets',
        normalizedEmail,
        resetRecord.attempts
      );
      await conn.commit();
      committed = true;

      if (isInvalidated) {
        throw new ApiError(400, `Mã OTP đặt lại mật khẩu đã bị vô hiệu do ${AUTH_CONSTANTS.OTP_MAX_ATTEMPTS} lần nhập sai. Vui lòng yêu cầu mã mới`);
      }
      throw new ApiError(400, `Mã xác thực OTP không hợp lệ. Bạn còn ${attemptsLeft} lần thử`);
    }

    const user = await userModel.findByEmail(normalizedEmail);
    if (!user) {
      throw new ApiError(404, 'Không tìm thấy tài khoản người dùng');
    }

    // Kiểm tra xóa nguyên tử trên bảng password_resets
    const [delResult] = await conn.query<ResultSetHeader>(
      'DELETE FROM password_resets WHERE email = ? AND code = ?',
      [normalizedEmail, resetRecord.code]
    );
    if (delResult.affectedRows === 0) {
      await conn.rollback();
      committed = true;
      throw new ApiError(400, 'Yêu cầu đặt lại mật khẩu đã được xử lý hoặc hủy bởi một phiên khác');
    }

    // Cập nhật mã băm mật khẩu mới
    await conn.query('UPDATE users SET password_hash = ? WHERE id = ?', [passwordHash, user.id]);

    // Thu hồi tất cả refresh token đang hoạt động để đăng xuất trên mọi thiết bị
    await refreshTokenModel.revokeAllByUser(user.id);

    await conn.commit();
    committed = true;

    return {
      message: 'Mật khẩu đã được đặt lại thành công. Vui lòng đăng nhập bằng mật khẩu mới của bạn',
    };
  } catch (err) {
    if (!committed) {
      await conn.rollback();
    }
    throw err;
  } finally {
    conn.release();
  }
}
