export {};

jest.mock('../../../src/models/practice.model', () => ({
  findTopic: jest.fn(),
  pickRandomByTopic: jest.fn(),
}));

const practiceModel = require('../../../src/models/practice.model');
const { startTopicPractice } = require('../../../src/services/practice.service');

// parseJsonField không được export: gọi qua startTopicPractice -> toPublic,
// nơi options = parseJsonField(q.options_json) || [] với câu MCQ.
async function optionsOf(optionsJson: unknown) {
  practiceModel.findTopic.mockResolvedValue({ id: 1, name: 'Hàm số', subject_code: 'TOAN' });
  const row: Record<string, unknown> = { id: 10, type: 'MCQ', content: 'Câu hỏi mẫu', image_url: null };
  if (optionsJson !== undefined) row.options_json = optionsJson;
  practiceModel.pickRandomByTopic.mockResolvedValue([row]);
  const result = await startTopicPractice(1, 'EASY', 1);
  return result.questions[0].options;
}

describe('parseJsonField - kiểm thử hộp trắng theo đường cơ bản', () => {
  it('P1 (pilot) 1F → 2F → 4T → 5T → 6 → 9: chuỗi JSON hợp lệ thì trả về mảng đã đọc', async () => {
    expect(await optionsOf('["A","B","C","D"]')).toEqual(['A', 'B', 'C', 'D']);
  });

  it('P2 1T → 3 → 9: field = null thì trả về null (toPublic đổi thành [])', async () => {
    expect(await optionsOf(null)).toEqual([]);
  });

  it('P3 1F → 2T → 3 → 9: field = undefined thì trả về null (toPublic đổi thành [])', async () => {
    expect(await optionsOf(undefined)).toEqual([]);
  });

  it('P4 1F → 2F → 4F → 8 → 9: field đã là mảng thì trả về nguyên mảng đó', async () => {
    const arr = ['A', 'B', 'C', 'D'];
    expect(await optionsOf(arr)).toBe(arr);
  });

  it("P5 1F → 2F → 4T → 5F → 7 → 9: chuỗi 'A;B;C;D' không phải JSON thì trả về nguyên chuỗi", async () => {
    expect(await optionsOf('A;B;C;D')).toBe('A;B;C;D');
  });
});
