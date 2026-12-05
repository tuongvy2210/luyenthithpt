export {};

const { authorize } = require('../../../src/middlewares/role.middleware');

describe('authorize - kiểm thử hộp trắng theo đường cơ bản', () => {
  it("P1 (pilot) 1F → 3 → 4F → 6 → 7: vai trò khớp (không phân biệt hoa thường) thì gọi next()", () => {
    const req = { user: { id: 1, role: 'ADMIN' } };
    const next = jest.fn();

    authorize('admin')(req, {}, next);

    expect(next).toHaveBeenCalledTimes(1);
    expect(next).toHaveBeenCalledWith();
  });

  it('P2 1T → 2 → 7: chưa đăng nhập (req.user không có) thì next(lỗi 401)', () => {
    const req = {};
    const next = jest.fn();

    authorize('admin')(req, {}, next);

    expect(next).toHaveBeenCalledTimes(1);
    expect(next.mock.calls[0][0]).toMatchObject({ statusCode: 401, message: 'Unauthorized' });
  });

  it('P3 1F → 3 → 4T → 5 → 7: vai trò không nằm trong danh sách thì next(lỗi 403)', () => {
    const req = { user: { id: 2, role: 'student' } };
    const next = jest.fn();

    authorize('admin')(req, {}, next);

    expect(next).toHaveBeenCalledTimes(1);
    expect(next.mock.calls[0][0]).toMatchObject({ statusCode: 403, message: 'Forbidden' });
  });
});
