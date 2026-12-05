export {};

jest.mock('../../../src/models/subject.model', () => ({
  findByCode: jest.fn(),
}));
jest.mock('../../../src/models/topic.model', () => ({
  findById: jest.fn(),
  countQuestions: jest.fn(),
  deleteTopic: jest.fn(),
}));

const topicModel = require('../../../src/models/topic.model');
const { deleteTopic } = require('../../../src/services/topic.service');

describe('deleteTopic - kiểm thử hộp trắng theo đường cơ bản', () => {
  it('P1 (pilot) 1 → 2F → 4 → 5F → 7 → 8: chủ đề tồn tại, không còn câu hỏi thì xoá', async () => {
    topicModel.findById.mockResolvedValue({ id: 5, name: 'Hàm số', subjectCode: 'TOAN' });
    topicModel.countQuestions.mockResolvedValue(0);
    topicModel.deleteTopic.mockResolvedValue(undefined);

    await expect(deleteTopic(5)).resolves.toBeUndefined();
    expect(topicModel.deleteTopic).toHaveBeenCalledWith(5);
  });

  it('P2 1 → 2T → 3 → 8: không tìm thấy chủ đề thì ném lỗi 404', async () => {
    topicModel.findById.mockResolvedValue(null);

    await expect(deleteTopic(99)).rejects.toMatchObject({
      statusCode: 404,
      message: 'Không tìm thấy chủ đề',
    });
    expect(topicModel.countQuestions).not.toHaveBeenCalled();
    expect(topicModel.deleteTopic).not.toHaveBeenCalled();
  });

  it('P3 1 → 2F → 4 → 5T → 6 → 8: chủ đề còn 3 câu hỏi thì ném lỗi 400', async () => {
    topicModel.findById.mockResolvedValue({ id: 5, name: 'Hàm số', subjectCode: 'TOAN' });
    topicModel.countQuestions.mockResolvedValue(3);

    await expect(deleteTopic(5)).rejects.toMatchObject({
      statusCode: 400,
      message: 'Không thể xoá: còn 3 câu hỏi thuộc chủ đề này',
    });
    expect(topicModel.deleteTopic).not.toHaveBeenCalled();
  });
});
