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
       COUNT(aa.id) AS total_answered,
       SUM(aa.is_correct) AS correct_answered,
       ROUND(AVG(aa.is_correct) * 100) AS accuracy
     FROM attempt_answers aa
     JOIN exam_attempts ea ON aa.attempt_id = ea.id
     JOIN exams e ON ea.exam_id = e.id
     JOIN questions q ON aa.question_id = q.id
     JOIN topics t ON q.topic_id = t.id
     WHERE ea.user_id = ? 
       AND e.subject_code = ? 
       AND t.subject_code = ?
     GROUP BY t.id, t.name
     ORDER BY accuracy ASC, t.id ASC`,
    [userId, subjectCode.trim().toUpperCase(), subjectCode.trim().toUpperCase()]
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
       COUNT(aa.id) AS total_answered,
       SUM(aa.is_correct) AS correct_answered,
       ROUND(AVG(aa.is_correct) * 100) AS accuracy
     FROM attempt_answers aa
     JOIN exam_attempts ea ON aa.attempt_id = ea.id
     JOIN exams e ON ea.exam_id = e.id
     JOIN questions q ON aa.question_id = q.id
     WHERE ea.user_id = ? 
       AND e.subject_code = ? 
       AND q.difficulty IS NOT NULL
     GROUP BY q.difficulty`,
    [userId, subjectCode.trim().toUpperCase()]
  );
  return rows;
}
