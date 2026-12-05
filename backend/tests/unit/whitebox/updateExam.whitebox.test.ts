export {};

jest.mock('../../../src/config/db', () => ({
  pool: { query: jest.fn() },
}));
jest.mock('../../../src/models/subject.model', () => ({
  findByCode: jest.fn(),
}));
jest.mock('../../../src/models/exam.model', () => ({
  findById: jest.fn(),
  update: jest.fn(),
}));
jest.mock('../../../src/models/question.model', () => ({}));

const subjectModel = require('../../../src/models/subject.model');
const examModel = require('../../../src/models/exam.model');
const { updateExam } = require('../../../src/services/exam.service');

describe('updateExam - kiểm thử hộp trắng theo đường cơ bản', () => {
  it("P1 (pilot) 1 → 2F → 4T → 5 → 6F → 8 → 9: đổi tên đề và chuyển sang môn 'TOAN' có thật", async () => {
    const data = { title: 'Đề thi thử lần 2', subjectCode: 'TOAN' };
    examModel.findById.mockResolvedValue({ id: 3, title: 'Đề thi thử lần 1', subjectCode: 'LY' });
    subjectModel.findByCode.mockResolvedValue({ code: 'TOAN', name: 'Toán' });
    examModel.update.mockResolvedValue({ id: 3, title: 'Đề thi thử lần 2', subjectCode: 'TOAN' });

    await expect(updateExam(3, data)).resolves.toEqual({ id: 3, title: 'Đề thi thử lần 2', subjectCode: 'TOAN' });
    expect(subjectModel.findByCode).toHaveBeenCalledWith('TOAN');
    expect(examModel.update).toHaveBeenCalledWith(3, data);
  });

  it('P2 1 → 2T → 3 → 9: đề thi 99 không tồn tại thì ném lỗi 404', async () => {
    examModel.findById.mockResolvedValue(null);

    await expect(updateExam(99, { title: 'Đề thi thử lần 2' })).rejects.toMatchObject({
      statusCode: 404,
      message: 'Không tìm thấy đề thi',
    });
    expect(examModel.update).not.toHaveBeenCalled();
  });

  it('P3 1 → 2F → 4F → 8 → 9: chỉ đổi tên đề, không gửi subjectCode', async () => {
    const data = { title: 'Đề thi thử lần 2' };
    examModel.findById.mockResolvedValue({ id: 3, title: 'Đề thi thử lần 1', subjectCode: 'LY' });
    examModel.update.mockResolvedValue({ id: 3, title: 'Đề thi thử lần 2', subjectCode: 'LY' });

    await expect(updateExam(3, data)).resolves.toEqual({ id: 3, title: 'Đề thi thử lần 2', subjectCode: 'LY' });
    expect(subjectModel.findByCode).not.toHaveBeenCalled();
    expect(examModel.update).toHaveBeenCalledWith(3, data);
  });

  it("P4 1 → 2F → 4T → 5 → 6T → 7 → 9: môn 'XYZ' không tồn tại thì ném lỗi 400", async () => {
    examModel.findById.mockResolvedValue({ id: 3, title: 'Đề thi thử lần 1', subjectCode: 'LY' });
    subjectModel.findByCode.mockResolvedValue(null);

    await expect(updateExam(3, { subjectCode: 'XYZ' })).rejects.toMatchObject({
      statusCode: 400,
      message: 'Môn học không tồn tại',
      errors: { subjectCode: 'Môn học không tồn tại' },
    });
    expect(examModel.update).not.toHaveBeenCalled();
  });
});
