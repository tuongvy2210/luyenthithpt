export {};

jest.mock('../../src/config/db', () => ({
  pool: { getConnection: jest.fn() },
}));
jest.mock('../../src/models/user.model', () => ({
  findByEmail: jest.fn(),
  findByPhone: jest.fn(),
}));
jest.mock('../../src/models/pendingUser.model', () => ({
  findByEmail: jest.fn(),
  findByPhone: jest.fn(),
  upsert: jest.fn(),
}));
jest.mock('../../src/models/passwordReset.model', () => ({
  findByEmail: jest.fn(),
  upsert: jest.fn(),
}));
jest.mock('../../src/services/mail.service', () => ({
  sendMailWithRetry: jest.fn(() => Promise.resolve()),
}));
jest.mock('bcryptjs', () => ({
  hash: jest.fn(() => Promise.resolve('$2a$10$newhash')),
}));

const { pool } = require('../../src/config/db');
const userModel = require('../../src/models/user.model');
const pendingUserModel = require('../../src/models/pendingUser.model');
const passwordResetModel = require('../../src/models/passwordReset.model');
const mailService = require('../../src/services/mail.service');
const {
  checkCooldown,
  assertCooldown,
  generateOtp,
  consumeOtpAttempt,
} = require('../../src/services/auth/otp.helpers');
const { register, verifyRegister } = require('../../src/services/auth/registration.service');
const { forgotPassword } = require('../../src/services/auth/passwordReset.service');

describe('Auth Module - OTP Helpers, Registration & Password Reset (White-box Unit Tests)', () => {
  describe('otp.helpers', () => {
    it('checkCooldown trả về inCooldown = false khi chưa gửi hoặc đã quá 60s', () => {
      expect(checkCooldown(null)).toEqual({ inCooldown: false, waitSeconds: 0 });
      const old = new Date(Date.now() - 120_000);
      expect(checkCooldown(old, 60)).toEqual({ inCooldown: false, waitSeconds: 0 });
    });

    it('checkCooldown và assertCooldown ném 429 khi còn trong thời gian chờ', () => {
      const recent = new Date(Date.now() - 15_000);
      const res = checkCooldown(recent, 60);
      expect(res.inCooldown).toBe(true);
      expect(res.waitSeconds).toBeGreaterThan(0);
      expect(res.waitSeconds).toBeLessThanOrEqual(45);

      expect(() => assertCooldown(recent, 60)).toThrow(/Vui lòng đợi/);
      expect(() => assertCooldown(null, 60)).not.toThrow();
    });

    it('generateOtp sinh mã 6 chữ số và expiresAt trong tương lai', () => {
      const { code, expiresAt } = generateOtp(15);
      expect(code).toMatch(/^\d{6}$/);
      expect(expiresAt.getTime()).toBeGreaterThan(Date.now());
    });

    it('consumeOtpAttempt tăng attempts và vô hiệu hoá mã khi đạt ngưỡng tối đa (5 lần)', async () => {
      const conn: any = { query: jest.fn() };

      const r1 = await consumeOtpAttempt(conn, 'pending_users', 'a@gmail.com', 2, 5);
      expect(r1).toEqual({ attemptsLeft: 2, isInvalidated: false });
      expect(conn.query).toHaveBeenCalledWith(
        'UPDATE pending_users SET attempts = ? WHERE email = ?',
        [3, 'a@gmail.com']
      );

      const r2 = await consumeOtpAttempt(conn, 'password_resets', 'a@gmail.com', 4, 5);
      expect(r2).toEqual({ attemptsLeft: 0, isInvalidated: true });
      expect(conn.query).toHaveBeenCalledWith(
        "UPDATE password_resets SET code = '', attempts = ?, expires_at = NOW() WHERE email = ?",
        [5, 'a@gmail.com']
      );
    });
  });

  describe('registration.service - register & verifyRegister', () => {
    it('chặn 409 khi email hoặc SĐT đã tồn tại trong users', async () => {
      userModel.findByEmail.mockResolvedValueOnce({ id: 1 });
      userModel.findByPhone.mockResolvedValueOnce(null);
      pendingUserModel.findByPhone.mockResolvedValueOnce(null);
      pendingUserModel.findByEmail.mockResolvedValueOnce(null);

      await expect(
        register({ fullName: 'A', email: 'a@gmail.com', phone: '0912345678', password: 'Password123' })
      ).rejects.toMatchObject({ statusCode: 409, message: 'Email đã được sử dụng' });

      userModel.findByEmail.mockResolvedValueOnce(null);
      userModel.findByPhone.mockResolvedValueOnce({ id: 2 });
      pendingUserModel.findByPhone.mockResolvedValueOnce(null);
      pendingUserModel.findByEmail.mockResolvedValueOnce(null);

      await expect(
        register({ fullName: 'A', email: 'b@gmail.com', phone: '0912345678', password: 'Password123' })
      ).rejects.toMatchObject({ statusCode: 409, message: 'Số điện thoại đã được sử dụng' });
    });

    it('đăng ký mới thành công, lưu pending_users và gửi OTP qua email', async () => {
      userModel.findByEmail.mockResolvedValue(null);
      userModel.findByPhone.mockResolvedValue(null);
      pendingUserModel.findByPhone.mockResolvedValue(null);
      pendingUserModel.findByEmail.mockResolvedValue(null);

      const res = await register({
        fullName: 'Nguyễn Văn A',
        email: 'NEW@GMAIL.COM',
        phone: '0912345678',
        password: 'Password123',
      });

      expect(res.email).toBe('new@gmail.com');
      expect(pendingUserModel.upsert).toHaveBeenCalledTimes(1);
      expect(mailService.sendMailWithRetry).toHaveBeenCalledTimes(1);
    });

    it('verifyRegister chặn 400 khi thiếu email/code hoặc không tìm thấy bản ghi chờ', async () => {
      await expect(verifyRegister({ email: '', code: '' })).rejects.toMatchObject({ statusCode: 400 });

      const conn = {
        beginTransaction: jest.fn(),
        query: jest.fn().mockResolvedValueOnce([[]]),
        rollback: jest.fn(),
        release: jest.fn(),
      };
      pool.getConnection.mockResolvedValue(conn);

      await expect(verifyRegister({ email: 'a@gmail.com', code: '123456' })).rejects.toMatchObject({
        statusCode: 400,
      });
      expect(conn.rollback).toHaveBeenCalledTimes(1);
      expect(conn.release).toHaveBeenCalledTimes(1);
    });
  });

  describe('passwordReset.service - forgotPassword (Chống User Enumeration & Silent Cooldown)', () => {
    it('trả về cùng thông báo thành công khi email không tồn tại (không gửi mail)', async () => {
      userModel.findByEmail.mockResolvedValue(null);

      const res = await forgotPassword({ email: 'unknown@gmail.com' });
      expect(res.email).toBe('unknown@gmail.com');
      expect(passwordResetModel.upsert).not.toHaveBeenCalled();
      expect(mailService.sendMailWithRetry).not.toHaveBeenCalled();
    });

    it('áp dụng silent cooldown khi gọi lại trong 60s và gửi OTP khi hết cooldown', async () => {
      userModel.findByEmail.mockResolvedValue({ id: 5, full_name: 'A', email: 'a@gmail.com' });
      passwordResetModel.findByEmail.mockResolvedValueOnce({ last_sent_at: new Date() });

      const silentRes = await forgotPassword({ email: 'a@gmail.com' });
      expect(silentRes.email).toBe('a@gmail.com');
      expect(passwordResetModel.upsert).not.toHaveBeenCalled();

      passwordResetModel.findByEmail.mockResolvedValueOnce({ last_sent_at: new Date(Date.now() - 120_000) });
      await forgotPassword({ email: 'a@gmail.com' });
      expect(passwordResetModel.upsert).toHaveBeenCalledTimes(1);
      expect(mailService.sendMailWithRetry).toHaveBeenCalledTimes(1);
    });
  });
});
