/**
 * Chuẩn đề thi tốt nghiệp THPT từ 2025 (Bộ GD&ĐT):
 * - Toán: 90 phút, Phần III 0,5đ/câu (12 + 4 + 6 câu = 10đ).
 * - Vật lý, Hóa học...: 50 phút, Phần III 0,25đ/câu (18 + 4 + 6 câu = 10đ).
 * - Tiếng Anh: 50 phút, chỉ có Phần I.
 */
const DEFAULT_DURATION_MINUTES = 90;
const ELECTIVE_DURATION_MINUTES = 50;

const normalize = (subjectCode?: string | null) => String(subjectCode ?? '').trim().toUpperCase();

/** Thời gian làm bài mặc định khi tạo đề mà không nhập thời lượng. Đề ĐGNL/ĐGTD giữ mặc định 90 phút. */
export function defaultDurationMinutes(subjectCode?: string | null, examType: string = 'THPT'): number {
  if (examType !== 'THPT') return DEFAULT_DURATION_MINUTES;
  const code = normalize(subjectCode);
  if (code === '' || code === 'TOAN') return DEFAULT_DURATION_MINUTES;
  return ELECTIVE_DURATION_MINUTES;
}

/** Điểm mặc định mỗi câu Phần III (trả lời ngắn) khi nhập đề. */
export function defaultShortAnswerPoints(subjectCode?: string | null, examType: string = 'THPT'): number {
  if (examType !== 'THPT') return 0.5;
  const code = normalize(subjectCode);
  return code === '' || code === 'TOAN' ? 0.5 : 0.25;
}
