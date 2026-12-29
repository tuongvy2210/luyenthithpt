import ApiError from '../utils/ApiError';
import { vnStartOfDay, vnYmd } from '../utils/vnTime';
import * as subjectModel from '../models/subject.model';
import * as topicModel from '../models/topic.model';
import * as recommendationModel from '../models/recommendation.model';
import * as studyPlanModel from '../models/studyPlan.model';
import { traceTopic, BktObservation, MASTERED_THRESHOLD } from '../ai/bkt';
import * as llmPlanner from '../ai/llmPlanner';
import { questionRange, reviewMinutes, withReview } from '../utils/studyTime';
import { getAnalysisThresholds } from './setting.service';

export type RecommendationType = 'REVIEW_THEORY' | 'PRACTICE' | 'CHALLENGE' | 'EXPLORE';
export type Difficulty = 'EASY' | 'MEDIUM' | 'HARD';

export interface Recommendation {
  topicId: number;
  topicName: string;
  priorityScore: number; // 0-100, càng cao càng nên ôn sớm
  recommendationType: RecommendationType;
  recommendationLabel: string;
  accuracy: number | null; // tỉ lệ đúng thô (%), null nếu chưa làm câu nào
  mastery: number | null; // mức nắm chủ đề (%): trung bình của BKT và tỉ lệ đúng thô, null nếu chưa làm câu nào
  totalAnswered: number;
  suggestedQuestions: number; // không vượt quá availableQuestions
  availableQuestions: number; // số câu khác nhau hiện có của chủ đề
  suggestedDifficulty: Difficulty;
  reasons: string[];
}

export interface StudyDay {
  day: number;
  topicId: number | null;
  topicName: string;
  activity: string;
  questionCount: number;
  difficulty: Difficulty | null;
  reason: string | null; // lý do (chỉ có khi lộ trình do AI sắp xếp)
  reviewMinutes?: number; // phút xem lại câu sai khi chủ đề không đủ câu cho thời gian học
}

export type PlanSource = 'AI' | 'RULE_BASED';

/** Ràng buộc học sinh đã chọn khi tạo lộ trình (lưu kèm lộ trình để hiện lại trên form) */
export interface SavedPlanOptions {
  days: number;
  minutesPerDay: number | null;
  examDate: string | null;
  targetScore: number | null;
  note: string | null;
}

/**
 * Chặng của lộ trình khi ngày thi xa hơn số ngày một lộ trình được phép (tối đa 30 ngày).
 * Ví dụ còn 113 ngày đến kỳ thi, lộ trình 30 ngày → chặng 1/4; học xong chặng thì tạo chặng tiếp theo
 * bằng mức nắm chủ đề mới nhất. Chỉ có khi học sinh nhập ngày thi.
 */
export interface PlanPhase {
  number: number; // chặng thứ mấy (từ 1)
  estimatedTotal: number; // ước tính tổng số chặng đến ngày thi (nếu các chặng sau dài bằng chặng này)
  startDate: string; // YYYY-MM-DD, ngày 1 của chặng
  endDate: string; // YYYY-MM-DD, ngày cuối của chặng
  daysUntilExam: number; // số ngày từ ngày bắt đầu chặng đến ngày thi
  isFinal: boolean; // chặng này kéo tới sát ngày thi (không còn chặng sau)
}

export interface StudyPlan {
  id: number;
  createdAt: string; // ISO 8601
  options: SavedPlanOptions;
  phase: PlanPhase | null; // null khi không nhập ngày thi
  doneDays: number[]; // các ngày học sinh đã đánh dấu hoàn thành
  subjectCode: string;
  totalDays: number;
  source: PlanSource;
  summary: string | null;
  tips: string[];
  notice: string | null; // thông báo cho người dùng khi phải dùng lộ trình dự phòng
  days: StudyDay[];
}

export interface PlanOptions {
  days?: number; // số ngày của lộ trình (3–30), mặc định 7
  minutesPerDay?: number; // thời gian học mỗi ngày (phút)
  examDate?: string; // YYYY-MM-DD
  targetScore?: number; // điểm mục tiêu (thang 10)
  note?: string; // mong muốn của học sinh, ví dụ "tuần này bận thứ 4"
  refresh?: boolean; // bỏ qua bộ nhớ đệm, yêu cầu AI sắp xếp lại
  nextPhase?: boolean; // tạo chặng tiếp theo của lộ trình gần nhất (dùng lại ngày thi của chặng trước)
}

// Trọng số priority_score (tổng = 1), theo đặc tả mục 9
export interface PriorityWeights { weakness: number; recency: number; trend: number; hardGap: number }
export const DEFAULT_WEIGHTS: Readonly<PriorityWeights> = Object.freeze({ weakness: 0.55, recency: 0.15, trend: 0.15, hardGap: 0.15 });
let W: PriorityWeights = { ...DEFAULT_WEIGHTS };

/** Chỉ dùng cho bộ đo độ nhạy trọng số (tests/evaluation). Không truyền gì thì trả về trọng số mặc định. */
export function setPriorityWeights(weights?: PriorityWeights): void {
  W = { ...(weights ?? DEFAULT_WEIGHTS) };
}
const RECENT_WINDOW = 10; // số câu gần nhất dùng để đo xu hướng
const STALE_DAYS = 14; // quá ngần này ngày chưa ôn thì tính là "đã lâu"
const FEW_DATA_MAX_MASTERY = 90; // chưa đủ dữ liệu thì mức nắm (%) không vượt quá mức này, dù làm đúng hết
const WEAK_HARD_PCT = 40; // đúng dưới mức này (%) ở câu khó thì coi là còn yếu câu khó
const EXPLORE_SCORE = 45; // điểm ưu tiên cho chủ đề chưa từng làm

const TYPE_CONFIG: Record<RecommendationType, { label: string; questions: number; difficulty: Difficulty }> = {
  REVIEW_THEORY: { label: 'Ôn lại kiến thức nền', questions: 20, difficulty: 'EASY' },
  PRACTICE: { label: 'Luyện tập củng cố', questions: 15, difficulty: 'MEDIUM' },
  CHALLENGE: { label: 'Thử thách nâng cao', questions: 10, difficulty: 'HARD' },
  EXPLORE: { label: 'Làm quen chủ đề mới', questions: 10, difficulty: 'EASY' },
};

const clamp = (n: number, min = 0, max = 100) => Math.max(min, Math.min(max, n));
const pct = (correct: number, total: number) => (total > 0 ? (correct / total) * 100 : 0);

interface TopicStats {
  total: number;
  correct: number;
  hardTotal: number;
  hardCorrect: number;
  results: number[]; // theo thứ tự thời gian, 1 = đúng
  observations: BktObservation[];
  lastAt: Date | null;
}

async function assertSubject(rawSubjectCode: string): Promise<string> {
  const subjectCode = rawSubjectCode?.trim().toUpperCase();
  if (!subjectCode) {
    throw new ApiError(400, 'Dữ liệu không hợp lệ', { subject: 'Vui lòng chọn môn học' });
  }
  const subject = await subjectModel.findByCode(subjectCode);
  if (!subject) {
    throw new ApiError(400, 'Dữ liệu không hợp lệ', { subject: 'Môn học không tồn tại' });
  }
  return subjectCode;
}

export async function getRecommendations(userId: number, rawSubjectCode: string): Promise<Recommendation[]> {
  const subjectCode = await assertSubject(rawSubjectCode);
  const [topics, history, { masteryPct, minAnswered }] = await Promise.all([
    // Chỉ gợi ý chủ đề có câu hỏi: chủ đề trống mà lọt vào khuyến nghị hay lộ trình thì bấm luyện sẽ báo lỗi
    topicModel.findAllWithQuestions(subjectCode),
    recommendationModel.getAnswerHistory(userId, subjectCode),
    getAnalysisThresholds(), // ngưỡng quản trị viên đặt ở trang Cài đặt
  ]);

  const stats = new Map<number, TopicStats>();
  for (const row of history) {
    const s = stats.get(row.topic_id) ?? {
      total: 0, correct: 0, hardTotal: 0, hardCorrect: 0, results: [], observations: [], lastAt: null,
    };
    const ok = Number(row.is_correct) ? 1 : 0;
    s.total += 1;
    s.correct += ok;
    if (row.difficulty === 'HARD') {
      s.hardTotal += 1;
      s.hardCorrect += ok;
    }
    s.results.push(ok);
    s.observations.push({
      questionId: row.question_id ?? null,
      type: row.type ?? null,
      difficulty: row.difficulty ?? null,
      isCorrect: ok === 1,
      answeredAt: new Date(row.submitted_at),
    });
    s.lastAt = row.submitted_at;
    stats.set(row.topic_id, s);
  }

  const now = new Date();
  const recs: Recommendation[] = topics.map((topic) => {
    const s = stats.get(topic.id);

    // Chủ đề chưa từng làm: khuyến nghị làm quen, điểm ưu tiên trung bình
    if (!s) {
      const cfg = TYPE_CONFIG.EXPLORE;
      return {
        topicId: topic.id,
        topicName: topic.name,
        priorityScore: EXPLORE_SCORE,
        recommendationType: 'EXPLORE',
        recommendationLabel: cfg.label,
        accuracy: null,
        mastery: null,
        totalAnswered: 0,
        suggestedQuestions: Math.min(cfg.questions, topic.availableQuestions),
        availableQuestions: topic.availableQuestions,
        suggestedDifficulty: cfg.difficulty,
        reasons: ['Bạn chưa làm câu hỏi nào thuộc chủ đề này.'],
      };
    }

    const rawAccuracy = pct(s.correct, s.total);
    // Mức nắm chủ đề = trung bình của xác suất đã nắm theo BKT (đã tính đoán mò, độ khó, câu làm lại, đường quên)
    // và tỉ lệ đúng trên toàn bộ câu đã làm. Chỉ dùng BKT thì vài câu đúng cuối cùng đủ đẩy mức nắm lên trên 90%
    // dù trước đó sai nhiều (đo bằng npm run test:recommendation).
    const bkt = traceTopic(s.observations, now);
    const fewData = s.total < minAnswered;
    const mastery = Math.min((bkt.pKnown * 100 + rawAccuracy) / 2, fewData ? FEW_DATA_MAX_MASTERY : 100);

    const weakness = 100 - mastery;
    const daysSince = s.lastAt ? (now.getTime() - new Date(s.lastAt).getTime()) / 86_400_000 : STALE_DAYS;
    const recency = clamp((daysSince / STALE_DAYS) * 100);

    const recent = s.results.slice(-RECENT_WINDOW);
    const recentAcc = pct(recent.reduce((a, b) => a + b, 0), recent.length);
    const delta = recentAcc - rawAccuracy; // >0: đang tiến bộ, <0: đang tụt
    const trend = clamp(50 - delta);

    const hardAcc = s.hardTotal >= 3 ? pct(s.hardCorrect, s.hardTotal) : null;
    const hardGap = hardAcc === null ? weakness : 100 - hardAcc;

    const priorityScore = Math.round(
      clamp(W.weakness * weakness + W.recency * recency + W.trend * trend + W.hardGap * hardGap)
    );

    let type: RecommendationType = mastery < 50 ? 'REVIEW_THEORY' : mastery < masteryPct ? 'PRACTICE' : 'CHALLENGE';
    const shownMastery = Math.round(mastery);
    const shownAcc = Math.round(rawAccuracy);
    const weakHard = hardAcc !== null && hardAcc < WEAK_HARD_PCT;
    // BKT có thể kéo mức nắm qua ngưỡng dù học sinh còn sai nhiều. Chỉ giao thử thách nâng cao khi đủ dữ liệu,
    // tỉ lệ đúng cũng đạt ngưỡng và không yếu câu khó; nếu không thì luyện củng cố trước.
    const notReady = fewData
      ? 'cần làm thêm câu để đánh giá chắc hơn'
      : shownAcc < masteryPct
        ? `nhưng tỉ lệ đúng chưa đạt ${masteryPct}% — nên luyện củng cố trước khi thử câu khó`
        : weakHard
          ? 'nhưng câu khó còn yếu — nên luyện củng cố trước khi thử câu khó'
          : null;
    if (type === 'CHALLENGE' && notReady) type = 'PRACTICE';
    const cfg = TYPE_CONFIG[type];

    const reasons: string[] = [];
    const accNote = `(đúng ${s.correct}/${s.total} câu, ${shownAcc}%)`;
    if (mastery < 50) reasons.push(`Khả năng đã nắm chủ đề ước tính ${shownMastery}% ${accNote}, thấp hơn ngưỡng 50%.`);
    else if (mastery < masteryPct) reasons.push(`Khả năng đã nắm chủ đề ước tính ${shownMastery}% ${accNote}, cần củng cố thêm để đạt ${masteryPct}%.`);
    else if (notReady) reasons.push(`Khả năng đã nắm chủ đề ước tính ${shownMastery}% ${accNote}, ${notReady}.`);
    else if (mastery >= MASTERED_THRESHOLD * 100) reasons.push(`Khả năng đã nắm chủ đề ước tính ${shownMastery}% ${accNote}, đã đạt mức nắm vững — nên thử câu khó để duy trì.`);
    else reasons.push(`Khả năng đã nắm chủ đề ước tính ${shownMastery}% ${accNote}, đã khá tốt — nên thử câu khó để duy trì.`);
    if (daysSince >= STALE_DAYS) reasons.push(`Đã ${Math.floor(daysSince)} ngày chưa ôn chủ đề này.`);
    if (recent.length >= 5 && delta <= -10) reasons.push('Kết quả các câu gần đây đang giảm so với trung bình.');
    if (recent.length >= 5 && delta >= 10) reasons.push('Kết quả gần đây đang tiến bộ, hãy tiếp tục.');
    if (weakHard) reasons.push(`Chỉ đúng ${Math.round(hardAcc!)}% các câu khó.`);
    if (bkt.repeatedAnswers > 0) reasons.push(`Có ${bkt.repeatedAnswers} lần làm lại câu cũ, được tính nhẹ hơn vì có thể do nhớ đáp án.`);
    if (fewData) reasons.push(`Mới làm ${s.total} câu, chưa đủ dữ liệu để đánh giá chính xác (cần ít nhất ${minAnswered} câu).`);

    return {
      topicId: topic.id,
      topicName: topic.name,
      priorityScore,
      recommendationType: type,
      recommendationLabel: cfg.label,
      accuracy: shownAcc,
      mastery: shownMastery,
      totalAnswered: s.total,
      suggestedQuestions: Math.min(cfg.questions, topic.availableQuestions),
      availableQuestions: topic.availableQuestions,
      suggestedDifficulty: cfg.difficulty,
      reasons,
    };
  });

  return recs.sort((a, b) => b.priorityScore - a.priorityScore || a.topicId - b.topicId);
}

const DEFAULT_DAYS = 7;
const MIN_DAYS = 3;
const MAX_DAYS = 30;

/** Đổi ngày (0 giờ theo máy chủ) sang YYYY-MM-DD. Với thời điểm hiện tại phải dùng vnYmd. */
export function toYmd(d: Date): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

/** Số ngày từ hôm nay đến ngày thi (hôm nay = 0). NaN nếu ngày thi không đọc được. */
export function daysUntilExam(examDate: string, today: Date = new Date()): number {
  const exam = new Date(`${examDate}T00:00:00`);
  return Math.floor((exam.getTime() - vnStartOfDay(today).getTime()) / 86_400_000);
}

/** Số ngày thực tế của lộ trình: theo yêu cầu, nhưng không vượt quá số ngày còn lại đến kỳ thi. */
export function resolvePlanDays(options: PlanOptions, today: Date = new Date()): number {
  let days = Math.round(options.days ?? DEFAULT_DAYS);
  if (!Number.isFinite(days)) days = DEFAULT_DAYS;
  days = Math.min(MAX_DAYS, Math.max(MIN_DAYS, days));
  if (options.examDate) {
    const left = daysUntilExam(options.examDate, today);
    if (Number.isFinite(left) && left >= 1) days = Math.min(days, Math.max(1, left));
  }
  return days;
}

/** Chặng đã lưu trong cột options của lộ trình (null nếu lộ trình không có chặng) */
function savedPhase(row: studyPlanModel.StudyPlanRow | null): PlanPhase | null {
  if (!row) return null;
  const opts = parseJson<{ phase?: PlanPhase }>(row.options, {});
  const p = opts.phase;
  return p && Number.isInteger(p.number) && typeof p.endDate === 'string' ? p : null;
}

/**
 * Tính chặng cho lộ trình sắp tạo.
 * - Không có ngày thi → null.
 * - Tạo mới / tạo lại: giữ số chặng của lộ trình gần nhất nếu cùng ngày thi (tạo lại chặng đang học), ngược lại là chặng 1.
 * - Tạo chặng tiếp theo: lộ trình gần nhất phải có chặng, chưa phải chặng cuối,
 *   và đã xong hết các ngày hoặc đã qua ngày cuối của chặng.
 */
export function resolvePhase(
  totalDays: number,
  examDate: string | undefined,
  prev: studyPlanModel.StudyPlanRow | null,
  nextPhase: boolean,
  today: Date = new Date()
): PlanPhase | null {
  const prevPhase = savedPhase(prev);
  const prevExam = prev ? parseJson<Partial<SavedPlanOptions>>(prev.options, {}).examDate ?? null : null;

  let number = 1;
  if (nextPhase) {
    if (!prev || !prevPhase || !prevExam) {
      throw new ApiError(400, 'Chưa có lộ trình theo ngày thi để tạo chặng tiếp theo');
    }
    if (prevPhase.isFinal) {
      throw new ApiError(400, 'Lộ trình hiện tại đã là chặng cuối trước ngày thi');
    }
    const doneCount = parseJson<number[]>(prev.done_days, []).length;
    const finished = doneCount >= prev.total_days;
    const ended = vnYmd(today) > prevPhase.endDate;
    if (!finished && !ended) {
      throw new ApiError(400, `Chặng hiện tại chưa kết thúc: hãy hoàn thành các ngày còn lại hoặc đợi sau ngày ${prevPhase.endDate}`);
    }
    number = prevPhase.number + 1;
  } else if (prevPhase && examDate && prevExam === examDate) {
    number = prevPhase.number;
  }

  if (!examDate) return null;
  const left = daysUntilExam(examDate, today);
  if (!Number.isFinite(left) || left < 1) {
    const reason = left === 0 ? 'Hôm nay là ngày thi' : 'Ngày thi đã qua';
    throw new ApiError(400, `${reason}, hãy chọn ngày thi mới rồi bấm "Tạo lại lộ trình"`);
  }
  const start = vnStartOfDay(today);
  const end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + totalDays - 1);
  const remaining = Math.max(0, left - totalDays); // số ngày còn lại sau chặng này đến ngày thi
  return {
    number,
    estimatedTotal: number + Math.ceil(remaining / totalDays),
    startDate: toYmd(start),
    endDate: toYmd(end),
    daysUntilExam: left,
    isFinal: remaining === 0,
  };
}

/**
 * Lộ trình rule-based (dự phòng khi không dùng được AI): lặp lại mẫu 7 ngày của đặc tả (mục 10)
 * — xoay vòng các chủ đề ưu tiên cao nhất, giữa chu kỳ đánh giá lại, cuối chu kỳ làm đề tổng hợp.
 * Mỗi chu kỳ 7 ngày tiếp theo dịch sang chủ đề ưu tiên kế tiếp. Ngày cuối luôn là đề tổng hợp.
 */
export function buildRuleBasedDays(recs: Recommendation[], totalDays: number, minutesPerDay?: number, subjectCode?: string): StudyDay[] {
  const topK = Math.min(recs.length, 3);
  // Có thời gian học: mỗi ngày luyện giao đủ số câu theo thời gian làm một câu của môn (đề thi thật).
  // Không có: giữ số câu của mẫu, tối đa bằng một đề thi thật. Luôn không quá số câu khác nhau chủ đề đang có.
  const range = questionRange(subjectCode, minutesPerDay);
  const n = (r: Recommendation, count: number) => Math.min(minutesPerDay ? range.max : Math.min(count, range.max), r.availableQuestions);

  const days: StudyDay[] = [];
  for (let d = 1; d <= totalDays; d += 1) {
    const slot = (d - 1) % 7;
    const cycle = Math.floor((d - 1) / 7);
    const pick = (i: number) => recs[(i + cycle) % topK];
    const top = pick(0);
    if (d === totalDays || slot === 6) {
      days.push({ day: d, topicId: null, topicName: 'Tổng hợp', activity: 'Làm 1 đề hoàn chỉnh để hệ thống cập nhật kết quả từng chủ đề', questionCount: 0, difficulty: null, reason: null });
      continue;
    }
    const item = (r: Recommendation, activity: string, questionCount: number, difficulty: Difficulty): StudyDay => {
      const count = n(r, questionCount);
      const review = reviewMinutes(subjectCode, minutesPerDay, count);
      return {
        day: d, topicId: r.topicId, topicName: r.topicName, activity: withReview(activity, review), questionCount: count, difficulty, reason: null,
        ...(review ? { reviewMinutes: review } : {}),
      };
    };
    switch (slot) {
      case 0: days.push(item(top, `Ôn kiến thức + ${n(top, top.suggestedQuestions)} câu cơ bản`, top.suggestedQuestions, 'EASY')); break;
      case 1: days.push(item(top, `${n(top, 20)} câu trung bình + phân tích lỗi sai`, 20, 'MEDIUM')); break;
      case 2: days.push(item(pick(1), `${n(pick(1), pick(1).suggestedQuestions)} câu luyện tập`, pick(1).suggestedQuestions, pick(1).suggestedDifficulty)); break;
      case 3: days.push(item(top, `Quiz ${n(top, 10)} câu đánh giá lại`, 10, 'MEDIUM')); break;
      case 4: {
        const r = pick(2);
        const q = Math.min(15, r.suggestedQuestions);
        days.push(item(r, `Ôn + ${n(r, q)} câu`, q, r.suggestedDifficulty));
        break;
      }
      default: days.push(item(top, 'Bài luyện thích ứng chủ đề yếu nhất', 15, 'HARD'));
    }
  }
  return days;
}

/**
 * Sinh lộ trình ôn tập cá nhân hóa.
 * 1. Tính khuyến nghị (BKT + điểm ưu tiên) — phần "AI tính năng lực".
 * 2. Nếu có cấu hình LLM: LLM sắp xếp lộ trình và giải thích lý do dựa trên đúng số liệu đó;
 *    kết quả được kiểm tra chặt (đủ ngày, đúng chủ đề, số câu, độ khó hợp lệ).
 * 3. LLM lỗi / quá thời gian / trả kết quả sai → dùng lộ trình rule-based, hệ thống không bao giờ hỏng.
 * 4. Lưu lộ trình vào bảng study_plans để mở lại trang vẫn còn (kèm tiến độ hoàn thành).
 */
export async function generatePlan(userId: number, rawSubjectCode: string, options: PlanOptions = {}): Promise<StudyPlan> {
  const subjectCode = rawSubjectCode?.trim().toUpperCase();
  const recs = await getRecommendations(userId, subjectCode);
  if (recs.length === 0) {
    throw new ApiError(400, 'Môn học này chưa có chủ đề nào có câu hỏi để lập lộ trình');
  }

  // Chặng tiếp theo dùng lại ngày thi của chặng trước; chỉ đọc lộ trình cũ khi cần tính chặng
  const prev = options.examDate || options.nextPhase ? await studyPlanModel.findLatest(userId, subjectCode) : null;
  if (options.nextPhase) {
    const prevExam = prev ? parseJson<Partial<SavedPlanOptions>>(prev.options, {}).examDate : null;
    options = { ...options, examDate: prevExam ?? undefined };
  }
  const totalDays = resolvePlanDays(options);
  const phase = resolvePhase(totalDays, options.examDate, prev, options.nextPhase === true);

  let content: Pick<StudyPlan, 'source' | 'summary' | 'tips' | 'notice' | 'days'> | null = null;
  let notice: string | null = null;

  if (llmPlanner.isEnabled()) {
    const result = await llmPlanner.planWithLlm({ userId, subjectCode, totalDays, options, recs, phase });
    if (result.ok) {
      content = { source: 'AI', summary: result.plan.summary, tips: result.plan.tips, notice: null, days: result.plan.days };
    } else {
      notice = 'AI tạm thời chưa sắp xếp được lộ trình, hệ thống dùng lộ trình mẫu dựa trên điểm ưu tiên.';
    }
  } else {
    notice = 'Hệ thống chưa bật AI sắp xếp lộ trình nên đây là lộ trình mẫu dựa trên điểm ưu tiên.';
    llmPlanner.logPlanCall({ outcome: 'FALLBACK', subjectCode, totalDays, reason: 'Chưa cấu hình OPENAI_API_KEY' });
  }
  if (!content) {
    content = { source: 'RULE_BASED', summary: null, tips: [], notice, days: buildRuleBasedDays(recs, totalDays, options.minutesPerDay, subjectCode) };
  }

  // Lưu lại để học sinh mở trang lần sau vẫn thấy lộ trình và tiến độ (mỗi lần tạo là một bản mới, giữ lịch sử)
  const savedOptions: SavedPlanOptions = {
    days: totalDays,
    minutesPerDay: options.minutesPerDay ?? null,
    examDate: options.examDate ?? null,
    targetScore: options.targetScore ?? null,
    note: options.note ?? null,
  };
  // Chặng lưu chung cột options (JSON) để không phải đổi cấu trúc bảng
  const storedOptions = phase ? { ...savedOptions, phase } : { ...savedOptions };
  const id = await studyPlanModel.create({ userId, subjectCode, totalDays, options: storedOptions, ...content });

  return { id, createdAt: new Date().toISOString(), options: savedOptions, phase, doneDays: [], subjectCode, totalDays, ...content };
}

// ---- Đọc lộ trình đã lưu ----

function parseJson<T>(value: unknown, fallback: T): T {
  if (value === null || value === undefined) return fallback;
  if (typeof value !== 'string') return value as T;
  try {
    return JSON.parse(value) as T;
  } catch {
    return fallback;
  }
}

export function toStudyPlan(row: studyPlanModel.StudyPlanRow): StudyPlan {
  const opts = parseJson<Partial<SavedPlanOptions>>(row.options, {});
  return {
    id: row.id,
    createdAt: new Date(row.created_at).toISOString(),
    options: {
      days: row.total_days,
      minutesPerDay: opts.minutesPerDay ?? null,
      examDate: opts.examDate ?? null,
      targetScore: opts.targetScore ?? null,
      note: opts.note ?? null,
    },
    phase: savedPhase(row),
    doneDays: parseJson<number[]>(row.done_days, []),
    subjectCode: row.subject_code,
    totalDays: row.total_days,
    source: row.source,
    summary: row.summary,
    tips: parseJson<string[]>(row.tips, []),
    notice: row.notice,
    days: parseJson<StudyDay[]>(row.days, []),
  };
}

/** Lộ trình gần nhất của học sinh trong môn; null nếu chưa tạo lần nào */
export async function getLatestPlan(userId: number, rawSubjectCode: string): Promise<StudyPlan | null> {
  const subjectCode = await assertSubject(rawSubjectCode);
  const row = await studyPlanModel.findLatest(userId, subjectCode);
  return row ? toStudyPlan(row) : null;
}

/** Ghi lại các ngày đã hoàn thành của một lộ trình (chỉ chủ lộ trình mới sửa được) */
export async function updatePlanProgress(userId: number, planId: number, doneDays: number[]): Promise<StudyPlan> {
  const row = await studyPlanModel.findById(planId);
  // Không tiết lộ lộ trình của người khác có tồn tại hay không
  if (!row || row.user_id !== userId) throw new ApiError(404, 'Không tìm thấy lộ trình');

  const invalid = doneDays.filter((d) => !Number.isInteger(d) || d < 1 || d > row.total_days);
  if (invalid.length) {
    throw new ApiError(400, 'Dữ liệu không hợp lệ', { doneDays: `Ngày phải từ 1 đến ${row.total_days}` });
  }
  const normalized = [...new Set(doneDays)].sort((a, b) => a - b);
  await studyPlanModel.updateDoneDays(planId, userId, normalized);
  return toStudyPlan({ ...row, done_days: normalized } as studyPlanModel.StudyPlanRow);
}
