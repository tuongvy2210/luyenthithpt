export {};

const { checkCooldown } = require('../../../src/services/auth/otp.helpers');

const NOW = new Date('2026-12-01T10:00:00.000Z').getTime();

describe('checkCooldown - kiểm thử hộp trắng theo đường cơ bản', () => {
  beforeEach(() => {
    jest.spyOn(Date, 'now').mockReturnValue(NOW);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('P1 (pilot) 1F → 3 → 4T → 5T → 6 → 8: gửi OTP cách đây 30 giây thì còn chờ 30 giây', () => {
    expect(checkCooldown('2026-12-01T09:59:30.000Z')).toEqual({ inCooldown: true, waitSeconds: 30 });
  });

  it('P2 1T → 2 → 8: chưa gửi OTP lần nào (lastSentAt = null) thì không phải chờ', () => {
    expect(checkCooldown(null)).toEqual({ inCooldown: false, waitSeconds: 0 });
  });

  it('P3 1F → 3 → 4F → 7 → 8: thời điểm gửi nằm sau hiện tại 10 giây (elapsed = -10) thì không phải chờ', () => {
    expect(checkCooldown('2026-12-01T10:00:10.000Z')).toEqual({ inCooldown: false, waitSeconds: 0 });
  });

  it('P4 1F → 3 → 4T → 5F → 7 → 8: gửi OTP cách đây 90 giây (quá 60 giây) thì không phải chờ', () => {
    expect(checkCooldown('2026-12-01T09:58:30.000Z')).toEqual({ inCooldown: false, waitSeconds: 0 });
  });
});
