export { };

jest.mock('bcryptjs', () => ({
  hash: jest.fn(() => Promise.resolve('$2a$10$hashed')),
  compare: jest.fn(),
}));
jest.mock('../../src/config/db', () => ({
  pool: { query: jest.fn() },
}));
jest.mock('../../src/models/user.model', () => ({
  findByEmail: jest.fn(),
  findByPhone: jest.fn(),
  findById: jest.fn(),
  create: jest.fn(),
  updateProfile: jest.fn(),
  adminUpdate: jest.fn(),
  setStatus: jest.fn(),
  deleteUser: jest.fn(),
}));
jest.mock('../../src/models/refreshToken.model', () => ({
  revokeAllByUser: jest.fn(),
}));
jest.mock('../../src/middlewares/upload.middleware', () => ({
  AVATAR_UPLOAD_DIR: '/tmp/avatars',
}));

const bcrypt = require('bcryptjs');
const { pool } = require('../../src/config/db');
const userModel = require('../../src/models/user.model');
const refreshTokenModel = require('../../src/models/refreshToken.model');
const userService = require('../../src/services/user.service');

describe('user.service - CRUD Người dùng & Hồ sơ cá nhân', () => {
  describe('createAccount', () => {
    it('chặn 409 khi email đã tồn tại hoặc gặp ER_DUP_ENTRY', async () => {
      userModel.findByEmail.mockResolvedValueOnce({ id: 1 });
      await expect(
        userService.createAccount({ fullName: 'A', email: 'a@gmail.com', password: 'Password123' })
      ).rejects.toMatchObject({ statusCode: 409 });

      userModel.findByEmail.mockResolvedValueOnce(null);
      userModel.create.mockRejectedValueOnce({ code: 'ER_DUP_ENTRY' });
      await expect(
        userService.createAccount({ fullName: 'A', email: 'a@gmail.com', password: 'Password123' })
      ).rejects.toMatchObject({ statusCode: 409 });
    });

    it('tạo tài khoản mới thành công với email chuẩn hoá chữ thường', async () => {
      userModel.findByEmail.mockResolvedValue(null);
      userModel.create.mockResolvedValue(42);
      userModel.findById.mockResolvedValue({ id: 42, email: 'new@gmail.com', role: 'student' });

      const user = await userService.createAccount({
        fullName: '  Nguyễn Văn A ',
        email: ' NEW@GMAIL.COM ',
        password: 'Password123',
      });

      expect(userModel.create).toHaveBeenCalledWith({
        fullName: 'Nguyễn Văn A',
        email: 'new@gmail.com',
        passwordHash: '$2a$10$hashed',
        role: 'student',
      });
      expect(user.id).toBe(42);
    });
  });

  describe('updateProfile & changePassword', () => {
    it('chặn 409 khi cập nhật SĐT trùng người khác và 400 khi ngày sinh ở tương lai', async () => {
      userModel.findByPhone.mockResolvedValueOnce({ id: 99 });
      await expect(
        userService.updateProfile(10, { phone: '0912345678' })
      ).rejects.toMatchObject({ statusCode: 409 });

      await expect(
        userService.updateProfile(10, { birthDate: '2099-01-01' })
      ).rejects.toMatchObject({ statusCode: 400 });
    });

    it('cập nhật hồ sơ hợp lệ (chuẩn hoá chuỗi rỗng thành null)', async () => {
      userModel.findByPhone.mockResolvedValue(null);
      userModel.findById.mockResolvedValue({ id: 10, full_name: 'Trần B', target_exam: 'DGNL_HCM' });

      const res = await userService.updateProfile(10, {
        fullName: ' Trần B ',
        phone: '0912345678',
        birthDate: '2008-05-20',
        gender: '' as any,
        school: '   ',
        province: 'TP.HCM',
        targetExam: 'DGNL_HCM',
      });

      expect(userModel.updateProfile).toHaveBeenCalledWith(10, {
        fullName: 'Trần B',
        phone: '0912345678',
        birthDate: '2008-05-20',
        gender: null,
        school: null,
        province: 'TP.HCM',
        targetExam: 'DGNL_HCM',
      });
      expect(res.id).toBe(10);
    });

    it('changePassword kiểm tra đầy đủ các điều kiện biên và thu hồi toàn bộ refresh token khi đổi thành công', async () => {
      await expect(userService.changePassword(10, { currentPassword: '', newPassword: 'Password1' })).rejects.toMatchObject({ statusCode: 400 });
      await expect(userService.changePassword(10, { currentPassword: 'old', newPassword: '123' })).rejects.toMatchObject({ statusCode: 400 });

      userModel.findById.mockResolvedValueOnce(null);
      await expect(userService.changePassword(10, { currentPassword: 'old', newPassword: 'NewPassword1' })).rejects.toMatchObject({ statusCode: 404 });

      userModel.findById.mockResolvedValueOnce({ id: 10, password_hash: null });
      await expect(userService.changePassword(10, { currentPassword: 'old', newPassword: 'NewPassword1' })).rejects.toMatchObject({ statusCode: 400 });

      userModel.findById.mockResolvedValueOnce({ id: 10, password_hash: '$2a$10$old' });
      bcrypt.compare.mockResolvedValueOnce(false);
      await expect(userService.changePassword(10, { currentPassword: 'wrong', newPassword: 'NewPassword1' })).rejects.toMatchObject({ statusCode: 400 });

      userModel.findById.mockResolvedValueOnce({ id: 10, password_hash: '$2a$10$old' });
      bcrypt.compare.mockResolvedValueOnce(true);
      await expect(userService.changePassword(10, { currentPassword: 'SamePass1', newPassword: 'SamePass1' })).rejects.toMatchObject({ statusCode: 400 });

      userModel.findById.mockResolvedValueOnce({ id: 10, password_hash: '$2a$10$old' });
      bcrypt.compare.mockResolvedValueOnce(true);
      await userService.changePassword(10, { currentPassword: 'OldPass1', newPassword: 'NewPass2' });
      expect(pool.query).toHaveBeenCalledWith('UPDATE users SET password_hash = ? WHERE id = ?', ['$2a$10$hashed', 10]);
      expect(refreshTokenModel.revokeAllByUser).toHaveBeenCalledWith(10);
    });
  });

  describe('Admin CRUD: getUserById, adminUpdateUser, setStatus, deleteUser', () => {
    it('getUserById trả 404 khi không tìm thấy và trả user khi tồn tại', async () => {
      userModel.findById.mockResolvedValueOnce(null);
      await expect(userService.getUserById(999)).rejects.toMatchObject({ statusCode: 404 });

      userModel.findById.mockResolvedValueOnce({ id: 5, email: 'u@gmail.com' });
      expect((await userService.getUserById(5)).id).toBe(5);
    });

    it('adminUpdateUser cập nhật vai trò & trạng thái, chặn 404/409', async () => {
      userModel.findById.mockResolvedValueOnce(null);
      await expect(userService.adminUpdateUser(999, { role: 'ADMIN' })).rejects.toMatchObject({ statusCode: 404 });

      userModel.findById.mockResolvedValueOnce({ id: 5 });
      userModel.findByPhone.mockResolvedValueOnce({ id: 88 });
      await expect(userService.adminUpdateUser(5, { phone: '0912345678' })).rejects.toMatchObject({ statusCode: 409 });

      userModel.findById.mockResolvedValueOnce({ id: 5 }).mockResolvedValueOnce({ id: 5, role: 'ADMIN', is_active: 1 });
      const updated = await userService.adminUpdateUser(5, { fullName: ' Admin B ', role: 'admin', isActive: true });
      expect(userModel.adminUpdate).toHaveBeenCalledWith(5, { fullName: 'Admin B', role: 'ADMIN', isActive: true });
      expect(updated.role).toBe('ADMIN');
    });

    it('setStatus chặn Admin tự khoá tài khoản mình (400), chặn 404 và khoá user khác thành công', async () => {
      await expect(userService.setStatus(1, 1, false)).rejects.toMatchObject({ statusCode: 400 });

      userModel.findById.mockResolvedValueOnce(null);
      await expect(userService.setStatus(99, 1, false)).rejects.toMatchObject({ statusCode: 404 });

      userModel.findById.mockResolvedValueOnce({ id: 10 });
      await userService.setStatus(10, 1, false);
      expect(userModel.setStatus).toHaveBeenCalledWith(10, false);
    });

    it('deleteUser chặn Admin tự xoá tài khoản mình (400), chặn 404 và xoá user khác thành công', async () => {
      await expect(userService.deleteUser(1, 1)).rejects.toMatchObject({ statusCode: 400 });

      userModel.findById.mockResolvedValueOnce(null);
      await expect(userService.deleteUser(99, 1)).rejects.toMatchObject({ statusCode: 404 });

      userModel.findById.mockResolvedValueOnce({ id: 10 });
      await userService.deleteUser(10, 1);
      expect(userModel.deleteUser).toHaveBeenCalledWith(10);
    });
  });
});
