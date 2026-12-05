import ApiError from '../utils/ApiError';
import * as subjectModel from '../models/subject.model';
import * as topicModel from '../models/topic.model';
import * as recommendationModel from '../models/recommendation.model';
import * as studyPlanModel from '../models/studyPlan.model';
import { traceTopic, BktObservation, MASTERED_THRESHOLD } from '../ai/bkt';
import * as llmPlanner from '../ai/llmPlanner';

export type RecommendationType = 'REVIEW_THEORY' | 'PRACTICE' | 'CHALLENGE' | 'EXPLORE';
export type Difficulty = 'EASY' | 'MEDIUM' | 'HARD';

export interface Recommendation {
  topicId: number;
  topicName: string;
  priorityScore: number; // 0-100, càng cao càng nên ôn sớm
  recommendationType: RecommendationType;
  recommendationLabel: string;
  accuracy: number | null; // tỉ lệ đúng thô (%), null nếu chưa làm câu nào
  mastery: number | null; // xác suất đã nắm chủ đề theo BKT (%), null nếu chưa làm câu nào
  totalAnswered: number;
  suggestedQuestions: number;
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

export interface StudyPlan {
  id: number;
  createdAt: string; // ISO 8601
  options: SavedPlanOptions;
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
}

// Trọng số priority_score (tổng = 1), theo đặc tả mục 9
const W = { weakness: 0.55, recency: 0.15, trend: 0.15, hardGap: 0.15 };
const RECENT_WINDOW = 10; // số câu gần nhất dùng để đo xu hướng
const MIN_EVIDENCE = 5; // dưới ngần này câu thì chưa đủ dữ liệu để kết luận
const STALE_DAYS = 14; // quá ngần này ngày chưa ôn thì tính là "đã lâu"
const EXPLORE_SCORE = 45; // điểm ưu tiên cho chủ đề chưa từng làm
const MINUTES_PER_QUESTION = 2; // ước lượng thời gian làm 1 câu khi quy đổi phút/ngày ra số câu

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
  const [topics, history] = await Promise.all([
    topicModel.findAll(subjectCode),
    recommendationModel.getAnswerHistory(userId, subjectCode),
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
        suggestedQuestions: cfg.questions,
        suggestedDifficulty: cfg.difficulty,
        reasons: ['Bạn chưa làm câu hỏi nào thuộc chủ đề này.'],
      };
    }

    const rawAccuracy = pct(s.correct, s.total);
    // Mức thành thạo = xác suất đã nắm chủ đề theo BKT (đã tính đoán mò, độ khó, câu làm lại, đường quên)
    const bkt = traceTopic(s.observations, now);
    const mastery = bkt.pKnown * 100;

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

    const fewData = s.total < MIN_EVIDENCE;
    let type: RecommendationType = mastery < 50 ? 'REVIEW_THEORY' : mastery < 70 ? 'PRACTICE' : 'CHALLENGE';
    // Chưa đủ dữ liệu thì chưa giao thử thách nâng cao, tránh kết luận vội từ vài câu làm đúng
    if (fewData && type === 'CHALLENGE') type = 'PRACTICE';
    const cfg = TYPE_CONFIG[type];

    const reasons: string[] = [];
    const shownMastery = Math.round(mastery);
    const shownAcc = Math.round(rawAccuracy);
    const accNote = `(đúng ${s.correct}/${s.total} câu, ${shownAcc}%)`;
    if (mastery < 50) reasons.push(`Khả năng đã nắm chủ đề ước tính ${shownMastery}% ${accNote}, thấp hơn ngưỡng 50%.`);
    else if (mastery < 70) reasons.push(`Khả năng đã nắm chủ đề ước tính ${shownMastery}% ${accNote}, cần củng cố thêm để đạt 70%.`);
    else if (bkt.mastered) reasons.push(`Khả năng đã nắm chủ đề ước tính ${shownMastery}% ${accNote}, đã đạt mức nắm vững — nên thử câu khó để duy trì.`);
    else reasons.push(`Khả năng đã nắm chủ đề ước tính ${shownMastery}% ${accNote}, đã khá tốt — nên thử câu khó để duy trì.`);
    if (daysSince >= STALE_DAYS) reasons.push(`Đã ${Math.floor(daysSince)} ngày chưa ôn chủ đề này.`);
    if (recent.length >= 5 && delta <= -10) reasons.push('Kết quả các câu gần đây đang giảm so với trung bình.');
    if (recent.length >= 5 && delta >= 10) reasons.push('Kết quả gần đây đang tiến bộ, hãy tiếp tục.');
    if (hardAcc !== null && hardAcc < 40) reasons.push(`Chỉ đúng ${Math.round(hardAcc)}% các câu khó.`);
    if (bkt.repeatedAnswers > 0) reasons.push(`Có ${bkt.repeatedAnswers} lần làm lại câu cũ, được tính nhẹ hơn vì có thể do nhớ đáp án.`);
    if (fewData) reasons.push('Mới làm ít câu, kết quả có thể chưa phản ánh đúng năng lực.');

    return {
      topicId: topic.id,
      topicName: topic.name,
      priorityScore,
      recommendationType: type,
      recommendationLabel: cfg.label,
      accuracy: shownAcc,
      mastery: shownMastery,
      totalAnswered: s.total,
      suggestedQuestions: cfg.questions,
      suggestedDifficulty: cfg.difficulty,
      reasons,
    };
  });

  return recs.sort((a, b) => b.priorityScore - a.priorityScore || a.topicId - b.topicId);
}

const DEFAULT_DAYS = 7;
const MIN_DAYS = 3;
const MAX_DAYS = 30;

/** Số ngày thực tế của lộ trình: theo yêu cầu, nhưng không vượt quá số ngày còn lại đến kỳ thi. */
export function resolvePlanDays(options: PlanOptions, today: Date = new Date()): number {
  let days = Math.round(options.days ?? DEFAULT_DAYS);
  if (!Number.isFinite(days)) days = DEFAULT_DAYS;
  days = Math.min(MAX_DAYS, Math.max(MIN_DAYS, days));
  if (options.examDate) {
    const exam = new Date(`${options.examDate}T00:00:00`);
    const start = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    const left = Math.floor((exam.getTime() - start.getTime()) / 86_400_000);
    if (Number.isFinite(left) && left >= 1) days = Math.min(days, Math.max(1, left));
  }
  return days;
}

/**
 * Lộ trình rule-based (dự phòng khi không dùng được AI): lặp lại mẫu 7 ngày của đặc tả (mục 10)
 * — xoay vòng các chủ đề ưu tiên cao nhất, giữa chu kỳ đánh giá lại, cuối chu kỳ làm đề tổng hợp.
 * Mỗi chu kỳ 7 ngày tiếp theo dịch sang chủ đề ưu tiên kế tiếp. Ngày cuối luôn là đề tổng hợp.
 */
export function buildRuleBasedDays(recs: Recommendation[], totalDays: number, minutesPerDay?: number): StudyDay[] {
  const topK = Math.min(recs.length, 3);
  const cap = minutesPerDay ? Math.max(5, Math.floor(minutesPerDay / MINUTES_PER_QUESTION)) : Infinity;
  const n = (count: number) => Math.min(count, cap);

  const days: StudyDay[] = [];
  for (let d = 1; d <= totalDays; d += 1) {
    const slot = (d - 1) % 7;
    const cycle = Math.floor((d - 1) / 7);
    const pick = (i: number) => recs[(i + cycle) % topK];
    const top = pick(0);
    if (d === totalDays || slot === 6) {
      days.push({ day: d, topicId: null, topicName: 'Tổng hợp', activity: 'Làm 1 đề hoàn chỉnh và cập nhật mức thành thạo', questionCount: 0, difficulty: null, reason: null });
      continue;
    }
    const item = (r: Recommendation, activity: string, questionCount: number, difficulty: Difficulty): StudyDay => ({
      day: d, topicId: r.topicId, topicName: r.topicName, activity, questionCount: n(questionCount), difficulty, reason: null,
    });
    switch (slot) {
      case 0: days.push(item(top, `Ôn kiến thức + ${n(top.suggestedQuestions)} câu cơ bản`, top.suggestedQuestions, 'EASY')); break;
      case 1: days.push(item(top, `${n(20)} câu trung bình + phân tích lỗi sai`, 20, 'MEDIUM')); break;
      case 2: days.push(item(pick(1), `${n(pick(1).suggestedQuestions)} câu luyện tập`, pick(1).suggestedQuestions, pick(1).suggestedDifficulty)); break;
      case 3: days.push(item(top, `Quiz ${n(10)} câu đánh giá lại`, 10, 'MEDIUM')); break;
      case 4: {
        const r = pick(2);
        const q = Math.min(15, r.suggestedQuestions);
        days.push(item(r, `Ôn + ${n(q)} câu`, q, r.suggestedDifficulty));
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
    throw new ApiError(400, 'Môn học này chưa có chủ đề nào để lập lộ trình');
  }

  const totalDays = resolvePlanDays(options);
  let content: Pick<StudyPlan, 'source' | 'summary' | 'tips' | 'notice' | 'days'> | null = null;
  let notice: string | null = null;

  if (llmPlanner.isEnabled()) {
    const result = await llmPlanner.planWithLlm({ userId, subjectCode, totalDays, options, recs });
    if (result.ok) {
      content = { source: 'AI', summary: result.plan.summary, tips: result.plan.tips, notice: null, days: result.plan.days };
    } else {
      notice = 'AI tạm thời chưa sắp xếp được lộ trình, hệ thống dùng lộ trình mẫu dựa trên điểm ưu tiên.';
    }
  }
  if (!content) {
    content = { source: 'RULE_BASED', summary: null, tips: [], notice, days: buildRuleBasedDays(recs, totalDays, options.minutesPerDay) };
  }

  // Lưu lại để học sinh mở trang lần sau vẫn thấy lộ trình và tiến độ (mỗi lần tạo là một bản mới, giữ lịch sử)
  const savedOptions: SavedPlanOptions = {
    days: totalDays,
    minutesPerDay: options.minutesPerDay ?? null,
    examDate: options.examDate ?? null,
    targetScore: options.targetScore ?? null,
    note: options.note ?? null,
  };
  const id = await studyPlanModel.create({ userId, subjectCode, totalDays, options: { ...savedOptions }, ...content });

  return { id, createdAt: new Date().toISOString(), options: savedOptions, doneDays: [], subjectCode, totalDays, ...content };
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
