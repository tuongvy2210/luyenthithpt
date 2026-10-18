import { pool } from '../config/db';
import { RowDataPacket } from 'mysql2';

export interface AnswerHistoryRow extends RowDataPacket {
  topic_id: number;
  difficulty: 'EASY' | 'MEDIUM' | 'HARD' | null;
  is_correct: number;
  submitted_at: Date;
}

/**
 * Lịch sử từng câu trả lời của học sinh trong một môn (chỉ các câu đã gắn chủ đề),
 * sắp theo thời gian làm bài để tính xu hướng gần đây và thời gian từ lần ôn cuối.
 */
export async function getAnswerHistory(userId: number, subjectCode: string): Promise<AnswerHistoryRow[]> {
  const [rows] = await pool.query<AnswerHistoryRow[]>(
    `SELECT q.topic_id, q.difficulty, aa.is_correct, ea.submitted_at
     FROM attempt_answers aa
     JOIN exam_attempts ea ON aa.attempt_id = ea.id
     JOIN exams e ON ea.exam_id = e.id
     JOIN questions q ON aa.question_id = q.id
     JOIN topics t ON q.topic_id = t.id
     WHERE ea.user_id = ? AND e.subject_code = ? AND t.subject_code = ?
     ORDER BY ea.submitted_at ASC, aa.id ASC`,
    [userId, subjectCode, subjectCode]
  );
  return rows;
}
