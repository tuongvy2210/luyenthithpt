/**
 * Bayesian Knowledge Tracing (BKT) — ước lượng xác suất học sinh ĐÃ NẮM một chủ đề.
 *
 * Mỗi chủ đề có một trạng thái ẩn "đã nắm / chưa nắm". Sau mỗi câu trả lời, xác suất đã nắm
 * được cập nhật theo công thức Bayes với 4 tham số:
 *   - pInit  : xác suất đã nắm trước khi làm câu nào
 *   - pLearn : xác suất chuyển từ "chưa nắm" sang "đã nắm" sau mỗi lần luyện
 *   - pGuess : xác suất CHƯA nắm mà vẫn trả lời đúng (đoán mò)
 *   - pSlip  : xác suất ĐÃ nắm mà vẫn trả lời sai (sơ suất)
 *
 * Tham số được đặt cố định theo đặc điểm đề thi (không huấn luyện, vì dữ liệu thật còn ít):
 *   - pGuess theo dạng câu: trắc nghiệm 4 phương án 25%, Đúng/Sai phải đúng cả 4 ý nên thấp,
 *     trả lời ngắn (tự điền số) gần như không đoán được.
 *   - Độ khó điều chỉnh mức tin cậy của bằng chứng: câu dễ làm đúng ít chứng minh hơn câu khó
 *     (đoán dễ hơn), câu khó làm sai ít đáng trách hơn câu dễ (sơ suất dễ hơn).
 *   - Làm lại một câu đã gặp: bằng chứng chỉ được tính một nửa (có thể là nhớ đáp án, không phải hiểu bài).
 *   - Đường quên: nếu lâu không ôn, xác suất đã nắm giảm dần về mức ban đầu (chu kỳ bán rã 30 ngày).
 */

export type QuestionType = 'MCQ' | 'TRUE_FALSE' | 'SHORT_ANSWER';
export type Difficulty = 'EASY' | 'MEDIUM' | 'HARD';

export interface BktObservation {
  questionId: number | null;
  type: QuestionType | null;
  difficulty: Difficulty | null;
  isCorrect: boolean;
  answeredAt: Date;
}

export interface BktParams {
  pInit: number;
  pLearn: number;
  baseSlip: number;
  guessByType: Record<QuestionType, number>;
  guessFactor: Record<Difficulty, number>;
  slipByDifficulty: Record<Difficulty, number>;
  repeatWeight: number;
  forgetHalfLifeDays: number;
}

export const DEFAULT_BKT_PARAMS: BktParams = {
  pInit: 0.3,
  pLearn: 0.15,
  baseSlip: 0.1,
  guessByType: { MCQ: 0.25, TRUE_FALSE: 0.1, SHORT_ANSWER: 0.05 },
  guessFactor: { EASY: 1.2, MEDIUM: 1, HARD: 0.6 },
  slipByDifficulty: { EASY: 0.05, MEDIUM: 0.1, HARD: 0.2 },
  repeatWeight: 0.5,
  forgetHalfLifeDays: 30,
};

/** Ngưỡng truyền thống của BKT: >= 95% coi là đã nắm vững chủ đề */
export const MASTERED_THRESHOLD = 0.95;

export interface BktResult {
  /** Xác suất đã nắm chủ đề tại thời điểm tính (0–1), đã trừ phần quên */
  pKnown: number;
  /** Số câu đã dùng để cập nhật */
  observations: number;
  /** Số câu làm lại (bằng chứng bị giảm trọng số) */
  repeatedAnswers: number;
  mastered: boolean;
}

const DAY_MS = 86_400_000;
const clamp01 = (n: number) => Math.min(1, Math.max(0, n));

function guessOf(o: BktObservation, p: BktParams): number {
  const base = p.guessByType[o.type ?? 'MCQ'];
  return clamp01(base * p.guessFactor[o.difficulty ?? 'MEDIUM']);
}

function slipOf(o: BktObservation, p: BktParams): number {
  return o.difficulty ? p.slipByDifficulty[o.difficulty] : p.baseSlip;
}

/** Quên dần: kéo xác suất về pInit theo chu kỳ bán rã. Chỉ giảm, không làm tăng xác suất. */
export function applyForgetting(pKnown: number, days: number, p: BktParams = DEFAULT_BKT_PARAMS): number {
  if (days <= 0 || pKnown <= p.pInit) return pKnown;
  const keep = Math.pow(0.5, days / p.forgetHalfLifeDays);
  return p.pInit + (pKnown - p.pInit) * keep;
}

/** Một bước cập nhật Bayes cho một câu trả lời, trả về xác suất đã nắm SAU câu đó (chưa tính học thêm). */
export function posterior(prior: number, correct: boolean, guess: number, slip: number): number {
  const known = correct ? prior * (1 - slip) : prior * slip;
  const unknown = correct ? (1 - prior) * guess : (1 - prior) * (1 - guess);
  const total = known + unknown;
  return total > 0 ? known / total : prior;
}

/**
 * Chạy BKT trên chuỗi câu trả lời của MỘT chủ đề (theo thứ tự thời gian).
 * `now` dùng để tính phần quên từ lần làm cuối đến hiện tại.
 */
export function traceTopic(
  observations: BktObservation[],
  now: Date = new Date(),
  p: BktParams = DEFAULT_BKT_PARAMS
): BktResult {
  const sorted = [...observations].sort((a, b) => a.answeredAt.getTime() - b.answeredAt.getTime());
  const seen = new Set<number>();
  let pKnown = p.pInit;
  let lastAt: Date | null = null;
  let repeated = 0;

  for (const o of sorted) {
    if (lastAt) pKnown = applyForgetting(pKnown, (o.answeredAt.getTime() - lastAt.getTime()) / DAY_MS, p);

    const post = posterior(pKnown, o.isCorrect, guessOf(o, p), slipOf(o, p));
    const isRepeat = o.questionId != null && seen.has(o.questionId);
    if (isRepeat) repeated += 1;
    const weight = isRepeat ? p.repeatWeight : 1;
    const updated = pKnown + weight * (post - pKnown);

    // Sau mỗi lần luyện, học sinh có thể học thêm được (chuyển sang "đã nắm")
    pKnown = clamp01(updated + (1 - updated) * p.pLearn * weight);
    if (o.questionId != null) seen.add(o.questionId);
    lastAt = o.answeredAt;
  }

  if (lastAt) pKnown = applyForgetting(pKnown, (now.getTime() - lastAt.getTime()) / DAY_MS, p);

  return {
    pKnown,
    observations: sorted.length,
    repeatedAnswers: repeated,
    mastered: pKnown >= MASTERED_THRESHOLD,
  };
}
