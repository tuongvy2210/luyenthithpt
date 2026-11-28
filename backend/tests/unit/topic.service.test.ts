export { };

jest.mock('../../src/models/subject.model', () => ({
  findByCode: jest.fn(),
}));
jest.mock('../../src/models/topic.model', () => ({
  findAll: jest.fn(),
  listPaginated: jest.fn(),
  isDuplicateName: jest.fn(),
  create: jest.fn(),
  findById: jest.fn(),
  update: jest.fn(),
  countQuestions: jest.fn(),
  deleteTopic: jest.fn(),
}));

const subjectModel = require('../../src/models/subject.model');
const topicModel = require('../../src/models/topic.model');
const topicService = require('../../src/services/topic.service');

describe('topic.service - Chủ đề', () => {
  it('getTopics và getTopicsPaginated chuyển tiếp tham số chính xác', async () => {
    topicModel.findAll.mockResolvedValue([{ id: 1, name: 'Hàm số' }]);
    topicModel.listPaginated.mockResolvedValue({ items: [], total: 0 });

    expect(await topicService.getTopics('TOAN', { sortBy: 'name', sortOrder: 'asc' })).toHaveLength(1);
    expect(topicModel.findAll).toHaveBeenCalledWith('TOAN', 'name', 'asc');
    expect(await topicService.getTopicsPaginated({ page: 1, limit: 10 })).toEqual({ items: [], total: 0 });
  });

  it('createTopic kiểm tra thiếu môn, thiếu tên, môn không tồn tại, trùng tên và tạo mới thành công', async () => {
    await expect(topicService.createTopic({ subjectCode: '', name: 'A' })).rejects.toMatchObject({ statusCode: 400 });
    await expect(topicService.createTopic({ subjectCode: 'TOAN', name: '  ' })).rejects.toMatchObject({ statusCode: 400 });

    subjectModel.findByCode.mockResolvedValueOnce(null);
    await expect(topicService.createTopic({ subjectCode: 'BAD', name: 'A' })).rejects.toMatchObject({ statusCode: 400 });

    subjectModel.findByCode.mockResolvedValueOnce({ code: 'TOAN' });
    topicModel.isDuplicateName.mockResolvedValueOnce(true);
    await expect(topicService.createTopic({ subjectCode: 'TOAN', name: 'Hàm số' })).rejects.toMatchObject({ statusCode: 400 });

    subjectModel.findByCode.mockResolvedValueOnce({ code: 'TOAN' });
    topicModel.isDuplicateName.mockResolvedValueOnce(false);
    topicModel.create.mockResolvedValueOnce({ id: 12, subjectCode: 'TOAN', name: 'Tích phân' });

    const created = await topicService.createTopic({ subjectCode: ' toan ', name: ' Tích phân ' });
    expect(topicModel.create).toHaveBeenCalledWith({ subjectCode: 'TOAN', name: 'Tích phân' });
    expect(created.id).toBe(12);
  });

  it('updateTopic kiểm tra tên rỗng, 404, trùng tên và cập nhật thành công', async () => {
    await expect(topicService.updateTopic(1, '  ')).rejects.toMatchObject({ statusCode: 400 });

    topicModel.findById.mockResolvedValueOnce(null);
    await expect(topicService.updateTopic(99, 'Mới')).rejects.toMatchObject({ statusCode: 404 });

    topicModel.findById.mockResolvedValueOnce({ id: 1, subjectCode: 'TOAN' });
    topicModel.isDuplicateName.mockResolvedValueOnce(true);
    await expect(topicService.updateTopic(1, 'Trùng')).rejects.toMatchObject({ statusCode: 400 });

    topicModel.findById.mockResolvedValueOnce({ id: 1, subjectCode: 'TOAN' });
    topicModel.isDuplicateName.mockResolvedValueOnce(false);
    topicModel.update.mockResolvedValueOnce({ id: 1, name: 'Tên mới' });

    expect((await topicService.updateTopic(1, ' Tên mới ')).name).toBe('Tên mới');
  });

  it('deleteTopic chặn 404, chặn xoá khi còn câu hỏi (400) và xoá thành công khi không còn câu hỏi', async () => {
    topicModel.findById.mockResolvedValueOnce(null);
    await expect(topicService.deleteTopic(99)).rejects.toMatchObject({ statusCode: 404 });

    topicModel.findById.mockResolvedValueOnce({ id: 1 });
    topicModel.countQuestions.mockResolvedValueOnce(5);
    await expect(topicService.deleteTopic(1)).rejects.toMatchObject({ statusCode: 400 });

    topicModel.findById.mockResolvedValueOnce({ id: 1 });
    topicModel.countQuestions.mockResolvedValueOnce(0);
    await topicService.deleteTopic(1);
    expect(topicModel.deleteTopic).toHaveBeenCalledWith(1);
  });
});
