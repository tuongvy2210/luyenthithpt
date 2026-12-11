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
  correctAnswer: string; // '10', '3,5' or several accepted answers '8000; 8002'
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

/** Dấu ngăn cách khi một câu trả lời ngắn có nhiều đáp án được chấp nhận, vd "8000; 8002" */
export const SHORT_ANSWER_SEPARATOR = ';';

const NUMBER_PATTERN = /^[+-]?(\d+(\.\d*)?|\.\d+)$/;

/**
 * Đọc số từ chuỗi học sinh nhập; chấp nhận cả dấu phẩy (3,25) và dấu chấm (3.25) làm dấu thập phân.
 * Đọc chặt: cả chuỗi phải là một số, nếu không trả NaN (khác parseFloat vốn dừng ở ký tự lạ, vd "3,29" -> 3).
 */
export function parseShortAnswerNumber(value: string): number {
  const s = value.trim().replace(/\s+/g, '').replace(',', '.');
  return NUMBER_PATTERN.test(s) ? Number(s) : NaN;
}

/**
 * Tách đáp án đúng thành danh sách đáp án được chấp nhận ("8000; 8002" -> ["8000", "8002"]).
 * Bỏ phần ghi chú trong ngoặc tròn, vd "8000 (có thể chấp nhận ...)" -> "8000".
 */
export function splitAcceptedAnswers(correct: unknown): string[] {
  return String(correct ?? '')
    .replace(/\([^)]*\)/g, '')
    .split(SHORT_ANSWER_SEPARATOR)
    .map((s) => s.trim())
    .filter((s) => s !== '');
}

function shortAnswerMatches(answer: string, correct: string): boolean {
  const numAnswer = parseShortAnswerNumber(answer);
  const numCorrect = parseShortAnswerNumber(correct);
  if (!Number.isNaN(numAnswer) && !Number.isNaN(numCorrect)) {
    // So sánh số thực tránh lệch số 0 ở sau phần thập phân (vd: 3.5 và 3.50)
    return Math.abs(numAnswer - numCorrect) < 1e-6;
  }
  // So sánh chuỗi sau khi chuẩn hóa (đáp án không phải số)
  return answer.trim().toLowerCase() === correct.trim().toLowerCase();
}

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
  const isCorrect = rawAnswer !== '' && splitAcceptedAnswers(q.correctAnswer).some((c) => shortAnswerMatches(rawAnswer, c));

  const maxPoints = Number(q.points) || 0.5;
  return {
    selected: rawAnswer,
    isCorrect,
    earnedPoints: isCorrect ? maxPoints : 0,
    maxPoints,
  };
}
