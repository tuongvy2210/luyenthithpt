export {};

jest.mock('../../src/models/practice.model', () => ({
  findTopic: jest.fn(),
  pickRandomByTopic: jest.fn(),
  findByIds: jest.fn(),
  saveSession: jest.fn(),
}));

const practiceModel = require('../../src/models/practice.model');
const practiceService = require('../../src/services/practice.service');

describe('practice.service - Luyện tập theo chủ đề (White-box Unit Tests)', () => {
  describe('startTopicPractice', () => {
    it('ném 404 khi không tìm thấy chủ đề hoặc chủ đề chưa có câu hỏi', async () => {
      practiceModel.findTopic.mockResolvedValueOnce(null);
      await expect(practiceService.startTopicPractice(999)).rejects.toMatchObject({ statusCode: 404 });

      practiceModel.findTopic.mockResolvedValueOnce({ id: 1, name: 'Hàm số', subject_code: 'TOAN' });
      practiceModel.pickRandomByTopic.mockResolvedValueOnce([]);
      await expect(practiceService.startTopicPractice(1)).rejects.toMatchObject({ statusCode: 404 });
    });

    it('chặn count tối đa 30, lọc độ khó và KHÔNG lộ đáp án hay lời giải', async () => {
      practiceModel.findTopic.mockResolvedValue({ id: 1, name: 'Hàm số', subject_code: 'TOAN' });
      practiceModel.pickRandomByTopic.mockResolvedValue([
        {
          id: 11,
          type: 'MCQ',
          content: 'Tìm đạo hàm',
          image_url: null,
          options_json: JSON.stringify([{ key: 'A', text: '2x' }]),
          correct_answer_json: '"A"',
          explanation: 'Đáp án mật',
        },
        {
          id: 12,
          type: 'TRUE_FALSE',
          content: 'Xét tính đúng sai',
          image_url: '/img/12.png',
          statements_json: [{ key: 'a', text: 'Ý a' }],
          correct_answer_json: { a: true },
          explanation: 'Lời giải mật',
        },
      ]);

      const res = await practiceService.startTopicPractice(1, 'hard', 999);

      expect(practiceModel.pickRandomByTopic).toHaveBeenCalledWith(1, 30, 'HARD');
      expect(res.difficulty).toBe('HARD');
      expect(res.questions).toHaveLength(2);
      // Không được chứa đáp án hoặc lời giải trước khi nộp
      expect(res.questions[0].correctAnswer).toBeUndefined();
      expect(res.questions[0].explanation).toBeUndefined();
      expect(res.questions[0].options).toEqual([{ key: 'A', text: '2x' }]);
      expect(res.questions[1].statements).toEqual([{ key: 'a', text: 'Ý a' }]);
    });
  });

  describe('checkTopicPractice', () => {
    it('chặn 400 khi questionIds rỗng/không hợp lệ, 404 khi topic không tồn tại, 400 khi không có câu thuộc chủ đề', async () => {
      await expect(practiceService.checkTopicPractice(10, 1, {}, [])).rejects.toMatchObject({ statusCode: 400 });
      await expect(practiceService.checkTopicPractice(10, 1, {}, 'not-array')).rejects.toMatchObject({ statusCode: 400 });

      practiceModel.findTopic.mockResolvedValueOnce(null);
      await expect(practiceService.checkTopicPractice(10, 99, {}, [1, 2])).rejects.toMatchObject({ statusCode: 404 });

      practiceModel.findTopic.mockResolvedValueOnce({ id: 1, name: 'Hàm số', subject_code: 'TOAN' });
      // Câu hỏi trả về thuộc topic_id = 2 (khác topic 1) -> bị lọc bỏ hết
      practiceModel.findByIds.mockResolvedValueOnce([{ id: 11, topic_id: 2, type: 'MCQ' }]);
      await expect(practiceService.checkTopicPractice(10, 1, { '11': 'A' }, [11])).rejects.toMatchObject({ statusCode: 400 });
    });

    it('chấm đúng cả 3 dạng câu hỏi thuộc chủ đề, loại bỏ câu ngoài chủ đề và lưu session', async () => {
      practiceModel.findTopic.mockResolvedValue({ id: 1, name: 'Hàm số', subject_code: 'TOAN' });
      practiceModel.findByIds.mockResolvedValue([
        {
          id: 11,
          topic_id: 1,
          type: 'MCQ',
          points: 0.25,
          content: 'Q1',
          options_json: '[{"key":"A","text":"1"}]',
          correct_answer_json: '"A"',
          explanation: 'G1',
        },
        {
          id: 12,
          topic_id: 1,
          type: 'TRUE_FALSE',
          points: 1.0,
          content: 'Q2',
          statements_json: '[{"key":"a","text":"Ý a"}]',
          correct_answer_json: '{"a":true,"b":false,"c":true,"d":false}',
          explanation: 'G2',
        },
        {
          id: 13,
          topic_id: 1,
          type: 'SHORT_ANSWER',
          points: 0.5,
          content: 'Q3',
          correct_answer_json: '"42"',
          explanation: 'G3',
        },
        {
          id: 99,
          topic_id: 2, // khác chủ đề -> không được chấm
          type: 'MCQ',
          points: 0.25,
          content: 'Q khác',
          correct_answer_json: '"A"',
        },
      ]);
      practiceModel.saveSession.mockResolvedValue(555);

      const res = await practiceService.checkTopicPractice(
        10,
        1,
        {
          '11': 'A',
          '12': { a: true, b: false, c: true, d: false },
          '13': '99', // sai
          '99': 'A',
        },
        [11, 12, 13, 99, 11] // có trùng lặp 11 -> tự khử trùng
      );

      expect(res.sessionId).toBe(555);
      expect(res.totalQuestions).toBe(3);
      expect(res.correctCount).toBe(2);
      expect(res.questions.map((q: any) => q.id)).toEqual([11, 12, 13]);
      expect(practiceModel.saveSession).toHaveBeenCalledWith(10, 1, 2, [
        { questionId: 11, isCorrect: true },
        { questionId: 12, isCorrect: true },
        { questionId: 13, isCorrect: false },
      ]);
    });
  });
});
