import ApiError from '../utils/ApiError';
import * as examModel from '../models/exam.model';
import * as questionModel from '../models/question.model';
import * as attemptModel from '../models/attempt.model';
import { gradeSingleQuestion } from '../utils/examGrading.util';

export interface SubmitExamBody {
  answers?: Record<string, unknown>;
  durationSeconds?: number;
}

const PART_META = {
  I: {
    label: 'Phần I. Câu trắc nghiệm nhiều phương án lựa chọn',
    instruction: 'Mỗi câu hỏi thí sinh chỉ chọn một phương án.',
    type: 'MCQ' as const,
  },
  II: {
    label: 'Phần II. Câu trắc nghiệm đúng sai',
    instruction: 'Trong mỗi ý a), b), c), d) ở mỗi câu, thí sinh chọn đúng hoặc sai.',
    type: 'TRUE_FALSE' as const,
  },
  III: {
    label: 'Phần III. Câu trắc nghiệm trả lời ngắn',
    instruction: 'Thí sinh điền đáp án là một số vào ô trả lời.',
    type: 'SHORT_ANSWER' as const,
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

export async function submitExam(
  userId: number,
  examId: number,
  body: SubmitExamBody
) {
  const exam = await examModel.findById(examId);
  if (!exam) {
    throw new ApiError(404, 'Không tìm thấy đề thi');
  }

  const rawAnswers = body.answers || {};
  const durationSeconds = Math.max(0, Number(body.durationSeconds) || 0);

  const internalQuestions = await questionModel.findInternalQuestionsByExamId(examId);
  if (!internalQuestions.length) {
    throw new ApiError(400, 'Đề thi chưa có câu hỏi nào');
  }

  const answerItems: attemptModel.CreateAttemptAnswerItem[] = [];
  let totalEarnedScore = 0;
  let correctCount = 0;

  for (const q of internalQuestions) {
    const userAns = rawAnswers[String(q.id)] ?? rawAnswers[Number(q.id)];
    const graded = gradeSingleQuestion(
      {
        type: q.type,
        points: q.points,
        correctAnswer: q.correctAnswer,
      },
      userAns
    );

    totalEarnedScore += graded.earnedPoints;
    if (graded.isCorrect) {
      correctCount++;
    }

    answerItems.push({
      questionId: q.id,
      userAnswer: graded.selected,
      isCorrect: graded.isCorrect,
      correctSubCount: graded.correctCount,
      earnedPoints: graded.earnedPoints,
      maxPoints: graded.maxPoints,
    });
  }

  // Làm tròn 2 chữ số thập phân
  const finalScore = Math.round(totalEarnedScore * 100) / 100;
  const totalScore = exam.totalScore || 10;

  const attemptId = await attemptModel.createAttempt({
    userId,
    examId,
    score: finalScore,
    totalScore,
    correctCount,
    totalQuestions: internalQuestions.length,
    durationSeconds,
    answers: answerItems,
  });

  return {
    attemptId,
    score: finalScore,
    totalScore,
  };
}

export async function getAttemptDetail(
  attemptId: number,
  currentUserId: number,
  currentUserRole?: string
) {
  const result = await attemptModel.findAttemptById(attemptId);
  if (!result) {
    throw new ApiError(404, 'Không tìm thấy kết quả bài làm');
  }

  const { attempt, answers } = result;

  // Kiểm tra quyền: chỉ người làm hoặc ADMIN được xem
  if (attempt.user_id !== currentUserId && currentUserRole !== 'ADMIN') {
    throw new ApiError(403, 'Bạn không có quyền xem kết quả bài làm này');
  }

  // Nhóm kết quả theo các phần I, II, III
  const partGroups: Record<'I' | 'II' | 'III', any[]> = {
    I: [],
    II: [],
    III: [],
  };

  const partScoreAccumulator: Record<'I' | 'II' | 'III', { earned: number; max: number }> = {
    I: { earned: 0, max: 0 },
    II: { earned: 0, max: 0 },
    III: { earned: 0, max: 0 },
  };

  for (const a of answers) {
    const earned = Number(a.earned_points) || 0;
    const max = Number(a.max_points) || 0;
    const partKey = a.part;

    if (partScoreAccumulator[partKey]) {
      partScoreAccumulator[partKey].earned += earned;
      partScoreAccumulator[partKey].max += max;
    }

    const baseQuestion = {
      id: a.question_id,
      order: a.order_index,
      content: a.content,
      imageUrl: a.image_url || undefined,
      isCorrect: Boolean(a.is_correct),
      earnedPoints: earned,
      maxPoints: max,
      explanation: a.explanation || undefined,
    };

    if (a.type === 'MCQ') {
      const correctKey = parseJsonField<string>(a.correct_answer_json) || '';
      const selected = parseJsonField<string>(a.user_answer_json) || null;
      partGroups.I.push({
        ...baseQuestion,
        options: parseJsonField(a.options_json) || [],
        correctKey,
        selected,
      });
    } else if (a.type === 'TRUE_FALSE') {
      const correct = parseJsonField<Record<string, boolean>>(a.correct_answer_json) || {};
      const selected = parseJsonField<Record<string, boolean>>(a.user_answer_json) || {};
      partGroups.II.push({
        ...baseQuestion,
        statements: parseJsonField(a.statements_json) || [],
        correct,
        selected,
        correctCount: a.correct_sub_count ?? 0,
      });
    } else if (a.type === 'SHORT_ANSWER') {
      const correctAnswer = parseJsonField<string>(a.correct_answer_json) || '';
      const selected = parseJsonField<string>(a.user_answer_json) || '';
      partGroups.III.push({
        ...baseQuestion,
        correctAnswer,
        selected,
      });
    }
  }

  const partScores = [
    {
      key: 'I',
      label: PART_META.I.label,
      earned: Math.round(partScoreAccumulator.I.earned * 100) / 100,
      max: Math.round(partScoreAccumulator.I.max * 100) / 100,
    },
    {
      key: 'II',
      label: PART_META.II.label,
      earned: Math.round(partScoreAccumulator.II.earned * 100) / 100,
      max: Math.round(partScoreAccumulator.II.max * 100) / 100,
    },
    {
      key: 'III',
      label: PART_META.III.label,
      earned: Math.round(partScoreAccumulator.III.earned * 100) / 100,
      max: Math.round(partScoreAccumulator.III.max * 100) / 100,
    },
  ];

  const parts = [
    {
      key: 'I',
      label: PART_META.I.label,
      type: 'MCQ',
      questions: partGroups.I,
    },
    {
      key: 'II',
      label: PART_META.II.label,
      type: 'TRUE_FALSE',
      questions: partGroups.II,
    },
    {
      key: 'III',
      label: PART_META.III.label,
      type: 'SHORT_ANSWER',
      questions: partGroups.III,
    },
  ];

  return {
    attemptId: attempt.id,
    examId: attempt.exam_id,
    examTitle: attempt.exam_title,
    score: Number(attempt.score),
    totalScore: Number(attempt.total_score),
    correctCount: attempt.correct_count,
    totalQuestions: attempt.total_questions,
    durationSeconds: attempt.duration_seconds,
    submittedAt: attempt.submitted_at instanceof Date ? attempt.submitted_at.toISOString() : String(attempt.submitted_at),
    partScores,
    parts,
  };
}

export async function getMyAttempts(
  userId: number,
  params: { subject?: string; page?: number; size?: number }
) {
  return attemptModel.findUserAttempts(userId, params);
}

export async function getMyStats(userId: number) {
  return attemptModel.getUserStats(userId);
}
