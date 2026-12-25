import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import env from '../config/env';

export interface AccessTokenPayload {
  jti: string;
  sub: string;
  email: string;
  role: string;
  iat?: number;
  exp?: number;
}

export interface RefreshTokenPayload {
  sub: string;
  jti: string;
  iat?: number;
  exp?: number;
}

export interface DecodedToken {
  exp?: number;
  iat?: number;
  sub?: string;
  jti?: string;
  email?: string;
  role?: string;
  [key: string]: unknown;
}

export interface UserForToken {
  id: number;
  email: string;
  role: string;
}

// Giải mã Base64 ra Buffer để dùng làm khoá JWT (HS256)
const getSecretKey = (secretStr: string): Buffer => {
  return Buffer.from(secretStr, 'base64');
};

export const signAccessToken = (user: UserForToken): string => {
  const payload: AccessTokenPayload = {
    jti: crypto.randomUUID(),
    sub: String(user.id),
    email: user.email,
    role: user.role.toUpperCase(),
  };

  return jwt.sign(payload, getSecretKey(env.jwt.accessSecret), {
    expiresIn: env.jwt.accessExpiresInSeconds,
    algorithm: 'HS256',
  });
};

export const signRefreshToken = (user: { id: number | string }): string =>
  jwt.sign({ sub: String(user.id), jti: crypto.randomUUID() }, getSecretKey(env.jwt.refreshSecret), {
    expiresIn: env.jwt.refreshExpires as jwt.SignOptions['expiresIn'],
    algorithm: 'HS256',
  });

export const verifyAccessToken = (token: string): AccessTokenPayload =>
  jwt.verify(token, getSecretKey(env.jwt.accessSecret), { algorithms: ['HS256'] }) as AccessTokenPayload;

export const verifyRefreshToken = (token: string): RefreshTokenPayload =>
  jwt.verify(token, getSecretKey(env.jwt.refreshSecret), { algorithms: ['HS256'] }) as RefreshTokenPayload;

export interface PracticeTicketPayload {
  sub: string; // id học sinh
  topicId: number;
  qids: number[]; // các câu đã phát cho lượt luyện này
}

// Khoá riêng cho phiếu luyện tập (suy ra từ khoá access) để phiếu không dùng thay access token được và ngược lại
const practiceTicketKey = (): Buffer =>
  crypto.createHmac('sha256', getSecretKey(env.jwt.accessSecret)).update('practice-ticket').digest();

export const signPracticeTicket = (payload: PracticeTicketPayload): string =>
  jwt.sign(payload, practiceTicketKey(), { expiresIn: '12h', algorithm: 'HS256' });

export const verifyPracticeTicket = (token: string): PracticeTicketPayload =>
  jwt.verify(token, practiceTicketKey(), { algorithms: ['HS256'] }) as unknown as PracticeTicketPayload;

export const decode = (token: string): DecodedToken | null =>
  jwt.decode(token) as DecodedToken | null;

export const hashToken = (token: string): string =>
  crypto.createHash('sha256').update(token).digest('hex');
