import { pool } from '../config/db';
import { RowDataPacket, ResultSetHeader } from 'mysql2';

export interface StudyPlanRow extends RowDataPacket {
  id: number;
  user_id: number;
  subject_code: string;
  source: 'AI' | 'RULE_BASED';
  total_days: number;
  options: unknown; // cột JSON: mysql2 thường trả sẵn object, một số máy chủ trả chuỗi
  summary: string | null;
  tips: unknown;
  notice: string | null;
  days: unknown;
  done_days: unknown;
  created_at: Date;
  updated_at: Date;
}

export interface NewStudyPlan {
  userId: number;
  subjectCode: string;
  source: 'AI' | 'RULE_BASED';
  totalDays: number;
  options: Record<string, unknown>;
  summary: string | null;
  tips: string[];
  notice: string | null;
  days: unknown[];
}

/** Lưu một lộ trình mới (giữ lại các lộ trình cũ làm lịch sử), trả về id */
export async function create(plan: NewStudyPlan): Promise<number> {
  const [result] = await pool.query<ResultSetHeader>(
    `INSERT INTO study_plans (user_id, subject_code, source, total_days, options, summary, tips, notice, days, done_days)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, '[]')`,
    [
      plan.userId,
      plan.subjectCode,
      plan.source,
      plan.totalDays,
      JSON.stringify(plan.options),
      plan.summary,
      JSON.stringify(plan.tips),
      plan.notice,
      JSON.stringify(plan.days),
    ]
  );
  return result.insertId;
}

export async function findById(id: number): Promise<StudyPlanRow | null> {
  const [rows] = await pool.query<StudyPlanRow[]>('SELECT * FROM study_plans WHERE id = ?', [id]);
  return rows[0] ?? null;
}

/** Lộ trình mới nhất của học sinh trong một môn */
export async function findLatest(userId: number, subjectCode: string): Promise<StudyPlanRow | null> {
  const [rows] = await pool.query<StudyPlanRow[]>(
    `SELECT * FROM study_plans WHERE user_id = ? AND subject_code = ?
     ORDER BY created_at DESC, id DESC LIMIT 1`,
    [userId, subjectCode]
  );
  return rows[0] ?? null;
}

/** Cập nhật các ngày đã hoàn thành; chỉ chủ lộ trình mới sửa được (trả về false nếu không có dòng nào) */
export async function updateDoneDays(id: number, userId: number, doneDays: number[]): Promise<boolean> {
  const [result] = await pool.query<ResultSetHeader>(
    'UPDATE study_plans SET done_days = ? WHERE id = ? AND user_id = ?',
    [JSON.stringify(doneDays), id, userId]
  );
  return result.affectedRows > 0;
}
