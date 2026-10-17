import crypto from 'crypto';
import { hashSecret } from '../../utils/crypto.util';
import { AuthResult } from './token.service';

interface OAuthExchangeEntry {
  authResult: AuthResult;
  expiresAt: number;
}

// Bộ nhớ tạm lưu trữ short-lived one-time code (key là băm SHA-256 của code)
const exchangeStore = new Map<string, OAuthExchangeEntry>();

// Thời gian sống mặc định của exchange code: 60 giây (đủ để trình duyệt redirect và FE gửi request POST exchange)
const DEFAULT_TTL_SECONDS = 60;

// Dọn dẹp định kỳ các exchange code đã quá hạn mỗi 60 giây
setInterval(() => {
  const now = Date.now();
  for (const [key, entry] of exchangeStore.entries()) {
    if (entry.expiresAt <= now) {
      exchangeStore.delete(key);
    }
  }
}, 60_000).unref();

/**
 * Tạo mã trao đổi dùng 1 lần (one-time code) sau khi xác thực Google thành công.
 * Backend trả mã này về frontend qua URL query string thay vì trực tiếp để lộ accessToken/refreshToken.
 */
export function createOAuthExchangeCode(authResult: AuthResult, ttlSeconds = DEFAULT_TTL_SECONDS): string {
  // Sinh 32 bytes ngẫu nhiên (64 ký tự hex) với entropy rất cao
  const rawCode = crypto.randomBytes(32).toString('hex');
  const hashedKey = hashSecret(rawCode);
  const expiresAt = Date.now() + ttlSeconds * 1000;

  exchangeStore.set(hashedKey, {
    authResult,
    expiresAt,
  });

  return rawCode;
}

/**
 * Đổi mã xác thực 1 lần lấy JWT tokens và thông tin tài khoản.
 * Mã chỉ sử dụng được DUY NHẤT 1 LẦN (bị xoá ngay lập tức khi gọi).
 */
export function exchangeOAuthCode(rawCode: string): AuthResult | null {
  if (!rawCode || typeof rawCode !== 'string') {
    return null;
  }

  const trimmed = rawCode.trim();
  if (trimmed.length < 16 || trimmed.length > 128) {
    return null;
  }

  const hashedKey = hashSecret(trimmed);
  const entry = exchangeStore.get(hashedKey);

  if (!entry) {
    return null;
  }

  // Xoá ngay lập tức để chống replay attack
  exchangeStore.delete(hashedKey);

  // Kiểm tra thời hạn hiệu lực
  if (Date.now() > entry.expiresAt) {
    return null;
  }

  return entry.authResult;
}
