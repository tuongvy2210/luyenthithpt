import * as settingModel from '../models/setting.model';

// In-Memory Cache de tranh query CSDL o moi request
let cachedAll: Record<string, any> | null = null;
let cachedPublic: Record<string, any> | null = null;
let lastLoadedAt = 0;
const CACHE_TTL_MS = 60 * 1000; // 1 phut

export const DEFAULT_SETTINGS: Record<string, any> = {
  // General (Public)
  siteName: 'Ôn Thi THPT',
  siteTagline: 'Học thông minh • Thi vững vàng — Nền tảng luyện thi THPT & ĐGNL chuẩn cấu trúc mới',
  supportEmail: 'hotro@onthithpt.edu.vn',
  supportPhone: '1900 636 899',
  address: 'Khu Công nghệ cao, TP. Thủ Đức, TP. Hồ Chí Minh',
  copyrightText: '© 2026 Ôn Thi THPT. Bảo lưu mọi quyền.',
  logoUrl: '/logo/f2597866-eb4e-44fa-9b4b-79943d7595a8.png',
  primaryColor: '#1d4ed8',
  timezone: 'Asia/Ho_Chi_Minh',
  bannerEnabled: true,
  bannerType: 'info',
  bannerText: 'Kỳ thi thử Tốt nghiệp THPT Quốc gia đợt 2 năm 2026 đã mở! Tham gia luyện đề ngay.',
  bannerLink: '/exams',

  // Exam
  defaultDuration: 50,
  defaultTotalScore: 10,
  autoSubmitOnTimeout: true,
  autoSaveDraftSeconds: 10,
  shuffleQuestions: false,
  showExplanationImmediately: true,
  allowRetakeExam: true,
  masteryThresholdPct: 70,
  weakTopicMinAnswered: 5,
  part1PointPerQuestion: 0.25,
  part2Score1Correct: 0.1,
  part2Score2Correct: 0.25,
  part2Score3Correct: 0.5,
  part2Score4Correct: 1.0,
  part3PointPerQuestion: 0.5,

  // Security
  allowRegistration: true,
  requireEmailOtp: true,
  allowGoogleLogin: true,
  googleClientId: '684920194821-onthithpt2026oauth.apps.googleusercontent.com',
  minPasswordLength: 8,
  otpExpireMinutes: 10,
  jwtSessionDays: 7,
  maxLoginAttempts: 5,
  lockoutDurationMinutes: 15,

  // Email
  smtpHost: 'smtp.gmail.com',
  smtpPort: 587,
  smtpEncryption: 'STARTTLS',
  smtpUsername: 'noreply@onthithpt.edu.vn',
  smtpPassword: 'app-password-xxxx-yyyy-zzzz',
  smtpFromName: 'Ôn Thi THPT - Hệ thống luyện thi',
  notifyOtpEmail: true,
  notifyWelcomeEmail: true,
  notifyWeeklyReport: false,
  notifyAdminNewUser: false,

  // Maintenance
  maintenanceMode: false,
  maintenanceEndTime: '2026-11-10T23:00',
  maintenanceMessage: 'Hệ thống đang nâng cấp ngân hàng câu hỏi và tối ưu hiệu năng chấm bài. Vui lòng quay lại sau ít phút.',
  autoBackupDaily: true,
  backupRetentionDays: 30,
};

export const PUBLIC_KEYS = new Set([
  'siteName', 'siteTagline', 'supportEmail', 'supportPhone', 'address', 'copyrightText',
  'logoUrl', 'primaryColor', 'timezone', 'bannerEnabled', 'bannerType', 'bannerText', 'bannerLink',
  'autoSaveDraftSeconds', 'allowRegistration', 'allowGoogleLogin', 'googleClientId', 'minPasswordLength',
  'maintenanceMode', 'maintenanceEndTime', 'maintenanceMessage',
]);

/** Nap lai cache tu CSDL */
async function refreshCache(): Promise<void> {
  try {
    const fromDb = await settingModel.findAllSettings();
    cachedAll = { ...DEFAULT_SETTINGS, ...fromDb };

    const pub: Record<string, any> = {};
    for (const k of PUBLIC_KEYS) {
      if (k in cachedAll) pub[k] = cachedAll[k];
    }
    cachedPublic = pub;
    lastLoadedAt = Date.now();
  } catch (err) {
    // Neu CSDL chua tao bang hoac loi, fallback ve defaults
    if (!cachedAll) {
      cachedAll = { ...DEFAULT_SETTINGS };
      const pub: Record<string, any> = {};
      for (const k of PUBLIC_KEYS) {
        if (k in cachedAll) pub[k] = cachedAll[k];
      }
      cachedPublic = pub;
    }
  }
}

/** Lay toan bo cai dat cho Admin */
export async function getAllSettings(): Promise<Record<string, any>> {
  if (!cachedAll || Date.now() - lastLoadedAt > CACHE_TTL_MS) {
    await refreshCache();
  }
  return cachedAll || DEFAULT_SETTINGS;
}

/** Lay cai dat cong khai cho Frontend client */
export async function getPublicSettings(): Promise<Record<string, any>> {
  if (!cachedPublic || Date.now() - lastLoadedAt > CACHE_TTL_MS) {
    await refreshCache();
  }
  return cachedPublic || {};
}

/** Lay gia tri cua 1 setting cu the */
export async function getSetting<T = any>(key: string, defaultValue?: T): Promise<T> {
  const all = await getAllSettings();
  if (key in all) return all[key] as T;
  return (defaultValue !== undefined ? defaultValue : DEFAULT_SETTINGS[key]) as T;
}

export interface AnalysisThresholds {
  /** Tu muc nay (%) tro len: chu de duoc xem la lam tot / da nam kha */
  masteryPct: number;
  /** Chu de phai co it nhat ngan nay cau da lam moi duoc xep yeu / tot */
  minAnswered: number;
}

/** Hai nguong phan tich quan tri vien chinh duoc. Gia tri hong hoac ngoai khoang thi dua ve khoang hop le. */
export async function getAnalysisThresholds(): Promise<AnalysisThresholds> {
  const all = await getAllSettings();
  const read = (key: string, min: number, max: number) => {
    const n = Number(all[key]);
    return Number.isFinite(n) && n > 0 ? Math.min(max, Math.max(min, Math.round(n))) : DEFAULT_SETTINGS[key];
  };
  return {
    masteryPct: read('masteryThresholdPct', 50, 100),
    minAnswered: read('weakTopicMinAnswered', 1, 50),
  };
}

/** Cap nhat cac cai dat */
export async function updateSettings(data: Record<string, any>): Promise<Record<string, any>> {
  await settingModel.upsertBatch(data);
  await refreshCache();
  return cachedAll || DEFAULT_SETTINGS;
}

/** Xoa cache thu cong */
export function invalidateCache(): void {
  cachedAll = null;
  cachedPublic = null;
  lastLoadedAt = 0;
}

