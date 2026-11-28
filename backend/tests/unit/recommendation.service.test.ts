export {};

jest.mock('../../src/models/subject.model', () => ({
  findByCode: jest.fn(),
}));
jest.mock('../../src/models/topic.model', () => ({
  findAll: jest.fn(),
}));
jest.mock('../../src/models/recommendation.model', () => ({
  getAnswerHistory: jest.fn(),
}));

const subjectModel = require('../../src/models/subject.model');
const topicModel = require('../../src/models/topic.model');
const recommendationModel = require('../../src/models/recommendation.model');
const {
  getRecommendations,
  generatePlan,
} = require('../../src/services/recommendation.service');

function makeHistoryRow(
  topicId: number,
  isCorrect: 0 | 1,
  difficulty: 'EASY' | 'MEDIUM' | 'HARD',
  daysAgo = 1
) {
  return {
    topic_id: topicId,
    is_correct: isCorrect,
    difficulty,
    submitted_at: new Date(Date.now() - daysAgo * 86_400_000),
  };
}

describe('recommendation.service (White-box Unit Tests)', () => {
  beforeEach(() => {
    subjectModel.findByCode.mockResolvedValue({ code: 'TOAN', name: 'Toán học' });
  });

  describe('getRecommendations - Kiểm thử đầu vào & nhánh EXPLORE', () => {
    it('ném ApiError 400 khi mã môn rỗng hoặc không tồn tại', async () => {
      await expect(getRecommendations(1, '')).rejects.toMatchObject({ statusCode: 400 });

      subjectModel.findByCode.mockResolvedValueOnce(null);
      await expect(getRecommendations(1, 'XYZ')).rejects.toMatchObject({ statusCode: 400 });
    });

    it('gán EXPLORE và priorityScore = 45 cho chủ đề chưa làm câu nào', async () => {
      topicModel.findAll.mockResolvedValue([
        { id: 10, subject_code: 'TOAN', name: 'Hình học không gian' },
      ]);
      recommendationModel.getAnswerHistory.mockResolvedValue([]);

      const recs = await getRecommendations(1, 'TOAN');
      expect(recs).toHaveLength(1);
      expect(recs[0]).toMatchObject({
        topicId: 10,
        priorityScore: 45,
        recommendationType: 'EXPLORE',
        accuracy: null,
        totalAnswered: 0,
        suggestedQuestions: 10,
        suggestedDifficulty: 'EASY',
      });
      expect(recs[0].reasons[0]).toContain('chưa làm câu hỏi nào');
    });
  });

  describe('getRecommendations - Làm mịn Bayes (Cold-start n < 5) & Phân loại', () => {
    it('gắn cảnh báo thiếu dữ liệu khi n < 5 (n = 1..4) và không đẩy mức làm mịn về 0% hay 100%', async () => {
      topicModel.findAll.mockResolvedValue([
        { id: 1, subject_code: 'TOAN', name: 'Chủ đề 1 (2/2 đúng)' },
        { id: 2, subject_code: 'TOAN', name: 'Chủ đề 2 (0/2 đúng)' },
      ]);
      recommendationModel.getAnswerHistory.mockResolvedValue([
        makeHistoryRow(1, 1, 'EASY', 1),
        makeHistoryRow(1, 1, 'EASY', 1),
        makeHistoryRow(2, 0, 'EASY', 1),
        makeHistoryRow(2, 0, 'EASY', 1),
      ]);

      const recs = await getRecommendations(1, 'TOAN');
      for (const r of recs) {
        expect(r.reasons).toContain('Mới làm ít câu, kết quả có thể chưa phản ánh đúng năng lực.');
      }

      const topic1 = recs.find((r: any) => r.topicId === 1);
      const topic2 = recs.find((r: any) => r.topicId === 2);
      // Với n = 2 đúng hết: smoothed = (2 + 2.5) / 7 = 64.29% -> PRACTICE (không phải CHALLENGE 100%)
      expect(topic1.recommendationType).toBe('PRACTICE');
      // Với n = 2 sai hết: smoothed = 2.5 / 7 = 35.71% -> REVIEW_THEORY
      expect(topic2.recommendationType).toBe('REVIEW_THEORY');
      expect(topic2.priorityScore).toBeGreaterThan(topic1.priorityScore);
    });

    it('phát hiện đủ các tín hiệu: bỏ quên >= 14 ngày, tụt phong độ <= -10%, tiến bộ >= +10%, yếu câu khó < 40%', async () => {
      topicModel.findAll.mockResolvedValue([
        { id: 1, subject_code: 'TOAN', name: 'Tụt phong độ & yếu câu khó & lâu chưa ôn' },
        { id: 2, subject_code: 'TOAN', name: 'Đang tiến bộ mạnh' },
      ]);

      // Topic 1: 10 câu đầu đúng, 10 câu sau sai hết (gồm 4 câu HARD sai) -> delta = -50%, hardAcc = 0%, lastAt = 20 ngày trước
      const topic1Rows = [
        ...Array.from({ length: 10 }, () => makeHistoryRow(1, 1, 'EASY', 25)),
        ...Array.from({ length: 6 }, () => makeHistoryRow(1, 0, 'MEDIUM', 20)),
        ...Array.from({ length: 4 }, () => makeHistoryRow(1, 0, 'HARD', 20)),
      ];

      // Topic 2: 5 câu đầu sai, 15 câu sau đúng hết -> raw = 75%, recent10 = 100%, delta = +25%, smoothed = 70% -> CHALLENGE
      const topic2Rows = [
        ...Array.from({ length: 5 }, () => makeHistoryRow(2, 0, 'EASY', 5)),
        ...Array.from({ length: 15 }, () => makeHistoryRow(2, 1, 'EASY', 1)),
      ];

      recommendationModel.getAnswerHistory.mockResolvedValue([...topic1Rows, ...topic2Rows]);

      const recs = await getRecommendations(1, 'TOAN');
      expect(recs[0].topicId).toBe(1);

      const t1 = recs.find((r: any) => r.topicId === 1);
      expect(t1.reasons.some((x: string) => x.includes('20 ngày chưa ôn'))).toBe(true);
      expect(t1.reasons).toContain('Kết quả các câu gần đây đang giảm so với trung bình.');
      expect(t1.reasons).toContain('Chỉ đúng 0% các câu khó.');

      const t2 = recs.find((r: any) => r.topicId === 2);
      expect(t2.recommendationType).toBe('CHALLENGE');
      expect(t2.reasons).toContain('Kết quả gần đây đang tiến bộ, hãy tiếp tục.');
    });

    it('sắp xếp theo topicId tăng dần khi priorityScore bằng nhau (tie-breaking)', async () => {
      topicModel.findAll.mockResolvedValue([
        { id: 9, subject_code: 'TOAN', name: 'Chủ đề B' },
        { id: 3, subject_code: 'TOAN', name: 'Chủ đề A' },
      ]);
      recommendationModel.getAnswerHistory.mockResolvedValue([]);

      const recs = await getRecommendations(1, 'TOAN');
      expect(recs.map((r: any) => r.topicId)).toEqual([3, 9]);
    });
  });

  describe('generatePlan - Lộ trình ôn tập 7 ngày', () => {
    it('ném ApiError 400 khi môn học chưa có chủ đề nào', async () => {
      topicModel.findAll.mockResolvedValue([]);
      recommendationModel.getAnswerHistory.mockResolvedValue([]);

      await expect(generatePlan(1, 'TOAN')).rejects.toMatchObject({ statusCode: 400 });
    });

    it('sinh đủ 7 ngày hợp lệ, ngày 7 là Tổng hợp và xoay vòng Top-3 chủ đề', async () => {
      topicModel.findAll.mockResolvedValue([
        { id: 1, subject_code: 'TOAN', name: 'Hàm số' },
        { id: 2, subject_code: 'TOAN', name: 'Tích phân' },
        { id: 3, subject_code: 'TOAN', name: 'Oxyz' },
      ]);
      recommendationModel.getAnswerHistory.mockResolvedValue([
        ...Array.from({ length: 6 }, () => makeHistoryRow(1, 0, 'EASY', 2)), // yếu nhất -> Top 1
        ...Array.from({ length: 6 }, () => makeHistoryRow(2, 1, 'EASY', 1)), // mạnh nhất -> Top 3
      ]);

      const plan = await generatePlan(1, 'toan');
      expect(plan.subjectCode).toBe('TOAN');
      expect(plan.totalDays).toBe(7);
      expect(plan.days).toHaveLength(7);
      expect(plan.days[0].topicId).toBe(1);
      expect(plan.days[6]).toMatchObject({
        day: 7,
        topicId: null,
        topicName: 'Tổng hợp',
        questionCount: 0,
        difficulty: null,
      });
    });
  });
});
