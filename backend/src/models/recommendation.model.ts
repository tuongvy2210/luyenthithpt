import { pool } from '../config/db';
import { RowDataPacket } from 'mysql2';

export interface AnswerHistoryRow extends RowDataPacket {
  topic_id: number;
  question_id: number;
  type: 'MCQ' | 'TRUE_FALSE' | 'SHORT_ANSWER' | null;
  difficulty: 'EASY' | 'MEDIUM' | 'HARD' | null;
  is_correct: number;
  submitted_at: Date;
}

/**
 * Lịch sử từng câu trả lời của học sinh trong một môn (chỉ các câu đã gắn chủ đề),
 * sắp theo thời gian làm bài để tính xu hướng gần đây, thời gian từ lần ôn cuối và chạy BKT
 * (cần mã câu để nhận biết câu làm lại, dạng câu để ước lượng xác suất đoán mò).
 */
export async function getAnswerHistory(userId: number, subjectCode: string): Promise<AnswerHistoryRow[]> {
  const [rows] = await pool.query<AnswerHistoryRow[]>(
    `SELECT q.topic_id, q.id AS question_id, q.type, q.difficulty, ua.is_correct, ua.answered_at AS submitted_at
     FROM (SELECT ea.user_id, aa.question_id, aa.is_correct, ea.submitted_at AS answered_at
           FROM attempt_answers aa JOIN exam_attempts ea ON aa.attempt_id = ea.id
           WHERE ea.user_id = ?
           UNION ALL
           SELECT pa.user_id, pa.question_id, pa.is_correct, pa.answered_at
           FROM practice_answers pa
           WHERE pa.user_id = ?) ua
     JOIN questions q ON ua.question_id = q.id
     JOIN topics t ON q.topic_id = t.id
     WHERE t.subject_code = ?
     ORDER BY ua.answered_at ASC, q.id ASC`,
    [userId, userId, subjectCode]
  );
  return rows;
}
