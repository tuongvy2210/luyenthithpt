import ApiError from '../utils/ApiError';
import * as subjectModel from '../models/subject.model';
import * as progressModel from '../models/progress.model';

export interface DailyProgress {
  date: string; // YYYY-MM-DD
  answered: number;
  correct: number;
  accuracy: number; // % trong ngày
  cumulativeAccuracy: number; // % tích lũy từ đầu đến hết ngày đó
}

export interface TopicImprovement {
  topicId: number;
  topicName: string;
  beforeAccuracy: number | null; // % khi làm đề, trước lượt luyện chủ đề đầu tiên (null nếu chưa có dữ liệu)
  beforeAnswered: number;
  afterAccuracy: number; // % trong các lượt luyện theo chủ đề
  afterAnswered: number;
  delta: number | null; // after - before
  sessions: number; // số ngày có luyện chủ đề
}

export interface ProgressResponse {
  subjectCode: string;
  totalAnswered: number;
  daily: DailyProgress[];
  improvements: TopicImprovement[];
}

const MAX_DAYS = 60; // chỉ trả về tối đa ngần này ngày gần nhất để biểu đồ gọn

const pct = (correct: number, total: number) => (total > 0 ? Math.round((correct / total) * 100) : 0);
const dayKey = (d: Date) => {
  const x = new Date(d);
  // dùng ngày theo múi giờ máy chủ để khớp với cách người dùng thấy
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;
};

export async function getProgress(userId: number, rawSubjectCode: string): Promise<ProgressResponse> {
  const subjectCode = rawSubjectCode?.trim().toUpperCase();
  if (!subjectCode) throw new ApiError(400, 'Dữ liệu không hợp lệ', { subject: 'Vui lòng chọn môn học' });
  if (!(await subjectModel.findByCode(subjectCode))) {
    throw new ApiError(400, 'Dữ liệu không hợp lệ', { subject: 'Môn học không tồn tại' });
  }

  const rows = await progressModel.getProgressRows(userId, subjectCode);

  // 1. Tiến bộ theo ngày (kèm số liệu tích lũy)
  const byDay = new Map<string, { answered: number; correct: number }>();
  for (const r of rows) {
    const k = dayKey(r.answered_at);
    const cur = byDay.get(k) ?? { answered: 0, correct: 0 };
    cur.answered += 1;
    cur.correct += Number(r.is_correct) ? 1 : 0;
    byDay.set(k, cur);
  }
  let runAnswered = 0;
  let runCorrect = 0;
  const daily: DailyProgress[] = [...byDay.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, v]) => {
      runAnswered += v.answered;
      runCorrect += v.correct;
      return {
        date,
        answered: v.answered,
        correct: v.correct,
        accuracy: pct(v.correct, v.answered),
        cumulativeAccuracy: pct(runCorrect, runAnswered),
      };
    })
    .slice(-MAX_DAYS);

  // 2. Trước/sau khi luyện từng chủ đề
  const topics = new Map<number, { name: string; firstPractice: number | null; exam: typeof rows; practice: typeof rows; days: Set<string> }>();
  for (const r of rows) {
    const t = topics.get(r.topic_id) ?? { name: r.topic_name, firstPractice: null, exam: [], practice: [], days: new Set<string>() };
    if (r.source === 'PRACTICE') {
      const ts = new Date(r.answered_at).getTime();
      if (t.firstPractice === null || ts < t.firstPractice) t.firstPractice = ts;
      t.practice.push(r);
      t.days.add(dayKey(r.answered_at));
    } else {
      t.exam.push(r);
    }
    topics.set(r.topic_id, t);
  }

  const improvements: TopicImprovement[] = [];
  for (const [topicId, t] of topics) {
    if (t.practice.length === 0) continue;
    const before = t.exam.filter((r) => new Date(r.answered_at).getTime() < (t.firstPractice as number));
    const beforeCorrect = before.reduce((s, r) => s + (Number(r.is_correct) ? 1 : 0), 0);
    const afterCorrect = t.practice.reduce((s, r) => s + (Number(r.is_correct) ? 1 : 0), 0);
    const beforeAccuracy = before.length > 0 ? pct(beforeCorrect, before.length) : null;
    const afterAccuracy = pct(afterCorrect, t.practice.length);
    improvements.push({
      topicId,
      topicName: t.name,
      beforeAccuracy,
      beforeAnswered: before.length,
      afterAccuracy,
      afterAnswered: t.practice.length,
      delta: beforeAccuracy === null ? null : afterAccuracy - beforeAccuracy,
      sessions: t.days.size,
    });
  }
  improvements.sort((a, b) => (b.delta ?? -999) - (a.delta ?? -999));

  return { subjectCode, totalAnswered: rows.length, daily, improvements };
}
