import { pool } from '../config/db';
import { RowDataPacket, ResultSetHeader } from 'mysql2';

export type Difficulty = 'EASY' | 'MEDIUM' | 'HARD';

export interface QuestionRow extends RowDataPacket {
  id: number;
  exam_id: number;
  part: 'I' | 'II' | 'III';
  order_index: number;
  type: 'MCQ' | 'TRUE_FALSE' | 'SHORT_ANSWER';
  content: string;
  image_url: string | null;
  options_json: string | Array<{ key: string; text: string }> | null;
  statements_json: string | Array<{ key: string; text: string }> | null;
  correct_answer_json: string | unknown;
  points: number | string;
  explanation: string | null;
}

export interface QuestionPublic {
  id: number;
  part: 'I' | 'II' | 'III';
  order: number;
  type: 'MCQ' | 'TRUE_FALSE' | 'SHORT_ANSWER';
  content: string;
  imageUrl?: string | null;
  options?: Array<{ key: string; text: string }>;
  statements?: Array<{ key: string; text: string }>;
}

export interface PartSectionPublic {
  key: 'I' | 'II' | 'III';
  label: string;
  instruction: string;
  type: 'MCQ' | 'TRUE_FALSE' | 'SHORT_ANSWER';
  pointsPerQuestion?: number;
  maxPointsPerQuestion?: number;
  questions: QuestionPublic[];
}

export interface QuestionInternal {
  id: number;
  examId: number;
  part: 'I' | 'II' | 'III';
  order: number;
  type: 'MCQ' | 'TRUE_FALSE' | 'SHORT_ANSWER';
  content: string;
  imageUrl?: string | null;
  options?: Array<{ key: string; text: string }>;
  statements?: Array<{ key: string; text: string }>;
  correctAnswer: any;
  points: number;
  explanation: string | null;
}

const PART_META = {
  I: {
    label: 'Phần I. Câu trắc nghiệm nhiều phương án lựa chọn',
    instruction: 'Mỗi câu hỏi thí sinh chỉ chọn một phương án.',
    type: 'MCQ' as const,
    pointsPerQuestion: 0.25,
  },
  II: {
    label: 'Phần II. Câu trắc nghiệm đúng sai',
    instruction: 'Trong mỗi ý a), b), c), d) ở mỗi câu, thí sinh chọn đúng hoặc sai.',
    type: 'TRUE_FALSE' as const,
    maxPointsPerQuestion: 1,
  },
  III: {
    label: 'Phần III. Câu trắc nghiệm trả lời ngắn',
    instruction: 'Thí sinh điền đáp án là một số vào ô trả lời.',
    type: 'SHORT_ANSWER' as const,
    pointsPerQuestion: 0.5,
  },
};

function parseJsonField<T>(field: unknown): T | null {
  if (field === null || field === undefined) return null;
  if (typeof field === 'string') {
    try {
      return JSON.parse(field) as T;
    } catch {
      return field as unknown as T;
    }
  }
  return field as T;
}

export async function findPublicQuestionsByExamId(examId: number): Promise<PartSectionPublic[]> {
  const [rows] = await pool.query<QuestionRow[]>(
    `SELECT id, exam_id, part, order_index, type, content, image_url, options_json, statements_json, points
     FROM questions
     WHERE exam_id = ?
     ORDER BY
       CASE part
         WHEN 'I' THEN 1
         WHEN 'II' THEN 2
         WHEN 'III' THEN 3
         ELSE 4
       END,
       order_index ASC,
       id ASC`,
    [examId]
  );

  // Điểm mỗi câu lấy từ dữ liệu của đề (Phần III: Toán 0,5đ, môn khác 0,25đ)
  const pointsOf = (part: 'I' | 'III') =>
    Number(rows.find((r) => r.part === part)?.points) || PART_META[part].pointsPerQuestion;

  const partsMap: Record<'I' | 'II' | 'III', QuestionPublic[]> = {
    I: [],
    II: [],
    III: [],
  };

  for (const r of rows) {
    const q: QuestionPublic = {
      id: r.id,
      part: r.part,
      order: r.order_index,
      type: r.type,
      content: r.content,
      imageUrl: r.image_url || undefined,
    };

    if (r.type === 'MCQ') {
      q.options = parseJsonField(r.options_json) || [];
    } else if (r.type === 'TRUE_FALSE') {
      q.statements = parseJsonField(r.statements_json) || [];
    }

    if (partsMap[r.part]) {
      partsMap[r.part].push(q);
    }
  }

  return [
    {
      key: 'I',
      ...PART_META.I,
      pointsPerQuestion: pointsOf('I'),
      questions: partsMap.I,
    },
    {
      key: 'II',
      ...PART_META.II,
      questions: partsMap.II,
    },
    {
      key: 'III',
      ...PART_META.III,
      pointsPerQuestion: pointsOf('III'),
      questions: partsMap.III,
    },
  ];
}

export async function findInternalQuestionsByExamId(examId: number): Promise<QuestionInternal[]> {
  const [rows] = await pool.query<QuestionRow[]>(
    `SELECT * FROM questions
     WHERE exam_id = ?
     ORDER BY
       CASE part
         WHEN 'I' THEN 1
         WHEN 'II' THEN 2
         WHEN 'III' THEN 3
         ELSE 4
       END,
       order_index ASC,
       id ASC`,
    [examId]
  );

  return rows.map((r) => ({
    id: r.id,
    examId: r.exam_id,
    part: r.part,
    order: r.order_index,
    type: r.type,
    content: r.content,
    imageUrl: r.image_url || undefined,
    options: r.type === 'MCQ' ? parseJsonField(r.options_json) || [] : undefined,
    statements: r.type === 'TRUE_FALSE' ? parseJsonField(r.statements_json) || [] : undefined,
    correctAnswer: parseJsonField(r.correct_answer_json),
    points: Number(r.points),
    explanation: r.explanation,
  }));
}

export interface QuestionImportSource {
  I?: Array<{
    content: string;
    imageUrl?: string;
    options: string[] | Array<{ key: string; text: string }>;
    correct?: number;
    correctKey?: string;
    points?: number;
    explanation?: string;
    topicName?: string;
    difficulty?: Difficulty;
  }>;
  II?: Array<{
    content: string;
    imageUrl?: string;
    statements: Array<{ text: string; correct?: boolean; key?: string }>;
    correct?: Record<string, boolean>;
    points?: number;
    explanation?: string;
    topicName?: string;
    difficulty?: Difficulty;
  }>;
  III?: Array<{
    content: string;
    imageUrl?: string;
    answer?: string;
    correctAnswer?: string;
    points?: number;
    explanation?: string;
    topicName?: string;
    difficulty?: Difficulty;
  }>;
}

const OPTION_KEYS = ['A', 'B', 'C', 'D'];
const STATEMENT_KEYS = ['a', 'b', 'c', 'd'];

export async function replaceExamQuestions(
  examId: number,
  source: QuestionImportSource,
  /** Map topicName -> topic_id, do service tra cuu truoc va truyen vao */
  topicMap: Map<string, number> = new Map(),
  /** Điểm mỗi câu Phần III khi file nhập không ghi điểm (Toán 0,5đ, môn khác 0,25đ) */
  shortAnswerPoints = 0.5
): Promise<{ count: number }> {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    await conn.query('DELETE FROM questions WHERE exam_id = ?', [examId]);

    const valuesToInsert: any[][] = [];
    let totalQuestions = 0;
    let totalPoints = 0;

    // Part I: MCQ
    if (source.I && Array.isArray(source.I)) {
      source.I.forEach((item, idx) => {
        const orderIndex = idx + 1;
        let optionsFormatted: Array<{ key: string; text: string }> = [];
        if (Array.isArray(item.options)) {
          optionsFormatted = item.options.map((opt: any, optIdx: number) => {
            if (typeof opt === 'string') {
              return { key: OPTION_KEYS[optIdx] || String(optIdx + 1), text: opt };
            }
            return { key: opt.key || OPTION_KEYS[optIdx], text: opt.text || '' };
          });
        }

        let correctKey = item.correctKey;
        if (!correctKey && item.correct !== undefined && typeof item.correct === 'number') {
          correctKey = OPTION_KEYS[item.correct] || 'A';
        }
        if (!correctKey) correctKey = 'A';

        valuesToInsert.push([
          examId,
          'I',
          orderIndex,
          'MCQ',
          item.content || '',
          item.imageUrl || null,
          JSON.stringify(optionsFormatted),
          null,
          JSON.stringify(correctKey),
          item.points ?? 0.25,
          item.topicName ? (topicMap.get(item.topicName.trim()) ?? null) : null,
          item.difficulty || null,
          item.explanation || null,
        ]);
        totalQuestions++;
      });
    }

    // Part II: TRUE_FALSE
    if (source.II && Array.isArray(source.II)) {
      source.II.forEach((item, idx) => {
        const orderIndex = idx + 1;
        const statementsFormatted: Array<{ key: string; text: string }> = [];
        const correctMap: Record<string, boolean> = {};

        if (Array.isArray(item.statements)) {
          item.statements.forEach((stmt: any, sIdx: number) => {
            const key = stmt.key || STATEMENT_KEYS[sIdx] || String.fromCharCode(97 + sIdx);
            statementsFormatted.push({ key, text: stmt.text || '' });
            if (item.correct && key in item.correct) {
              correctMap[key] = Boolean(item.correct[key]);
            } else {
              correctMap[key] = Boolean(stmt.correct);
            }
          });
        }

        valuesToInsert.push([
          examId,
          'II',
          orderIndex,
          'TRUE_FALSE',
          item.content || '',
          item.imageUrl || null,
          null,
          JSON.stringify(statementsFormatted),
          JSON.stringify(correctMap),
          item.points ?? 1.00,
          item.topicName ? (topicMap.get(item.topicName.trim()) ?? null) : null,
          item.difficulty || null,
          item.explanation || null,
        ]);
        totalQuestions++;
      });
    }

    // Part III: SHORT_ANSWER
    if (source.III && Array.isArray(source.III)) {
      source.III.forEach((item, idx) => {
        const orderIndex = idx + 1;
        const answer = item.correctAnswer !== undefined ? String(item.correctAnswer) : String(item.answer ?? '');

        valuesToInsert.push([
          examId,
          'III',
          orderIndex,
          'SHORT_ANSWER',
          item.content || '',
          item.imageUrl || null,
          null,
          null,
          JSON.stringify(answer),
          item.points ?? shortAnswerPoints,
          item.topicName ? (topicMap.get(item.topicName.trim()) ?? null) : null,
          item.difficulty || null,
          item.explanation || null,
        ]);
        totalQuestions++;
      });
    }

    // Tổng điểm đề = tổng điểm các câu (cột points là phần tử thứ 10 của mỗi dòng, index 9)
    totalPoints = valuesToInsert.reduce((sum, row) => sum + Number(row[9] || 0), 0);

    if (valuesToInsert.length > 0) {
      await conn.query(
        `INSERT INTO questions
         (exam_id, part, order_index, type, content, image_url, options_json, statements_json, correct_answer_json, points, topic_id, difficulty, explanation)
         VALUES ?`,
        [valuesToInsert]
      );
    }

    const totalScore = Math.min(99.99, Math.round(totalPoints * 100) / 100) || 10;
    await conn.query('UPDATE exams SET question_count = ?, total_score = ? WHERE id = ?', [totalQuestions, totalScore, examId]);

    await conn.commit();
    return { count: totalQuestions };
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

export async function updateQuestionImage(questionId: number, imageUrl: string | null): Promise<boolean> {
  const [result] = await pool.query<ResultSetHeader>(
    'UPDATE questions SET image_url = ? WHERE id = ?',
    [imageUrl, questionId]
  );
  return result.affectedRows > 0;
}

export async function findQuestionById(id: number): Promise<QuestionInternal | null> {
  const [rows] = await pool.query<QuestionRow[]>(
    'SELECT * FROM questions WHERE id = ?',
    [id]
  );
  if (!rows.length) return null;
  const r = rows[0];
  return {
    id: r.id,
    examId: r.exam_id,
    part: r.part,
    order: r.order_index,
    type: r.type,
    content: r.content,
    imageUrl: r.image_url || undefined,
    options: r.type === 'MCQ' ? parseJsonField(r.options_json) || [] : undefined,
    statements: r.type === 'TRUE_FALSE' ? parseJsonField(r.statements_json) || [] : undefined,
    correctAnswer: parseJsonField(r.correct_answer_json),
    points: Number(r.points),
    explanation: r.explanation,
  };
}

export interface UpdateQuestionInput {
  content?: string;
  imageUrl?: string | null;
  options?: Array<{ key: string; text: string }>;
  statements?: Array<{ key: string; text: string }>;
  correctAnswer?: any;
  points?: number;
  explanation?: string | null;
}

export async function updateQuestion(
  id: number,
  data: UpdateQuestionInput
): Promise<QuestionInternal | null> {
  const existing = await findQuestionById(id);
  if (!existing) return null;

  const updates: string[] = [];
  const params: any[] = [];

  if (data.content !== undefined) {
    updates.push('content = ?');
    params.push(data.content);
  }
  if (data.imageUrl !== undefined) {
    updates.push('image_url = ?');
    params.push(data.imageUrl);
  }
  if (data.options !== undefined) {
    updates.push('options_json = ?');
    params.push(JSON.stringify(data.options));
  }
  if (data.statements !== undefined) {
    updates.push('statements_json = ?');
    params.push(JSON.stringify(data.statements));
  }
  if (data.correctAnswer !== undefined) {
    updates.push('correct_answer_json = ?');
    params.push(JSON.stringify(data.correctAnswer));
  }
  if (data.points !== undefined) {
    updates.push('points = ?');
    params.push(data.points);
  }
  if (data.explanation !== undefined) {
    updates.push('explanation = ?');
    params.push(data.explanation);
  }

  if (updates.length > 0) {
    params.push(id);
    await pool.query(
      `UPDATE questions SET ${updates.join(', ')} WHERE id = ?`,
      params
    );

    if (data.points !== undefined) {
      await pool.query(
        `UPDATE exams
         SET total_score = LEAST(99.99, COALESCE((SELECT ROUND(SUM(points), 2) FROM questions WHERE exam_id = ?), 10.00))
         WHERE id = ?`,
        [existing.examId, existing.examId]
      );
    }
  }

  return findQuestionById(id);
}


