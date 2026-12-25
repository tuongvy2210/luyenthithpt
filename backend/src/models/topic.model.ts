import { pool } from '../config/db';
import { RowDataPacket, ResultSetHeader } from 'mysql2';
import { QuestionRow } from './question.model';
import { questionFingerprint } from '../utils/distinctQuestions.util';

export interface TopicRow extends RowDataPacket {
  id: number;
  subject_code: string;
  name: string;
  created_at: Date;
}

export interface Topic {
  id: number;
  subjectCode: string;
  name: string;
}

function toTopic(r: TopicRow): Topic {
  return { id: r.id, subjectCode: r.subject_code, name: r.name };
}

const TOPIC_SORT_MAP: Record<string, string> = {
  id: 'id',
  name: 'name',
  subjectCode: 'subject_code',
  subject_code: 'subject_code',
  createdAt: 'created_at',
  created_at: 'created_at',
};

/** GET /api/topics?subject=TOAN – Danh sach chu de, loc theo mon neu co */
export async function findAll(subjectCode?: string, sortBy?: string, sortOrder?: string): Promise<Topic[]> {
  let sql = 'SELECT id, subject_code, name, created_at FROM topics';
  const params: string[] = [];
  if (subjectCode) {
    sql += ' WHERE subject_code = ?';
    params.push(subjectCode.trim().toUpperCase());
  }

  const sortCol = (sortBy && TOPIC_SORT_MAP[sortBy]) ? TOPIC_SORT_MAP[sortBy] : (subjectCode ? 'name' : 'subject_code');
  const sortDir = (sortOrder && String(sortOrder).toUpperCase() === 'DESC') ? 'DESC' : 'ASC';

  sql += ` ORDER BY ${sortCol} ${sortDir}, id ASC`;
  const [rows] = await pool.query<TopicRow[]>(sql, params);
  return rows.map(toTopic);
}

export interface PracticableTopic extends Topic {
  availableQuestions: number; // số câu có nội dung khác nhau, đúng bằng số câu tối đa một lượt luyện lấy được
}

/** Các chủ đề của một môn có ít nhất một câu hỏi (chủ đề trống thì không thể luyện tập), kèm số câu khác nhau */
export async function findAllWithQuestions(subjectCode: string): Promise<PracticableTopic[]> {
  const [rows] = await pool.query<(TopicRow & QuestionRow)[]>(
    `SELECT t.id, t.subject_code, t.name, q.type, q.content, q.options_json, q.statements_json, q.correct_answer_json
     FROM topics t JOIN questions q ON q.topic_id = t.id
     WHERE t.subject_code = ?
     ORDER BY t.name ASC, t.id ASC`,
    [subjectCode.trim().toUpperCase()]
  );
  const topics = new Map<number, { topic: Topic; contents: Set<string> }>();
  for (const row of rows) {
    const entry = topics.get(row.id) ?? { topic: toTopic(row), contents: new Set<string>() };
    entry.contents.add(questionFingerprint(row));
    topics.set(row.id, entry);
  }
  return [...topics.values()].map(({ topic, contents }) => ({ ...topic, availableQuestions: contents.size }));
}

export interface TopicListOptions {
  page?: number;
  limit?: number;
  subjectCode?: string;
  keyword?: string;
  sortBy?: string;
  sortOrder?: string;
}

/** Phân trang danh sách chủ đề theo API cho trang quản trị */
export async function listPaginated(options: TopicListOptions): Promise<{ rows: Topic[]; total: number }> {
  const { page = 1, limit = 10, subjectCode, keyword, sortBy, sortOrder } = options;
  const whereClauses: string[] = [];
  const params: (string | number)[] = [];

  if (subjectCode && subjectCode.trim()) {
    whereClauses.push('subject_code = ?');
    params.push(subjectCode.trim().toUpperCase());
  }

  if (keyword && keyword.trim()) {
    whereClauses.push('(name LIKE ? OR subject_code LIKE ?)');
    const kw = `%${keyword.trim()}%`;
    params.push(kw, kw);
  }

  const whereSql = whereClauses.length > 0 ? ` WHERE ${whereClauses.join(' AND ')}` : '';

  // Đếm tổng số bản ghi
  const countSql = `SELECT COUNT(*) as total FROM topics${whereSql}`;
  const [countRows] = await pool.query<RowDataPacket[]>(countSql, params);
  const total = Number(countRows[0]?.total || 0);

  // Sắp xếp
  const sortCol = (sortBy && TOPIC_SORT_MAP[sortBy]) ? TOPIC_SORT_MAP[sortBy] : (subjectCode ? 'name' : 'subject_code');
  const sortDir = (sortOrder && String(sortOrder).toUpperCase() === 'DESC') ? 'DESC' : 'ASC';

  const offset = Math.max(0, (page - 1) * limit);
  const dataSql = `SELECT id, subject_code, name, created_at FROM topics${whereSql} ORDER BY ${sortCol} ${sortDir}, id ASC LIMIT ? OFFSET ?`;
  const [rows] = await pool.query<TopicRow[]>(dataSql, [...params, limit, offset]);

  return { rows: rows.map(toTopic), total };
}

export async function findById(id: number): Promise<Topic | null> {
  const [rows] = await pool.query<TopicRow[]>(
    'SELECT id, subject_code, name FROM topics WHERE id = ? LIMIT 1',
    [id]
  );
  return rows[0] ? toTopic(rows[0]) : null;
}

/** Kiem tra ten chu de co bi trung trong cung 1 mon khong (bo qua currentId khi update) */
export async function isDuplicateName(
  subjectCode: string,
  name: string,
  excludeId?: number
): Promise<boolean> {
  let sql = 'SELECT id FROM topics WHERE subject_code = ? AND name = ?';
  const params: (string | number)[] = [subjectCode.trim().toUpperCase(), name.trim()];
  if (excludeId !== undefined) {
    sql += ' AND id <> ?';
    params.push(excludeId);
  }
  sql += ' LIMIT 1';
  const [rows] = await pool.query<RowDataPacket[]>(sql, params);
  return rows.length > 0;
}

export async function create(data: { subjectCode: string; name: string }): Promise<Topic> {
  const [result] = await pool.query<ResultSetHeader>(
    'INSERT INTO topics (subject_code, name) VALUES (?, ?)',
    [data.subjectCode.trim().toUpperCase(), data.name.trim()]
  );
  const topic = await findById(result.insertId);
  return topic!;
}

export async function update(id: number, name: string): Promise<Topic | null> {
  await pool.query('UPDATE topics SET name = ? WHERE id = ?', [name.trim(), id]);
  return findById(id);
}

/** So cau hoi dang gan vao chu de nay */
export async function countQuestions(topicId: number): Promise<number> {
  const [rows] = await pool.query<RowDataPacket[]>(
    'SELECT COUNT(*) AS cnt FROM questions WHERE topic_id = ?',
    [topicId]
  );
  return Number(rows[0]?.cnt ?? 0);
}

export async function deleteTopic(id: number): Promise<void> {
  await pool.query('DELETE FROM topics WHERE id = ?', [id]);
}
