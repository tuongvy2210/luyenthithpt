export {};

jest.mock('../../src/services/auth', () => ({
  logout: jest.fn().mockResolvedValue({ message: 'Đăng xuất thành công' }),
}));

const authService = require('../../src/services/auth');
const { logout, parseAllDevices } = require('../../src/controllers/auth.controller');

const run = async (body: any) => {
  const req: any = { headers: { authorization: 'Bearer abc' }, body, user: { id: 7 } };
  const res: any = { status: jest.fn().mockReturnThis(), json: jest.fn().mockReturnThis() };
  const next = jest.fn();
  logout(req, res, next);
  await new Promise((resolve) => setImmediate(resolve));
  return authService.logout.mock.calls.at(-1)[0];
};

describe('Auth controller - logout allDevices (BUG-01)', () => {
  it('parseAllDevices chỉ nhận true / "true" / 1 / "1"', () => {
    expect(parseAllDevices(true)).toBe(true);
    expect(parseAllDevices('true')).toBe(true);
    expect(parseAllDevices(1)).toBe(true);
    expect(parseAllDevices('1')).toBe(true);
    for (const v of [false, 'false', '0', 0, '', undefined, null, 'abc']) expect(parseAllDevices(v)).toBe(false);
  });

  it('chuỗi "false" không đăng xuất mọi thiết bị', async () => {
    const arg = await run({ refreshToken: 'r1', allDevices: 'false' });
    expect(arg).toMatchObject({ accessToken: 'abc', refreshToken: 'r1', userId: 7, allDevices: false });
  });

  it('true thì đăng xuất mọi thiết bị; không gửi thì chỉ phiên hiện tại', async () => {
    expect((await run({ allDevices: true })).allDevices).toBe(true);
    expect((await run({ refreshToken: 'r2' })).allDevices).toBe(false);
  });
});
