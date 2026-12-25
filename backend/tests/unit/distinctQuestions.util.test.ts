export {};

const { pickDistinct } = require('../../src/utils/distinctQuestions.util');

const mcq = (id: number, content: string, texts: string[], correct: string, extra = {}) => ({
  id, type: 'MCQ', content, difficulty: 'MEDIUM',
  options_json: ['A', 'B', 'C', 'D'].map((key, i) => ({ key, text: texts[i] })),
  correct_answer_json: correct, ...extra,
});
const ids = (rows: any[]) => rows.map((r) => r.id);

describe('distinctQuestions.util - Không lặp câu cùng nội dung khi luyện tập', () => {
  it('trắc nghiệm đảo thứ tự phương án vẫn là một câu', () => {
    const rows = [
      mcq(1, 'Tập nghiệm của $\\sin x=0$ là', ['p', 'q', 'r', 's'], 'C'),
      mcq(2, 'Tập nghiệm  của $\\sin x = 0$ là', ['r', 's', 'p', 'q'], 'A'),
      mcq(3, 'Tập nghiệm của $\\sin x=1$ là', ['p', 'q', 'r', 's'], 'C'),
    ];
    expect(ids(pickDistinct(rows, 10))).toEqual([1, 3]);
  });

  it('Đúng/Sai đảo thứ tự ý vẫn là một câu; đọc được cả cột JSON dạng chuỗi', () => {
    const tf = (id: number, texts: string[], answer: object) => ({
      id, type: 'TRUE_FALSE', content: 'Xét hàm số', difficulty: 'HARD',
      statements_json: JSON.stringify(['a', 'b', 'c', 'd'].map((key, i) => ({ key, text: texts[i] }))),
      correct_answer_json: JSON.stringify(answer),
    });
    const rows = [
      tf(1, ['m', 'n', 'p', 'q'], { a: true, b: false, c: true, d: false }),
      tf(2, ['n', 'm', 'q', 'p'], { a: false, b: true, c: false, d: true }),
    ];
    expect(ids(pickDistinct(rows, 10))).toEqual([1]);
  });

  it('giống chữ nhưng đáp án khác (đề có hình khác nhau) thì giữ cả hai câu', () => {
    const rows = [mcq(1, 'Cho đồ thị như hình', ['1', '2', '3', '4'], 'A'), mcq(2, 'Cho đồ thị như hình', ['1', '2', '3', '4'], 'B')];
    expect(ids(pickDistinct(rows, 10))).toEqual([1, 2]);
  });

  it('ưu tiên đúng độ khó, thiếu mới lấy thêm độ khó khác, và không vượt quá số câu yêu cầu', () => {
    const rows = [
      mcq(1, 'Câu 1', ['1', '2', '3', '4'], 'A'),
      mcq(2, 'Câu 2', ['1', '2', '3', '4'], 'A', { difficulty: 'EASY' }),
      mcq(3, 'Câu 3', ['1', '2', '3', '4'], 'A'),
    ];
    expect(ids(pickDistinct(rows, 2, 'EASY'))).toEqual([2, 1]);
  });
});
