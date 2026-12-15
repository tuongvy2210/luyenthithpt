/**
 * 15 hồ sơ học sinh giả lập môn Toán (5 tình huống × 3 mức độ nhẹ / vừa / nặng) cho metric 3.1.
 *
 * Cách dựng, không phụ thuộc vào công thức xếp hạng đang được đo:
 * - Mỗi hồ sơ có 9 chủ đề, tổng 60–120 câu đã làm.
 * - ĐÚNG MỘT chủ đề mang tình huống đáng lo. Đó là đáp án chuẩn, được chọn ngẫu nhiên trước khi xếp hạng.
 * - 8 chủ đề còn lại không có dấu hiệu đáng lo: đúng 65–85%, ôn trong 1–7 ngày gần đây,
 *   không tụt phong độ, đúng ít nhất một nửa số câu khó.
 * - Số ngẫu nhiên sinh từ hạt giống (seed) nên chạy lại luôn ra cùng bộ hồ sơ.
 */
export type Situation = 'WEAK_BASE' | 'DECLINING' | 'FORGOTTEN' | 'WEAK_HARD' | 'NEVER_DONE';
export type Difficulty = 'EASY' | 'MEDIUM' | 'HARD';
export type QuestionType = 'MCQ' | 'TRUE_FALSE' | 'SHORT_ANSWER';

export interface Answer {
  topic_id: number;
  question_id: number;
  type: QuestionType;
  difficulty: Difficulty;
  is_correct: 0 | 1;
  submitted_at: Date;
}

export interface Profile {
  id: number;
  situation: Situation;
  severity: string;
  targetTopicId: number;
  answers: Answer[]; // theo thứ tự thời gian, giống kết quả truy vấn thật
}

export const SITUATION_LABEL: Record<Situation, string> = {
  WEAK_BASE: 'Hổng kiến thức nền',
  DECLINING: 'Phong độ đi xuống',
  FORGOTTEN: 'Bỏ quên quá 14 ngày',
  WEAK_HARD: 'Hay sai câu vận dụng cao',
  NEVER_DONE: 'Chưa từng làm',
};

export const TOPICS = [
  'Hàm số, bất phương trình và quy hoạch tuyến tính',
  'Lượng giác, vectơ và hình học phẳng',
  'Dãy số và giới hạn',
  'Đạo hàm và khảo sát hàm số',
  'Mũ và Lôgarit',
  'Nguyên hàm và Tích phân',
  'Hình học không gian',
  'Toạ độ trong không gian Oxyz',
  'Tổ hợp, Xác suất và Thống kê',
].map((name, i) => ({ id: i + 1, subject_code: 'TOAN', name, availableQuestions: 50 }));

const DAY_MS = 86_400_000;
const SEVERITIES = ['nhẹ', 'vừa', 'nặng'];

type Rng = () => number;

/** Bộ sinh số ngẫu nhiên mulberry32: cùng seed luôn cho cùng dãy số */
function makeRng(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const int = (rng: Rng, min: number, max: number) => min + Math.floor(rng() * (max - min + 1));

function shuffle<T>(rng: Rng, items: T[]): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = int(rng, 0, i);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

interface Item {
  difficulty: Difficulty;
  ok: 0 | 1;
}

const accOf = (items: Item[]) => (items.length ? items.reduce((s, x) => s + x.ok, 0) / items.length : 0);

/** n câu theo thứ tự ngẫu nhiên, có `correct` câu đúng, trong đó `hardCorrect` câu khó đúng */
function mix(rng: Rng, n: number, correct: number, hard: number, hardCorrect: number): Item[] {
  const items: Item[] = [];
  for (let i = 0; i < n; i += 1) {
    const isHard = i < hard;
    const ok = isHard ? i < hardCorrect : i - hard < correct - hardCorrect;
    items.push({ difficulty: isHard ? 'HARD' : rng() < 0.5 ? 'EASY' : 'MEDIUM', ok: ok ? 1 : 0 });
  }
  return shuffle(rng, items);
}

/** Chủ đề không có dấu hiệu đáng lo */
function normalTopic(rng: Rng): Item[] {
  for (;;) {
    const n = int(rng, 8, 12);
    const correct = int(rng, Math.ceil(0.65 * n), Math.floor(0.85 * n));
    const hard = int(rng, 2, 3);
    const hardCorrect = int(rng, Math.ceil(hard / 2), hard);
    const nonHard = n - hard;
    if (correct - hardCorrect > nonHard || correct < hardCorrect) continue;
    const items = mix(rng, n, correct, hard, hardCorrect);
    if (accOf(items.slice(-10)) - accOf(items) > -0.1) return items;
  }
}

/** Chủ đề đáng lo nhất của hồ sơ; level 0 = nhẹ, 1 = vừa, 2 = nặng */
function targetTopic(rng: Rng, situation: Situation, level: number): { items: Item[]; lastDaysAgo: number } {
  const recentDays = int(rng, 1, 5);
  switch (situation) {
    case 'WEAK_BASE': // đúng 36% / 27% / 18%
      return { items: mix(rng, 11, 4 - level, 2, 1), lastDaysAgo: recentDays };
    case 'DECLINING': { // 8 câu đầu đúng hết, 10 câu gần nhất chỉ đúng 5 / 4 / 3 câu
      const before = mix(rng, 8, 8, 2, 2);
      const recent = mix(rng, 10, 5 - level, 2, 1);
      return { items: [...before, ...recent], lastDaysAgo: recentDays };
    }
    case 'FORGOTTEN': // từng làm khá (đúng 9/12) nhưng đã 16 / 24 / 35 ngày chưa ôn
      return { items: mix(rng, 12, 9, 2, 1), lastDaysAgo: [16, 24, 35][level] };
    case 'WEAK_HARD': { // câu dễ và trung bình đúng 6/7, câu khó sai 67% / 83% / 100%
      const hardCorrect = 2 - level;
      return { items: mix(rng, 13, 6 + hardCorrect, 6, hardCorrect), lastDaysAgo: recentDays };
    }
    default:
      return { items: [], lastDaysAgo: 0 };
  }
}

function questionType(rng: Rng): QuestionType {
  const r = rng();
  return r < 0.55 ? 'MCQ' : r < 0.75 ? 'TRUE_FALSE' : 'SHORT_ANSWER';
}

export function buildProfiles(seed: number, now: Date): Profile[] {
  const rng = makeRng(seed);
  const situations: Situation[] = ['WEAK_BASE', 'DECLINING', 'FORGOTTEN', 'WEAK_HARD', 'NEVER_DONE'];
  const profiles: Profile[] = [];

  for (const situation of situations) {
    for (let level = 0; level < 3; level += 1) {
      const targetTopicId = int(rng, 1, TOPICS.length);
      const answers: Answer[] = [];

      for (const topic of TOPICS) {
        const { items, lastDaysAgo } =
          topic.id === targetTopicId
            ? targetTopic(rng, situation, level)
            : { items: normalTopic(rng), lastDaysAgo: int(rng, 1, 7) };
        // Chia thành các buổi học 4 câu, mỗi buổi cách nhau 2 ngày, buổi cuối cách đây lastDaysAgo ngày
        const sessions = Math.ceil(items.length / 4);
        items.forEach((item, i) => {
          const sessionsLeft = sessions - 1 - Math.floor(i / 4);
          answers.push({
            topic_id: topic.id,
            question_id: topic.id * 1000 + i,
            type: questionType(rng),
            difficulty: item.difficulty,
            is_correct: item.ok,
            submitted_at: new Date(now.getTime() - (lastDaysAgo + sessionsLeft * 2) * DAY_MS),
          });
        });
      }

      answers.sort((a, b) => a.submitted_at.getTime() - b.submitted_at.getTime() || a.question_id - b.question_id);
      profiles.push({
        id: profiles.length + 1,
        situation,
        severity: situation === 'NEVER_DONE' ? `mẫu ${level + 1}` : SEVERITIES[level],
        targetTopicId,
        answers,
      });
    }
  }
  return profiles;
}
