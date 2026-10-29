import { pool } from '../config/db';
import { RowDataPacket } from 'mysql2';

export interface ProgressRow extends RowDataPacket {
  topic_id: number;
  topic_name: string;
  is_correct: number;
  answered_at: Date;
  source: 'EXAM' | 'PRACTICE';
}

/** Toàn bộ câu trả lời (bài làm đề + luyện theo chủ đề) của học sinh trong một môn, kèm nguồn, theo thời gian */
export async function getProgressRows(userId: number, subjectCode: string): Promise<ProgressRow[]> {
  const [rows] = await pool.query<ProgressRow[]>(
    `SELECT q.topic_id, t.name AS topic_name, ua.is_correct, ua.answered_at, ua.source
     FROM (SELECT ea.user_id, aa.question_id, aa.is_correct, ea.submitted_at AS answered_at, 'EXAM' AS source
           FROM attempt_answers aa JOIN exam_attempts ea ON aa.attempt_id = ea.id
           WHERE ea.user_id = ?
           UNION ALL
           SELECT pa.user_id, pa.question_id, pa.is_correct, pa.answered_at, 'PRACTICE' AS source
           FROM practice_answers pa
           WHERE pa.user_id = ?) ua
     JOIN questions q ON ua.question_id = q.id
     JOIN topics t ON q.topic_id = t.id
     WHERE t.subject_code = ?
     ORDER BY ua.answered_at ASC`,
    [userId, userId, subjectCode]
  );
  return rows;
}
