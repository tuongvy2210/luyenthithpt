import ApiError from '../utils/ApiError';
import * as subjectModel from '../models/subject.model';
import * as topicModel from '../models/topic.model';
import * as recommendationModel from '../models/recommendation.model';

export type RecommendationType = 'REVIEW_THEORY' | 'PRACTICE' | 'CHALLENGE' | 'EXPLORE';
export type Difficulty = 'EASY' | 'MEDIUM' | 'HARD';

export interface Recommendation {
  topicId: number;
  topicName: string;
  priorityScore: number; // 0-100, càng cao càng nên ôn sớm
  recommendationType: RecommendationType;
  recommendationLabel: string;
  accuracy: number | null; // null nếu chưa làm câu nào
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
}

export interface StudyPlan {
  subjectCode: string;
  totalDays: number;
  days: StudyDay[];
}

// Trọng số priority_score (tổng = 1), theo đặc tả mục 9 (rule-based, chưa cần ML)
const W = { weakness: 0.55, recency: 0.15, trend: 0.15, hardGap: 0.15 };
const RECENT_WINDOW = 10; // số câu gần nhất dùng để đo xu hướng
const PRIOR_WEIGHT = 5; // "câu ảo" kéo accuracy về 50% khi dữ liệu còn ít, tránh kết luận vội
const STALE_DAYS = 14; // quá ngần này ngày chưa ôn thì tính là "đã lâu"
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
    const s = stats.get(row.topic_id) ?? { total: 0, correct: 0, hardTotal: 0, hardCorrect: 0, results: [], lastAt: null };
    const ok = Number(row.is_correct) ? 1 : 0;
    s.total += 1;
    s.correct += ok;
    if (row.difficulty === 'HARD') {
      s.hardTotal += 1;
      s.hardCorrect += ok;
    }
    s.results.push(ok);
    s.lastAt = row.submitted_at;
    stats.set(row.topic_id, s);
  }

  const now = Date.now();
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
        totalAnswered: 0,
        suggestedQuestions: cfg.questions,
        suggestedDifficulty: cfg.difficulty,
        reasons: ['Bạn chưa làm câu hỏi nào thuộc chủ đề này.'],
      };
    }

    const rawAccuracy = pct(s.correct, s.total);
    // Làm mịn: ít dữ liệu thì kéo về 50%
    const accuracy = ((s.correct + PRIOR_WEIGHT * 0.5) / (s.total + PRIOR_WEIGHT)) * 100;

    const weakness = 100 - accuracy;
    const daysSince = s.lastAt ? (now - new Date(s.lastAt).getTime()) / 86_400_000 : STALE_DAYS;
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

    const type: RecommendationType =
      accuracy < 50 ? 'REVIEW_THEORY' : accuracy < 70 ? 'PRACTICE' : 'CHALLENGE';
    const cfg = TYPE_CONFIG[type];

    const reasons: string[] = [];
    const shownAcc = Math.round(rawAccuracy);
    if (accuracy < 50) reasons.push(`Mức thành thạo mới đạt ${shownAcc}%, thấp hơn ngưỡng 50%.`);
    else if (accuracy < 70) reasons.push(`Mức thành thạo ${shownAcc}%, cần củng cố thêm để đạt 70%.`);
    else reasons.push(`Mức thành thạo ${shownAcc}%, đã khá tốt — nên thử câu khó để duy trì.`);
    if (daysSince >= STALE_DAYS) reasons.push(`Đã ${Math.floor(daysSince)} ngày chưa ôn chủ đề này.`);
    if (recent.length >= 5 && delta <= -10) reasons.push('Kết quả các câu gần đây đang giảm so với trung bình.');
    if (recent.length >= 5 && delta >= 10) reasons.push('Kết quả gần đây đang tiến bộ, hãy tiếp tục.');
    if (hardAcc !== null && hardAcc < 40) reasons.push(`Chỉ đúng ${Math.round(hardAcc)}% các câu khó.`);
    if (s.total < PRIOR_WEIGHT) reasons.push('Mới làm ít câu, kết quả có thể chưa phản ánh đúng năng lực.');

    return {
      topicId: topic.id,
      topicName: topic.name,
      priorityScore,
      recommendationType: type,
      recommendationLabel: cfg.label,
      accuracy: Math.round(rawAccuracy),
      totalAnswered: s.total,
      suggestedQuestions: cfg.questions,
      suggestedDifficulty: cfg.difficulty,
      reasons,
    };
  });

  return recs.sort((a, b) => b.priorityScore - a.priorityScore || a.topicId - b.topicId);
}

const DEFAULT_DAYS = 7;

/**
 * Lộ trình ôn tập theo mẫu 7 ngày của đặc tả (mục 10): xoay vòng các chủ đề ưu tiên cao nhất,
 * ngày 4 đánh giá lại, ngày 6 luyện chủ đề yếu nhất, ngày cuối làm đề tổng hợp.
 */
export async function generatePlan(userId: number, rawSubjectCode: string): Promise<StudyPlan> {
  const subjectCode = rawSubjectCode?.trim().toUpperCase();
  const recs = await getRecommendations(userId, subjectCode);
  if (recs.length === 0) {
    throw new ApiError(400, 'Môn học này chưa có chủ đề nào để lập lộ trình');
  }

  const pick = (i: number) => recs[i % Math.min(recs.length, 3)];
  const top = pick(0);
  const days: StudyDay[] = [
    { day: 1, ...target(top), activity: `Ôn kiến thức + ${top.suggestedQuestions} câu cơ bản`, questionCount: top.suggestedQuestions, difficulty: 'EASY' },
    { day: 2, ...target(top), activity: '20 câu trung bình + phân tích lỗi sai', questionCount: 20, difficulty: 'MEDIUM' },
    { day: 3, ...target(pick(1)), activity: `${pick(1).suggestedQuestions} câu luyện tập`, questionCount: pick(1).suggestedQuestions, difficulty: pick(1).suggestedDifficulty },
    { day: 4, ...target(top), activity: 'Quiz 10 câu đánh giá lại', questionCount: 10, difficulty: 'MEDIUM' },
    { day: 5, ...target(pick(2)), activity: `Ôn + ${Math.min(15, pick(2).suggestedQuestions)} câu`, questionCount: Math.min(15, pick(2).suggestedQuestions), difficulty: pick(2).suggestedDifficulty },
    { day: 6, ...target(top), activity: 'Bài luyện thích ứng chủ đề yếu nhất', questionCount: 15, difficulty: 'HARD' },
    { day: 7, topicId: null, topicName: 'Tổng hợp', activity: 'Làm 1 đề hoàn chỉnh và cập nhật mức thành thạo', questionCount: 0, difficulty: null },
  ];

  return { subjectCode, totalDays: DEFAULT_DAYS, days };
}

function target(r: Recommendation) {
  return { topicId: r.topicId as number | null, topicName: r.topicName };
}
