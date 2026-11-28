export {};

jest.mock('bcryptjs', () => ({
  hashSync: jest.fn(() => '$2a$10$dummyhash'),
  compare: jest.fn(),
}));
jest.mock('../../src/models/user.model', () => ({
  findByEmail: jest.fn(),
  findByPhone: jest.fn(),
  findById: jest.fn(),
  toPublic: jest.fn((row: any) => ({ id: row.id, email: row.email, role: row.role })),
}));
jest.mock('../../src/models/refreshToken.model', () => ({
  create: jest.fn(),
  findByHash: jest.fn(),
  revokeByHash: jest.fn(),
  revokeAllByUser: jest.fn(),
}));
jest.mock('../../src/models/revokedToken.model', () => ({
  revoke: jest.fn(),
}));
jest.mock('../../src/utils/jwt', () => ({
  signAccessToken: jest.fn(() => 'access-jwt'),
  signRefreshToken: jest.fn(() => 'refresh-jwt'),
  decode: jest.fn(() => ({ exp: Math.floor(Date.now() / 1000) + 3600 })),
  hashToken: jest.fn((t: string) => `hash:${t}`),
  verifyRefreshToken: jest.fn(),
  verifyAccessToken: jest.fn(),
}));

const bcrypt = require('bcryptjs');
const userModel = require('../../src/models/user.model');
const refreshTokenModel = require('../../src/models/refreshToken.model');
const revokedTokenModel = require('../../src/models/revokedToken.model');
const jwtUtil = require('../../src/utils/jwt');
const { login, DUMMY_HASH } = require('../../src/services/auth/login.service');
const { issueTokens, refresh, logout } = require('../../src/services/auth/token.service');

const studentUser = {
  id: 10,
  email: 'student@gmail.com',
  phone: '0912345678',
  password_hash: '$2a$10$hashed',
  role: 'STUDENT',
  is_active: 1,
};

const adminUser = {
  ...studentUser,
  id: 1,
  email: 'admin@gmail.com',
  role: 'ADMIN',
};

describe('Auth Module - login.service & token.service (White-box Unit Tests)', () => {
  describe('login.service - Đăng nhập & Tách cổng Admin/Student', () => {
    it('đăng nhập học sinh thành công bằng email và cấp cặp token', async () => {
      userModel.findByEmail.mockResolvedValue(studentUser);
      bcrypt.compare.mockResolvedValue(true);

      const res = await login({ identifier: ' STUDENT@GMAIL.COM ', password: 'Password123' });

      expect(userModel.findByEmail).toHaveBeenCalledWith('student@gmail.com');
      expect(refreshTokenModel.create).toHaveBeenCalledTimes(1);
      expect(res).toMatchObject({
        user: { id: 10, email: 'student@gmail.com', role: 'STUDENT' },
        accessToken: 'access-jwt',
        refreshToken: 'refresh-jwt',
        tokenType: 'Bearer',
      });
    });

    it('đăng nhập học sinh thành công bằng số điện thoại chuẩn hoá (+84 -> 0...)', async () => {
      userModel.findByPhone.mockResolvedValue(studentUser);
      bcrypt.compare.mockResolvedValue(true);

      const res = await login({ identifier: '+84 912 345 678', password: 'Password123' });

      expect(userModel.findByPhone).toHaveBeenCalledWith('0912345678');
      expect(res.user.id).toBe(10);
    });

    it('chống timing attack: vẫn gọi bcrypt.compare với DUMMY_HASH khi không tìm thấy tài khoản', async () => {
      userModel.findByEmail.mockResolvedValue(null);
      bcrypt.compare.mockResolvedValue(false);

      await expect(
        login({ identifier: 'notfound@gmail.com', password: 'Password123' })
      ).rejects.toMatchObject({ statusCode: 401 });

      expect(bcrypt.compare).toHaveBeenCalledWith('Password123', DUMMY_HASH);
    });

    it('chặn 401 khi sai mật khẩu', async () => {
      userModel.findByEmail.mockResolvedValue(studentUser);
      bcrypt.compare.mockResolvedValue(false);

      await expect(
        login({ identifier: 'student@gmail.com', password: 'WrongPassword' })
      ).rejects.toMatchObject({ statusCode: 401 });
    });

    it('chặn 401 khi đăng nhập sai cổng (ADMIN vào cổng student hoặc STUDENT vào cổng admin)', async () => {
      bcrypt.compare.mockResolvedValue(true);

      userModel.findByEmail.mockResolvedValueOnce(adminUser);
      await expect(
        login({ identifier: 'admin@gmail.com', password: 'Password123', portal: 'student' })
      ).rejects.toMatchObject({ statusCode: 401 });

      userModel.findByEmail.mockResolvedValueOnce(studentUser);
      await expect(
        login({ identifier: 'student@gmail.com', password: 'Password123', portal: 'admin' })
      ).rejects.toMatchObject({ statusCode: 401 });
    });

    it('cho phép ADMIN đăng nhập đúng cổng admin', async () => {
      userModel.findByEmail.mockResolvedValue(adminUser);
      bcrypt.compare.mockResolvedValue(true);

      const res = await login({ identifier: 'admin@gmail.com', password: 'Password123', portal: 'admin' });
      expect(res.user.role).toBe('ADMIN');
    });

    it('chặn 403 khi tài khoản đã bị khoá (is_active = 0) nhưng mật khẩu đúng', async () => {
      userModel.findByEmail.mockResolvedValue({ ...studentUser, is_active: 0 });
      bcrypt.compare.mockResolvedValue(true);

      await expect(
        login({ identifier: 'student@gmail.com', password: 'Password123' })
      ).rejects.toMatchObject({ statusCode: 403, message: 'Tài khoản đã bị khóa' });
    });
  });

  describe('token.service - issueTokens, refresh (Rotation & Reuse Detection), logout', () => {
    it('issueTokens xử lý fallback exp khi decode không có trường exp', async () => {
      jwtUtil.decode.mockReturnValueOnce(null);
      const bundle = await issueTokens(studentUser);
      expect(bundle.accessToken).toBe('access-jwt');
      expect(refreshTokenModel.create).toHaveBeenCalledTimes(1);
    });

    it('refresh trả 401 khi verifyRefreshToken thất bại', async () => {
      jwtUtil.verifyRefreshToken.mockImplementation(() => {
        throw new Error('invalid');
      });
      await expect(refresh('bad-token')).rejects.toMatchObject({ statusCode: 401 });
    });

    it('refresh trả 401 khi token không tồn tại trong DB hoặc sai user_id', async () => {
      jwtUtil.verifyRefreshToken.mockReturnValue({ sub: '10' });
      refreshTokenModel.findByHash.mockResolvedValueOnce(null);
      await expect(refresh('missing-token')).rejects.toMatchObject({ statusCode: 401 });

      refreshTokenModel.findByHash.mockResolvedValueOnce({ user_id: 99, revoked_at: null });
      await expect(refresh('other-user-token')).rejects.toMatchObject({ statusCode: 401 });
    });

    it('phát hiện Token Reuse: nếu refresh token đã bị thu hồi trước đó -> thu hồi toàn bộ phiên user', async () => {
      jwtUtil.verifyRefreshToken.mockReturnValue({ sub: '10' });
      refreshTokenModel.findByHash.mockResolvedValue({
        user_id: 10,
        revoked_at: new Date(),
        expires_at: new Date(Date.now() + 60_000),
      });

      await expect(refresh('reused-token')).rejects.toMatchObject({ statusCode: 401 });
      expect(refreshTokenModel.revokeAllByUser).toHaveBeenCalledWith(10);
    });

    it('refresh trả 401 khi token đã hết hạn hoặc bị race condition khi revokeByHash trả false', async () => {
      jwtUtil.verifyRefreshToken.mockReturnValue({ sub: '10' });
      refreshTokenModel.findByHash.mockResolvedValueOnce({
        user_id: 10,
        revoked_at: null,
        expires_at: new Date(Date.now() - 10_000),
      });
      await expect(refresh('expired-token')).rejects.toMatchObject({ statusCode: 401 });

      refreshTokenModel.findByHash.mockResolvedValueOnce({
        user_id: 10,
        revoked_at: null,
        expires_at: new Date(Date.now() + 60_000),
      });
      refreshTokenModel.revokeByHash.mockResolvedValueOnce(false);
      await expect(refresh('race-token')).rejects.toMatchObject({ statusCode: 401 });
    });

    it('refresh trả 401 khi user bị khoá, và xoay vòng token thành công khi hợp lệ', async () => {
      jwtUtil.verifyRefreshToken.mockReturnValue({ sub: '10' });
      refreshTokenModel.findByHash.mockResolvedValue({
        user_id: 10,
        revoked_at: null,
        expires_at: new Date(Date.now() + 60_000),
      });
      refreshTokenModel.revokeByHash.mockResolvedValue(true);

      userModel.findById.mockResolvedValueOnce({ ...studentUser, is_active: 0 });
      await expect(refresh('valid-token')).rejects.toMatchObject({ statusCode: 401 });

      userModel.findById.mockResolvedValueOnce(studentUser);
      const res = await refresh('valid-token');
      expect(res.accessToken).toBe('access-jwt');
      expect(res.user.id).toBe(10);
    });

    it('logout thu hồi jti accessToken và thu hồi đúng refreshToken hiện tại', async () => {
      jwtUtil.verifyAccessToken.mockReturnValue({ jti: 'jti-123', sub: '10', exp: Math.floor(Date.now() / 1000) + 600 });

      const res = await logout({ accessToken: 'acc-tok', refreshToken: 'ref-tok' });
      expect(revokedTokenModel.revoke).toHaveBeenCalledWith('jti-123', expect.any(Date));
      expect(refreshTokenModel.revokeByHash).toHaveBeenCalledWith('hash:ref-tok', 10);
      expect(res.message).toBe('Đăng xuất thành công');
    });

    it('logout với allDevices = true thu hồi toàn bộ thiết bị ngay cả khi accessToken đã hết hạn', async () => {
      jwtUtil.verifyAccessToken.mockImplementation(() => {
        throw new Error('expired');
      });

      const res = await logout({ accessToken: 'expired-acc', userId: 10, allDevices: true });
      expect(revokedTokenModel.revoke).not.toHaveBeenCalled();
      expect(refreshTokenModel.revokeAllByUser).toHaveBeenCalledWith(10);
      expect(res.message).toBe('Đăng xuất thành công');
    });
  });
});
