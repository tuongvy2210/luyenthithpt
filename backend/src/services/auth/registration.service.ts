import bcrypt from 'bcryptjs';
import { ResultSetHeader } from 'mysql2';
import env from '../../config/env';
import ApiError from '../../utils/ApiError';
import { pool } from '../../config/db';
import * as userModel from '../../models/user.model';
import * as pendingUserModel from '../../models/pendingUser.model';
import * as mailService from '../mail.service';
import { hashSecret, timingSafeCompare } from '../../utils/crypto.util';
import { AUTH_CONSTANTS } from '../../constants/auth.constants';
import { normalizePhone } from '../../utils/phone.util';
import logger from '../../utils/logger';
import {
  getRegistrationOtpEmail,
  getResendOtpEmail,
} from '../../templates/mail.templates';
import { assertCooldown, generateOtp, consumeOtpAttempt } from './otp.helpers';
import { AuthResult, issueTokens } from './token.service';

export interface RegisterResult {
  email: string;
  expiresAt: Date;
  message: string;
}

export interface RegisterParams {
  fullName: string;
  email: string;
  phone?: string | null;
  password: string;
  grade?: number | null;
}

export interface VerifyRegisterParams {
  email: string;
  code: string;
}

export interface ResendCodeParams {
  email: string;
}

/**
 * Đăng ký tài khoản người dùng mới:
 * - Kiểm tra trùng lặp email & số điện thoại đồng thời bằng Promise.all.
 * - Chuẩn hóa số điện thoại theo định dạng chuẩn Việt Nam (+84, 84, ký tự phân cách).
 * - Lưu đăng ký chờ và gửi OTP xác thực có retry.
 */
export async function register({ fullName, email, phone, password, grade }: RegisterParams): Promise<RegisterResult> {
  const normalizedEmail = email.trim().toLowerCase();
  const cleanPhone = normalizePhone(phone);
  const cleanGrade = typeof grade === 'number' ? grade : null;

  // Thực thi song song các truy vấn kiểm tra trùng lặp email và số điện thoại
  const [existingUser, existingPhoneUser, pendingPhoneUser, pending] = await Promise.all([
    userModel.findByEmail(normalizedEmail),
    cleanPhone ? userModel.findByPhone(cleanPhone) : Promise.resolve(null),
    cleanPhone ? pendingUserModel.findByPhone(cleanPhone) : Promise.resolve(null),
    pendingUserModel.findByEmail(normalizedEmail),
  ]);

  if (existingUser) {
    throw new ApiError(409, 'Email đã được sử dụng');
  }

  if (existingPhoneUser) {
    throw new ApiError(409, 'Số điện thoại đã được sử dụng');
  }

  if (
    pendingPhoneUser &&
    pendingPhoneUser.email !== normalizedEmail &&
    new Date(pendingPhoneUser.expires_at) > new Date() &&
    pendingPhoneUser.code &&
    pendingPhoneUser.attempts < AUTH_CONSTANTS.OTP_MAX_ATTEMPTS
  ) {
    throw new ApiError(409, 'Số điện thoại này đang có yêu cầu đăng ký chưa hoàn tất');
  }

  if (pending) {
    assertCooldown(pending.last_sent_at);

    // Từ chối nếu email đang có đăng ký hợp lệ đang chờ xử lý
    if (new Date(pending.expires_at) > new Date() && pending.code && pending.attempts < AUTH_CONSTANTS.OTP_MAX_ATTEMPTS) {
      throw new ApiError(409, 'Email này đang có yêu cầu đăng ký chưa hoàn tất. Vui lòng kiểm tra hộp thư để lấy mã OTP hoặc thử gửi lại mã');
    }
  }

  const passwordHash = await bcrypt.hash(password, env.bcryptRounds);
  const { code, expiresAt } = generateOtp();
  const now = new Date();

  await pendingUserModel.upsert({
    email: normalizedEmail,
    fullName,
    passwordHash,
    phone: cleanPhone,
    grade: cleanGrade,
    code: hashSecret(code),
    expiresAt,
    lastSentAt: now,
  });

  // Gửi email xác minh bất đồng bộ có cơ chế thử lại và ghi log có cấu trúc
  mailService
    .sendMailWithRetry({
      to: normalizedEmail,
      subject: 'Mã xác thực đăng ký tài khoản THPT AI',
      html: getRegistrationOtpEmail(fullName, code),
    })
    .catch((err: Error) => {
      logger.error('Gửi email xác thực đăng ký không thành công', err, { email: normalizedEmail });
    });

  return {
    email: normalizedEmail,
    expiresAt,
    message: 'Mã OTP xác thực tài khoản đăng ký đã được gửi đến email của bạn. Vui lòng xác thực để hoàn tất tạo tài khoản',
  };
}

/**
 * Xác minh đăng ký qua mã OTP:
 * - Sử dụng giao dịch MySQL với khóa theo hàng (SELECT ... FOR UPDATE) để tránh xung đột.
 * - Kiểm tra xóa nguyên tử đảm bảo chỉ có 1 yêu cầu tạo người dùng.
 */
export async function verifyRegister({ email, code }: VerifyRegisterParams): Promise<AuthResult> {
  if (!email || !code || !String(code).trim()) {
    throw new ApiError(400, 'Vui lòng cung cấp email và mã OTP xác thực');
  }

  const normalizedEmail = email.trim().toLowerCase();
  const inputCode = String(code).trim();

  const conn = await pool.getConnection();
  let committed = false;
  try {
    await conn.beginTransaction();

    const [rows] = await conn.query<pendingUserModel.PendingUserRow[]>(
      'SELECT * FROM pending_users WHERE email = ? FOR UPDATE',
      [normalizedEmail]
    );
    const pending = rows[0] || null;

    if (!pending) {
      throw new ApiError(400, 'Không tìm thấy thông tin đăng ký');
    }

    // Kiểm tra nếu OTP đã bị vô hiệu hóa do có >= 5 lần thử thất bại
    if (pending.attempts >= AUTH_CONSTANTS.OTP_MAX_ATTEMPTS || !pending.code) {
      throw new ApiError(400, `Mã OTP xác thực đã bị vô hiệu hóa do có ${AUTH_CONSTANTS.OTP_MAX_ATTEMPTS} lần thử thất bại. Vui lòng yêu cầu mã mới sau thời gian chờ`);
    }

    // Kiểm tra nếu OTP đã hết hạn (15 phút)
    if (new Date(pending.expires_at) < new Date()) {
      throw new ApiError(400, 'Mã xác minh đã hết hạn. Vui lòng yêu cầu mã mới');
    }

    // Xác thực OTP an toàn chống Timing Attack (so sánh trực tiếp mã băm SHA-256)
    if (!timingSafeCompare(pending.code, hashSecret(inputCode))) {
      const { isInvalidated, attemptsLeft } = await consumeOtpAttempt(
        conn,
        'pending_users',
        pending.email,
        pending.attempts
      );
      await conn.commit();
      committed = true;

      if (isInvalidated) {
        throw new ApiError(400, `Mã OTP xác thực đã bị vô hiệu do ${AUTH_CONSTANTS.OTP_MAX_ATTEMPTS} lần nhập sai. Vui lòng chờ hết thời gian chờ để yêu cầu mã mới`);
      }
      throw new ApiError(400, `Mã OTP xác thực không chính xác. Bạn còn ${attemptsLeft} lần thử`);
    }

    // Xóa yêu cầu sau khi xác minh thành công
    const [delResult] = await conn.query<ResultSetHeader>(
      'DELETE FROM pending_users WHERE email = ? AND code = ?',
      [pending.email, pending.code]
    );

    if (delResult.affectedRows === 0) {
      await conn.rollback();
      committed = true;
      throw new ApiError(400, 'Yêu cầu xác minh đã được xử lý hoặc hủy bởi một phiên khác');
    }

    // Tạo tài khoản người dùng chính thức trong DB
    const [result] = await conn.query<ResultSetHeader>(
      "INSERT INTO users (full_name, email, password_hash, phone, grade, role) VALUES (?, ?, ?, ?, ?, 'STUDENT')",
      [pending.full_name, pending.email, pending.password_hash, pending.phone ?? null, pending.grade ?? null]
    );
    const userId = result.insertId;

    await conn.commit();
    committed = true;

    const userRow = await userModel.findById(userId);
    if (!userRow) {
      throw new ApiError(500, 'Không tìm thấy thông tin tài khoản sau khi tạo');
    }
    const tokens = await issueTokens(userRow);

    return {
      user: userModel.toPublic(userRow),
      ...tokens,
    };
  } catch (err: unknown) {
    if (!committed) {
      await conn.rollback();
    }
    const dbErr = err as { code?: string; errno?: number; message?: string };
    if (dbErr.code === 'ER_DUP_ENTRY' || dbErr.errno === 1062) {
      const errMsg = dbErr.message || '';
      if (errMsg.includes('uq_users_phone') || errMsg.includes('phone')) {
        throw new ApiError(409, 'Số điện thoại đã được sử dụng bởi một tài khoản khác');
      }
      if (errMsg.includes('uq_users_email') || errMsg.includes('email')) {
        throw new ApiError(409, 'Email đã được sử dụng bởi một tài khoản khác');
      }
      throw new ApiError(409, 'Email hoặc số điện thoại đã được sử dụng');
    }
    throw err;
  } finally {
    conn.release();
  }
}

/**
 * Gửi lại mã OTP xác minh:
 * - Độc lập với upsert (chỉ cập nhật mã, expiresAt, lastSentAt).
 * - Không đọc hoặc ghi đè password_hash.
 */
export async function resendVerificationCode({ email }: ResendCodeParams): Promise<RegisterResult> {
  const normalizedEmail = email.trim().toLowerCase();

  const existingUser = await userModel.findByEmail(normalizedEmail);
  if (existingUser) {
    throw new ApiError(409, 'Tài khoản này đã được xác minh và kích hoạt');
  }

  const pending = await pendingUserModel.findByEmail(normalizedEmail);
  if (!pending) {
    throw new ApiError(404, 'Không tìm thấy đăng ký nào cho email này');
  }

  assertCooldown(pending.last_sent_at);

  const { code, expiresAt } = generateOtp();
  const now = new Date();

  // Chỉ cập nhật các trường mã OTP (lưu hash), giữ nguyên password_hash
  await pendingUserModel.updateCode({
    email: normalizedEmail,
    code: hashSecret(code),
    expiresAt,
    lastSentAt: now,
  });

  // Gửi lại email xác minh có cơ chế thử lại và ghi log có cấu trúc
  mailService
    .sendMailWithRetry({
      to: normalizedEmail,
      subject: 'Mã xác minh đăng ký tài khoản THPT AI (Gửi lại)',
      html: getResendOtpEmail(pending.full_name, code),
    })
    .catch((err: Error) => {
      logger.error('Gửi lại email xác minh không thành công', err, { email: normalizedEmail });
    });

  return {
    email: normalizedEmail,
    expiresAt,
    message: 'Mã OTP xác minh đã được gửi lại đến email của bạn',
  };
}
