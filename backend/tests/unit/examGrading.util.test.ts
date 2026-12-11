import { gradeSingleQuestion, parseShortAnswerNumber, splitAcceptedAnswers } from '../../src/utils/examGrading.util';

describe('examGrading.util - gradeSingleQuestion (White-box Unit Tests)', () => {
  describe('Phần I: MCQ (Trắc nghiệm nhiều lựa chọn)', () => {
    it('chấm đúng đáp án chuẩn chữ hoa', () => {
      const res = gradeSingleQuestion({ type: 'MCQ', points: 0.25, correctAnswer: 'B' }, 'B');
      expect(res).toEqual({
        selected: 'B',
        isCorrect: true,
        earnedPoints: 0.25,
        maxPoints: 0.25,
      });
    });

    it('chuẩn hoá khoảng trắng và chữ thường khi so khớp đáp án', () => {
      const res = gradeSingleQuestion({ type: 'MCQ', points: 0.25, correctAnswer: ' c ' }, '  c  ');
      expect(res.selected).toBe('C');
      expect(res.isCorrect).toBe(true);
      expect(res.earnedPoints).toBe(0.25);
    });

    it('chấm sai khi chọn sai phương án', () => {
      const res = gradeSingleQuestion({ type: 'MCQ', points: 0.25, correctAnswer: 'A' }, 'D');
      expect(res.isCorrect).toBe(false);
      expect(res.earnedPoints).toBe(0);
    });

    it('trả 0 điểm và selected = null khi bỏ trống hoặc sai kiểu dữ liệu', () => {
      const resNull = gradeSingleQuestion({ type: 'MCQ', points: 0, correctAnswer: 'A' }, null);
      expect(resNull).toEqual({
        selected: null,
        isCorrect: false,
        earnedPoints: 0,
        maxPoints: 0.25, // fallback mặc định khi points = 0
      });

      const resNum = gradeSingleQuestion({ type: 'MCQ', points: 0.25, correctAnswer: '' }, 123);
      expect(resNum.selected).toBeNull();
      expect(resNum.isCorrect).toBe(false);
    });
  });

  describe('Phần II: TRUE_FALSE (Trắc nghiệm Đúng/Sai - thang điểm 0 / 0.1 / 0.25 / 0.5 / 1.0)', () => {
    const q = {
      type: 'TRUE_FALSE' as const,
      points: 1.0,
      correctAnswer: { a: true, b: false, c: true, d: false },
    };

    it('đúng 0/4 ý -> 0 điểm, isCorrect = false', () => {
      const res = gradeSingleQuestion(q, { a: false, b: true, c: false, d: true });
      expect(res.correctCount).toBe(0);
      expect(res.earnedPoints).toBe(0);
      expect(res.isCorrect).toBe(false);
    });

    it('đúng 1/4 ý -> 0.1 điểm', () => {
      const res = gradeSingleQuestion(q, { a: true, b: true, c: false, d: true });
      expect(res.correctCount).toBe(1);
      expect(res.earnedPoints).toBe(0.1);
      expect(res.isCorrect).toBe(false);
    });

    it('đúng 2/4 ý -> 0.25 điểm', () => {
      const res = gradeSingleQuestion(q, { a: true, b: false, c: false, d: true });
      expect(res.correctCount).toBe(2);
      expect(res.earnedPoints).toBe(0.25);
      expect(res.isCorrect).toBe(false);
    });

    it('đúng 3/4 ý -> 0.5 điểm', () => {
      const res = gradeSingleQuestion(q, { a: true, b: false, c: true, d: true });
      expect(res.correctCount).toBe(3);
      expect(res.earnedPoints).toBe(0.5);
      expect(res.isCorrect).toBe(false);
    });

    it('đúng 4/4 ý -> 1.0 điểm, isCorrect = true', () => {
      const res = gradeSingleQuestion(q, { a: true, b: false, c: true, d: false });
      expect(res.correctCount).toBe(4);
      expect(res.earnedPoints).toBe(1.0);
      expect(res.isCorrect).toBe(true);
    });

    it('xử lý an toàn khi userAnswer bỏ trống (undefined/null) hoặc points = 0', () => {
      const res = gradeSingleQuestion(
        { type: 'TRUE_FALSE', points: 0, correctAnswer: null as unknown as Record<string, boolean> },
        undefined
      );
      expect(res.correctCount).toBe(0);
      expect(res.earnedPoints).toBe(0);
      expect(res.maxPoints).toBe(1.0);
    });
  });

  describe('Phần III: SHORT_ANSWER (Trả lời ngắn)', () => {
    it('so khớp số thực tương đương (3.5 và 3.50)', () => {
      const res = gradeSingleQuestion({ type: 'SHORT_ANSWER', points: 0.5, correctAnswer: '3.5' }, '3.50');
      expect(res).toEqual({
        selected: '3.50',
        isCorrect: true,
        earnedPoints: 0.5,
        maxPoints: 0.5,
      });
    });

    it('so khớp số âm và dạng number đầu vào', () => {
      const res = gradeSingleQuestion({ type: 'SHORT_ANSWER', points: 0.5, correctAnswer: '-12.5' }, -12.5);
      expect(res.isCorrect).toBe(true);
      expect(res.earnedPoints).toBe(0.5);
    });

    it('chấm sai khi lệch số vượt ngưỡng 1e-6', () => {
      const res = gradeSingleQuestion({ type: 'SHORT_ANSWER', points: 0.5, correctAnswer: '3.5' }, '3.51');
      expect(res.isCorrect).toBe(false);
      expect(res.earnedPoints).toBe(0);
    });

    it('so khớp chuỗi không phân biệt hoa thường khi không phải số', () => {
      const res = gradeSingleQuestion({ type: 'SHORT_ANSWER', points: 0.5, correctAnswer: 'NaCl' }, '  nacl ');
      expect(res.isCorrect).toBe(true);
      expect(res.earnedPoints).toBe(0.5);
    });

    it('trả 0 điểm khi bỏ trống và fallback maxPoints = 0.5', () => {
      const res = gradeSingleQuestion({ type: 'SHORT_ANSWER', points: 0, correctAnswer: '10' }, null);
      expect(res.selected).toBe('');
      expect(res.isCorrect).toBe(false);
      expect(res.earnedPoints).toBe(0);
      expect(res.maxPoints).toBe(0.5);
    });

    describe('dấu phẩy thập phân (đáp án của Bộ ghi dạng 3,25)', () => {
      const sa = (correctAnswer: string, answer: unknown) =>
        gradeSingleQuestion({ type: 'SHORT_ANSWER', points: 0.5, correctAnswer }, answer).isCorrect;

      it('chấm đúng khi học sinh nhập dấu phẩy hoặc dấu chấm', () => {
        expect(sa('3,25', '3,25')).toBe(true);
        expect(sa('3,25', '3.25')).toBe(true);
        expect(sa('3.25', '3,25')).toBe(true);
        expect(sa('0,85', '0,850')).toBe(true);
        expect(sa('-1,5', ' -1,5 ')).toBe(true);
      });

      it('chấm SAI khi chỉ trùng phần nguyên (lỗi cũ của parseFloat: "3,29" -> 3)', () => {
        expect(sa('3,25', '3,29')).toBe(false);
        expect(sa('1,04', '1,4')).toBe(false);
        expect(sa('96,5', '96')).toBe(false);
        expect(sa('3,25', '3')).toBe(false);
      });

      it('không chấp nhận chuỗi chỉ bắt đầu bằng số đúng', () => {
        expect(sa('10', '10abc')).toBe(false);
        expect(sa('10', '10,5,1')).toBe(false);
      });
    });

    describe('nhiều đáp án được chấp nhận (vd Vật lý câu 28: "8000; 8002")', () => {
      const sa = (correctAnswer: string, answer: unknown) =>
        gradeSingleQuestion({ type: 'SHORT_ANSWER', points: 0.5, correctAnswer }, answer).isCorrect;

      it('chấp nhận mọi đáp án ngăn cách bằng dấu chấm phẩy', () => {
        expect(sa('8000; 8002', '8000')).toBe(true);
        expect(sa('8000; 8002', '8002')).toBe(true);
        expect(sa('8000;8002', '8001')).toBe(false);
      });

      it('bỏ qua ghi chú trong ngoặc của dữ liệu cũ, vẫn chấm đúng đáp án chính', () => {
        const legacy = '8000 (có thể chấp nhận 8002 tùy cách làm tròn trung gian)';
        expect(sa(legacy, '8000')).toBe(true);
        expect(sa(legacy, '8001')).toBe(false);
      });

      it('đáp án rỗng hoặc chỉ có dấu ; thì không bao giờ chấm đúng', () => {
        expect(sa('', '')).toBe(false);
        expect(sa(';', '')).toBe(false);
      });
    });
  });

  describe('parseShortAnswerNumber / splitAcceptedAnswers', () => {
    it('đọc số chặt chẽ, nhận cả dấu phẩy', () => {
      expect(parseShortAnswerNumber('3,25')).toBe(3.25);
      expect(parseShortAnswerNumber(' 1 008 ')).toBe(1008);
      expect(parseShortAnswerNumber('.5')).toBe(0.5);
      expect(parseShortAnswerNumber('3,29abc')).toBeNaN();
      expect(parseShortAnswerNumber('')).toBeNaN();
    });

    it('tách đáp án và bỏ ghi chú trong ngoặc', () => {
      expect(splitAcceptedAnswers('8000; 8002')).toEqual(['8000', '8002']);
      expect(splitAcceptedAnswers('4800 (ghi chú)')).toEqual(['4800']);
      expect(splitAcceptedAnswers(null)).toEqual([]);
    });
  });
});
