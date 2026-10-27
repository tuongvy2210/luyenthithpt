import { pool } from '../config/db';
import { RowDataPacket } from 'mysql2';

export interface SubjectRow extends RowDataPacket {
  id: number;
  code: string;
  name: string;
  is_hot: number;
  order_index: number;
  exam_count: number;
}

export interface SubjectResponse {
  code: string;
  name: string;
  examCount: number;
  hot: boolean;
}

const SUBJECT_SORT_MAP: Record<string, string> = {
  id: 's.id',
  code: 's.code',
  name: 's.name',
  hot: 's.is_hot',
  isHot: 's.is_hot',
  is_hot: 's.is_hot',
  orderIndex: 's.order_index',
  order_index: 's.order_index',
  examCount: 'exam_count',
  exam_count: 'exam_count',
  createdAt: 's.created_at',
  created_at: 's.created_at',
};

export async function findAll(params?: { sortBy?: string; sortOrder?: string }): Promise<SubjectResponse[]> {
  const sortCol = (params?.sortBy && SUBJECT_SORT_MAP[params.sortBy]) ? SUBJECT_SORT_MAP[params.sortBy] : 's.order_index';
  const sortDir = (params?.sortOrder && String(params.sortOrder).toUpperCase() === 'DESC') ? 'DESC' : 'ASC';

  const [rows] = await pool.query<SubjectRow[]>(
    `SELECT s.id, s.code, s.name, s.is_hot, s.order_index,
            COUNT(e.id) AS exam_count
     FROM subjects s
     LEFT JOIN exams e ON e.subject_code = s.code AND e.is_published = 1
     GROUP BY s.id, s.code, s.name, s.is_hot, s.order_index
     ORDER BY ${sortCol} ${sortDir}, s.id ASC`
  );

  return rows.map((r) => ({
    code: r.code,
    name: r.name,
    examCount: Number(r.exam_count) || 0,
    hot: Boolean(r.is_hot),
  }));
}

export async function findByCode(code: string): Promise<SubjectResponse | null> {
  const [rows] = await pool.query<SubjectRow[]>(
    `SELECT s.id, s.code, s.name, s.is_hot, s.order_index,
            COUNT(e.id) AS exam_count
     FROM subjects s
     LEFT JOIN exams e ON e.subject_code = s.code AND e.is_published = 1
     WHERE s.code = ?
     GROUP BY s.id, s.code, s.name, s.is_hot, s.order_index
     LIMIT 1`,
    [code.trim().toUpperCase()]
  );

  if (!rows[0]) return null;
  const r = rows[0];
  return {
    code: r.code,
    name: r.name,
    examCount: Number(r.exam_count) || 0,
    hot: Boolean(r.is_hot),
  };
}

export async function countExamsBySubject(code: string): Promise<number> {
  const [rows] = await pool.query<RowDataPacket[]>(
    'SELECT COUNT(*) AS total FROM exams WHERE subject_code = ?',
    [code.trim().toUpperCase()]
  );
  return Number(rows[0]?.total) || 0;
}

export async function countTopicsBySubject(code: string): Promise<number> {
  const [rows] = await pool.query<RowDataPacket[]>(
    'SELECT COUNT(*) AS total FROM topics WHERE subject_code = ?',
    [code.trim().toUpperCase()]
  );
  return Number(rows[0]?.total) || 0;
}

export async function create(data: { code: string; name: string; hot?: boolean }): Promise<SubjectResponse> {
  const code = data.code.trim().toUpperCase();
  const name = data.name.trim();
  const isHot = data.hot ? 1 : 0;

  await pool.query(
    'INSERT INTO subjects (code, name, is_hot) VALUES (?, ?, ?)',
    [code, name, isHot]
  );

  return {
    code,
    name,
    examCount: 0,
    hot: Boolean(isHot),
  };
}

export async function update(code: string, data: { name?: string; hot?: boolean }): Promise<SubjectResponse | null> {
  const sets: string[] = [];
  const values: unknown[] = [];

  if (data.name !== undefined) {
    sets.push('name = ?');
    values.push(data.name.trim());
  }

  if (data.hot !== undefined) {
    sets.push('is_hot = ?');
    values.push(data.hot ? 1 : 0);
  }

  if (sets.length > 0) {
    values.push(code.trim().toUpperCase());
    await pool.query(`UPDATE subjects SET ${sets.join(', ')} WHERE code = ?`, values);
  }

  return findByCode(code);
}

export async function deleteSubject(code: string): Promise<boolean> {
  const [result] = await pool.query<any>(
    'DELETE FROM subjects WHERE code = ?',
    [code.trim().toUpperCase()]
  );
  return result.affectedRows > 0;
}
