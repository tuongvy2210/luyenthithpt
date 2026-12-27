/**
 * Quy đổi thời gian học mỗi ngày ra số câu, theo cấu trúc đề thi tốt nghiệp THPT 2025 của từng môn:
 * thời gian làm một câu = thời gian làm bài ÷ số câu của đề thật.
 *   Toán 22 câu / 90 phút (~4,1 phút/câu), Vật lý và Hóa học 28 câu / 50 phút (~1,8 phút/câu),
 *   Tiếng Anh 40 câu / 50 phút (1,25 phút/câu).
 * Không nhập thời gian học thì một ngày luyện tối đa bằng số câu của một đề thi thật.
 */
export const EXAM_FORMATS: Readonly<Record<string, { questions: number; minutes: number }>> = Object.freeze({
  TOAN: { questions: 22, minutes: 90 },
  LY: { questions: 28, minutes: 50 },
  HOA: { questions: 28, minutes: 50 },
  ANH: { questions: 40, minutes: 50 },
});
/** Môn chưa có trong bảng: dùng cấu trúc đề 50 phút, 28 câu (như Vật lý, Hóa học) */
const DEFAULT_FORMAT = { questions: 28, minutes: 50 };
/** Thời gian còn dư từ ngần này phút trở lên mới giao thêm việc xem lại câu sai */
export const MIN_REVIEW_MINUTES = 5;

export function examFormat(subjectCode?: string): { questions: number; minutes: number } {
  return EXAM_FORMATS[(subjectCode ?? '').trim().toUpperCase()] ?? DEFAULT_FORMAT;
}

/** Thời gian làm một câu (phút) của môn, theo đề thi thật */
export function minutesPerQuestion(subjectCode?: string): number {
  const f = examFormat(subjectCode);
  return f.minutes / f.questions;
}

/**
 * Khoảng số câu hợp lệ của một ngày luyện chủ đề.
 * Có thời gian học: dùng gần hết thời gian (không dưới 90%) nhưng không vượt quá, ví dụ Toán 45 phút -> 10–11 câu.
 * Không có thời gian học: 1 đến số câu của một đề thi thật.
 */
export function questionRange(subjectCode?: string, minutesPerDay?: number): { min: number; max: number } {
  const f = examFormat(subjectCode);
  if (!minutesPerDay) return { min: 1, max: f.questions };
  const exact = (minutesPerDay * f.questions) / f.minutes; // = minutesPerDay / minutesPerQuestion, tránh sai số làm tròn
  const max = Math.max(1, Math.floor(exact + 1e-9));
  const min = Math.min(max, Math.max(1, Math.ceil(exact * 0.9 - 1e-9)));
  return { min, max };
}

/** Số phút còn dư sau khi làm questionCount câu; dưới MIN_REVIEW_MINUTES thì coi như 0 */
export function reviewMinutes(subjectCode: string | undefined, minutesPerDay: number | undefined, questionCount: number): number {
  if (!minutesPerDay) return 0;
  const left = Math.round(minutesPerDay - questionCount * minutesPerQuestion(subjectCode));
  return left >= MIN_REVIEW_MINUTES ? left : 0;
}

/** Mô tả hoạt động kèm phần xem lại câu sai khi còn dư thời gian */
export function withReview(activity: string, minutes: number): string {
  return minutes > 0 ? `${activity} + ${minutes} phút xem lại câu sai và ôn lý thuyết` : activity;
}
