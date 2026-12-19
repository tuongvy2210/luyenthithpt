import { QuestionRow, Difficulty } from '../models/question.model';

/** Cột JSON có thể được driver trả về dạng chuỗi hoặc đã parse sẵn */
function readJson(value: unknown): any {
  if (typeof value !== 'string') return value;
  try {
    return JSON.parse(value);
  } catch {
    return value;
  }
}

const normalize = (value: unknown) => String(value ?? '').normalize('NFC').replace(/\s+/g, '').toLowerCase();

/**
 * "Dấu vân tay" nội dung của câu hỏi. Các mã đề của Bộ dùng chung câu hỏi và chỉ đảo thứ tự phương án / ý,
 * nên phương án và ý được sắp lại trước khi so. Kèm đúng/sai của từng phương án để không gộp nhầm
 * hai câu giống chữ nhưng khác hình (đáp án khác nhau).
 */
export function questionFingerprint(q: QuestionRow): string {
  const answer = readJson(q.correct_answer_json);
  let body: string[];
  if (q.type === 'MCQ') {
    const options: any[] = readJson(q.options_json) || [];
    body = options.map((o) => `${normalize(o.text)}=${o.key === answer}`).sort();
  } else if (q.type === 'TRUE_FALSE') {
    const statements: any[] = readJson(q.statements_json) || [];
    body = statements.map((s) => `${normalize(s.text)}=${Boolean(answer?.[s.key])}`).sort();
  } else {
    body = [normalize(answer)];
  }
  return JSON.stringify([q.type, normalize(q.content), body]);
}

/**
 * Lấy tối đa `count` câu có nội dung khác nhau, giữ thứ tự đầu vào nhưng ưu tiên đúng độ khó yêu cầu.
 * Chủ đề có ít nội dung khác nhau thì trả về ít câu hơn, không lặp lại để cho đủ số.
 */
export function pickDistinct(rows: QuestionRow[], count: number, difficulty?: Difficulty): QuestionRow[] {
  const ordered = difficulty
    ? [...rows.filter((q) => q.difficulty === difficulty), ...rows.filter((q) => q.difficulty !== difficulty)]
    : rows;
  const seen = new Set<string>();
  const picked: QuestionRow[] = [];
  for (const q of ordered) {
    if (picked.length >= count) break;
    const key = questionFingerprint(q);
    if (seen.has(key)) continue;
    seen.add(key);
    picked.push(q);
  }
  return picked;
}
