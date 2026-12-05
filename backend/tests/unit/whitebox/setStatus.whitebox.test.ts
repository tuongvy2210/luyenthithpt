export {};

jest.mock('bcryptjs', () => ({
  hash: jest.fn(),
  compare: jest.fn(),
}));
jest.mock('../../../src/config/db', () => ({
  pool: { query: jest.fn() },
}));
jest.mock('../../../src/models/user.model', () => ({
  findById: jest.fn(),
  setStatus: jest.fn(),
}));
jest.mock('../../../src/models/refreshToken.model', () => ({
  revokeAllByUser: jest.fn(),
}));
jest.mock('../../../src/middlewares/upload.middleware', () => ({
  AVATAR_UPLOAD_DIR: '/tmp/avatars',
}));

const userModel = require('../../../src/models/user.model');
const { setStatus } = require('../../../src/services/user.service');

describe('setStatus - kiểm thử hộp trắng theo đường cơ bản', () => {
  it('P1 (pilot) 1F → 4 → 5F → 7 → 8: admin 1 khoá tài khoản 7 thì cập nhật trạng thái', async () => {
    userModel.findById.mockResolvedValue({ id: 7, role: 'student', is_active: 1 });
    userModel.setStatus.mockResolvedValue(undefined);

    await expect(setStatus(7, 1, false)).resolves.toBeUndefined();
    expect(userModel.setStatus).toHaveBeenCalledWith(7, false);
  });

  it('P2 1T → 2T → 3 → 8: admin 1 tự khoá chính mình thì ném lỗi 400', async () => {
    await expect(setStatus(1, 1, false)).rejects.toMatchObject({
      statusCode: 400,
      message: 'Không thể tự khóa tài khoản của chính mình',
    });
    expect(userModel.findById).not.toHaveBeenCalled();
    expect(userModel.setStatus).not.toHaveBeenCalled();
  });

  it('P3 1T → 2F → 4 → 5F → 7 → 8: admin 1 mở khoá (isActive = true) chính mình thì vẫn cập nhật', async () => {
    userModel.findById.mockResolvedValue({ id: 1, role: 'admin', is_active: 1 });
    userModel.setStatus.mockResolvedValue(undefined);

    await expect(setStatus(1, 1, true)).resolves.toBeUndefined();
    expect(userModel.setStatus).toHaveBeenCalledWith(1, true);
  });

  it('P4 1F → 4 → 5T → 6 → 8: tài khoản 99 không tồn tại thì ném lỗi 404', async () => {
    userModel.findById.mockResolvedValue(null);

    await expect(setStatus(99, 1, false)).rejects.toMatchObject({
      statusCode: 404,
      message: 'Không tìm thấy người dùng',
    });
    expect(userModel.setStatus).not.toHaveBeenCalled();
  });
});
