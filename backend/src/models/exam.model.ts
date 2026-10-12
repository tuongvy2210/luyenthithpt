import { pool } from '../config/db';
import { RowDataPacket } from 'mysql2';

export interface ExamRow extends RowDataPacket {
  id: number;
  title: string;
  subject_code: string;
  subject_name: string;
  grade: number;
  exam_type: 'THPT' | 'DGNL_HCM' | 'DGNL_HN' | 'DGTD_BK';
  duration_minutes: number;
  total_score: number | string;
  question_count: number;
  attempt_count: number;
  description: string | null;
  created_at: Date;
}

export interface ExamSummary {
  id: number;
  title: string;
  subjectCode: string;
  subjectName: string;
  grade: number;
  examType: string;
  questionCount: number;
  durationMinutes: number;
  attemptCount: number;
  createdAt: string;
}

export interface ExamDetail extends ExamSummary {
  description: string;
  totalScore: number;
}

export interface ExamQueryParams {
  subject?: string;
  grade?: number;
  examType?: string;
  keyword?: string;
  page?: number;
  size?: number;
}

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
    grade: r.grade,
    examType: r.exam_type,
    questionCount: r.question_count,
    durationMinutes: r.duration_minutes,
    attemptCount: r.attempt_count,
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

  const conditions: string[] = ['e.is_published = 1'];
  const values: (string | number)[] = [];

  if (params.subject) {
    conditions.push('e.subject_code = ?');
    values.push(params.subject.trim().toUpperCase());
  }

  if (params.grade) {
    conditions.push('e.grade = ?');
    values.push(Number(params.grade));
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

  // Lấy danh sách kèm tên môn
  const [rows] = await pool.query<ExamRow[]>(
    `SELECT e.*, s.name AS subject_name
     FROM exams e
     LEFT JOIN subjects s ON s.code = e.subject_code
     ${whereClause}
     ORDER BY e.created_at DESC, e.id DESC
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

export async function incrementAttemptCount(id: number): Promise<void> {
  await pool.query(
    'UPDATE exams SET attempt_count = attempt_count + 1 WHERE id = ?',
    [id]
  );
}
