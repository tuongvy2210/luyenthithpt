export interface McqQuestionInput {
  type: 'MCQ';
  points: number;
  correctAnswer: string; // 'A' | 'B' | 'C' | 'D'
}

export interface TrueFalseQuestionInput {
  type: 'TRUE_FALSE';
  points: number; // usually 1.0
  correctAnswer: Record<string, boolean>; // { a: true, b: false, ... }
}

export interface ShortAnswerQuestionInput {
  type: 'SHORT_ANSWER';
  points: number; // usually 0.5
  correctAnswer: string; // '10' or '3.5'
}

export type GradedQuestionInput = McqQuestionInput | TrueFalseQuestionInput | ShortAnswerQuestionInput;

export interface GradedResult {
  selected: unknown;
  isCorrect: boolean;
  correctCount?: number;
  earnedPoints: number;
  maxPoints: number;
}

const TF_SCALE: Record<number, number> = {
  0: 0,
  1: 0.1,
  2: 0.25,
  3: 0.5,
  4: 1.0,
};

const STATEMENT_KEYS = ['a', 'b', 'c', 'd'];

/**
 * Chấm điểm từng câu hỏi theo chuẩn đề minh hoạ thi tốt nghiệp THPT từ năm 2025 của Bộ GD&ĐT
 */
export function gradeSingleQuestion(
  q: GradedQuestionInput,
  userAnswer: unknown
): GradedResult {
  if (q.type === 'MCQ') {
    const selected = typeof userAnswer === 'string' ? userAnswer.trim().toUpperCase() : null;
    const correctKey = String(q.correctAnswer || '').trim().toUpperCase();
    const isCorrect = selected !== null && selected === correctKey;
    const maxPoints = Number(q.points) || 0.25;
    return {
      selected,
      isCorrect,
      earnedPoints: isCorrect ? maxPoints : 0,
      maxPoints,
    };
  }

  if (q.type === 'TRUE_FALSE') {
    const selected = (userAnswer && typeof userAnswer === 'object' ? userAnswer : {}) as Record<string, boolean>;
    const correctMap = (q.correctAnswer && typeof q.correctAnswer === 'object' ? q.correctAnswer : {}) as Record<string, boolean>;

    let correctCount = 0;
    for (const key of STATEMENT_KEYS) {
      if (selected[key] !== undefined && selected[key] === Boolean(correctMap[key])) {
        correctCount++;
      }
    }

    const maxPoints = Number(q.points) || 1.0;
    const earnedPoints = Math.round((TF_SCALE[correctCount] ?? 0) * maxPoints * 100) / 100;
    return {
      selected,
      isCorrect: correctCount === 4,
      correctCount,
      earnedPoints,
      maxPoints,
    };
  }

  // SHORT_ANSWER
  const rawAnswer = userAnswer !== undefined && userAnswer !== null ? String(userAnswer).trim() : '';
  const rawCorrect = String(q.correctAnswer ?? '').trim();

  let isCorrect = false;
  const numAnswer = parseFloat(rawAnswer);
  const numCorrect = parseFloat(rawCorrect);

  if (!Number.isNaN(numAnswer) && !Number.isNaN(numCorrect)) {
    // So sánh số thực tránh lệch số 0 ở sau phần thập phân (vd: 3.5 và 3.50)
    isCorrect = Math.abs(numAnswer - numCorrect) < 1e-6;
  } else {
    // So sánh chuỗi sau khi chuẩn hóa
    isCorrect = rawAnswer.toLowerCase() === rawCorrect.toLowerCase();
  }

  const maxPoints = Number(q.points) || 0.5;
  return {
    selected: rawAnswer,
    isCorrect,
    earnedPoints: isCorrect ? maxPoints : 0,
    maxPoints,
  };
}
