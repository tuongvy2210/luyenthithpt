import env from '../../config/env';
import ApiError from '../../utils/ApiError';
import * as jwtUtil from '../../utils/jwt';
import * as userModel from '../../models/user.model';
import * as refreshTokenModel from '../../models/refreshToken.model';
import * as revokedTokenModel from '../../models/revokedToken.model';
import { UserRow } from '../../models/user.model';
import { PublicUser } from '../../types/express';

export interface TokenBundle {
  accessToken: string;
  refreshToken: string;
  tokenType: string;
  expiresIn: number;
}

export interface AuthResult extends TokenBundle {
  user: PublicUser;
}

export interface LogoutParams {
  accessToken?: string;
  refreshToken?: string;
  userId?: number;
  allDevices?: boolean;
}

/**
 * Tạo cặp access/refresh token và lưu refresh token đã hash vào DB
 */
export async function issueTokens(userRow: UserRow): Promise<TokenBundle> {
  const accessToken = jwtUtil.signAccessToken(userRow);
  const refreshToken = jwtUtil.signRefreshToken(userRow);
  const decoded = jwtUtil.decode(refreshToken);
  const exp = typeof decoded?.exp === 'number' ? decoded.exp : Math.floor(Date.now() / 1000) + 7 * 86400;
  await refreshTokenModel.create({
    userId: userRow.id,
    tokenHash: jwtUtil.hashToken(refreshToken),
    expiresAt: new Date(exp * 1000),
  });
  return {
    accessToken,
    refreshToken,
    tokenType: 'Bearer',
    expiresIn: env.jwt.accessExpiresInSeconds,
  };
}

/**
 * Cấp mới cặp token qua Refresh Token (Token Rotation):
 * - Thu hồi nguyên tử (Atomic Revocation) refresh token cũ trước khi cấp mới.
 * - Phát hiện Token Reuse để bảo vệ tài khoản khi token bị đánh cắp.
 */
export async function refresh(refreshToken: string): Promise<AuthResult> {
  let payload: jwtUtil.RefreshTokenPayload;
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

  // Nếu token đã bị thu hồi từ trước: phát hiện Token Reuse -> thu hồi toàn bộ token của user để bảo vệ tài khoản
  if (stored.revoked_at) {
    await refreshTokenModel.revokeAllByUser(stored.user_id);
    throw new ApiError(401, 'Refresh token đã bị thu hồi. Vui lòng đăng nhập lại');
  }

  if (new Date(stored.expires_at) < new Date()) {
    throw new ApiError(401, 'Refresh token đã hết hạn. Vui lòng đăng nhập lại');
  }

  // Thu hồi nguyên tử (Atomic Revocation) TRƯỚC KHI cấp token mới:
  // Nếu có 2 request đồng thời cùng dùng một token, chỉ duy nhất 1 request cập nhật thành công (affectedRows > 0).
  const revoked = await refreshTokenModel.revokeByHash(tokenHash, Number(payload.sub));
  if (!revoked) {
    throw new ApiError(401, 'Refresh token đã được sử dụng');
  }

  const row = await userModel.findById(stored.user_id);
  if (!row || !row.is_active) throw new ApiError(401, 'Không tìm thấy tài khoản');

  const tokens = await issueTokens(row);
  return { user: userModel.toPublic(row), ...tokens };
}

/**
 * Đăng xuất tài khoản:
 * - Thu hồi Access Token (jti blacklist).
 * - Thu hồi Refresh Token phiên hiện tại hoặc toàn bộ thiết bị nếu có cờ allDevices.
 */
export async function logout({
  accessToken,
  refreshToken,
  userId,
  allDevices = false,
}: LogoutParams): Promise<{ message: string }> {
  let targetUserId = userId;

  if (accessToken) {
    try {
      const payload = jwtUtil.verifyAccessToken(accessToken);
      if (payload && payload.jti) {
        const expiresAt = payload.exp
          ? new Date(payload.exp * 1000)
          : new Date(Date.now() + env.jwt.accessExpiresInSeconds * 1000);
        await revokedTokenModel.revoke(payload.jti, expiresAt);
      }
      if (!targetUserId && payload?.sub) {
        targetUserId = Number(payload.sub);
      }
    } catch {
      // Access token có thể đã hết hạn nhưng vẫn tiếp tục thu hồi refresh token nếu có thể
    }
  }

  // Thu hồi refresh token để ngăn việc tiếp tục gọi /api/auth/refresh lấy phiên mới
  if (targetUserId && allDevices) {
    // Thu hồi tất cả refresh token của người dùng trên toàn bộ thiết bị khi có cờ allDevices
    await refreshTokenModel.revokeAllByUser(targetUserId);
  } else if (refreshToken) {
    // Thu hồi đúng refresh token của phiên hiện tại, kèm kiểm tra targetUserId nếu có
    const tokenHash = jwtUtil.hashToken(refreshToken);
    await refreshTokenModel.revokeByHash(tokenHash, targetUserId);
  }
  // Lưu ý: Nếu client chỉ gửi accessToken (theo API_CONTRACT) mà không gửi refreshToken và allDevices = false,
  // hệ thống chỉ thu hồi Access Token (jti) của phiên này, giữ nguyên các phiên của thiết bị khác.

  return { message: 'Đăng xuất thành công' };
}
