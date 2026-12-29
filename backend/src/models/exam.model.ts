import { pool } from '../config/db';
import { defaultDurationMinutes } from '../constants/exam.constants';
import { RowDataPacket } from 'mysql2';
import { vnStartOfDay } from '../utils/vnTime';

export interface ExamRow extends RowDataPacket {
  id: number;
  title: string;
  subject_code: string;
  subject_name: string;
  exam_type: 'THPT' | 'DGNL_HCM' | 'DGNL_HN' | 'DGTD_BK';
  duration_minutes: number;
  total_score: number | string;
  question_count: number;
  attempt_count: number;
  description: string | null;
  is_published: number;
  created_at: Date;
}

export interface ExamSummary {
  id: number;
  title: string;
  subjectCode: string;
  subjectName: string;
  examType: string;
  questionCount: number;
  durationMinutes: number;
  attemptCount: number;
  isPublished: boolean;
  createdAt: string;
}

export interface ExamDetail extends ExamSummary {
  description: string;
  totalScore: number;
}

export interface ExamQueryParams {
  subject?: string;
  examType?: string;
  keyword?: string;
  page?: number;
  size?: number;
  sortBy?: string;
  sortOrder?: 'ASC' | 'DESC' | 'asc' | 'desc';
  /** Chi admin: lay ca de dang an. Mac dinh false (hoc sinh chi thay de cong khai). */
  includeHidden?: boolean;
  /** Chi co tac dung khi includeHidden = true: loc theo trang thai cong khai/an. */
  status?: 'published' | 'hidden';
}

const EXAM_SORT_MAP: Record<string, string> = {
  id: 'e.id',
  title: 'e.title',
  subject: 'subject_name',
  subjectCode: 'e.subject_code',
  subject_code: 'e.subject_code',
  subjectName: 'subject_name',
  subject_name: 'subject_name',
  examType: 'e.exam_type',
  exam_type: 'e.exam_type',
  durationMinutes: 'e.duration_minutes',
  duration_minutes: 'e.duration_minutes',
  totalScore: 'e.total_score',
  total_score: 'e.total_score',
  attemptCount: 'e.attempt_count',
  attempt_count: 'e.attempt_count',
  questionCount: 'e.question_count',
  question_count: 'e.question_count',
  isPublished: 'e.is_published',
  is_published: 'e.is_published',
  createdAt: 'e.created_at',
  created_at: 'e.created_at',
  updatedAt: 'e.updated_at',
  updated_at: 'e.updated_at',
};

export interface PaginatedExams {
  items: ExamSummary[];
  page: number;
  size: number;
  totalItems: number;
  totalPages: number;
}

export function toExamSummary(r: ExamRow): ExamSummary {
  return {
    id: r.id,
    title: r.title,
    subjectCode: r.subject_code,
    subjectName: r.subject_name || '',
    examType: r.exam_type,
    questionCount: r.question_count,
    durationMinutes: r.duration_minutes,
    attemptCount: r.attempt_count,
    isPublished: Number(r.is_published) === 1,
    createdAt: r.created_at instanceof Date ? r.created_at.toISOString() : String(r.created_at),
  };
}

export function toExamDetail(r: ExamRow): ExamDetail {
  return {
    ...toExamSummary(r),
    description: r.description || '',
    totalScore: Number(r.total_score) || 10,
  };
}

export async function findExams(params: ExamQueryParams): Promise<PaginatedExams> {
  const page = Math.max(0, Number(params.page) || 0);
  const size = Math.max(1, Math.min(100, Number(params.size) || 12));
  const offset = page * size;

  const conditions: string[] = [];
  if (!params.includeHidden) {
    conditions.push('e.is_published = 1');
  } else if (params.status === 'published') {
    conditions.push('e.is_published = 1');
  } else if (params.status === 'hidden') {
    conditions.push('e.is_published = 0');
  }
  const values: (string | number)[] = [];

  if (params.subject) {
    conditions.push('e.subject_code = ?');
    values.push(params.subject.trim().toUpperCase());
  }

  if (params.examType) {
    conditions.push('e.exam_type = ?');
    values.push(params.examType.trim());
  }

  if (params.keyword && params.keyword.trim()) {
    conditions.push('e.title LIKE ?');
    values.push(`%${params.keyword.trim()}%`);
  }

  const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

  // Đếm tổng số
  const [countRows] = await pool.query<RowDataPacket[]>(
    `SELECT COUNT(*) AS total FROM exams e ${whereClause}`,
    values
  );
  const totalItems = Number(countRows[0]?.total) || 0;
  const totalPages = Math.ceil(totalItems / size);

  if (totalItems === 0) {
    return { items: [], page, size, totalItems: 0, totalPages: 0 };
  }

  const sortCol = (params.sortBy && EXAM_SORT_MAP[params.sortBy]) ? EXAM_SORT_MAP[params.sortBy] : 'e.created_at';
  const sortDir = (params.sortOrder && String(params.sortOrder).toUpperCase() === 'ASC') ? 'ASC' : 'DESC';

  // Lấy danh sách kèm tên môn
  const [rows] = await pool.query<ExamRow[]>(
    `SELECT e.*, s.name AS subject_name
     FROM exams e
     LEFT JOIN subjects s ON s.code = e.subject_code
     ${whereClause}
     ORDER BY ${sortCol} ${sortDir}, e.id DESC
     LIMIT ? OFFSET ?`,
    [...values, size, offset]
  );

  return {
    items: rows.map(toExamSummary),
    page,
    size,
    totalItems,
    totalPages,
  };
}

export async function findById(id: number): Promise<ExamDetail | null> {
  const [rows] = await pool.query<ExamRow[]>(
    `SELECT e.*, s.name AS subject_name
     FROM exams e
     LEFT JOIN subjects s ON s.code = e.subject_code
     WHERE e.id = ? AND e.is_published = 1
     LIMIT 1`,
    [id]
  );

  if (!rows[0]) return null;
  return toExamDetail(rows[0]);
}

/** Tim de thi bat ke trang thai is_published (dung cho cac thao tac admin: import, sua, xoa) */
export async function findByIdAny(id: number): Promise<ExamDetail | null> {
  const [rows] = await pool.query<ExamRow[]>(
    `SELECT e.*, s.name AS subject_name
     FROM exams e
     LEFT JOIN subjects s ON s.code = e.subject_code
     WHERE e.id = ?
     LIMIT 1`,
    [id]
  );

  if (!rows[0]) return null;
  return toExamDetail(rows[0]);
}

export async function incrementAttemptCount(id: number): Promise<void> {
  await pool.query(
    'UPDATE exams SET attempt_count = attempt_count + 1 WHERE id = ?',
    [id]
  );
}

export interface CreateExamParams {
  title: string;
  subjectCode: string;
  examType?: 'THPT' | 'DGNL_HCM' | 'DGNL_HN' | 'DGTD_BK';
  durationMinutes?: number;
  description?: string;
  totalScore?: number;
  questionCount?: number;
}

export interface UpdateExamParams {
  title?: string;
  subjectCode?: string;
  examType?: 'THPT' | 'DGNL_HCM' | 'DGNL_HN' | 'DGTD_BK';
  durationMinutes?: number;
  description?: string;
  totalScore?: number;
  isPublished?: boolean;
}

export async function create(data: CreateExamParams): Promise<ExamSummary> {
  const [result] = await pool.query<any>(
    `INSERT INTO exams (title, subject_code, exam_type, duration_minutes, description, total_score, question_count)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [
      data.title.trim(),
      data.subjectCode.trim().toUpperCase(),
      data.examType || 'THPT',
      data.durationMinutes ? Number(data.durationMinutes) : defaultDurationMinutes(data.subjectCode, data.examType),
      data.description ? data.description.trim() : '',
      data.totalScore ? Number(data.totalScore) : 10.00,
      data.questionCount ? Number(data.questionCount) : 22,
    ]
  );

  const createdId = result.insertId;
  const exam = await findByIdAny(createdId);
  return exam!;
}

export async function update(id: number, data: UpdateExamParams): Promise<ExamSummary | null> {
  const sets: string[] = [];
  const values: unknown[] = [];

  if (data.title !== undefined) {
    sets.push('title = ?');
    values.push(data.title.trim());
  }

  if (data.subjectCode !== undefined) {
    sets.push('subject_code = ?');
    values.push(data.subjectCode.trim().toUpperCase());
  }

  if (data.examType !== undefined) {
    sets.push('exam_type = ?');
    values.push(data.examType);
  }

  if (data.durationMinutes !== undefined) {
    sets.push('duration_minutes = ?');
    values.push(Number(data.durationMinutes));
  }

  if (data.description !== undefined) {
    sets.push('description = ?');
    values.push(data.description.trim());
  }

  if (data.totalScore !== undefined) {
    sets.push('total_score = ?');
    values.push(Number(data.totalScore));
  }

  if (data.isPublished !== undefined) {
    sets.push('is_published = ?');
    values.push(data.isPublished ? 1 : 0);
  }

  if (sets.length > 0) {
    values.push(id);
    await pool.query(`UPDATE exams SET ${sets.join(', ')} WHERE id = ?`, values);
  }

  return findByIdAny(id);
}

export async function deleteExam(id: number): Promise<boolean> {
  const [result] = await pool.query<any>(
    'DELETE FROM exams WHERE id = ?',
    [id]
  );
  return result.affectedRows > 0;
}

export async function updateQuestionCount(id: number, count: number): Promise<void> {
  await pool.query(
    'UPDATE exams SET question_count = ? WHERE id = ?',
    [count, id]
  );
}

export interface AdminTrendPoint {
  iso: string;
  date: string;
  attempts: number;
  practice: number;
}

export interface AdminScoreBucket {
  range: string;
  label: string;
  count: number;
  pct: number;
  color: string;
}

export interface AdminScoreDistribution {
  total: number;
  buckets: AdminScoreBucket[];
}

export interface AdminSubjectStat {
  code: string;
  name: string;
  count: number;
  exams: number;
  attempts: number;
  avgScore: number;
}

export interface AdminTargetExamItem {
  code: 'THPT' | 'DGNL_HCM' | 'DGNL_HN' | 'DGTD_BK';
  shortLabel: string;
  label: string;
  students: number;
  pct: number;
  color: string;
}

export interface AdminStats {
  totalUsers: number;
  totalExams: number;
  totalSubjects: number;
  totalQuestions: number;
  totalAttempts: number;
  avgScore: number;
  bySubject: AdminSubjectStat[];
  trend: AdminTrendPoint[];
  scoreDistribution: AdminScoreDistribution;
  targetExamBreakdown: AdminTargetExamItem[];
  recentAttempts: AdminRecentAttempt[];
  hotExams: AdminHotExam[];
}

export interface AdminRecentAttempt {
  id: number;
  examId: number;
  studentName: string;
  examTitle: string;
  subjectName: string;
  score: number;
  totalScore: number;
  durationSeconds: number;
  submittedAt: string;
}

export interface AdminHotExam {
  id: number;
  title: string;
  subject: string;
  examType: string;
  attempts: number;
  avgScore: number;
}

const TARGET_EXAM_META: Array<{
  code: 'THPT' | 'DGNL_HCM' | 'DGNL_HN' | 'DGTD_BK';
  shortLabel: string;
  label: string;
  color: string;
}> = [
  { code: 'THPT', shortLabel: 'THPT QG', label: 'Thi tốt nghiệp THPT', color: '#1e3a8a' },
  { code: 'DGNL_HCM', shortLabel: 'ĐGNL HCM', label: 'ĐGNL ĐHQG TP.HCM', color: '#1d4ed8' },
  { code: 'DGNL_HN', shortLabel: 'ĐGNL HN', label: 'ĐGNL ĐHQG Hà Nội', color: '#3b82f6' },
  { code: 'DGTD_BK', shortLabel: 'ĐGTD BK', label: 'ĐGTD ĐH Bách khoa Hà Nội', color: '#93c5fd' },
];

function formatLocalIso(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function parseIsoDate(iso?: string): Date | null {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return null;
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  if (dt.getFullYear() !== y || dt.getMonth() !== m - 1 || dt.getDate() !== d) {
    return null;
  }
  return dt;
}

export function normalizeDateRange(fromParam?: string, toParam?: string): { fromIso: string; toIso: string; days: string[] } {
  let end = parseIsoDate(toParam) || vnStartOfDay(new Date());
  let start = parseIsoDate(fromParam) || new Date(end.getFullYear(), end.getMonth(), end.getDate() - 13);

  if (start > end) {
    const tmp = start;
    start = end;
    end = tmp;
  }

  // Giới hạn tối đa 90 ngày để chuỗi thời gian luôn gọn nhẹ
  const diffDays = Math.round((end.getTime() - start.getTime()) / 86400000);
  if (diffDays > 89) {
    start = new Date(end.getFullYear(), end.getMonth(), end.getDate() - 89);
  }

  const days: string[] = [];
  const cur = new Date(start.getFullYear(), start.getMonth(), start.getDate());
  while (cur <= end) {
    days.push(formatLocalIso(cur));
    cur.setDate(cur.getDate() + 1);
  }

  return {
    fromIso: formatLocalIso(start),
    toIso: formatLocalIso(end),
    days,
  };
}

// Cột TIMESTAMP được CSDL trả theo múi giờ của kết nối (máy chủ thật là UTC) nên phải đổi sang giờ Việt Nam
// trước khi gom theo ngày; nếu không, bài nộp từ 0 đến 7 giờ sáng bị tính vào hôm trước.
const VN_OFFSET = `'+07:00'`;
/** Ngày YYYY-MM-DD theo giờ Việt Nam của một cột thời gian */
const vnDay = (col: string) => `DATE_FORMAT(CONVERT_TZ(${col}, @@session.time_zone, ${VN_OFFSET}), '%Y-%m-%d')`;
/** Điều kiện cột nằm trong [từ ngày, đến hết ngày] theo giờ Việt Nam; nhận 2 tham số YYYY-MM-DD */
const inVnRange = (col: string) =>
  `${col} >= CONVERT_TZ(?, ${VN_OFFSET}, @@session.time_zone)
       AND ${col} < CONVERT_TZ(DATE_ADD(?, INTERVAL 1 DAY), ${VN_OFFSET}, @@session.time_zone)`;

export async function getAdminStats(params?: { from?: string; to?: string }): Promise<AdminStats> {
  const { fromIso, toIso, days } = normalizeDateRange(params?.from, params?.to);

  const [
    [[userRow]],
    [[examTotals]],
    [[questionRow]],
    [[attemptStats]],
    [bySubjectRows],
    [attemptTrendRows],
    [practiceTrendRows],
    [targetExamRows],
    [recentAttemptRows],
    [hotExamRows],
  ] = await Promise.all([
    pool.query<RowDataPacket[]>('SELECT COUNT(*) AS totalUsers FROM users'),
    pool.query<RowDataPacket[]>(
      // Đếm bài nộp thật; không cộng exams.attempt_count vì cột đó có thể chứa số liệu mẫu
      `SELECT (SELECT COUNT(*) FROM exams) AS totalExams,
              (SELECT COUNT(*) FROM exam_attempts) AS totalAttempts`
    ),
    pool.query<RowDataPacket[]>('SELECT COUNT(*) AS totalQuestions FROM questions'),
    pool.query<RowDataPacket[]>(
      `SELECT
         COUNT(*) AS attemptCount,
         COALESCE(ROUND(AVG(score), 2), 0) AS avgScore,
         COALESCE(SUM(CASE WHEN score < 4 THEN 1 ELSE 0 END), 0) AS b1,
         COALESCE(SUM(CASE WHEN score >= 4 AND score < 5 THEN 1 ELSE 0 END), 0) AS b2,
         COALESCE(SUM(CASE WHEN score >= 5 AND score < 6.5 THEN 1 ELSE 0 END), 0) AS b3,
         COALESCE(SUM(CASE WHEN score >= 6.5 AND score < 8 THEN 1 ELSE 0 END), 0) AS b4,
         COALESCE(SUM(CASE WHEN score >= 8 THEN 1 ELSE 0 END), 0) AS b5
       FROM exam_attempts
       WHERE ${inVnRange('submitted_at')}`,
      [fromIso, toIso]
    ),
    pool.query<RowDataPacket[]>(
      `SELECT
         s.code,
         s.name,
         COALESCE(ex.examCount, 0) AS count,
         COALESCE(att.attemptCount, 0) AS attempts,
         COALESCE(att.avgScore, 0) AS avgScore
       FROM subjects s
       LEFT JOIN (
         SELECT subject_code, COUNT(*) AS examCount
         FROM exams
         GROUP BY subject_code
       ) ex ON ex.subject_code = s.code
       LEFT JOIN (
         SELECT e.subject_code, COUNT(a.id) AS attemptCount, ROUND(AVG(a.score), 2) AS avgScore
         FROM exam_attempts a
         INNER JOIN exams e ON e.id = a.exam_id
         WHERE ${inVnRange('a.submitted_at')}
         GROUP BY e.subject_code
       ) att ON att.subject_code = s.code
       ORDER BY count DESC, attempts DESC, s.order_index ASC`,
      [fromIso, toIso]
    ),
    pool.query<RowDataPacket[]>(
      `SELECT ${vnDay('submitted_at')} AS day, COUNT(*) AS count
       FROM exam_attempts
       WHERE ${inVnRange('submitted_at')}
       GROUP BY ${vnDay('submitted_at')}`,
      [fromIso, toIso]
    ),
    pool
      .query<RowDataPacket[]>(
        `SELECT ${vnDay('created_at')} AS day, COUNT(*) AS count
         FROM practice_sessions
         WHERE ${inVnRange('created_at')}
         GROUP BY ${vnDay('created_at')}`,
        [fromIso, toIso]
      )
      .catch(() => [[]] as unknown as [RowDataPacket[], any]),
    pool.query<RowDataPacket[]>(
      `SELECT COALESCE(target_exam, 'THPT') AS code, COUNT(*) AS students
       FROM users
       WHERE role = 'STUDENT'
       GROUP BY COALESCE(target_exam, 'THPT')`
    ),
    // Lượt nộp bài gần đây trong khoảng thời gian đã chọn (tối đa 5 bài mới nhất)
    pool.query<RowDataPacket[]>(
      `SELECT a.id, a.exam_id, a.score, a.total_score, a.duration_seconds, a.submitted_at,
              u.full_name AS student_name,
              e.title AS exam_title,
              s.name AS subject_name
       FROM exam_attempts a
       INNER JOIN users u ON u.id = a.user_id
       INNER JOIN exams e ON e.id = a.exam_id
       LEFT JOIN subjects s ON s.code = e.subject_code
       WHERE ${inVnRange('a.submitted_at')}
       ORDER BY a.id DESC
       LIMIT 5`,
      [fromIso, toIso]
    ),
    // Đề thi luyện nhiều nhất trong khoảng thời gian đã chọn: top 5 theo lượt làm
    pool.query<RowDataPacket[]>(
      `SELECT e.id, e.title, e.exam_type, s.name AS subject_name,
              att.cnt AS attempts,
              COALESCE(att.avg_score, 0) AS avg_score
       FROM exams e
       INNER JOIN (
         SELECT exam_id, COUNT(*) AS cnt, ROUND(AVG(score), 2) AS avg_score
         FROM exam_attempts
         WHERE ${inVnRange('submitted_at')}
         GROUP BY exam_id
       ) att ON att.exam_id = e.id
       LEFT JOIN subjects s ON s.code = e.subject_code
       ORDER BY attempts DESC, e.id DESC
       LIMIT 5`,
      [fromIso, toIso]
    ),
  ]);

  const attemptTableCount = Number(attemptStats?.attemptCount) || 0;

  const attemptMap = new Map<string, number>();
  for (const r of attemptTrendRows) {
    attemptMap.set(String(r.day), Number(r.count) || 0);
  }

  const practiceMap = new Map<string, number>();
  for (const r of practiceTrendRows) {
    practiceMap.set(String(r.day), Number(r.count) || 0);
  }

  const trend: AdminTrendPoint[] = days.map((iso) => {
    const [, mm, dd] = iso.split('-');
    return {
      iso,
      date: `${dd}/${mm}`,
      attempts: attemptMap.get(iso) || 0,
      practice: practiceMap.get(iso) || 0,
    };
  });

  const b1 = Number(attemptStats?.b1) || 0;
  const b2 = Number(attemptStats?.b2) || 0;
  const b3 = Number(attemptStats?.b3) || 0;
  const b4 = Number(attemptStats?.b4) || 0;
  const b5 = Number(attemptStats?.b5) || 0;
  const toPct = (c: number) => (attemptTableCount > 0 ? Number(((c / attemptTableCount) * 100).toFixed(1)) : 0);

  const scoreDistribution: AdminScoreDistribution = {
    total: attemptTableCount,
    buckets: [
      { range: '< 4.0', label: 'Yếu (< 4đ)', count: b1, pct: toPct(b1), color: '#bfdbfe' },
      { range: '4.0 - 5.0', label: 'TB yếu (4 - 5đ)', count: b2, pct: toPct(b2), color: '#93c5fd' },
      { range: '5.0 - 6.5', label: 'Trung bình (5 - 6.5đ)', count: b3, pct: toPct(b3), color: '#60a5fa' },
      { range: '6.5 - 8.0', label: 'Khá (6.5 - 8đ)', count: b4, pct: toPct(b4), color: '#2563eb' },
      { range: '8.0 - 10', label: 'Giỏi (8 - 10đ)', count: b5, pct: toPct(b5), color: '#1e3a8a' },
    ],
  };

  const targetMap = new Map<string, number>();
  let totalTargetStudents = 0;
  for (const r of targetExamRows) {
    const cnt = Number(r.students) || 0;
    targetMap.set(String(r.code), cnt);
    totalTargetStudents += cnt;
  }

  const targetExamBreakdown: AdminTargetExamItem[] = TARGET_EXAM_META.map((meta) => {
    const students = targetMap.get(meta.code) || 0;
    const pct = totalTargetStudents > 0 ? Number(((students / totalTargetStudents) * 100).toFixed(1)) : 0;
    return {
      ...meta,
      students,
      pct,
    };
  });

  return {
    totalUsers: Number(userRow?.totalUsers) || 0,
    totalExams: Number(examTotals?.totalExams) || 0,
    totalSubjects: bySubjectRows.length,
    totalQuestions: Number(questionRow?.totalQuestions) || 0,
    totalAttempts: Number(examTotals?.totalAttempts) || 0,
    avgScore: Number(attemptStats?.avgScore) || 0,
    bySubject: bySubjectRows.map((r) => {
      const count = Number(r.count) || 0;
      return {
        code: r.code,
        name: r.name,
        count,
        exams: count,
        attempts: Number(r.attempts) || 0,
        avgScore: Number(r.avgScore) || 0,
      };
    }),
    trend,
    scoreDistribution,
    targetExamBreakdown,
    recentAttempts: recentAttemptRows.map((r) => ({
      id: r.id,
      examId: r.exam_id,
      studentName: r.student_name,
      examTitle: r.exam_title,
      subjectName: r.subject_name || '',
      score: Number(r.score) || 0,
      totalScore: Number(r.total_score) || 10,
      durationSeconds: Number(r.duration_seconds) || 0,
      submittedAt: new Date(r.submitted_at).toISOString(),
    })),
    hotExams: hotExamRows.map((r) => ({
      id: r.id,
      title: r.title,
      subject: r.subject_name || '',
      examType: r.exam_type,
      attempts: Number(r.attempts) || 0,
      avgScore: Number(r.avg_score) || 0,
    })),
  };
}
