export {};

jest.mock('../../src/models/setting.model', () => ({
  findAllSettings: jest.fn(),
  upsertBatch: jest.fn(),
}));

const settingModel = require('../../src/models/setting.model');
const settingService = require('../../src/services/setting.service');

describe('setting.service - Cài đặt hệ thống & Cache (White-box Unit Tests)', () => {
  beforeEach(() => {
    settingService.invalidateCache();
  });

  it('getPublicSettings chỉ trả các khóa công khai, KHÔNG lộ smtpPassword hay cấu hình nội bộ', async () => {
    settingModel.findAllSettings.mockResolvedValue({
      siteName: 'Ôn Thi THPT Pro',
      smtpPassword: 'super-secret-password',
      jwtSessionDays: 30,
    });

    const pub = await settingService.getPublicSettings();
    expect(pub.siteName).toBe('Ôn Thi THPT Pro');
    expect(pub.smtpPassword).toBeUndefined();
    expect(pub.jwtSessionDays).toBeUndefined();
    expect(Object.keys(pub).every((k) => settingService.PUBLIC_KEYS.has(k))).toBe(true);
  });

  it('getAllSettings sử dụng in-memory cache và không gọi lại DB cho đến khi invalidateCache()', async () => {
    settingModel.findAllSettings.mockResolvedValue({ siteName: 'Lần 1' });

    const first = await settingService.getAllSettings();
    const second = await settingService.getAllSettings();
    expect(first.siteName).toBe('Lần 1');
    expect(second.siteName).toBe('Lần 1');
    expect(settingModel.findAllSettings).toHaveBeenCalledTimes(1);

    settingService.invalidateCache();
    settingModel.findAllSettings.mockResolvedValue({ siteName: 'Lần 2' });
    const third = await settingService.getAllSettings();
    expect(third.siteName).toBe('Lần 2');
    expect(settingModel.findAllSettings).toHaveBeenCalledTimes(2);
  });

  it('getSetting trả đúng giá trị từ DB hoặc fallback về defaultValue', async () => {
    settingModel.findAllSettings.mockResolvedValue({ weakTopicMinAnswered: 7 });

    expect(await settingService.getSetting('weakTopicMinAnswered')).toBe(7);
    expect(await settingService.getSetting('unknownKey', 'fallback')).toBe('fallback');
  });

  it('getAnalysisThresholds: mặc định 70% và 5 câu, giá trị hỏng hoặc ngoài khoảng được đưa về hợp lệ', async () => {
    const read = async (fromDb: object) => {
      settingService.invalidateCache();
      settingModel.findAllSettings.mockResolvedValue(fromDb);
      return settingService.getAnalysisThresholds();
    };
    expect(await read({})).toEqual({ masteryPct: 70, minAnswered: 5 });
    expect(await read({ masteryThresholdPct: 80, weakTopicMinAnswered: 8 })).toEqual({ masteryPct: 80, minAnswered: 8 });
    expect(await read({ masteryThresholdPct: 10, weakTopicMinAnswered: 999 })).toEqual({ masteryPct: 50, minAnswered: 50 });
    expect(await read({ masteryThresholdPct: 0, weakTopicMinAnswered: 'abc' })).toEqual({ masteryPct: 70, minAnswered: 5 });
  });

  it('updateSettings gọi upsertBatch và nạp lại cache ngay lập tức', async () => {
    settingModel.findAllSettings.mockResolvedValue({ siteName: 'Tên mới', defaultDuration: 60 });

    const updated = await settingService.updateSettings({ siteName: 'Tên mới', defaultDuration: 60 });
    expect(settingModel.upsertBatch).toHaveBeenCalledWith({ siteName: 'Tên mới', defaultDuration: 60 });
    expect(updated.siteName).toBe('Tên mới');
    expect(updated.defaultDuration).toBe(60);
  });

  it('fallback an toàn về DEFAULT_SETTINGS khi truy vấn CSDL bị lỗi', async () => {
    settingModel.findAllSettings.mockRejectedValue(new Error('DB down'));

    const all = await settingService.getAllSettings();
    expect(all.siteName).toBe(settingService.DEFAULT_SETTINGS.siteName);
    const pub = await settingService.getPublicSettings();
    expect(pub.siteName).toBe(settingService.DEFAULT_SETTINGS.siteName);
  });
});
