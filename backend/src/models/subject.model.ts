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

export async function findAll(): Promise<SubjectResponse[]> {
  const [rows] = await pool.query<SubjectRow[]>(
    `SELECT s.id, s.code, s.name, s.is_hot, s.order_index,
            COUNT(e.id) AS exam_count
     FROM subjects s
     LEFT JOIN exams e ON e.subject_code = s.code AND e.is_published = 1
     GROUP BY s.id, s.code, s.name, s.is_hot, s.order_index
     ORDER BY s.order_index ASC, s.id ASC`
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
