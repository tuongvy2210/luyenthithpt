import { pool } from '../config/db';
import { RowDataPacket } from 'mysql2';

export interface QuestionRow extends RowDataPacket {
  id: number;
  exam_id: number;
  part: 'I' | 'II' | 'III';
  order_index: number;
  type: 'MCQ' | 'TRUE_FALSE' | 'SHORT_ANSWER';
  content: string;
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
    `SELECT id, exam_id, part, order_index, type, content, options_json, statements_json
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
    options: r.type === 'MCQ' ? parseJsonField(r.options_json) || [] : undefined,
    statements: r.type === 'TRUE_FALSE' ? parseJsonField(r.statements_json) || [] : undefined,
    correctAnswer: parseJsonField(r.correct_answer_json),
    points: Number(r.points),
    explanation: r.explanation,
  }));
}
