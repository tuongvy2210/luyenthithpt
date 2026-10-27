import ApiError from '../utils/ApiError';
import * as practiceModel from '../models/practice.model';
import { Difficulty, QuestionRow } from '../models/question.model';
import { gradeSingleQuestion } from '../utils/examGrading.util';

const DIFFICULTIES: Difficulty[] = ['EASY', 'MEDIUM', 'HARD'];
const DEFAULT_COUNT = 10;
const MAX_COUNT = 30;
const MAX_CHECK = 50;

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

/** Câu hỏi gửi cho học sinh: KHÔNG kèm đáp án đúng và lời giải */
function toPublic(q: QuestionRow, order: number) {
  return {
    id: q.id,
    order,
    type: q.type,
    content: q.content,
    imageUrl: q.image_url || undefined,
    options: q.type === 'MCQ' ? parseJsonField(q.options_json) || [] : undefined,
    statements: q.type === 'TRUE_FALSE' ? parseJsonField(q.statements_json) || [] : undefined,
  };
}

export async function startTopicPractice(topicId: number, rawDifficulty?: string, rawCount?: number) {
  const topic = await practiceModel.findTopic(topicId);
  if (!topic) throw new ApiError(404, 'Không tìm thấy chủ đề');

  const difficulty = DIFFICULTIES.find((d) => d === String(rawDifficulty || '').toUpperCase());
  const count = Math.min(MAX_COUNT, Math.max(1, Math.floor(Number(rawCount)) || DEFAULT_COUNT));

  const questions = await practiceModel.pickRandomByTopic(topicId, count, difficulty);
  if (questions.length === 0) {
    throw new ApiError(404, 'Chủ đề này chưa có câu hỏi nào để luyện tập');
  }

  return {
    topic: { id: topic.id, name: topic.name, subjectCode: topic.subject_code },
    difficulty: difficulty ?? null,
    questions: questions.map((q, i) => toPublic(q, i + 1)),
  };
}

/**
 * Chấm bài luyện tập theo chủ đề, trả lời giải ngay và lưu kết quả vào practice_sessions/practice_answers
 * (tách riêng khỏi exam_attempts vì bảng đó bắt buộc gắn với một đề thi). Kết quả được tính vào Learning Analytics.
 */
export async function checkTopicPractice(
  userId: number,
  topicId: number,
  rawAnswers: Record<string, unknown> | undefined,
  questionIds: unknown
) {
  const ids = Array.isArray(questionIds)
    ? [...new Set(questionIds.map(Number).filter((n) => Number.isInteger(n) && n > 0))]
    : [];
  if (ids.length === 0 || ids.length > MAX_CHECK) {
    throw new ApiError(400, 'Dữ liệu không hợp lệ', { questionIds: 'Danh sách câu hỏi không hợp lệ' });
  }

  const topic = await practiceModel.findTopic(topicId);
  if (!topic) throw new ApiError(404, 'Không tìm thấy chủ đề');

  // Chỉ chấm các câu thật sự thuộc chủ đề này
  const rows = (await practiceModel.findByIds(ids)).filter((r) => r.topic_id === topicId);
  const byId = new Map(rows.map((r) => [r.id, r]));
  const answers = rawAnswers || {};

  let correctCount = 0;
  const questions = ids
    .filter((id) => byId.has(id))
    .map((id, index) => {
      const q = byId.get(id)!;
      const correct = parseJsonField<any>(q.correct_answer_json);
      const graded = gradeSingleQuestion({ type: q.type, points: Number(q.points), correctAnswer: correct }, answers[String(id)]);
      if (graded.isCorrect) correctCount += 1;

      const base = {
        id: q.id,
        order: index + 1,
        type: q.type,
        content: q.content,
        imageUrl: q.image_url || undefined,
        isCorrect: graded.isCorrect,
        earnedPoints: graded.earnedPoints,
        maxPoints: graded.maxPoints,
        explanation: q.explanation,
      };
      if (q.type === 'MCQ') {
        return { ...base, options: parseJsonField(q.options_json) || [], correctKey: String(correct || ''), selected: graded.selected };
      }
      if (q.type === 'TRUE_FALSE') {
        return {
          ...base,
          statements: parseJsonField(q.statements_json) || [],
          correct: correct || {},
          selected: graded.selected,
          correctCount: graded.correctCount ?? 0,
        };
      }
      return { ...base, correctAnswer: String(correct ?? ''), selected: graded.selected };
    });

  if (questions.length === 0) {
    throw new ApiError(400, 'Dữ liệu không hợp lệ', { questionIds: 'Không có câu hỏi nào thuộc chủ đề này' });
  }

  const sessionId = await practiceModel.saveSession(
    userId,
    topicId,
    correctCount,
    questions.map((q) => ({ questionId: q.id, isCorrect: q.isCorrect }))
  );

  return { sessionId, totalQuestions: questions.length, correctCount, questions };
}
