jest.mock('../../src/models/subject.model', () => ({
  findByCode: jest.fn(),
}));
jest.mock('../../src/models/learning.model', () => ({
  getTopicMasteryByUserAndSubject: jest.fn(),
  getDifficultyPerformanceByUserAndSubject: jest.fn(),
}));

jest.mock('../../src/models/setting.model', () => ({ findAllSettings: jest.fn(), upsertBatch: jest.fn() }));

import ApiError from '../../src/utils/ApiError';
const subjectModel = require('../../src/models/subject.model');
const learningModel = require('../../src/models/learning.model');
const settingModel = require('../../src/models/setting.model');
const settingService = require('../../src/services/setting.service');
const {
  getMasteryLevel,
  getLearningAnalytics,
  getWeakTopics,
} = require('../../src/services/learning.service');

describe('learning.service (White-box Unit Tests)', () => {
  beforeEach(() => {
    settingService.invalidateCache();
    settingModel.findAllSettings.mockResolvedValue({});
  });

  describe('getMasteryLevel - Kiểm thử giá trị biên & nhánh rẽ', () => {
    it('trả về WEAK (Ưu tiên cao) khi accuracy < 50', () => {
      expect(getMasteryLevel(0)).toEqual({ level: 'WEAK', levelLabel: 'Ưu tiên cao' });
      expect(getMasteryLevel(49)).toEqual({ level: 'WEAK', levelLabel: 'Ưu tiên cao' });
    });

    it('trả về DEVELOPING (Cần củng cố) khi 50 <= accuracy < 70', () => {
      expect(getMasteryLevel(50)).toEqual({ level: 'DEVELOPING', levelLabel: 'Cần củng cố' });
      expect(getMasteryLevel(69)).toEqual({ level: 'DEVELOPING', levelLabel: 'Cần củng cố' });
    });

    it('trả về STRONG (Duy trì) khi accuracy >= 70', () => {
      expect(getMasteryLevel(70)).toEqual({ level: 'STRONG', levelLabel: 'Duy trì' });
      expect(getMasteryLevel(100)).toEqual({ level: 'STRONG', levelLabel: 'Duy trì' });
    });
  });

  describe('getLearningAnalytics & getWeakTopics', () => {
    it('ném ApiError 400 khi mã môn rỗng', async () => {
      await expect(getLearningAnalytics(1, '   ')).rejects.toThrow(ApiError);
      await expect(getLearningAnalytics(1, '')).rejects.toMatchObject({ statusCode: 400 });
    });

    it('ném ApiError 400 khi môn học không tồn tại trong DB', async () => {
      subjectModel.findByCode.mockResolvedValue(null);
      await expect(getLearningAnalytics(1, 'KHONG_TON_TAI')).rejects.toMatchObject({
        statusCode: 400,
      });
    });

    it('trả về avgAccuracy = 0 và mảng rỗng khi học sinh chưa làm câu nào', async () => {
      subjectModel.findByCode.mockResolvedValue({ code: 'LY', name: 'Vật lý' });
      learningModel.getTopicMasteryByUserAndSubject.mockResolvedValue([]);
      learningModel.getDifficultyPerformanceByUserAndSubject.mockResolvedValue([]);

      const res = await getLearningAnalytics(1, 'ly');
      expect(res.subjectCode).toBe('LY');
      expect(res.avgAccuracy).toBe(0);
      expect(res.topicMastery).toEqual([]);
      expect(res.weakTopics).toEqual([]);
      expect(res.difficultyPerformance).toEqual([
        { difficulty: 'EASY', label: 'Dễ', accuracy: 0 },
        { difficulty: 'MEDIUM', label: 'Trung bình', accuracy: 0 },
        { difficulty: 'HARD', label: 'Khó', accuracy: 0 },
      ]);
    });

    it('tính đúng topicMastery, avgAccuracy, weakTopics và difficultyPerformance', async () => {
      subjectModel.findByCode.mockResolvedValue({ code: 'TOAN', name: 'Toán học' });
      learningModel.getTopicMasteryByUserAndSubject.mockResolvedValue([
        { topic_id: 1, topic_name: 'Hàm số', accuracy: 40.4, total_answered: 10 },
        { topic_id: 2, topic_name: 'Tích phân', accuracy: 60.2, total_answered: 10 },
        { topic_id: 3, topic_name: 'Oxyz', accuracy: 80.6, total_answered: 10 },
      ]);
      learningModel.getDifficultyPerformanceByUserAndSubject.mockResolvedValue([
        { difficulty: 'easy', accuracy: 85.4 },
        { difficulty: 'HARD', accuracy: 33.6 },
      ]);

      const res = await getLearningAnalytics(7, ' toan ');
      expect(res.subjectCode).toBe('TOAN');
      expect(res.avgAccuracy).toBe(60); // round((40 + 60 + 81) / 3) = 60
      expect(res.topicMastery.map((t: any) => t.level)).toEqual(['WEAK', 'DEVELOPING', 'STRONG']);
      expect(res.weakTopics).toHaveLength(1);
      expect(res.weakTopics[0].topicId).toBe(1);
      expect(res.difficultyPerformance).toEqual([
        { difficulty: 'EASY', label: 'Dễ', accuracy: 85 },
        { difficulty: 'MEDIUM', label: 'Trung bình', accuracy: 0 },
        { difficulty: 'HARD', label: 'Khó', accuracy: 34 },
      ]);

      const weak = await getWeakTopics(7, 'TOAN');
      expect(weak).toHaveLength(1);
      expect(weak[0].topicName).toBe('Hàm số');
    });

    it('dùng ngưỡng quản trị đặt: 75% thì chủ đề đúng 72% chưa được xếp "Duy trì"', async () => {
      subjectModel.findByCode.mockResolvedValue({ code: 'TOAN', name: 'Toán học' });
      learningModel.getTopicMasteryByUserAndSubject.mockResolvedValue([
        { topic_id: 1, topic_name: 'Hàm số', accuracy: 72, total_answered: 10 },
      ]);
      learningModel.getDifficultyPerformanceByUserAndSubject.mockResolvedValue([]);
      expect((await getLearningAnalytics(7, 'TOAN')).topicMastery[0].level).toBe('STRONG');

      settingService.invalidateCache();
      settingModel.findAllSettings.mockResolvedValue({ masteryThresholdPct: 75 });
      const res = await getLearningAnalytics(7, 'TOAN');
      expect(res.topicMastery[0].level).toBe('DEVELOPING');
      expect(res.thresholds).toEqual({ weakPct: 50, strongPct: 75, minAnswered: 5 });
    });

    it('chủ đề làm chưa đủ số câu tối thiểu thì không bị xếp yếu hay tốt', async () => {
      subjectModel.findByCode.mockResolvedValue({ code: 'TOAN', name: 'Toán học' });
      learningModel.getTopicMasteryByUserAndSubject.mockResolvedValue([
        { topic_id: 1, topic_name: 'Hàm số', accuracy: 0, total_answered: 4 },
        { topic_id: 2, topic_name: 'Tích phân', accuracy: 0, total_answered: 5 },
        { topic_id: 3, topic_name: 'Oxyz', accuracy: 100, total_answered: 1 },
      ]);
      learningModel.getDifficultyPerformanceByUserAndSubject.mockResolvedValue([]);
      const res = await getLearningAnalytics(7, 'TOAN');
      expect(res.topicMastery.map((t: any) => t.levelLabel)).toEqual(['Chưa đủ dữ liệu', 'Ưu tiên cao', 'Chưa đủ dữ liệu']);
      expect(res.weakTopics.map((t: any) => t.topicId)).toEqual([2]);
    });
  });
});
