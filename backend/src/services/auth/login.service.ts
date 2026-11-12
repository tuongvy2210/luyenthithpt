import bcrypt from 'bcryptjs';
import env from '../../config/env';
import ApiError from '../../utils/ApiError';
import * as userModel from '../../models/user.model';
import { UserRow } from '../../models/user.model';
import { normalizePhone } from '../../utils/phone.util';
import { AuthResult, issueTokens } from './token.service';

// Sinh DUMMY_HASH một lần khi khởi động với cùng work factor/cost env.bcryptRounds để bảo vệ chống tấn công Timing
export const DUMMY_HASH = bcrypt.hashSync('dummy_timing_protection_password', env.bcryptRounds);

/** Cổng đăng nhập: học sinh (trang người dùng) hoặc quản trị (/admin/login) */
export type LoginPortal = 'student' | 'admin';

export interface LoginParams {
  identifier: string;
  password: string;
  portal?: LoginPortal;
}

/**
 * Đăng nhập người dùng:
 * - Hỗ trợ đăng nhập qua email HOẶC số điện thoại (định danh).
 * - Tự động chuẩn hóa số điện thoại (+84, 84, ký tự phân cách).
 * - Bảo vệ chống tấn công Timing: Luôn chạy bcrypt.compare với DUMMY_HASH khi không tìm thấy định danh.
 */
export async function login({ identifier, password, portal = 'student' }: LoginParams): Promise<AuthResult> {
  const cleanIdentifier = identifier.trim();
  let row: UserRow | null = null;

  if (cleanIdentifier.includes('@')) {
    row = await userModel.findByEmail(cleanIdentifier.toLowerCase());
  } else {
    const normalizedPhone = normalizePhone(cleanIdentifier) || cleanIdentifier;
    row = await userModel.findByPhone(normalizedPhone);
  }

  const hashToCompare = row ? row.password_hash : DUMMY_HASH;
  const valid = await bcrypt.compare(password, hashToCompare);

  const isWrongPortal =
    (portal === 'admin' && row?.role !== 'ADMIN') ||
    (portal === 'student' && row?.role === 'ADMIN');

  if (!row || !valid || isWrongPortal) {
    throw new ApiError(401, 'Tài khoản hoặc mật khẩu không chính xác');
  }
  if (!row.is_active) {
    throw new ApiError(403, 'Tài khoản đã bị khóa');
  }
  const tokens = await issueTokens(row);
  return { user: userModel.toPublic(row), ...tokens };
}
