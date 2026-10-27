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
  sortBy?: string;
  sortOrder?: 'ASC' | 'DESC' | 'asc' | 'desc';
}

const EXAM_SORT_MAP: Record<string, string> = {
  id: 'e.id',
  title: 'e.title',
  subject: 'subject_name',
  subjectCode: 'e.subject_code',
  subject_code: 'e.subject_code',
  subjectName: 'subject_name',
  subject_name: 'subject_name',
  grade: 'e.grade',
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
  grade: number;
  examType?: 'THPT' | 'DGNL_HCM' | 'DGNL_HN' | 'DGTD_BK';
  durationMinutes?: number;
  description?: string;
  totalScore?: number;
  questionCount?: number;
}

export interface UpdateExamParams {
  title?: string;
  subjectCode?: string;
  grade?: number;
  examType?: 'THPT' | 'DGNL_HCM' | 'DGNL_HN' | 'DGTD_BK';
  durationMinutes?: number;
  description?: string;
  totalScore?: number;
}

export async function create(data: CreateExamParams): Promise<ExamSummary> {
  const [result] = await pool.query<any>(
    `INSERT INTO exams (title, subject_code, grade, exam_type, duration_minutes, description, total_score, question_count)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      data.title.trim(),
      data.subjectCode.trim().toUpperCase(),
      Number(data.grade),
      data.examType || 'THPT',
      data.durationMinutes ? Number(data.durationMinutes) : 90,
      data.description ? data.description.trim() : '',
      data.totalScore ? Number(data.totalScore) : 10.00,
      data.questionCount ? Number(data.questionCount) : 22,
    ]
  );

  const createdId = result.insertId;
  const exam = await findById(createdId);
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

  if (data.grade !== undefined) {
    sets.push('grade = ?');
    values.push(Number(data.grade));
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

  if (sets.length > 0) {
    values.push(id);
    await pool.query(`UPDATE exams SET ${sets.join(', ')} WHERE id = ?`, values);
  }

  return findById(id);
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

export interface AdminStats {
  totalExams: number;
  totalAttempts: number;
  bySubject: Array<{ code: string; name: string; count: number }>;
}

export async function getAdminStats(): Promise<AdminStats> {
  const [[examsCount]] = await pool.query<RowDataPacket[]>(
    'SELECT COUNT(*) AS total FROM exams'
  );

  const [[attemptsCount]] = await pool.query<RowDataPacket[]>(
    'SELECT COALESCE(SUM(attempt_count), 0) AS total FROM exams'
  );

  const [bySubjectRows] = await pool.query<RowDataPacket[]>(
    `SELECT s.code, s.name, COUNT(e.id) AS count
     FROM subjects s
     LEFT JOIN exams e ON e.subject_code = s.code
     GROUP BY s.code, s.name
     ORDER BY count DESC, s.order_index ASC`
  );

  return {
    totalExams: Number(examsCount?.total) || 0,
    totalAttempts: Number(attemptsCount?.total) || 0,
    bySubject: bySubjectRows.map((r) => ({
      code: r.code,
      name: r.name,
      count: Number(r.count) || 0,
    })),
  };
}
