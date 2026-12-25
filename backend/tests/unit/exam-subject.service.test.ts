export {};

jest.mock('../../src/config/db', () => ({
  pool: { query: jest.fn() },
}));
jest.mock('../../src/models/subject.model', () => ({
  findAll: jest.fn(),
  findByCode: jest.fn(),
  create: jest.fn(),
  update: jest.fn(),
  countExamsBySubject: jest.fn(),
  countTopicsBySubject: jest.fn(),
  deleteSubject: jest.fn(),
}));
jest.mock('../../src/models/exam.model', () => ({
  findExams: jest.fn(),
  findById: jest.fn(),
  findByIdAny: jest.fn(),
  create: jest.fn(),
  update: jest.fn(),
  deleteExam: jest.fn(),
  getAdminStats: jest.fn(),
}));
jest.mock('../../src/models/question.model', () => ({
  findPublicQuestionsByExamId: jest.fn(),
  replaceExamQuestions: jest.fn(),
}));

const { pool } = require('../../src/config/db');
const subjectModel = require('../../src/models/subject.model');
const examModel = require('../../src/models/exam.model');
const questionModel = require('../../src/models/question.model');
const examService = require('../../src/services/exam.service');

describe('exam.service - CRUD Môn học, Đề thi & Import Câu hỏi (White-box Unit Tests)', () => {
  describe('Subject CRUD', () => {
    it('createSubject chặn mã môn trùng (400) và tạo môn hợp lệ', async () => {
      subjectModel.findByCode.mockResolvedValueOnce({ code: 'TOAN' });
      await expect(examService.createSubject({ code: 'TOAN', name: 'Toán' })).rejects.toMatchObject({ statusCode: 400 });

      subjectModel.findByCode.mockResolvedValueOnce(null);
      subjectModel.create.mockResolvedValue({ code: 'TIN', name: 'Tin học', hot: false });
      const res = await examService.createSubject({ code: 'TIN', name: 'Tin học' });
      expect(res.code).toBe('TIN');
    });

    it('updateSubject trả 404 khi không tìm thấy và cập nhật thành công khi tồn tại', async () => {
      subjectModel.findByCode.mockResolvedValueOnce(null);
      await expect(examService.updateSubject('NONE', { name: 'X' })).rejects.toMatchObject({ statusCode: 404 });

      subjectModel.findByCode.mockResolvedValueOnce({ code: 'TOAN' });
      subjectModel.update.mockResolvedValue({ code: 'TOAN', name: 'Toán 2026', hot: true });
      const res = await examService.updateSubject('TOAN', { name: 'Toán 2026', hot: true });
      expect(res.hot).toBe(true);
    });

    it('deleteSubject chặn xoá khi còn đề thi hoặc còn chủ đề (400), cho phép xoá khi rỗng', async () => {
      subjectModel.findByCode.mockResolvedValueOnce(null);
      await expect(examService.deleteSubject('NONE')).rejects.toMatchObject({ statusCode: 404 });

      subjectModel.findByCode.mockResolvedValueOnce({ code: 'TOAN' });
      subjectModel.countExamsBySubject.mockResolvedValueOnce(3);
      await expect(examService.deleteSubject('TOAN')).rejects.toMatchObject({ statusCode: 400 });

      subjectModel.findByCode.mockResolvedValueOnce({ code: 'TOAN' });
      subjectModel.countExamsBySubject.mockResolvedValueOnce(0);
      subjectModel.countTopicsBySubject.mockResolvedValueOnce(2);
      await expect(examService.deleteSubject('TOAN')).rejects.toMatchObject({ statusCode: 400 });

      subjectModel.findByCode.mockResolvedValueOnce({ code: 'TIN' });
      subjectModel.countExamsBySubject.mockResolvedValueOnce(0);
      subjectModel.countTopicsBySubject.mockResolvedValueOnce(0);
      await examService.deleteSubject('TIN');
      expect(subjectModel.deleteSubject).toHaveBeenCalledWith('TIN');
    });
  });

  describe('Exam CRUD', () => {
    it('getExamById và getExamQuestions trả 404 nếu đề không tồn tại', async () => {
      examModel.findById.mockResolvedValueOnce(null);
      await expect(examService.getExamById(99)).rejects.toMatchObject({ statusCode: 404 });

      examModel.findById.mockResolvedValueOnce(null);
      await expect(examService.getExamQuestions(99)).rejects.toMatchObject({ statusCode: 404 });

      examModel.findById.mockResolvedValueOnce({ id: 1, title: 'Đề 1' });
      questionModel.findPublicQuestionsByExamId.mockResolvedValueOnce([{ id: 10 }]);
      expect(await examService.getExamQuestions(1)).toEqual([{ id: 10 }]);
    });

    it('createExam, updateExam, deleteExam kiểm tra môn tồn tại và đề tồn tại', async () => {
      subjectModel.findByCode.mockResolvedValueOnce(null);
      await expect(examService.createExam({ subjectCode: 'BAD', title: 'T' })).rejects.toMatchObject({ statusCode: 400 });

      subjectModel.findByCode.mockResolvedValueOnce({ code: 'TOAN' });
      examModel.create.mockResolvedValueOnce({ id: 1, subjectCode: 'TOAN' });
      expect((await examService.createExam({ subjectCode: 'TOAN', title: 'Đề 1' })).id).toBe(1);

      examModel.findByIdAny.mockResolvedValueOnce(null);
      await expect(examService.updateExam(99, { title: 'X' })).rejects.toMatchObject({ statusCode: 404 });

      examModel.findByIdAny.mockResolvedValueOnce({ id: 1 });
      subjectModel.findByCode.mockResolvedValueOnce(null);
      await expect(examService.updateExam(1, { subjectCode: 'BAD' })).rejects.toMatchObject({ statusCode: 400 });

      examModel.findByIdAny.mockResolvedValueOnce({ id: 1 });
      subjectModel.findByCode.mockResolvedValueOnce({ code: 'LY' });
      examModel.update.mockResolvedValueOnce({ id: 1, subjectCode: 'LY' });
      expect((await examService.updateExam(1, { subjectCode: 'LY' })).subjectCode).toBe('LY');

      examModel.findByIdAny.mockResolvedValueOnce(null);
      await expect(examService.deleteExam(99)).rejects.toMatchObject({ statusCode: 404 });

      examModel.findByIdAny.mockResolvedValueOnce({ id: 1 });
      await examService.deleteExam(1);
      expect(examModel.deleteExam).toHaveBeenCalledWith(1);
    });
  });

  describe('Ẩn/hiện đề thi (is_published)', () => {
    it('getExamsForAdmin luôn bật includeHidden và giữ bộ lọc trạng thái', async () => {
      examModel.findExams.mockResolvedValueOnce({ items: [], page: 0, size: 10, totalItems: 0, totalPages: 0 });
      await examService.getExamsForAdmin({ subject: 'TOAN', status: 'hidden' });
      expect(examModel.findExams).toHaveBeenLastCalledWith({ subject: 'TOAN', status: 'hidden', includeHidden: true });
    });

    it('getExams (học sinh) không bật includeHidden', async () => {
      examModel.findExams.mockResolvedValueOnce({ items: [] });
      await examService.getExams({ subject: 'TOAN' });
      expect(examModel.findExams).toHaveBeenLastCalledWith({ subject: 'TOAN' });
    });

    it('setExamVisibility trả 404 khi không có đề, cập nhật isPublished khi có', async () => {
      examModel.findByIdAny.mockResolvedValueOnce(null);
      await expect(examService.setExamVisibility(99, false)).rejects.toMatchObject({ statusCode: 404 });

      examModel.findByIdAny.mockResolvedValueOnce({ id: 1, isPublished: true });
      examModel.update.mockResolvedValueOnce({ id: 1, isPublished: false });
      const res = await examService.setExamVisibility(1, false);
      expect(examModel.update).toHaveBeenLastCalledWith(1, { isPublished: false });
      expect(res.isPublished).toBe(false);
    });

    it('getExamByIdForAdmin lấy được đề đang ẩn, trả 404 khi không có', async () => {
      examModel.findByIdAny.mockResolvedValueOnce(null);
      await expect(examService.getExamByIdForAdmin(99)).rejects.toMatchObject({ statusCode: 404 });

      examModel.findByIdAny.mockResolvedValueOnce({ id: 2, isPublished: false });
      expect((await examService.getExamByIdForAdmin(2)).isPublished).toBe(false);
    });

    it('getExamQuestions: học sinh bị 404 với đề ẩn, admin vẫn xem được', async () => {
      examModel.findById.mockResolvedValueOnce(null);
      await expect(examService.getExamQuestions(2)).rejects.toMatchObject({ statusCode: 404 });

      examModel.findByIdAny.mockResolvedValueOnce({ id: 2, isPublished: false });
      questionModel.findPublicQuestionsByExamId.mockResolvedValueOnce([{ id: 20 }]);
      expect(await examService.getExamQuestions(2, true)).toEqual([{ id: 20 }]);
    });
  });

  describe('importQuestions - Kiểm thử biên số lượng & ánh xạ chủ đề', () => {
    it('chặn 404 khi đề không tồn tại và 400 khi rỗng hoặc vượt giới hạn phần I/II/III', async () => {
      examModel.findByIdAny.mockResolvedValueOnce(null);
      await expect(examService.importQuestions(99, {})).rejects.toMatchObject({ statusCode: 404 });

      examModel.findByIdAny.mockResolvedValue({ id: 1, subjectCode: 'TOAN' });
      await expect(examService.importQuestions(1, { I: [], II: [], III: [] })).rejects.toMatchObject({ statusCode: 400 });

      const overPartI = Array.from({ length: 61 }, () => ({ content: 'Q' }));
      await expect(examService.importQuestions(1, { I: overPartI })).rejects.toMatchObject({ statusCode: 400 });
    });

    it('chặn 400 khi topicName không tồn tại trong môn và import thành công khi hợp lệ', async () => {
      examModel.findByIdAny.mockResolvedValue({ id: 1, subjectCode: 'TOAN' });
      pool.query.mockResolvedValueOnce([[{ id: 10, name: 'Hàm số' }]]);

      await expect(
        examService.importQuestions(1, { I: [{ content: 'Q1', topicName: 'Chủ đề lạ' }] })
      ).rejects.toMatchObject({ statusCode: 400 });

      pool.query.mockResolvedValueOnce([[{ id: 10, name: 'Hàm số' }]]);
      questionModel.replaceExamQuestions.mockResolvedValueOnce({ count: 2 });

      const res = await examService.importQuestions(1, {
        I: [{ content: 'Q1', topicName: 'Hàm số' }],
        II: [{ content: 'Q2' }],
      });
      expect(res).toEqual({ imported: true, questionCount: 2 });
    });

    it.each([
      ['TOAN', 'THPT', 0.5],
      ['LY', 'THPT', 0.25],
      ['HOA', 'THPT', 0.25],
      ['LY', 'DGNL_HCM', 0.5],
    ])('điểm mặc định mỗi câu Phần III: môn %s, loại đề %s → %s điểm', async (subjectCode, examType, points) => {
      examModel.findByIdAny.mockResolvedValue({ id: 1, subjectCode, examType });
      questionModel.replaceExamQuestions.mockClear();
      questionModel.replaceExamQuestions.mockResolvedValueOnce({ count: 1 });
      await examService.importQuestions(1, { III: [{ content: 'Q', answer: '1' }] });
      expect(questionModel.replaceExamQuestions.mock.calls[0][3]).toBe(points);
    });

    it('thời gian làm bài mặc định: Toán 90 phút, môn khác 50 phút, đề ĐGNL 90 phút', () => {
      const { defaultDurationMinutes } = require('../../src/constants/exam.constants');
      expect(defaultDurationMinutes('TOAN', 'THPT')).toBe(90);
      expect(['ly', 'HOA', 'ANH'].map((c) => defaultDurationMinutes(c))).toEqual([50, 50, 50]);
      expect(defaultDurationMinutes('LY', 'DGNL_HCM')).toBe(90);
    });
  });
});
