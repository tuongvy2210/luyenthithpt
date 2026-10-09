import { Request, Response, NextFunction } from 'express';
import asyncHandler from '../utils/asyncHandler';
import ApiError from '../utils/ApiError';
import { verifyAccessToken } from '../utils/jwt';
import * as userModel from '../models/user.model';
import * as revokedTokenModel from '../models/revokedToken.model';

// Request Headers:  Authorization: Bearer <accessToken>
export const authenticate = asyncHandler(async (req: Request, res: Response, next: NextFunction) => {
  const [scheme, token] = (req.headers.authorization || '').split(' ');
  if (scheme !== 'Bearer' || !token) throw new ApiError(401, 'Access token is required');

  let payload;
  try {
    payload = verifyAccessToken(token);
  } catch (err) {
    const error = err as Error;
    throw new ApiError(401, error.name === 'TokenExpiredError' ? 'Access token has expired' : 'Invalid access token');
  }

  if (payload.jti && (await revokedTokenModel.isRevoked(payload.jti))) {
    throw new ApiError(401, 'Token đã bị thu hồi hoặc đã đăng xuất');
  }

  const row = await userModel.findById(payload.sub);
  if (!row || !row.is_active) throw new ApiError(401, 'Không tìm thấy thông tin tài khoản');

  req.user = userModel.toPublic(row);
  next();
});
