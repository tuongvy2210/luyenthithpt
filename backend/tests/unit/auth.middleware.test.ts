export {};

jest.mock('../../src/utils/jwt', () => ({
  verifyAccessToken: jest.fn(),
}));
jest.mock('../../src/models/user.model', () => ({
  findById: jest.fn(),
  toPublic: jest.fn((row: any) => ({ id: row.id, email: row.email, role: row.role })),
}));
jest.mock('../../src/models/revokedToken.model', () => ({
  isRevoked: jest.fn(),
}));

const jwtUtil = require('../../src/utils/jwt');
const userModel = require('../../src/models/user.model');
const revokedTokenModel = require('../../src/models/revokedToken.model');
const { authenticate } = require('../../src/middlewares/auth.middleware');
const { authorize } = require('../../src/middlewares/role.middleware');

describe('Auth Middlewares - authenticate & authorize (White-box Unit Tests)', () => {
  const runAuth = async (req: any) => {
    const next = jest.fn();
    authenticate(req, {}, next);
    await new Promise((resolve) => setImmediate(resolve));
    return next;
  };

  describe('authenticate', () => {
    it('trả 401 khi thiếu Authorization header hoặc sai scheme Bearer', async () => {
      const next1 = await runAuth({ headers: {} });
      expect(next1.mock.calls[0][0]).toMatchObject({ statusCode: 401 });

      const next2 = await runAuth({ headers: { authorization: 'Basic abc' } });
      expect(next2.mock.calls[0][0]).toMatchObject({ statusCode: 401 });
    });

    it('trả 401 đúng thông báo khi token hết hạn (TokenExpiredError) hoặc không hợp lệ', async () => {
      const expiredErr = new Error('jwt expired');
      expiredErr.name = 'TokenExpiredError';
      jwtUtil.verifyAccessToken.mockImplementationOnce(() => {
        throw expiredErr;
      });
      const next1 = await runAuth({ headers: { authorization: 'Bearer exp-tok' } });
      expect(next1.mock.calls[0][0]).toMatchObject({ statusCode: 401, message: 'Access token has expired' });

      jwtUtil.verifyAccessToken.mockImplementationOnce(() => {
        throw new Error('bad sig');
      });
      const next2 = await runAuth({ headers: { authorization: 'Bearer bad-tok' } });
      expect(next2.mock.calls[0][0]).toMatchObject({ statusCode: 401, message: 'Invalid access token' });
    });

    it('trả 401 khi jti đã bị thu hồi (đã đăng xuất)', async () => {
      jwtUtil.verifyAccessToken.mockReturnValue({ sub: '10', jti: 'revoked-jti' });
      revokedTokenModel.isRevoked.mockResolvedValue(true);

      const next = await runAuth({ headers: { authorization: 'Bearer valid-tok' } });
      expect(next.mock.calls[0][0]).toMatchObject({ statusCode: 401 });
    });

    it('trả 401 khi tài khoản không tồn tại hoặc bị khoá (is_active = 0)', async () => {
      jwtUtil.verifyAccessToken.mockReturnValue({ sub: '10', jti: 'ok-jti' });
      revokedTokenModel.isRevoked.mockResolvedValue(false);
      userModel.findById.mockResolvedValueOnce(null);

      const next1 = await runAuth({ headers: { authorization: 'Bearer valid-tok' } });
      expect(next1.mock.calls[0][0]).toMatchObject({ statusCode: 401 });

      userModel.findById.mockResolvedValueOnce({ id: 10, is_active: 0 });
      const next2 = await runAuth({ headers: { authorization: 'Bearer valid-tok' } });
      expect(next2.mock.calls[0][0]).toMatchObject({ statusCode: 401 });
    });

    it('gán req.user và gọi next() khi token và tài khoản hợp lệ', async () => {
      jwtUtil.verifyAccessToken.mockReturnValue({ sub: '10', jti: 'ok-jti' });
      revokedTokenModel.isRevoked.mockResolvedValue(false);
      userModel.findById.mockResolvedValue({ id: 10, email: 'a@gmail.com', role: 'STUDENT', is_active: 1 });

      const req: any = { headers: { authorization: 'Bearer valid-tok' } };
      const next = await runAuth(req);
      expect(next).toHaveBeenCalledWith();
      expect(req.user).toEqual({ id: 10, email: 'a@gmail.com', role: 'STUDENT' });
    });
  });

  describe('authorize (RBAC)', () => {
    it('trả 401 khi chưa có req.user', () => {
      const next = jest.fn();
      authorize('ADMIN')({} as any, {} as any, next);
      expect(next.mock.calls[0][0]).toMatchObject({ statusCode: 401 });
    });

    it('trả 403 khi STUDENT gọi route yêu cầu ADMIN', () => {
      const next = jest.fn();
      authorize('ADMIN')({ user: { role: 'STUDENT' } } as any, {} as any, next);
      expect(next.mock.calls[0][0]).toMatchObject({ statusCode: 403 });
    });

    it('cho phép đi tiếp (next()) khi role khớp không phân biệt hoa thường', () => {
      const next = jest.fn();
      authorize('admin')({ user: { role: 'ADMIN' } } as any, {} as any, next);
      expect(next).toHaveBeenCalledWith();
    });
  });
});
