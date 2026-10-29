import { pool } from '../config/db';
import { RowDataPacket, ResultSetHeader } from 'mysql2';

export interface CreateAttemptAnswerItem {
  questionId: number;
  userAnswer: unknown;
  isCorrect: boolean;
  correctSubCount?: number;
  earnedPoints: number;
  maxPoints: number;
}

export interface CreateAttemptParams {
  userId: number;
  examId: number;
  score: number;
  totalScore: number;
  correctCount: number;
  totalQuestions: number;
  durationSeconds: number;
  answers: CreateAttemptAnswerItem[];
}

export interface AttemptRow extends RowDataPacket {
  id: number;
  user_id: number;
  exam_id: number;
  exam_title: string;
  subject_code: string;
  subject_name: string;
  exam_type: string;
  grade: number;
  score: number | string;
  total_score: number | string;
  correct_count: number;
  total_questions: number;
  duration_seconds: number;
  submitted_at: Date;
}

export interface AttemptAnswerRow extends RowDataPacket {
  id: number;
  attempt_id: number;
  question_id: number;
  part: 'I' | 'II' | 'III';
  order_index: number;
  type: 'MCQ' | 'TRUE_FALSE' | 'SHORT_ANSWER';
  content: string;
  image_url: string | null;
  explanation: string | null;
  options_json: string | unknown;
  statements_json: string | unknown;
  correct_answer_json: string | unknown;
  user_answer_json: string | unknown;
  is_correct: number;
  correct_sub_count: number | null;
  earned_points: number | string;
  max_points: number | string;
}

export interface UserAttemptSummary {
  attemptId: number;
  examId: number;
  examTitle: string;
  subjectCode: string;
  subjectName: string;
  examType: string;
  grade: number;
  score: number;
  totalScore: number;
  correctCount: number;
  totalQuestions: number;
  durationSeconds: number;
  submittedAt: string;
}

export interface PaginatedUserAttempts {
  items: UserAttemptSummary[];
  page: number;
  size: number;
  totalItems: number;
  totalPages: number;
}

export interface PracticeStats {
  totalAttempts: number;
  avgPercent: number;
  bestPercent: number;
  bySubject: Array<{
    subjectCode: string;
    subjectName: string;
    count: number;
  }>;
}

function parseJsonField<T>(field: unknown): T | null {
  if (field === null || field === undefined) return null;
  if (typeof field === 'string') {
    try {
      return JSON.parse(field) as T;
    } catch {
      return field as unknown as T;
    }
  }
  return field as T;
}

export async function createAttempt(params: CreateAttemptParams): Promise<number> {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const [attemptResult] = await conn.query<ResultSetHeader>(
      `INSERT INTO exam_attempts (user_id, exam_id, score, total_score, correct_count, total_questions, duration_seconds)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        params.userId,
        params.examId,
        params.score,
        params.totalScore,
        params.correctCount,
        params.totalQuestions,
        params.durationSeconds,
      ]
    );

    const attemptId = attemptResult.insertId;

    if (params.answers.length > 0) {
      const answerValues = params.answers.map((ans) => [
        attemptId,
        ans.questionId,
        ans.userAnswer !== undefined ? JSON.stringify(ans.userAnswer) : null,
        ans.isCorrect ? 1 : 0,
        ans.correctSubCount ?? null,
        ans.earnedPoints,
        ans.maxPoints,
      ]);

      await conn.query(
        `INSERT INTO attempt_answers (attempt_id, question_id, user_answer_json, is_correct, correct_sub_count, earned_points, max_points)
         VALUES ?`,
        [answerValues]
      );
    }

    await conn.query(
      'UPDATE exams SET attempt_count = attempt_count + 1 WHERE id = ?',
      [params.examId]
    );

    await conn.commit();
    return attemptId;
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

export async function findAttemptById(attemptId: number): Promise<{
  attempt: AttemptRow;
  answers: AttemptAnswerRow[];
} | null> {
  const [attemptRows] = await pool.query<AttemptRow[]>(
    `SELECT ea.*, e.title AS exam_title, e.subject_code, s.name AS subject_name, e.exam_type, e.grade
     FROM exam_attempts ea
     JOIN exams e ON e.id = ea.exam_id
     LEFT JOIN subjects s ON s.code = e.subject_code
     WHERE ea.id = ?
     LIMIT 1`,
    [attemptId]
  );

  if (!attemptRows[0]) return null;

  const [answerRows] = await pool.query<AttemptAnswerRow[]>(
    `SELECT aa.*, q.part, q.order_index, q.type, q.content, q.image_url, q.options_json, q.statements_json, q.correct_answer_json, q.explanation
     FROM attempt_answers aa
     JOIN questions q ON q.id = aa.question_id
     WHERE aa.attempt_id = ?
     ORDER BY
       CASE q.part
         WHEN 'I' THEN 1
         WHEN 'II' THEN 2
         WHEN 'III' THEN 3
         ELSE 4
       END,
       q.order_index ASC,
       q.id ASC`,
    [attemptId]
  );

  return {
    attempt: attemptRows[0],
    answers: answerRows,
  };
}

export async function findUserAttempts(
  userId: number,
  params: { subject?: string; page?: number; size?: number } = {}
): Promise<PaginatedUserAttempts> {
  const page = Math.max(0, Number(params.page) || 0);
  const size = Math.max(1, Math.min(100, Number(params.size) || 10));
  const offset = page * size;

  const conditions = ['ea.user_id = ?'];
  const values: (string | number)[] = [userId];

  if (params.subject && params.subject.trim()) {
    conditions.push('e.subject_code = ?');
    values.push(params.subject.trim().toUpperCase());
  }

  const whereClause = `WHERE ${conditions.join(' AND ')}`;

  const [countRows] = await pool.query<RowDataPacket[]>(
    `SELECT COUNT(*) AS total
     FROM exam_attempts ea
     JOIN exams e ON e.id = ea.exam_id
     ${whereClause}`,
    values
  );

  const totalItems = Number(countRows[0]?.total) || 0;
  const totalPages = Math.ceil(totalItems / size);

  if (totalItems === 0) {
    return { items: [], page, size, totalItems: 0, totalPages: 0 };
  }

  const [rows] = await pool.query<AttemptRow[]>(
    `SELECT ea.*, e.title AS exam_title, e.subject_code, s.name AS subject_name, e.exam_type, e.grade
     FROM exam_attempts ea
     JOIN exams e ON e.id = ea.exam_id
     LEFT JOIN subjects s ON s.code = e.subject_code
     ${whereClause}
     ORDER BY ea.submitted_at DESC, ea.id DESC
     LIMIT ? OFFSET ?`,
    [...values, size, offset]
  );

  const items: UserAttemptSummary[] = rows.map((r) => ({
    attemptId: r.id,
    examId: r.exam_id,
    examTitle: r.exam_title,
    subjectCode: r.subject_code,
    subjectName: r.subject_name || '',
    examType: r.exam_type,
    grade: r.grade,
    score: Number(r.score),
    totalScore: Number(r.total_score),
    correctCount: r.correct_count,
    totalQuestions: r.total_questions,
    durationSeconds: r.duration_seconds,
    submittedAt: r.submitted_at instanceof Date ? r.submitted_at.toISOString() : String(r.submitted_at),
  }));

  return {
    items,
    page,
    size,
    totalItems,
    totalPages,
  };
}

export async function getUserStats(userId: number): Promise<PracticeStats> {
  const [[summaryRow], [subjectRows]] = await Promise.all([
    pool.query<RowDataPacket[]>(
      `SELECT
         COUNT(*) AS totalAttempts,
         ROUND(AVG(ea.score / COALESCE(NULLIF(ea.total_score, 0), 10)) * 100) AS avgPercent,
         ROUND(MAX(ea.score / COALESCE(NULLIF(ea.total_score, 0), 10)) * 100) AS bestPercent
       FROM exam_attempts ea
       WHERE ea.user_id = ?`,
      [userId]
    ),
    pool.query<RowDataPacket[]>(
      `SELECT
         e.subject_code AS subjectCode,
         COALESCE(MAX(s.name), e.subject_code) AS subjectName,
         COUNT(*) AS count
       FROM exam_attempts ea
       JOIN exams e ON e.id = ea.exam_id
       LEFT JOIN subjects s ON s.code = e.subject_code
       WHERE ea.user_id = ?
       GROUP BY e.subject_code
       ORDER BY count DESC`,
      [userId]
    ),
  ]);

  const totalAttempts = Number(summaryRow[0]?.totalAttempts) || 0;
  if (totalAttempts === 0) {
    return {
      totalAttempts: 0,
      avgPercent: 0,
      bestPercent: 0,
      bySubject: [],
    };
  }

  return {
    totalAttempts,
    avgPercent: Number(summaryRow[0]?.avgPercent) || 0,
    bestPercent: Number(summaryRow[0]?.bestPercent) || 0,
    bySubject: subjectRows.map((r) => ({
      subjectCode: String(r.subjectCode),
      subjectName: String(r.subjectName || r.subjectCode),
      count: Number(r.count) || 0,
    })),
  };
}
