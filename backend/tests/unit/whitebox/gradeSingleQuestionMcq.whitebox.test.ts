export {};

const { gradeSingleQuestion } = require('../../../src/utils/examGrading.util');

describe('gradeSingleQuestion (nhánh MCQ) - kiểm thử hộp trắng theo đường cơ bản', () => {
  it("P1 (pilot) 1T → 2T → 3 → 5T → 7 → 8T → 9T → 10 → 12T → 14 → 15T → 16 → 18 → 20: chọn ' b ', đáp án 'B'", () => {
    expect(gradeSingleQuestion({ type: 'MCQ', points: 0.25, correctAnswer: 'B' }, ' b ')).toEqual({
      selected: 'B',
      isCorrect: true,
      earnedPoints: 0.25,
      maxPoints: 0.25,
    });
  });

  it('P2 1F → 19 → 20: câu TRUE_FALSE đi sang phần chấm câu Đúng/Sai', () => {
    const correct = { a: true, b: false, c: true, d: false };
    expect(gradeSingleQuestion({ type: 'TRUE_FALSE', points: 1, correctAnswer: correct }, { ...correct })).toEqual({
      selected: { a: true, b: false, c: true, d: false },
      isCorrect: true,
      correctCount: 4,
      earnedPoints: 1,
      maxPoints: 1,
    });
  });

  it('P3 1T → 2F → 4 → 5T → 7 → 8F → 11 → 12T → 14 → 15F → 17 → 18 → 20: không chọn đáp án (null)', () => {
    expect(gradeSingleQuestion({ type: 'MCQ', points: 0.25, correctAnswer: 'B' }, null)).toEqual({
      selected: null,
      isCorrect: false,
      earnedPoints: 0,
      maxPoints: 0.25,
    });
  });

  it("P4 1T → 2T → 3 → 5F → 6 → 7 → 8T → 9F → 11 → 12T → 14 → 15F → 17 → 18 → 20: câu thiếu đáp án đúng (null), chọn 'B'", () => {
    expect(gradeSingleQuestion({ type: 'MCQ', points: 0.25, correctAnswer: null }, 'B')).toEqual({
      selected: 'B',
      isCorrect: false,
      earnedPoints: 0,
      maxPoints: 0.25,
    });
  });

  it("P6 1T → 2T → 3 → 5T → 7 → 8T → 9F → 11 → 12T → 14 → 15F → 17 → 18 → 20: chọn 'A', đáp án 'B'", () => {
    expect(gradeSingleQuestion({ type: 'MCQ', points: 0.25, correctAnswer: 'B' }, 'A')).toEqual({
      selected: 'A',
      isCorrect: false,
      earnedPoints: 0,
      maxPoints: 0.25,
    });
  });

  it("P7 1T → 2T → 3 → 5T → 7 → 8T → 9T → 10 → 12F → 13 → 14 → 15T → 16 → 18 → 20: points = 0 thì dùng mặc định 0.25", () => {
    expect(gradeSingleQuestion({ type: 'MCQ', points: 0, correctAnswer: 'B' }, 'B')).toEqual({
      selected: 'B',
      isCorrect: true,
      earnedPoints: 0.25,
      maxPoints: 0.25,
    });
  });
});
