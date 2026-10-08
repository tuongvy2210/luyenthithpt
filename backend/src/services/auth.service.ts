import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import env from '../config/env';
import ApiError from '../utils/ApiError';
import { pool } from '../config/db';
import * as jwtUtil from '../utils/jwt';
import * as userModel from '../models/user.model';
import * as pendingUserModel from '../models/pendingUser.model';
import * as passwordResetModel from '../models/passwordReset.model';
import * as refreshTokenModel from '../models/refreshToken.model';
import * as revokedTokenModel from '../models/revokedToken.model';
import * as mailService from './mail.service';
import { PublicUser } from '../types/express';
import { UserRow } from '../models/user.model';
import { escapeHtml } from '../utils/html.util';
import { ResultSetHeader } from 'mysql2';

// Pre-computed dummy bcrypt hash for timing attack protection during login
const DUMMY_HASH = '$2a$10$wK1YjF1GgXz8.3qH.eDmeuL5.e/aC3QW6Z9BwE.1/D.7g9H6/wK1Y';

interface TokenBundle {
  accessToken: string;
  refreshToken: string;
  tokenType: string;
  expiresIn: number;
}

interface AuthResult extends TokenBundle {
  user: PublicUser;
}

interface RegisterResult {
  email: string;
  expiresAt: Date;
  message: string;
}

interface ForgotPasswordResult {
  email: string;
  expiresAt?: Date;
  message: string;
}

interface RegisterParams {
  fullName: string;
  email: string;
  phone?: string | null;
  password: string;
  grade?: number | null;
}

interface VerifyRegisterParams {
  email?: string;
  code?: string;
  token?: string;
}

interface ResendCodeParams {
  email: string;
}

interface LoginParams {
  identifier: string;
  password: string;
}

interface ForgotPasswordParams {
  email: string;
}

interface ResetPasswordParams {
  email: string;
  code: string;
  newPassword: string;
}

// Create access/refresh token pair and store hashed refresh token in DB
async function issueTokens(userRow: UserRow): Promise<TokenBundle> {
  const accessToken = jwtUtil.signAccessToken(userRow);
  const refreshToken = jwtUtil.signRefreshToken(userRow);
  const decoded = jwtUtil.decode(refreshToken);
  const exp = decoded?.exp;
  await refreshTokenModel.create({
    userId: userRow.id,
    tokenHash: jwtUtil.hashToken(refreshToken),
    expiresAt: new Date((exp as number) * 1000),
  });
  return { accessToken, refreshToken, tokenType: 'Bearer', expiresIn: 86400 };
}

/**
 * Register a new user account:
 * - Check duplicate email & phone in users table.
 * - Save pending registration (with phone and grade) and send OTP.
 */
export async function register({ fullName, email, phone, password, grade }: RegisterParams): Promise<RegisterResult> {
  const normalizedEmail = email.trim().toLowerCase();

  const existingUser = await userModel.findByEmail(normalizedEmail);
  if (existingUser) {
    throw new ApiError(409, 'Email đã được sử dụng');
  }

  const cleanPhone = phone && typeof phone === 'string' && phone.trim() !== '' ? phone.trim() : null;
  if (cleanPhone) {
    const existingPhoneUser = await userModel.findByPhone(cleanPhone);
    if (existingPhoneUser) {
      throw new ApiError(409, 'Số điện thoại đã được sử dụng');
    }
  }

  const cleanGrade = grade !== undefined && grade !== null && (grade as unknown) !== '' ? Number(grade) : null;

  const pending = await pendingUserModel.findByEmail(normalizedEmail);
  if (pending) {
    // Áp dụng thời gian chờ 60 giây giữa các yêu cầu OTP
    if (pending.last_sent_at) {
      const elapsed = (Date.now() - new Date(pending.last_sent_at).getTime()) / 1000;
      if (elapsed >= 0 && elapsed < 60) {
        const waitSeconds = Math.ceil(60 - elapsed);
        throw new ApiError(429, `Vui lòng đợi ${waitSeconds} giây trước khi yêu cầu mã OTP mới`);
      }
    }

    // Từ chối nếu email đang có đăng ký hợp lệ đang chờ xử lý
    if (new Date(pending.expires_at) > new Date() && pending.code && pending.attempts < 5) {
      throw new ApiError(409, 'Email này đang có yêu cầu đăng ký chưa hoàn tất. Vui lòng kiểm tra hộp thư để lấy mã OTP hoặc thử gửi lại mã');
    }
  }

  const passwordHash = await bcrypt.hash(password, env.bcryptRounds);
  const code = crypto.randomInt(100000, 1000000).toString(); // OTP gồm 6 số 
  const token = crypto.randomBytes(32).toString('hex');
  const expiresAt = new Date(Date.now() + 15 * 60 * 1000); // OTP có hiệu lực trong 15 phút
  const now = new Date();

  await pendingUserModel.upsert({
    email: normalizedEmail,
    fullName,
    passwordHash,
    phone: cleanPhone,
    grade: cleanGrade,
    code,
    token,
    expiresAt,
    lastSentAt: now,
  });

  const safeFullName = escapeHtml(fullName);

  // Gửi email xác minh bất đồng bộ trong nền
  mailService
    .sendMail({
      to: normalizedEmail,
      subject: 'THPT AI Account Registration Verification Code',
      html: `<div style="font-family: Arial, sans-serif; padding: 20px; color: #333; max-width: 600px; border: 1px solid #e5e7eb; border-radius: 8px;">
        <h2 style="color: #2563eb; margin-top: 0;">Xác thực tài khoản đăng ký THPT AI</h2>
        <p>Xin chào <strong>${safeFullName}</strong>,</p>
        <p>Mã OTP xác thực tài khoản đăng ký của bạn là:</p>
        <div style="background: #eff6ff; border: 1px dashed #2563eb; padding: 15px; border-radius: 8px; font-size: 28px; font-weight: bold; letter-spacing: 6px; color: #1d4ed8; text-align: center; margin: 20px 0;">
          ${code}
        </div>
        <p>Mã xác thực này có hiệu lực trong <strong>15 phút</strong>.</p>
        <hr style="border: none; border-top: 1px solid #eee; margin: 20px 0;" />
        <p style="font-size: 12px; color: #6b7280;">Nếu bạn không yêu cầu đăng ký này, vui lòng bỏ qua email này.</p>
      </div>`,
    })
    .catch((err: Error) => {
      console.error(`[Mail Async Error] Failed to send verification email to ${normalizedEmail}:`, err.message);
    });

  return {
    email: normalizedEmail,
    expiresAt,
    message: 'Mã OTP xác thực tài khoản đăng ký đã được gửi đến email của bạn. Vui lòng xác thực để hoàn tất tạo tài khoản',
  };
}

/**
 * Xác minh đăng ký qua mã OTP hoặc token:
 * - Sử dụng giao dịch MySQL với khóa theo hàng (SELECT ... FOR UPDATE) để tránh xung đột.
 * - Kiểm tra xóa nguyên tử đảm bảo chỉ có 1 yêu cầu tạo người dùng.
 */
export async function verifyRegister({ email, code, token }: VerifyRegisterParams): Promise<AuthResult> {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    let pending: pendingUserModel.PendingUserRow | null = null;
    if (email) {
      const normalizedEmail = email.trim().toLowerCase();
      if (!code || !String(code).trim()) {
        throw new ApiError(400, 'Cần mã OTP để xác thực');
      }
      const [rows] = await conn.query<pendingUserModel.PendingUserRow[]>(
        'SELECT * FROM pending_users WHERE email = ? FOR UPDATE',
        [normalizedEmail]
      );
      pending = rows[0] || null;
    } else if (token) {
      const [rows] = await conn.query<pendingUserModel.PendingUserRow[]>(
        'SELECT * FROM pending_users WHERE token = ? FOR UPDATE',
        [token]
      );
      pending = rows[0] || null;
    } else {
      throw new ApiError(400, 'Vui lòng cung cấp email và mã xác thực để đăng nhập');
    }

    if (!pending) {
      throw new ApiError(400, 'Không tìm thấy thông tin đăng ký');
    }

    // Kiểm tra nếu OTP đã bị vô hiệu hóa do có >= 5 lần thử thất bại
    if (pending.attempts >= 5 || !pending.code) {
      throw new ApiError(400, 'Mã OTP xác thực đã bị vô hiệu hóa do có 5 lần thử thất bại. Vui lòng yêu cầu mã mới sau thời gian chờ');
    }

    // Kiểm tra nếu OTP đã hết hạn (15 phút)
    if (new Date(pending.expires_at) < new Date()) {
      throw new ApiError(400, 'Mã xác minh đã hết hạn. Vui lòng yêu cầu mã mới');
    }

    // Verify OTP
    if (code) {
      const inputCode = String(code).trim();
      if (inputCode !== pending.code) {
        const newAttempts = pending.attempts + 1;
        if (newAttempts >= 5) {
          // Invalidate OTP but KEEP last_sent_at to maintain 60s cooldown against spam
          await conn.query(
            'UPDATE pending_users SET code = "", attempts = 5, expires_at = NOW() WHERE email = ?',
            [pending.email]
          );
          await conn.commit();
          throw new ApiError(400, 'Mã OTP xác thực đã bị vô hiệu do 5 lần nhập sai. Vui lòng chờ hết thời gian chờ để yêu cầu mã mới');
        } else {
          await conn.query(
            'UPDATE pending_users SET attempts = ? WHERE email = ?',
            [newAttempts, pending.email]
          );
          await conn.commit();
          const remaining = 5 - newAttempts;
          throw new ApiError(400, `Mã OTP xác thực không chính xác. Bạn còn ${remaining} lần thử`);
        }
      }
    }

    // Xóa yêu cầu sau khi xác minh thành công
    const [delResult] = await conn.query<ResultSetHeader>(
      'DELETE FROM pending_users WHERE email = ? AND code = ?',
      [pending.email, pending.code]
    );

    if (delResult.affectedRows === 0) {
      await conn.rollback();
      throw new ApiError(400, 'Yêu cầu xác minh đã được xử lý hoặc hủy bởi một phiên khác');
    }

    // Tạo tài khoản người dùng chính thức trong DB
    const [result] = await conn.query<ResultSetHeader>(
      "INSERT INTO users (full_name, email, password_hash, phone, grade, role) VALUES (?, ?, ?, ?, ?, 'STUDENT')",
      [pending.full_name, pending.email, pending.password_hash, pending.phone ?? null, pending.grade ?? null]
    );
    const userId = result.insertId;

    await conn.commit();

    const userRow = await userModel.findById(userId);
    const tokens = await issueTokens(userRow!);

    return {
      user: userModel.toPublic(userRow!),
      ...tokens,
    };
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

/**
* Gửi lại mã OTP xác minh:
* - Độc lập với upsert (chỉ cập nhật mã, token, expiresAt, lastSentAt).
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

  // Check 60-second cooldown between requests
  if (pending.last_sent_at) {
    const elapsed = (Date.now() - new Date(pending.last_sent_at).getTime()) / 1000;
    if (elapsed >= 0 && elapsed < 60) {
      const waitSeconds = Math.ceil(60 - elapsed);
      throw new ApiError(429, `Vui lòng đợi ${waitSeconds} giây trước khi yêu cầu mã OTP mới`);
    }
  }

  const code = crypto.randomInt(100000, 1000000).toString();
  const token = crypto.randomBytes(32).toString('hex');
  const expiresAt = new Date(Date.now() + 15 * 60 * 1000);
  const now = new Date();

  // Update only OTP code fields, preserving password_hash
  await pendingUserModel.updateCode({
    email: normalizedEmail,
    code,
    token,
    expiresAt,
    lastSentAt: now,
  });

  const safeFullName = escapeHtml(pending.full_name);

  // Resend email
  mailService
    .sendMail({
      to: normalizedEmail,
      subject: 'Gửi lại Mã Xác Minh Đăng Ký THPT AI',
      html: `<div style="font-family: Arial, sans-serif; padding: 20px; color: #333; max-width: 600px; border: 1px solid #e5e7eb; border-radius: 8px;">
        <h2 style="color: #2563eb; margin-top: 0;">Mã OTP xác minh đăng ký</h2>
        <p>Xin chào <strong>${safeFullName}</strong>,</p>
        <p>Mã OTP xác minh mới của bạn là:</p>
        <div style="background: #eff6ff; border: 1px dashed #2563eb; padding: 15px; border-radius: 8px; font-size: 28px; font-weight: bold; letter-spacing: 6px; color: #1d4ed8; text-align: center; margin: 20px 0;">
          ${code}
        </div>
        <p>Mã này có hiệu lực trong <strong>15 phút</strong>.</p>
      </div>`,
    })
    .catch((err: Error) => {
      console.error(`[Mail Async Error] Failed to resend email to ${normalizedEmail}:`, err.message);
    });

  return {
    email: normalizedEmail,
    expiresAt,
    message: 'Mã OTP xác minh đã được gửi lại đến email của bạn',
  };
}

/**
* Quên mật khẩu
* - Áp dụng thời gian chờ 60 giây cho mỗi email.
* - Bảo vệ việc liệt kê người dùng bằng cách trả về kết quả thành công ngay cả khi người dùng không tồn tại.
* - Gửi mã OTP đặt lại mật khẩu qua email.
 */
export async function forgotPassword({ email }: ForgotPasswordParams): Promise<ForgotPasswordResult> {
  const normalizedEmail = email.trim().toLowerCase();
  const user = await userModel.findByEmail(normalizedEmail);

  // Check 60-second cooldown
  const existingReset = await passwordResetModel.findByEmail(normalizedEmail);
  if (existingReset && existingReset.last_sent_at) {
    const elapsed = (Date.now() - new Date(existingReset.last_sent_at).getTime()) / 1000;
    if (elapsed >= 0 && elapsed < 60) {
      const waitSeconds = Math.ceil(60 - elapsed);
      throw new ApiError(429, `Vui lòng đợi ${waitSeconds} giây trước khi yêu cầu mã OTP đặt lại mật khẩu mới`);
    }
  }

  // User Enumeration Protection: Nếu người dùng không tồn tại, trả về thông báo thành công chung
  if (!user) {
    return {
      email: normalizedEmail,
      message: 'Nếu có tài khoản với email đó, mã OTP đặt lại mật khẩu đã được gửi',
    };
  }

  const code = crypto.randomInt(100000, 1000000).toString();
  const token = crypto.randomBytes(32).toString('hex');
  const expiresAt = new Date(Date.now() + 15 * 60 * 1000); // 15 minutes
  const now = new Date();

  await passwordResetModel.upsert({
    email: normalizedEmail,
    code,
    token,
    expiresAt,
    lastSentAt: now,
  });

  const safeFullName = escapeHtml(user.full_name);

  mailService
    .sendMail({
      to: normalizedEmail,
      subject: 'Mã xác minh đặt lại mật khẩu THPT AI',
      html: `<div style="font-family: Arial, sans-serif; padding: 20px; color: #333; max-width: 600px; border: 1px solid #e5e7eb; border-radius: 8px;">
        <h2 style="color: #dc2626; margin-top: 0;">Mã OTP đặt lại mật khẩu</h2>
        <p>Xin chào <strong>${safeFullName}</strong>,</p>
        <p>Mã OTP xác thực để đặt lại mật khẩu của bạn là:</p>
        <div style="background: #fef2f2; border: 1px dashed #dc2626; padding: 15px; border-radius: 8px; font-size: 28px; font-weight: bold; letter-spacing: 6px; color: #991b1b; text-align: center; margin: 20px 0;">
          ${code}
        </div>
        <p>Mã xác thực này có hiệu lực trong <strong>15 phút</strong>.</p>
        <hr style="border: none; border-top: 1px solid #eee; margin: 20px 0;" />
        <p style="font-size: 12px; color: #6b7280;">Nếu bạn không yêu cầu đặt lại mật khẩu, vui lòng bảo mật tài khoản của bạn ngay lập tức.</p>
      </div>`,
    })
    .catch((err: Error) => {
      console.error(`[Mail Async Error] Failed to send password reset email to ${normalizedEmail}:`, err.message);
    });

  return {
    email: normalizedEmail,
    expiresAt,
    message: 'Mã OTP đặt lại mật khẩu đã được gửi đến email của bạn',
  };
}

/**
* * Đặt lại mật khẩu với mã OTP:
* - Sử dụng giao dịch MySQL với SELECT ... FOR UPDATE.
* - Tối đa 5 lần thử trước khi mã OTP bị vô hiệu.
* - Kiểm tra và xóa nguyên tử trên password_resets.
* - Thu hồi tất cả token làm mới đang hoạt động để bảo mật.
 */
export async function resetPassword({ email, code, newPassword }: ResetPasswordParams): Promise<{ message: string }> {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const normalizedEmail = email.trim().toLowerCase();
    const inputCode = String(code).trim();

    const [rows] = await conn.query<passwordResetModel.PasswordResetRow[]>(
      'SELECT * FROM password_resets WHERE email = ? FOR UPDATE',
      [normalizedEmail]
    );
    const resetRecord = rows[0] || null;

    if (!resetRecord) {
      throw new ApiError(400, 'Không tìm thấy yêu cầu đặt lại mật khẩu hoặc email không hợp lệ');
    }

    if (resetRecord.attempts >= 5 || !resetRecord.code) {
      throw new ApiError(400, 'Mã OTP đặt lại mật khẩu đã bị vô hiệu do 5 lần nhập sai. Vui lòng yêu cầu mã mới');
    }

    if (new Date(resetRecord.expires_at) < new Date()) {
      throw new ApiError(400, 'Mã OTP đặt lại mật khẩu đã hết hạn. Vui lòng yêu cầu mã mới');
    }

    if (inputCode !== resetRecord.code) {
      const newAttempts = resetRecord.attempts + 1;
      if (newAttempts >= 5) {
        await conn.query(
          'UPDATE password_resets SET code = "", attempts = 5, expires_at = NOW() WHERE email = ?',
          [normalizedEmail]
        );
        await conn.commit();
        throw new ApiError(400, 'Mã OTP đặt lại mật khẩu đã bị vô hiệu do 5 lần nhập sai. Vui lòng yêu cầu mã mới');
      } else {
        await conn.query(
          'UPDATE password_resets SET attempts = ? WHERE email = ?',
          [newAttempts, normalizedEmail]
        );
        await conn.commit();
        const remaining = 5 - newAttempts;
        throw new ApiError(400, `Mã xác thực OTP không hợp lệ. Bạn còn ${remaining} lần thử`);
      }
    }

    const user = await userModel.findByEmail(normalizedEmail);
    if (!user) {
      throw new ApiError(404, 'Không tìm thấy tài khoản người dùng');
    }

    // Atomic delete check on password_resets table
    const [delResult] = await conn.query<ResultSetHeader>(
      'DELETE FROM password_resets WHERE email = ? AND code = ?',
      [normalizedEmail, resetRecord.code]
    );
    if (delResult.affectedRows === 0) {
      await conn.rollback();
      throw new ApiError(400, 'Yêu cầu đặt lại mật khẩu đã được xử lý hoặc hủy bởi một phiên khác');
    }

    // Update password hash
    const passwordHash = await bcrypt.hash(newPassword, env.bcryptRounds);
    await conn.query('UPDATE users SET password_hash = ? WHERE id = ?', [passwordHash, user.id]);

    // Revoke all active refresh tokens so user is logged out everywhere
    await refreshTokenModel.revokeAllByUser(user.id);

    await conn.commit();

    return {
      message: 'Mật khẩu đã được đặt lại thành công. Vui lòng đăng nhập bằng mật khẩu mới của bạn',
    };
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

/**
* Đăng nhập người dùng:
* Hỗ trợ đăng nhập qua email HOẶC số điện thoại (định danh).
* Bảo vệ chống tấn công Timing: Luôn chạy bcrypt.compare với DUMMY_HASH khi không tìm thấy định danh.
 */
export async function login({ identifier, password }: LoginParams): Promise<AuthResult> {
  const cleanIdentifier = identifier.trim();
  let row: UserRow | null = null;

  if (cleanIdentifier.includes('@')) {
    row = await userModel.findByEmail(cleanIdentifier.toLowerCase());
  } else {
    row = await userModel.findByPhone(cleanIdentifier);
  }

  const hashToCompare = row ? row.password_hash : DUMMY_HASH;
  const valid = await bcrypt.compare(password, hashToCompare);

  if (!row || !valid) {
    throw new ApiError(401, 'Tài khoản hoặc mật khẩu không chính xác');
  }
  if (!row.is_active) {
    throw new ApiError(403, 'Tài khoản đã bị khóa');
  }
  const tokens = await issueTokens(row);
  return { user: userModel.toPublic(row), ...tokens };
}

export async function refresh(refreshToken: string): Promise<AuthResult> {
  let payload;
  try {
    payload = jwtUtil.verifyRefreshToken(refreshToken);
  } catch {
    throw new ApiError(401, 'Refresh token không hợp lệ');
  }

  const tokenHash = jwtUtil.hashToken(refreshToken);
  const stored = await refreshTokenModel.findByHash(tokenHash);
  if (!stored || String(stored.user_id) !== payload.sub) {
    throw new ApiError(401, 'Refresh token không hợp lệ');
  }
  if (stored.revoked_at) {
    await refreshTokenModel.revokeAllByUser(stored.user_id);
    throw new ApiError(401, 'Refresh token đã bị thu hồi. Vui lòng đăng nhập lại');
  }

  const row = await userModel.findById(stored.user_id);
  if (!row || !row.is_active) throw new ApiError(401, 'Không tìm thấy tài khoản');

  await refreshTokenModel.revokeByHash(tokenHash);
  const tokens = await issueTokens(row);
  return { user: userModel.toPublic(row), ...tokens };
}

export async function logout(accessToken: string): Promise<{ message: string }> {
  if (!accessToken) {
    return { message: 'Đăng xuất thành công' };
  }
  let payload: jwtUtil.AccessTokenPayload;
  try {
    payload = jwtUtil.verifyAccessToken(accessToken);
  } catch {
    return { message: 'Đăng xuất thành công' };
  }

  if (payload && payload.jti) {
    const expiresAt = payload.exp ? new Date(payload.exp * 1000) : new Date(Date.now() + 86400 * 1000);
    await revokedTokenModel.revoke(payload.jti, expiresAt);
  }

  return { message: 'Đăng xuất thành công' };
}
