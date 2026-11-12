import { OAuth2Client } from 'google-auth-library';
import env from '../../config/env';
import ApiError from '../../utils/ApiError';
import * as userModel from '../../models/user.model';
import { pool } from '../../config/db';
import { ResultSetHeader } from 'mysql2';
import { AuthResult, issueTokens } from './token.service';

const oauth2Client = new OAuth2Client(
  env.google.clientId,
  env.google.clientSecret,
  env.google.callbackUrl,
);

export interface GoogleUserInfo {
  googleId: string;
  email: string;
  fullName: string;
  avatarUrl: string | null;
}

/**
 * Tạo URL chuyển hướng đến trang đăng nhập Google.
 */
export function getGoogleAuthUrl(): string {
  return oauth2Client.generateAuthUrl({
    access_type: 'offline',
    scope: [
      'https://www.googleapis.com/auth/userinfo.profile',
      'https://www.googleapis.com/auth/userinfo.email',
      'openid',
    ],
    prompt: 'select_account',
  });
}

/**
 * Đổi authorization code lấy thông tin người dùng từ Google.
 */
export async function getGoogleUserFromCode(code: string): Promise<GoogleUserInfo> {
  let tokens;
  try {
    const { tokens: t } = await oauth2Client.getToken(code);
    tokens = t;
  } catch {
    throw new ApiError(400, 'Authorization code không hợp lệ hoặc đã hết hạn');
  }

  if (!tokens.id_token) {
    throw new ApiError(400, 'Không nhận được id_token từ Google');
  }

  let payload;
  try {
    const ticket = await oauth2Client.verifyIdToken({
      idToken: tokens.id_token,
      audience: env.google.clientId,
    });
    payload = ticket.getPayload();
  } catch {
    throw new ApiError(400, 'Xác thực id_token từ Google thất bại');
  }

  if (!payload || !payload.sub || !payload.email) {
    throw new ApiError(400, 'Không lấy được thông tin người dùng từ Google');
  }

  if (payload.email_verified === false) {
    throw new ApiError(400, 'Email tài khoản Google chưa được xác minh');
  }

  return {
    googleId: payload.sub,
    email: payload.email.toLowerCase(),
    fullName: payload.name || payload.email.split('@')[0],
    avatarUrl: payload.picture ?? null,
  };
}

/**
 * Đăng nhập hoặc tạo tài khoản mới dựa trên thông tin từ Google:
 * - Nếu đã tồn tại google_id  → đăng nhập trực tiếp.
 * - Nếu email đã tồn tại nhưng chưa liên kết  → liên kết tự động và đăng nhập.
 * - Nếu chưa có tài khoản nào  → tạo mới và đăng nhập.
 */
export async function loginOrRegisterWithGoogle(info: GoogleUserInfo): Promise<AuthResult> {
  // 1. Tìm user theo google_id
  let row = await userModel.findByGoogleId(info.googleId);

  if (row) {
    // Cập nhật avatar nếu mới nhất từ Google
    if (info.avatarUrl && row.avatar_url !== info.avatarUrl) {
      await userModel.updateProfile(row.id, { avatarUrl: info.avatarUrl });
      row.avatar_url = info.avatarUrl;
    }
  } else {
    // 2. Thử tìm theo email
    const existingByEmail = await userModel.findByEmail(info.email);

    if (existingByEmail) {
      // Liên kết google_id vào tài khoản email đã có
      await userModel.linkGoogleId(existingByEmail.id, info.googleId, info.avatarUrl);
      const updated = await userModel.findById(existingByEmail.id);
      if (!updated) throw new ApiError(500, 'Lỗi hệ thống khi liên kết tài khoản Google');
      row = updated;
    } else {
      // 3. Tạo tài khoản mới
      const [result] = await pool.query<ResultSetHeader>(
        "INSERT INTO users (full_name, email, google_id, avatar_url, password_hash, role, is_active) VALUES (?, ?, ?, ?, '', 'STUDENT', 1)",
        [info.fullName, info.email, info.googleId, info.avatarUrl],
      );
      const newUser = await userModel.findById(result.insertId);
      if (!newUser) throw new ApiError(500, 'Lỗi hệ thống khi tạo tài khoản mới');
      row = newUser;
    }
  }

  if (!row.is_active) {
    throw new ApiError(403, 'Tài khoản đã bị khóa. Vui lòng liên hệ quản trị viên');
  }

  // Google OAuth chỉ dành cho cổng học sinh; từ chối chung để không lộ thông tin tài khoản quản trị
  if (row.role === 'ADMIN') {
    throw new ApiError(401, 'Không thể đăng nhập bằng Google');
  }

  const tokens = await issueTokens(row);
  return { user: userModel.toPublic(row), ...tokens };
}
