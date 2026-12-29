export {};

jest.mock('../../src/models/subject.model', () => ({
  findByCode: jest.fn(),
}));
jest.mock('../../src/models/topic.model', () => ({
  findAllWithQuestions: jest.fn(),
}));
jest.mock('../../src/models/recommendation.model', () => ({
  getAnswerHistory: jest.fn(),
}));
jest.mock('../../src/models/studyPlan.model', () => ({
  create: jest.fn(),
  findById: jest.fn(),
  findLatest: jest.fn(),
  updateDoneDays: jest.fn(),
}));
jest.mock('../../src/models/setting.model', () => ({ findAllSettings: jest.fn(), upsertBatch: jest.fn() }));
// LLM được kiểm thử riêng ở llmPlanner.test.ts; ở đây giả lập để không gọi API thật
jest.mock('../../src/ai/llmPlanner', () => ({
  isEnabled: jest.fn(() => false),
  planWithLlm: jest.fn(),
  logPlanCall: jest.fn(),
}));

const subjectModel = require('../../src/models/subject.model');
const topicModel = require('../../src/models/topic.model');
const recommendationModel = require('../../src/models/recommendation.model');
const llmPlanner = require('../../src/ai/llmPlanner');
const studyPlanModel = require('../../src/models/studyPlan.model');
const settingModel = require('../../src/models/setting.model');
const settingService = require('../../src/services/setting.service');
const { vnStartOfDay } = require('../../src/utils/vnTime');
const {
  getRecommendations,
  generatePlan,
  getLatestPlan,
  updatePlanProgress,
  resolvePlanDays,
  resolvePhase,
  buildRuleBasedDays,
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
    llmPlanner.isEnabled.mockReturnValue(false);
    studyPlanModel.create.mockResolvedValue(42);
    settingService.invalidateCache();
    settingModel.findAllSettings.mockResolvedValue({});
  });

  describe('Ngưỡng quản trị viên đặt ở trang Cài đặt', () => {
    const run = async (settings: object, rows: object[]) => {
      settingService.invalidateCache();
      settingModel.findAllSettings.mockResolvedValue(settings);
      topicModel.findAllWithQuestions.mockResolvedValue([{ id: 1, name: 'Hàm số', availableQuestions: 50 }]);
      recommendationModel.getAnswerHistory.mockResolvedValue(rows);
      return (await getRecommendations(1, 'TOAN'))[0];
    };

    it('nâng ngưỡng thành thạo thì chủ đề đang khá chuyển từ thử thách về luyện tập', async () => {
      const rows = [1, 0, 1, 0, 1, 1, 1, 1].map((ok) => makeHistoryRow(1, ok as 0 | 1, 'MEDIUM', 0));
      const normal = await run({}, rows);
      expect(normal.recommendationType).toBe('CHALLENGE');

      const strict = await run({ masteryThresholdPct: 95 }, rows);
      expect(strict.mastery).toBe(normal.mastery);
      expect(strict.recommendationType).toBe('PRACTICE');
      expect(strict.reasons[0]).toContain('để đạt 95%');
    });

    it('nâng số câu tối thiểu thì chủ đề mới làm 6 câu bị coi là chưa đủ dữ liệu', async () => {
      const rows = Array.from({ length: 6 }, () => makeHistoryRow(1, 1, 'MEDIUM', 0));
      expect((await run({}, rows)).recommendationType).toBe('CHALLENGE');

      const strict = await run({ weakTopicMinAnswered: 10 }, rows);
      expect(strict.recommendationType).toBe('PRACTICE');
      expect(strict.reasons.join(' ')).toContain('cần ít nhất 10 câu');
    });
  });

  describe('getRecommendations - Kiểm thử đầu vào & nhánh EXPLORE', () => {
    it('ném ApiError 400 khi mã môn rỗng hoặc không tồn tại', async () => {
      await expect(getRecommendations(1, '')).rejects.toMatchObject({ statusCode: 400 });

      subjectModel.findByCode.mockResolvedValueOnce(null);
      await expect(getRecommendations(1, 'XYZ')).rejects.toMatchObject({ statusCode: 400 });
    });

    it('gán EXPLORE và priorityScore = 45 cho chủ đề chưa làm câu nào', async () => {
      topicModel.findAllWithQuestions.mockResolvedValue([
        { id: 10, subject_code: 'TOAN', name: 'Hình học không gian', availableQuestions: 50 },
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
      topicModel.findAllWithQuestions.mockResolvedValue([
        { id: 1, subject_code: 'TOAN', name: 'Chủ đề 1 (2/2 đúng)', availableQuestions: 50 },
        { id: 2, subject_code: 'TOAN', name: 'Chủ đề 2 (0/2 đúng)', availableQuestions: 50 },
      ]);
      recommendationModel.getAnswerHistory.mockResolvedValue([
        makeHistoryRow(1, 1, 'EASY', 1),
        makeHistoryRow(1, 1, 'EASY', 1),
        makeHistoryRow(2, 0, 'EASY', 1),
        makeHistoryRow(2, 0, 'EASY', 1),
      ]);

      const recs = await getRecommendations(1, 'TOAN');
      for (const r of recs) {
        expect(r.reasons).toContain('Mới làm 2 câu, chưa đủ dữ liệu để đánh giá chính xác (cần ít nhất 5 câu).');
      }

      const topic1 = recs.find((r: any) => r.topicId === 1);
      const topic2 = recs.find((r: any) => r.topicId === 2);
      // Với n = 2 đúng hết: smoothed = (2 + 2.5) / 7 = 64.29% -> PRACTICE (không phải CHALLENGE 100%)
      expect(topic1.recommendationType).toBe('PRACTICE');
      // Với n = 2 sai hết: smoothed = 2.5 / 7 = 35.71% -> REVIEW_THEORY
      expect(topic2.recommendationType).toBe('REVIEW_THEORY');
      expect(topic2.priorityScore).toBeGreaterThan(topic1.priorityScore);
    });

    it.each([1, 2, 3, 4])(
      'làm %i câu (đúng hết hoặc sai hết): luôn có lời nhắc chưa đủ dữ liệu, mức nắm không bị đẩy về 0%% hay 100%%',
      async (n: number) => {
        topicModel.findAllWithQuestions.mockResolvedValue([
          { id: 1, subject_code: 'TOAN', name: 'Đúng hết', availableQuestions: 50 },
          { id: 2, subject_code: 'TOAN', name: 'Sai hết', availableQuestions: 50 },
        ]);
        recommendationModel.getAnswerHistory.mockResolvedValue([
          ...Array.from({ length: n }, () => makeHistoryRow(1, 1, 'EASY', 1)),
          ...Array.from({ length: n }, () => makeHistoryRow(2, 0, 'EASY', 1)),
        ]);

        const recs = await getRecommendations(1, 'TOAN');
        expect(recs).toHaveLength(2);
        for (const r of recs) {
          expect(r.totalAnswered).toBe(n);
          expect(r.reasons).toContain(`Mới làm ${n} câu, chưa đủ dữ liệu để đánh giá chính xác (cần ít nhất 5 câu).`);
          expect(r.mastery).toBeGreaterThan(0);
          expect(r.mastery).toBeLessThan(100);
          expect(r.recommendationType).not.toBe('CHALLENGE');
        }
      }
    );

    it.each(['MCQ', 'TRUE_FALSE', 'SHORT_ANSWER'])(
      'dạng câu %s: làm đúng hết hoặc sai hết 1–4 câu ở mọi độ khó, mức nắm vẫn không thành 0%% hay 100%%',
      async (type: string) => {
        topicModel.findAllWithQuestions.mockResolvedValue([{ id: 1, subject_code: 'TOAN', name: 'Hàm số', availableQuestions: 50 }]);
        for (const difficulty of ['EASY', 'MEDIUM', 'HARD'] as const) {
          for (const ok of [0, 1] as const) {
            for (let n = 1; n <= 4; n += 1) {
              recommendationModel.getAnswerHistory.mockResolvedValue(
                Array.from({ length: n }, (_, i) => ({ ...makeHistoryRow(1, ok, difficulty, 0), question_id: i + 1, type }))
              );
              const [r] = await getRecommendations(1, 'TOAN');
              expect(r.mastery).toBeGreaterThan(0);
              expect(r.mastery).toBeLessThanOrEqual(90);
            }
          }
        }
      }
    );

    it('làm đủ 5 câu thì không còn lời nhắc chưa đủ dữ liệu', async () => {
      topicModel.findAllWithQuestions.mockResolvedValue([{ id: 1, subject_code: 'TOAN', name: 'Đủ dữ liệu', availableQuestions: 50 }]);
      recommendationModel.getAnswerHistory.mockResolvedValue(
        Array.from({ length: 5 }, () => makeHistoryRow(1, 1, 'EASY', 1))
      );
      const [r] = await getRecommendations(1, 'TOAN');
      expect(r.reasons.some((x: string) => x.includes('chưa đủ dữ liệu'))).toBe(false);
    });

    it('phát hiện đủ các tín hiệu: bỏ quên >= 14 ngày, tụt phong độ <= -10%, tiến bộ >= +10%, yếu câu khó < 40%', async () => {
      topicModel.findAllWithQuestions.mockResolvedValue([
        { id: 1, subject_code: 'TOAN', name: 'Tụt phong độ & yếu câu khó & lâu chưa ôn', availableQuestions: 50 },
        { id: 2, subject_code: 'TOAN', name: 'Đang tiến bộ mạnh', availableQuestions: 50 },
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
      topicModel.findAllWithQuestions.mockResolvedValue([
        { id: 9, subject_code: 'TOAN', name: 'Chủ đề B', availableQuestions: 50 },
        { id: 3, subject_code: 'TOAN', name: 'Chủ đề A', availableQuestions: 50 },
      ]);
      recommendationModel.getAnswerHistory.mockResolvedValue([]);

      const recs = await getRecommendations(1, 'TOAN');
      expect(recs.map((r: any) => r.topicId)).toEqual([3, 9]);
    });
  });

  describe('generatePlan - Lộ trình ôn tập 7 ngày', () => {
    it('ném ApiError 400 khi môn học chưa có chủ đề nào', async () => {
      topicModel.findAllWithQuestions.mockResolvedValue([]);
      recommendationModel.getAnswerHistory.mockResolvedValue([]);

      await expect(generatePlan(1, 'TOAN')).rejects.toMatchObject({ statusCode: 400 });
    });

    it('sinh đủ 7 ngày hợp lệ, ngày 7 là Tổng hợp và xoay vòng Top-3 chủ đề', async () => {
      topicModel.findAllWithQuestions.mockResolvedValue([
        { id: 1, subject_code: 'TOAN', name: 'Hàm số', availableQuestions: 50 },
        { id: 2, subject_code: 'TOAN', name: 'Tích phân', availableQuestions: 50 },
        { id: 3, subject_code: 'TOAN', name: 'Oxyz', availableQuestions: 50 },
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
  describe('getRecommendations - Mức nắm chủ đề theo BKT', () => {
    it('trả mastery (BKT) cạnh accuracy; chưa đủ 5 câu thì không giao Thử thách dù làm đúng hết', async () => {
      topicModel.findAllWithQuestions.mockResolvedValue([{ id: 1, subject_code: 'TOAN', name: 'Hàm số', availableQuestions: 50 }]);
      recommendationModel.getAnswerHistory.mockResolvedValue([
        { ...makeHistoryRow(1, 1, 'HARD', 1), question_id: 1, type: 'SHORT_ANSWER' },
        { ...makeHistoryRow(1, 1, 'HARD', 1), question_id: 2, type: 'SHORT_ANSWER' },
        { ...makeHistoryRow(1, 1, 'HARD', 1), question_id: 3, type: 'SHORT_ANSWER' },
      ]);

      const [r] = await getRecommendations(1, 'TOAN');
      expect(r.accuracy).toBe(100);
      expect(r.mastery).toBeGreaterThanOrEqual(70);
      expect(r.recommendationType).toBe('PRACTICE');
      expect(r.reasons[0]).toContain('đúng 3/3 câu');
    });

    it('sai nhiều nhưng đúng vài câu cuối thì không bị coi là đã nắm vững', async () => {
      topicModel.findAllWithQuestions.mockResolvedValue([{ id: 1, subject_code: 'TOAN', name: 'Hàm số', availableQuestions: 50 }]);
      const results = [0, 0, 0, 0, 0, 0, 0, 1, 1, 1] as const; // đúng 3/10, cả 3 câu đúng nằm ở cuối
      recommendationModel.getAnswerHistory.mockResolvedValue(
        results.map((ok, i) => ({ ...makeHistoryRow(1, ok, 'MEDIUM', 1), question_id: i + 1, type: 'SHORT_ANSWER' }))
      );

      const [r] = await getRecommendations(1, 'TOAN');
      expect(r.accuracy).toBe(30);
      expect(r.mastery).toBeLessThan(70); // chỉ dùng BKT thì lên trên 90%
      expect(r.recommendationType).not.toBe('CHALLENGE');
    });

    describe('chỉ giao Thử thách khi tỉ lệ đúng đạt ngưỡng và không yếu câu khó', () => {
      const run = async (rows: object[]) => {
        topicModel.findAllWithQuestions.mockResolvedValue([{ id: 1, name: 'Xác suất', availableQuestions: 50 }]);
        recommendationModel.getAnswerHistory.mockResolvedValue(rows);
        return (await getRecommendations(1, 'TOAN'))[0];
      };
      const rows = (results: (0 | 1)[], difficulty: 'MEDIUM' | 'HARD') => results.map((r) => makeHistoryRow(1, r, difficulty));

      it('đúng 4/8 câu, BKT kéo mức nắm qua 70% thì vẫn chỉ luyện củng cố', async () => {
        const r = await run(rows([0, 0, 0, 0, 1, 1, 1, 1], 'MEDIUM'));
        expect(r.accuracy).toBe(50);
        expect(r.mastery).toBeGreaterThanOrEqual(70);
        expect(r.recommendationType).toBe('PRACTICE');
        expect(r.suggestedDifficulty).toBe('MEDIUM');
        expect(r.reasons[0]).toContain('nhưng tỉ lệ đúng chưa đạt 70%');
      });

      it('tỉ lệ đúng cao nhưng câu khó đúng dưới 40% thì luyện củng cố', async () => {
        const r = await run([...rows([0, 0, 1], 'HARD'), ...rows([1, 1, 1, 1, 1, 1, 1, 1, 1], 'MEDIUM')]);
        expect(r.accuracy).toBeGreaterThanOrEqual(70);
        expect(r.recommendationType).toBe('PRACTICE');
        expect(r.reasons[0]).toContain('câu khó còn yếu');
        expect(r.reasons).toContain('Chỉ đúng 33% các câu khó.');
      });

      it('tỉ lệ đúng đạt ngưỡng và câu khó ổn thì vẫn giao Thử thách', async () => {
        const r = await run([...rows([0, 1, 1], 'HARD'), ...rows([1, 1, 1, 1, 1, 1, 1], 'MEDIUM')]);
        expect(r.recommendationType).toBe('CHALLENGE');
        expect(r.reasons[0]).toContain('nên thử câu khó');
      });
    });

    it('đánh dấu câu làm lại trong lý do khuyến nghị', async () => {
      topicModel.findAllWithQuestions.mockResolvedValue([{ id: 1, subject_code: 'TOAN', name: 'Hàm số', availableQuestions: 50 }]);
      recommendationModel.getAnswerHistory.mockResolvedValue(
        Array.from({ length: 6 }, () => ({ ...makeHistoryRow(1, 1, 'EASY', 1), question_id: 42, type: 'MCQ' }))
      );

      const [r] = await getRecommendations(1, 'TOAN');
      expect(r.reasons.some((x: string) => x.includes('5 lần làm lại câu cũ'))).toBe(true);
    });

    it('làm đúng nhiều câu khác nhau xếp ưu tiên thấp hơn chỉ làm lại đúng một câu', async () => {
      topicModel.findAllWithQuestions.mockResolvedValue([
        { id: 1, subject_code: 'TOAN', name: 'Làm lại 1 câu', availableQuestions: 50 },
        { id: 2, subject_code: 'TOAN', name: 'Nhiều câu khác nhau', availableQuestions: 50 },
      ]);
      recommendationModel.getAnswerHistory.mockResolvedValue([
        ...Array.from({ length: 6 }, () => ({ ...makeHistoryRow(1, 1, 'MEDIUM', 1), question_id: 99, type: 'MCQ' })),
        ...Array.from({ length: 6 }, (_, i) => ({ ...makeHistoryRow(2, 1, 'MEDIUM', 1), question_id: 200 + i, type: 'MCQ' })),
      ]);

      const recs = await getRecommendations(1, 'TOAN');
      const t1 = recs.find((r: any) => r.topicId === 1);
      const t2 = recs.find((r: any) => r.topicId === 2);
      expect(t2.mastery).toBeGreaterThan(t1.mastery);
      expect(t1.priorityScore).toBeGreaterThan(t2.priorityScore);
    });
  });

  describe('generatePlan - Lộ trình theo yêu cầu & AI', () => {
    const topics = [
      { id: 1, subject_code: 'TOAN', name: 'Hàm số', availableQuestions: 50 },
      { id: 2, subject_code: 'TOAN', name: 'Tích phân', availableQuestions: 50 },
    ];

    it('resolvePlanDays: mặc định 7, giới hạn 3–30, không vượt số ngày còn lại đến kỳ thi', () => {
      const today = new Date(2026, 11, 1);
      expect(resolvePlanDays({}, today)).toBe(7);
      expect(resolvePlanDays({ days: 1 }, today)).toBe(3);
      expect(resolvePlanDays({ days: 99 }, today)).toBe(30);
      expect(resolvePlanDays({ days: 14, examDate: '2026-12-06' }, today)).toBe(5);
      expect(resolvePlanDays({ days: 7, examDate: '2027-06-20' }, today)).toBe(7);
    });

    it('lộ trình rule-based 14 ngày: ngày 7 và ngày 14 là đề tổng hợp, tuần 2 đổi chủ đề trọng tâm', () => {
      const recs = [
        { topicId: 1, topicName: 'A', suggestedQuestions: 20, availableQuestions: 50, suggestedDifficulty: 'EASY' },
        { topicId: 2, topicName: 'B', suggestedQuestions: 15, availableQuestions: 50, suggestedDifficulty: 'MEDIUM' },
      ];
      const days = buildRuleBasedDays(recs, 14);
      expect(days).toHaveLength(14);
      expect(days[6].topicId).toBeNull();
      expect(days[13].topicId).toBeNull();
      expect(days[0].topicId).toBe(1);
      expect(days[7].topicId).toBe(2);
    });

    it('lộ trình rule-based (3-9 chủ đề, 3-30 ngày) luôn đủ số ngày và không xếp 1 chủ đề quá 2 ngày liên tiếp', () => {
      const { findSameTopicStreak } = jest.requireActual('../../src/ai/llmPlanner');
      for (let topics = 3; topics <= 9; topics += 1) {
        const recs = Array.from({ length: topics }, (_, i) => ({
          topicId: i + 1, topicName: `T${i + 1}`, suggestedQuestions: 20, availableQuestions: 50, suggestedDifficulty: 'EASY',
        }));
        for (let totalDays = 3; totalDays <= 30; totalDays += 1) {
          const days = buildRuleBasedDays(recs, totalDays);
          expect(days).toHaveLength(totalDays);
          expect(days.map((d: any) => d.day)).toEqual(Array.from({ length: totalDays }, (_, i) => i + 1));
          expect(findSameTopicStreak(days)).toBeNull();
        }
      }
    });

    it('khuyến nghị và lộ trình rule-based không giao nhiều hơn số câu khác nhau chủ đề đang có', async () => {
      topicModel.findAllWithQuestions.mockResolvedValue([{ id: 7, subject_code: 'TOAN', name: 'Lượng giác', availableQuestions: 2 }]);
      recommendationModel.getAnswerHistory.mockResolvedValue(Array.from({ length: 6 }, () => makeHistoryRow(7, 0, 'EASY')));
      const recs = await getRecommendations(1, 'TOAN');
      expect(recs[0]).toMatchObject({ recommendationType: 'REVIEW_THEORY', suggestedQuestions: 2, availableQuestions: 2 });

      const practiceDays = buildRuleBasedDays(recs, 7).filter((d: any) => d.topicId !== null);
      for (const d of practiceDays) {
        expect(d.questionCount).toBe(2);
        for (const [n] of d.activity.matchAll(/\d+(?= câu)/g)) expect(Number(n)).toBe(2);
      }
    });

    it('lộ trình rule-based giao số câu theo thời gian làm một câu của môn (đề thi thật)', () => {
      const recs = [{ topicId: 1, topicName: 'A', suggestedQuestions: 10, availableQuestions: 50, suggestedDifficulty: 'EASY' }];
      // 45 phút: Toán (90 phút/22 câu) 11 câu, Vật lý (50 phút/28 câu) 25 câu, Tiếng Anh (50 phút/40 câu) 36 câu
      for (const [subject, expected] of [['TOAN', 11], ['LY', 25], ['ANH', 36]] as const) {
        const topicDays = buildRuleBasedDays(recs, 7, 45, subject).filter((d: any) => d.topicId !== null);
        expect(topicDays.length).toBe(6);
        for (const d of topicDays) {
          expect(d.questionCount).toBe(expected);
          expect(d.reviewMinutes).toBeUndefined();
          for (const [n] of d.activity.matchAll(/\d+(?= câu)/g)) expect(Number(n)).toBe(expected);
        }
      }
    });

    it('lộ trình rule-based: chủ đề ít câu thì phần thời gian còn dư giao xem lại câu sai', () => {
      const recs = [{ topicId: 1, topicName: 'A', suggestedQuestions: 10, availableQuestions: 3, suggestedDifficulty: 'EASY' }];
      const d = buildRuleBasedDays(recs, 7, 45, 'HOA')[0]; // 3 câu Hóa ~ 5 phút -> dư 40 phút
      expect(d).toMatchObject({ questionCount: 3, reviewMinutes: 40 });
      expect(d.activity).toMatch(/\+ 40 phút xem lại câu sai và ôn lý thuyết$/);
    });

    it('lộ trình rule-based không nhập thời gian: tối đa bằng số câu một đề thi thật', () => {
      const recs = [{ topicId: 1, topicName: 'A', suggestedQuestions: 30, availableQuestions: 50, suggestedDifficulty: 'EASY' }];
      for (const d of buildRuleBasedDays(recs, 7, undefined, 'TOAN')) expect(d.questionCount).toBeLessThanOrEqual(22);
    });

    it('dùng lộ trình AI khi LLM được cấu hình và trả kết quả hợp lệ', async () => {
      topicModel.findAllWithQuestions.mockResolvedValue(topics);
      recommendationModel.getAnswerHistory.mockResolvedValue([]);
      llmPlanner.isEnabled.mockReturnValue(true);
      const aiDays = [{ day: 1, topicId: 1, topicName: 'Hàm số', activity: 'Luyện', questionCount: 10, difficulty: 'EASY', reason: 'Ưu tiên cao' }];
      llmPlanner.planWithLlm.mockResolvedValue({ ok: true, cached: false, plan: { summary: 'Tóm tắt', tips: ['Mẹo'], days: aiDays } });

      const plan = await generatePlan(1, 'TOAN', { days: 3, note: 'bận thứ 4' });
      expect(plan).toMatchObject({ source: 'AI', summary: 'Tóm tắt', tips: ['Mẹo'], notice: null, totalDays: 3 });
      const req = llmPlanner.planWithLlm.mock.calls[0][0];
      expect(req).toMatchObject({ userId: 1, subjectCode: 'TOAN', totalDays: 3 });
      expect(req.options.note).toBe('bận thứ 4');
    });

    it('LLM thất bại thì dùng lộ trình rule-based kèm thông báo', async () => {
      topicModel.findAllWithQuestions.mockResolvedValue(topics);
      recommendationModel.getAnswerHistory.mockResolvedValue([]);
      llmPlanner.isEnabled.mockReturnValue(true);
      llmPlanner.planWithLlm.mockResolvedValue({ ok: false, reason: 'timeout' });

      const plan = await generatePlan(1, 'TOAN', { days: 5 });
      expect(plan.source).toBe('RULE_BASED');
      expect(plan.notice).toContain('lộ trình mẫu');
      expect(plan.days).toHaveLength(5);
    });

    it('không cấu hình LLM thì không gọi LLM, báo học sinh đang dùng lộ trình mẫu', async () => {
      topicModel.findAllWithQuestions.mockResolvedValue(topics);
      recommendationModel.getAnswerHistory.mockResolvedValue([]);

      const plan = await generatePlan(1, 'TOAN');
      expect(llmPlanner.planWithLlm).not.toHaveBeenCalled();
      expect(plan).toMatchObject({ source: 'RULE_BASED', totalDays: 7 });
      expect(plan.notice).toContain('chưa bật AI');
      // vẫn ghi nhật ký lý do dùng lộ trình mẫu
      expect(llmPlanner.logPlanCall).toHaveBeenCalledWith({ outcome: 'FALLBACK', subjectCode: 'TOAN', totalDays: 7, reason: 'Chưa cấu hình OPENAI_API_KEY' });
    });
  });

  describe('Lưu lộ trình vào CSDL (study_plans)', () => {
    const topics = [
      { id: 1, subject_code: 'TOAN', name: 'Hàm số', availableQuestions: 50 },
      { id: 2, subject_code: 'TOAN', name: 'Tích phân', availableQuestions: 50 },
    ];
    const savedRow = (patch: any = {}) => ({
      id: 42,
      user_id: 1,
      subject_code: 'TOAN',
      source: 'AI',
      total_days: 5,
      options: JSON.stringify({ days: 5, minutesPerDay: 60, examDate: null, targetScore: 8, note: 'bận thứ 4' }),
      summary: 'Tóm tắt',
      tips: JSON.stringify(['Mẹo']),
      notice: null,
      days: JSON.stringify([{ day: 1, topicId: 1, topicName: 'Hàm số', activity: 'Luyện', questionCount: 10, difficulty: 'EASY', reason: null }]),
      done_days: JSON.stringify([1]),
      created_at: new Date('2026-12-01T03:00:00Z'),
      updated_at: new Date('2026-12-01T03:00:00Z'),
      ...patch,
    });

    beforeEach(() => {
      studyPlanModel.create.mockClear();
      studyPlanModel.updateDoneDays.mockReset();
    });

    it('tạo lộ trình xong thì lưu vào CSDL kèm ràng buộc đã chọn, trả về id và tiến độ rỗng', async () => {
      topicModel.findAllWithQuestions.mockResolvedValue(topics);
      recommendationModel.getAnswerHistory.mockResolvedValue([]);

      const plan = await generatePlan(1, 'TOAN', { days: 5, minutesPerDay: 60, note: 'bận thứ 4', refresh: true });
      expect(studyPlanModel.create).toHaveBeenCalledTimes(1);
      const saved = studyPlanModel.create.mock.calls[0][0];
      expect(saved).toMatchObject({ userId: 1, subjectCode: 'TOAN', source: 'RULE_BASED', totalDays: 5, summary: null, tips: [] });
      expect(saved.days).toHaveLength(5);
      // không lưu cờ refresh, chỉ lưu ràng buộc của học sinh
      expect(saved.options).toEqual({ days: 5, minutesPerDay: 60, examDate: null, targetScore: null, note: 'bận thứ 4' });
      expect(plan).toMatchObject({ id: 42, doneDays: [], options: saved.options });
      expect(typeof plan.createdAt).toBe('string');
    });

    it('lưu lỗi thì báo lỗi, không trả lộ trình chưa được lưu', async () => {
      topicModel.findAllWithQuestions.mockResolvedValue(topics);
      recommendationModel.getAnswerHistory.mockResolvedValue([]);
      studyPlanModel.create.mockRejectedValueOnce(new Error('db down'));
      await expect(generatePlan(1, 'TOAN')).rejects.toThrow('db down');
    });

    it('getLatestPlan: đọc lại lộ trình mới nhất, chuyển cột JSON (chuỗi hoặc object) thành dữ liệu', async () => {
      studyPlanModel.findLatest.mockResolvedValue(savedRow());
      const plan = await getLatestPlan(1, 'toan');
      expect(studyPlanModel.findLatest).toHaveBeenCalledWith(1, 'TOAN');
      expect(plan).toMatchObject({
        id: 42,
        source: 'AI',
        totalDays: 5,
        doneDays: [1],
        tips: ['Mẹo'],
        createdAt: '2026-12-01T03:00:00.000Z',
        options: { days: 5, minutesPerDay: 60, targetScore: 8, note: 'bận thứ 4', examDate: null },
      });
      expect(plan.days[0]).toMatchObject({ topicId: 1, topicName: 'Hàm số' });

      // mysql2 có thể trả cột JSON sẵn dạng object
      studyPlanModel.findLatest.mockResolvedValue(savedRow({ tips: ['A'], done_days: [2, 3], days: [], options: {} }));
      const plan2 = await getLatestPlan(1, 'TOAN');
      expect(plan2).toMatchObject({ tips: ['A'], doneDays: [2, 3], days: [], options: { days: 5, minutesPerDay: null } });
    });

    it('getLatestPlan: chưa tạo lộ trình nào thì trả null; môn không tồn tại thì báo 400', async () => {
      studyPlanModel.findLatest.mockResolvedValue(null);
      await expect(getLatestPlan(1, 'TOAN')).resolves.toBeNull();

      subjectModel.findByCode.mockResolvedValueOnce(null);
      await expect(getLatestPlan(1, 'XYZ')).rejects.toMatchObject({ statusCode: 400 });
    });

    it('updatePlanProgress: lưu các ngày đã hoàn thành, bỏ trùng và sắp xếp', async () => {
      studyPlanModel.findById.mockResolvedValue(savedRow());
      studyPlanModel.updateDoneDays.mockResolvedValue(true);
      const plan = await updatePlanProgress(1, 42, [3, 1, 3]);
      expect(studyPlanModel.updateDoneDays).toHaveBeenCalledWith(42, 1, [1, 3]);
      expect(plan.doneDays).toEqual([1, 3]);
    });

    it('updatePlanProgress: không sửa được lộ trình của người khác hoặc không tồn tại (404)', async () => {
      studyPlanModel.findById.mockResolvedValue(savedRow({ user_id: 99 }));
      await expect(updatePlanProgress(1, 42, [1])).rejects.toMatchObject({ statusCode: 404 });
      studyPlanModel.findById.mockResolvedValue(null);
      await expect(updatePlanProgress(1, 42, [1])).rejects.toMatchObject({ statusCode: 404 });
      expect(studyPlanModel.updateDoneDays).not.toHaveBeenCalled();
    });

    it('updatePlanProgress: ngày vượt quá số ngày của lộ trình thì báo 400', async () => {
      studyPlanModel.findById.mockResolvedValue(savedRow());
      await expect(updatePlanProgress(1, 42, [6])).rejects.toMatchObject({ statusCode: 400 });
      await expect(updatePlanProgress(1, 42, [0])).rejects.toMatchObject({ statusCode: 400 });
      expect(studyPlanModel.updateDoneDays).not.toHaveBeenCalled();
    });
  });

  describe('Chặng lộ trình khi ngày thi xa hơn số ngày lộ trình', () => {
    const today = new Date(2026, 11, 7); // 07/12/2026
    const ymd = (d: Date) => d.toLocaleDateString('en-CA');
    // "Hôm nay" tính theo giờ Việt Nam giống service, để test đúng cả khi máy chạy ở múi giờ khác
    const addDays = (n: number) => { const d = vnStartOfDay(new Date()); d.setDate(d.getDate() + n); return ymd(d); };
    const phaseOf = (patch: any = {}) => ({
      number: 1, estimatedTotal: 4, startDate: '2026-11-01', endDate: '2026-11-30', daysUntilExam: 149, isFinal: false, ...patch,
    });
    const prevRow = ({ phase = phaseOf(), examDate = '2027-03-30', doneDays = [] as number[], totalDays = 30 } = {}) => ({
      id: 41,
      user_id: 1,
      subject_code: 'TOAN',
      source: 'RULE_BASED',
      total_days: totalDays,
      options: JSON.stringify({ days: totalDays, minutesPerDay: null, examDate, targetScore: null, note: null, ...(phase ? { phase } : {}) }),
      summary: null,
      tips: '[]',
      notice: null,
      days: '[]',
      done_days: JSON.stringify(doneDays),
      created_at: new Date('2026-11-01T03:00:00Z'),
      updated_at: new Date('2026-11-01T03:00:00Z'),
    });

    it('không nhập ngày thi thì không có chặng', () => {
      expect(resolvePhase(30, undefined, null, false, today)).toBeNull();
    });

    it('thi 30/03/2027, lộ trình 30 ngày: chặng 1/4 từ 07/12/2026 đến 05/01/2027', () => {
      expect(resolvePlanDays({ days: 30, examDate: '2027-03-30' }, today)).toBe(30);
      expect(resolvePhase(30, '2027-03-30', null, false, today)).toEqual({
        number: 1, estimatedTotal: 4, startDate: '2026-12-07', endDate: '2027-01-05', daysUntilExam: 113, isFinal: false,
      });
    });

    it.each([
      // [ngày thi, số ngày còn lại, chặng cuối?, ước tính số chặng]
      ['2027-01-05', 29, true, 1],
      ['2027-01-06', 30, true, 1],
      ['2027-01-07', 31, false, 2],
    ])('giá trị biên: thi %s (còn %i ngày), lộ trình 30 ngày → chặng cuối = %s', (examDate, left, isFinal, total) => {
      const days = resolvePlanDays({ days: 30, examDate }, today);
      const phase = resolvePhase(days, examDate, null, false, today);
      expect(phase).toMatchObject({ daysUntilExam: left, isFinal, estimatedTotal: total });
    });

    it('tạo lại lộ trình cùng ngày thi thì giữ số chặng; đổi ngày thi thì về chặng 1', () => {
      const prev = prevRow({ phase: phaseOf({ number: 2 }) });
      expect(resolvePhase(30, '2027-03-30', prev, false, today).number).toBe(2);
      expect(resolvePhase(30, '2027-04-15', prev, false, today).number).toBe(1);
    });

    it('tạo chặng tiếp theo khi chặng trước đã qua ngày cuối, hoặc đã xong hết các ngày', () => {
      // chặng trước kết thúc 30/11, hôm nay 07/12
      expect(resolvePhase(30, '2027-03-30', prevRow(), true, today).number).toBe(2);
      // chặng trước còn hạn đến 20/12 nhưng đã xong cả 30 ngày
      const allDone = prevRow({ phase: phaseOf({ endDate: '2026-12-20' }), doneDays: Array.from({ length: 30 }, (_, i) => i + 1) });
      expect(resolvePhase(30, '2027-03-30', allDone, true, today).number).toBe(2);
    });

    it.each([
      ['chưa có lộ trình nào', null],
      ['lộ trình trước không có chặng', prevRow({ phase: null })],
      ['lộ trình trước đã là chặng cuối', prevRow({ phase: phaseOf({ isFinal: true }) })],
      ['chặng trước chưa xong và chưa hết hạn', prevRow({ phase: phaseOf({ endDate: '2026-12-20' }), doneDays: [1, 2, 3] })],
    ])('không cho tạo chặng tiếp theo (400) khi %s', (_label, prev) => {
      expect(() => resolvePhase(30, '2027-03-30', prev, true, today)).toThrow(expect.objectContaining({ statusCode: 400 }));
    });

    it('chặng tiếp theo mà ngày thi của chặng trước đã qua thì báo 400', () => {
      expect(() => resolvePhase(30, '2026-12-01', prevRow({ examDate: '2026-12-01' }), true, today))
        .toThrow(expect.objectContaining({ statusCode: 400 }));
    });

    it.each([
      ['2026-12-07', 'Hôm nay là ngày thi'],
      ['2026-12-06', 'Ngày thi đã qua'],
    ])('chặng tiếp theo, ngày thi %s: thông báo "%s" và hướng dẫn chọn ngày thi mới', (examDate, reason) => {
      expect(() => resolvePhase(3, examDate, prevRow({ examDate }), true, today))
        .toThrow(`${reason}, hãy chọn ngày thi mới rồi bấm "Tạo lại lộ trình"`);
    });

    it('generatePlan: ngày thi xa thì lưu chặng vào options và trả về phase', async () => {
      topicModel.findAllWithQuestions.mockResolvedValue([{ id: 1, subject_code: 'TOAN', name: 'Hàm số', availableQuestions: 50 }]);
      recommendationModel.getAnswerHistory.mockResolvedValue([]);
      studyPlanModel.findLatest.mockResolvedValue(null);
      studyPlanModel.create.mockClear();

      const examDate = addDays(113);
      const plan = await generatePlan(1, 'TOAN', { days: 30, examDate });
      expect(plan.totalDays).toBe(30);
      expect(plan.phase).toMatchObject({ number: 1, estimatedTotal: 4, daysUntilExam: 113, isFinal: false, startDate: addDays(0), endDate: addDays(29) });
      const saved = studyPlanModel.create.mock.calls[0][0];
      expect(saved.options).toMatchObject({ examDate, phase: plan.phase });
      expect(plan.options).not.toHaveProperty('phase');
    });

    it('generatePlan nextPhase: dùng lại ngày thi của chặng trước, tăng số chặng', async () => {
      topicModel.findAllWithQuestions.mockResolvedValue([{ id: 1, subject_code: 'TOAN', name: 'Hàm số', availableQuestions: 50 }]);
      recommendationModel.getAnswerHistory.mockResolvedValue([]);
      const examDate = addDays(83);
      studyPlanModel.findLatest.mockResolvedValue(prevRow({ examDate, phase: phaseOf({ endDate: addDays(-1) }) }));

      const plan = await generatePlan(1, 'TOAN', { days: 30, nextPhase: true });
      expect(plan.options.examDate).toBe(examDate);
      expect(plan.phase).toMatchObject({ number: 2, estimatedTotal: 4, daysUntilExam: 83, isFinal: false });
    });

    it('getLatestPlan: đọc lại chặng đã lưu; lộ trình cũ chưa có chặng thì phase = null', async () => {
      studyPlanModel.findLatest.mockResolvedValue(prevRow({ phase: phaseOf({ number: 3 }) }));
      expect((await getLatestPlan(1, 'TOAN')).phase).toMatchObject({ number: 3, endDate: '2026-11-30' });
      studyPlanModel.findLatest.mockResolvedValue(prevRow({ phase: null }));
      expect((await getLatestPlan(1, 'TOAN')).phase).toBeNull();
    });
  });
});
