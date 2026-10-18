import { pool } from '../config/db';
import { RowDataPacket } from 'mysql2';
import { QuestionRow, Difficulty } from './question.model';

export interface TopicInfoRow extends RowDataPacket {
  id: number;
  name: string;
  subject_code: string;
}

export async function findTopic(topicId: number): Promise<TopicInfoRow | null> {
  const [rows] = await pool.query<TopicInfoRow[]>('SELECT id, name, subject_code FROM topics WHERE id = ?', [topicId]);
  return rows[0] ?? null;
}

/**
 * Bốc ngẫu nhiên tối đa `count` câu của một chủ đề, ưu tiên đúng độ khó yêu cầu;
 * nếu chưa đủ thì bổ sung từ các độ khó còn lại để vẫn có bài luyện.
 */
export async function pickRandomByTopic(topicId: number, count: number, difficulty?: Difficulty): Promise<QuestionRow[]> {
  const picked: QuestionRow[] = [];

  if (difficulty) {
    const [rows] = await pool.query<QuestionRow[]>(
      'SELECT * FROM questions WHERE topic_id = ? AND difficulty = ? ORDER BY RAND() LIMIT ?',
      [topicId, difficulty, count]
    );
    picked.push(...rows);
  }

  if (picked.length < count) {
    const excludeIds = picked.map((q) => q.id);
    const notIn = excludeIds.length ? `AND id NOT IN (${excludeIds.map(() => '?').join(',')})` : '';
    const [rows] = await pool.query<QuestionRow[]>(
      `SELECT * FROM questions WHERE topic_id = ? ${notIn} ORDER BY RAND() LIMIT ?`,
      [topicId, ...excludeIds, count - picked.length]
    );
    picked.push(...rows);
  }

  return picked;
}

export async function findByIds(ids: number[]): Promise<QuestionRow[]> {
  if (ids.length === 0) return [];
  const [rows] = await pool.query<QuestionRow[]>(
    `SELECT * FROM questions WHERE topic_id IS NOT NULL AND id IN (${ids.map(() => '?').join(',')})`,
    ids
  );
  return rows;
}
