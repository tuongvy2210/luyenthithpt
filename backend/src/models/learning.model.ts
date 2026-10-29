import { pool } from '../config/db';
import { RowDataPacket } from 'mysql2';

export interface TopicMasteryDbRow extends RowDataPacket {
  topic_id: number;
  topic_name: string;
  total_answered: number;
  correct_answered: number;
  accuracy: number;
}

export interface DifficultyDbRow extends RowDataPacket {
  difficulty: 'EASY' | 'MEDIUM' | 'HARD';
  total_answered: number;
  correct_answered: number;
  accuracy: number;
}

export async function getTopicMasteryByUserAndSubject(
  userId: number,
  subjectCode: string
): Promise<TopicMasteryDbRow[]> {
  const [rows] = await pool.query<TopicMasteryDbRow[]>(
    `SELECT 
       t.id AS topic_id,
       t.name AS topic_name,
       COUNT(*) AS total_answered,
       SUM(ua.is_correct) AS correct_answered,
       ROUND(AVG(ua.is_correct) * 100) AS accuracy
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
     GROUP BY t.id, t.name
     ORDER BY accuracy ASC, t.id ASC`,
    [userId, userId, subjectCode.trim().toUpperCase()]
  );
  return rows;
}

export async function getDifficultyPerformanceByUserAndSubject(
  userId: number,
  subjectCode: string
): Promise<DifficultyDbRow[]> {
  const [rows] = await pool.query<DifficultyDbRow[]>(
    `SELECT 
       q.difficulty,
       COUNT(*) AS total_answered,
       SUM(ua.is_correct) AS correct_answered,
       ROUND(AVG(ua.is_correct) * 100) AS accuracy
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
       AND q.difficulty IS NOT NULL
     GROUP BY q.difficulty`,
    [userId, userId, subjectCode.trim().toUpperCase()]
  );
  return rows;
}
