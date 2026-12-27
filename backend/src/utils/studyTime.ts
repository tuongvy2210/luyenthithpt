/** Ước lượng thời gian làm 1 câu khi quy đổi phút học mỗi ngày ra số câu */
export const MINUTES_PER_QUESTION = 2;
const MIN_QUESTIONS = 5;
const MAX_QUESTIONS = 40;

/**
 * Số câu một ngày luyện chủ đề khi học sinh nhập thời gian học:
 * dùng gần hết thời gian (không dưới 90%) nhưng không vượt quá, trong giới hạn 5–40 câu.
 * Ví dụ 45 phút -> 21–22 câu.
 */
export function questionRangeForMinutes(minutesPerDay: number): { min: number; max: number } {
  const max = Math.min(MAX_QUESTIONS, Math.max(MIN_QUESTIONS, Math.floor(minutesPerDay / MINUTES_PER_QUESTION)));
  const min = Math.min(max, Math.ceil((minutesPerDay * 0.9) / MINUTES_PER_QUESTION));
  return { min, max };
}
