export {};

jest.mock('../../src/models/exam.model', () => ({
  findById: jest.fn(),
}));
jest.mock('../../src/models/question.model', () => ({
  findInternalQuestionsByExamId: jest.fn(),
}));
jest.mock('../../src/models/attempt.model', () => ({
  createAttempt: jest.fn(),
  findAttemptById: jest.fn(),
  findUserAttempts: jest.fn(),
  getUserStats: jest.fn(),
}));

const examModel = require('../../src/models/exam.model');
const questionModel = require('../../src/models/question.model');
const attemptModel = require('../../src/models/attempt.model');
const attemptService = require('../../src/services/attempt.service');

describe('attempt.service - Nộp bài thi & Xem chi tiết kết quả (White-box Unit Tests)', () => {
  describe('submitExam', () => {
    it('ném 404 khi đề thi không tồn tại và 400 khi đề chưa có câu hỏi', async () => {
      examModel.findById.mockResolvedValueOnce(null);
      await expect(attemptService.submitExam(1, 99, {})).rejects.toMatchObject({ statusCode: 404 });

      examModel.findById.mockResolvedValueOnce({ id: 1, totalScore: 10 });
      questionModel.findInternalQuestionsByExamId.mockResolvedValueOnce([]);
      await expect(attemptService.submitExam(1, 1, {})).rejects.toMatchObject({ statusCode: 400 });
    });

    it('chấm đúng tổng điểm cả 3 phần (MCQ, TRUE_FALSE, SHORT_ANSWER), làm tròn 2 chữ số và lưu attempt', async () => {
      examModel.findById.mockResolvedValue({ id: 5, totalScore: 10 });
      questionModel.findInternalQuestionsByExamId.mockResolvedValue([
        { id: 101, type: 'MCQ', points: 0.25, correctAnswer: 'A' },
        { id: 102, type: 'TRUE_FALSE', points: 1.0, correctAnswer: { a: true, b: false, c: true, d: false } },
        { id: 103, type: 'SHORT_ANSWER', points: 0.5, correctAnswer: '3.5' },
      ]);
      attemptModel.createAttempt.mockResolvedValue(777);

      const res = await attemptService.submitExam(10, 5, {
        durationSeconds: 1200,
        answers: {
          '101': 'a',
          '102': { a: true, b: false, c: false, d: true }, // 2/4 ý -> 0.25đ
          '103': '3.50',
        },
      });

      expect(res).toEqual({ attemptId: 777, score: 1.0, totalScore: 10 });
      expect(attemptModel.createAttempt).toHaveBeenCalledWith(
        expect.objectContaining({
          userId: 10,
          examId: 5,
          score: 1.0,
          correctCount: 2, // MCQ + SHORT_ANSWER đúng toàn phần
          totalQuestions: 3,
          durationSeconds: 1200,
        })
      );
    });
  });

  describe('getAttemptDetail', () => {
    const sampleAttempt = {
      id: 777,
      user_id: 10,
      exam_id: 5,
      exam_title: 'Đề thi thử Toán 2026',
      score: '1.00',
      total_score: '10.00',
      correct_count: 2,
      total_questions: 3,
      duration_seconds: 1200,
      submitted_at: new Date('2026-11-28T08:00:00.000Z'),
    };

    const sampleAnswers = [
      {
        question_id: 101,
        part: 'I',
        order_index: 1,
        type: 'MCQ',
        content: 'Câu 1',
        image_url: null,
        explanation: 'Giải thích 1',
        options_json: JSON.stringify([{ key: 'A', text: '1' }]),
        correct_answer_json: '"A"',
        user_answer_json: '"A"',
        is_correct: 1,
        earned_points: '0.25',
        max_points: '0.25',
      },
      {
        question_id: 102,
        part: 'II',
        order_index: 2,
        type: 'TRUE_FALSE',
        content: 'Câu 2',
        image_url: '/img/q2.png',
        explanation: null,
        statements_json: [{ key: 'a', text: 'Ý a' }],
        correct_answer_json: { a: true, b: false, c: true, d: false },
        user_answer_json: { a: true, b: false, c: false, d: true },
        is_correct: 0,
        correct_sub_count: 2,
        earned_points: '0.25',
        max_points: '1.00',
      },
      {
        question_id: 103,
        part: 'III',
        order_index: 3,
        type: 'SHORT_ANSWER',
        content: 'Câu 3',
        image_url: null,
        explanation: 'Giải thích 3',
        correct_answer_json: '"3.5"',
        user_answer_json: '"3.50"',
        is_correct: 1,
        earned_points: '0.50',
        max_points: '0.50',
      },
    ];

    it('ném 404 khi không tìm thấy attempt và 403 khi học sinh khác truy cập', async () => {
      attemptModel.findAttemptById.mockResolvedValueOnce(null);
      await expect(attemptService.getAttemptDetail(999, 10, 'STUDENT')).rejects.toMatchObject({ statusCode: 404 });

      attemptModel.findAttemptById.mockResolvedValueOnce({ attempt: sampleAttempt, answers: [] });
      await expect(attemptService.getAttemptDetail(777, 99, 'STUDENT')).rejects.toMatchObject({ statusCode: 403 });
    });

    it('cho phép chủ sở hữu hoặc ADMIN xem chi tiết và nhóm đúng 3 phần I/II/III', async () => {
      attemptModel.findAttemptById.mockResolvedValue({ attempt: sampleAttempt, answers: sampleAnswers });

      const detail = await attemptService.getAttemptDetail(777, 1, 'ADMIN');
      expect(detail.attemptId).toBe(777);
      expect(detail.score).toBe(1);
      expect(detail.partScores.map((p: any) => p.earned)).toEqual([0.25, 0.25, 0.5]);
      expect(detail.parts[0].questions).toHaveLength(1);
      expect(detail.parts[1].questions[0].correctCount).toBe(2);
      expect(detail.parts[2].questions[0].correctAnswer).toBe('3.5');
    });
  });

  describe('getMyAttempts & getMyStats', () => {
    it('chuyển tiếp chính xác tới attemptModel', async () => {
      attemptModel.findUserAttempts.mockResolvedValue({ items: [], totalItems: 0 });
      attemptModel.getUserStats.mockResolvedValue({ totalAttempts: 3, avgPercent: 80 });

      expect(await attemptService.getMyAttempts(10, { subject: 'TOAN', page: 1, size: 10 })).toEqual({
        items: [],
        totalItems: 0,
      });
      expect(await attemptService.getMyStats(10)).toEqual({ totalAttempts: 3, avgPercent: 80 });
    });
  });
});
