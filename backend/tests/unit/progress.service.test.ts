export {};

jest.mock('../../src/models/subject.model', () => ({
  findByCode: jest.fn(),
}));
jest.mock('../../src/models/progress.model', () => ({
  getProgressRows: jest.fn(),
}));

const subjectModel = require('../../src/models/subject.model');
const progressModel = require('../../src/models/progress.model');
const { getProgress } = require('../../src/services/progress.service');

describe('progress.service - Tiến bộ học tập theo ngày & Trước/Sau luyện chủ đề (White-box Unit Tests)', () => {
  it('ném ApiError 400 khi thiếu mã môn hoặc môn không tồn tại', async () => {
    await expect(getProgress(1, '   ')).rejects.toMatchObject({ statusCode: 400 });

    subjectModel.findByCode.mockResolvedValueOnce(null);
    await expect(getProgress(1, 'INVALID')).rejects.toMatchObject({ statusCode: 400 });
  });

  it('trả về daily và improvements rỗng khi học sinh chưa có lịch sử làm bài', async () => {
    subjectModel.findByCode.mockResolvedValue({ code: 'TOAN', name: 'Toán học' });
    progressModel.getProgressRows.mockResolvedValue([]);

    const res = await getProgress(1, ' toan ');
    expect(res).toEqual({
      subjectCode: 'TOAN',
      totalAnswered: 0,
      daily: [],
      improvements: [],
    });
  });

  it('tính đúng accuracy theo ngày, cumulativeAccuracy tích lũy và improvements (before/after/delta)', async () => {
    subjectModel.findByCode.mockResolvedValue({ code: 'TOAN', name: 'Toán học' });
    progressModel.getProgressRows.mockResolvedValue([
      // Ngày 1: Làm đề (EXAM) chủ đề 1: 1/2 đúng (50%)
      { topic_id: 1, topic_name: 'Hàm số', source: 'EXAM', is_correct: 1, answered_at: new Date('2026-11-01T10:00:00') },
      { topic_id: 1, topic_name: 'Hàm số', source: 'EXAM', is_correct: 0, answered_at: new Date('2026-11-01T10:05:00') },
      // Ngày 2: Luyện chủ đề (PRACTICE) chủ đề 1: 2/2 đúng (100%) -> delta = +50
      { topic_id: 1, topic_name: 'Hàm số', source: 'PRACTICE', is_correct: 1, answered_at: new Date('2026-11-02T09:00:00') },
      { topic_id: 1, topic_name: 'Hàm số', source: 'PRACTICE', is_correct: 1, answered_at: new Date('2026-11-02T09:05:00') },
      // Ngày 2: Luyện chủ đề 2 (chưa làm đề trước đó -> beforeAccuracy = null, delta = null)
      { topic_id: 2, topic_name: 'Tích phân', source: 'PRACTICE', is_correct: 1, answered_at: new Date('2026-11-02T11:00:00') },
      // Chủ đề 3 chỉ có EXAM, không có PRACTICE -> không đưa vào improvements
      { topic_id: 3, topic_name: 'Oxyz', source: 'EXAM', is_correct: 0, answered_at: new Date('2026-11-02T12:00:00') },
    ]);

    const res = await getProgress(10, 'TOAN');

    expect(res.subjectCode).toBe('TOAN');
    expect(res.totalAnswered).toBe(6);

    // Ngày 1: 1/2 = 50% (tích lũy 50%); Ngày 2: 3/4 = 75% (tích lũy 4/6 = 67%)
    expect(res.daily).toEqual([
      { date: '2026-11-01', answered: 2, correct: 1, accuracy: 50, cumulativeAccuracy: 50 },
      { date: '2026-11-02', answered: 4, correct: 3, accuracy: 75, cumulativeAccuracy: 67 },
    ]);

    expect(res.improvements).toEqual([
      {
        topicId: 1,
        topicName: 'Hàm số',
        beforeAccuracy: 50,
        beforeAnswered: 2,
        afterAccuracy: 100,
        afterAnswered: 2,
        delta: 50,
        sessions: 1,
      },
      {
        topicId: 2,
        topicName: 'Tích phân',
        beforeAccuracy: null,
        beforeAnswered: 0,
        afterAccuracy: 100,
        afterAnswered: 1,
        delta: null,
        sessions: 1,
      },
    ]);
  });

  it('gom ngày theo giờ Việt Nam: bài làm 02:04 sáng 16/12 không bị tính vào 15/12', async () => {
    subjectModel.findByCode.mockResolvedValue({ code: 'TOAN', name: 'Toán học' });
    progressModel.getProgressRows.mockResolvedValue([
      { topic_id: 1, topic_name: 'Hàm số', source: 'EXAM', is_correct: 1, answered_at: new Date('2026-12-15T13:47:00Z') },
      { topic_id: 1, topic_name: 'Hàm số', source: 'EXAM', is_correct: 1, answered_at: new Date('2026-12-15T19:04:00Z') },
    ]);

    const res = await getProgress(1, 'TOAN');
    expect(res.daily.map((d: { date: string }) => d.date)).toEqual(['2026-12-15', '2026-12-16']);
  });
});
