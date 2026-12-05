export {};

const { normalizePhone } = require('../../../src/utils/phone.util');

describe('normalizePhone - kiểm thử hộp trắng theo đường cơ bản', () => {
  it("P1 (pilot) 1F → 2F → 4 → 5F → 7T → 8 → 12 → 13: '+84 901 234 567' thành '0901234567'", () => {
    expect(normalizePhone('+84 901 234 567')).toBe('0901234567');
  });

  it('P2 1T → 3 → 13: phone = null thì trả về null', () => {
    expect(normalizePhone(null)).toBeNull();
  });

  it('P3 1F → 2T → 3 → 13: phone là số 901234567 (không phải chuỗi) thì trả về null', () => {
    expect(normalizePhone(901234567 as any)).toBeNull();
  });

  it("P4 1F → 2F → 4 → 5T → 6 → 13: '   ' (3 khoảng trắng) thì trả về null", () => {
    expect(normalizePhone('   ')).toBeNull();
  });

  it("P5 1F → 2F → 4 → 5F → 7F → 9T → 10T → 11 → 12 → 13: '84901234567' thành '0901234567'", () => {
    expect(normalizePhone('84901234567')).toBe('0901234567');
  });

  it("P6 1F → 2F → 4 → 5F → 7F → 9F → 12 → 13: '0901234567' giữ nguyên", () => {
    expect(normalizePhone('0901234567')).toBe('0901234567');
  });

  it("P7 1F → 2F → 4 → 5F → 7F → 9T → 10F → 12 → 13: '8490123' (7 ký tự) giữ nguyên", () => {
    expect(normalizePhone('8490123')).toBe('8490123');
  });
});
