export {};

const {
  traceTopic,
  posterior,
  applyForgetting,
  DEFAULT_BKT_PARAMS,
  MASTERED_THRESHOLD,
} = require('../../src/ai/bkt');

const NOW = new Date('2026-12-01T00:00:00Z');
const DAY = 86_400_000;

let nextId = 1;
function obs(
  isCorrect: boolean,
  opts: { type?: string; difficulty?: string; daysAgo?: number; questionId?: number } = {}
) {
  return {
    questionId: opts.questionId ?? nextId++,
    type: opts.type ?? 'MCQ',
    difficulty: opts.difficulty ?? 'MEDIUM',
    isCorrect,
    answeredAt: new Date(NOW.getTime() - (opts.daysAgo ?? 0) * DAY),
  };
}

describe('BKT - Bayesian Knowledge Tracing', () => {
  it('chưa có câu trả lời nào thì xác suất đã nắm = pInit', () => {
    const r = traceTopic([], NOW);
    expect(r.pKnown).toBeCloseTo(DEFAULT_BKT_PARAMS.pInit);
    expect(r.observations).toBe(0);
    expect(r.mastered).toBe(false);
  });

  it('công thức Bayes: trả lời đúng làm tăng, trả lời sai làm giảm xác suất đã nắm', () => {
    // prior 0.3, guess 0.25, slip 0.1: đúng -> 0.27 / (0.27 + 0.175) ≈ 0.6067
    expect(posterior(0.3, true, 0.25, 0.1)).toBeCloseTo(0.27 / 0.445, 6);
    // sai -> 0.03 / (0.03 + 0.525) ≈ 0.054
    expect(posterior(0.3, false, 0.25, 0.1)).toBeCloseTo(0.03 / 0.555, 6);
  });

  it('trừ xác suất đoán mò: đúng câu trắc nghiệm (đoán được 25%) chứng minh ít hơn đúng câu trả lời ngắn', () => {
    const mcq = traceTopic([obs(true, { type: 'MCQ' })], NOW).pKnown;
    const short = traceTopic([obs(true, { type: 'SHORT_ANSWER' })], NOW).pKnown;
    expect(short).toBeGreaterThan(mcq);
  });

  it('độ khó: làm đúng câu khó tăng nhiều hơn câu dễ; làm sai câu dễ giảm nhiều hơn câu khó', () => {
    const okHard = traceTopic([obs(true, { difficulty: 'HARD' })], NOW).pKnown;
    const okEasy = traceTopic([obs(true, { difficulty: 'EASY' })], NOW).pKnown;
    expect(okHard).toBeGreaterThan(okEasy);

    const wrongEasy = traceTopic([obs(false, { difficulty: 'EASY' })], NOW).pKnown;
    const wrongHard = traceTopic([obs(false, { difficulty: 'HARD' })], NOW).pKnown;
    expect(wrongEasy).toBeLessThan(wrongHard);
  });

  it('làm lại cùng một câu chỉ được tính một nửa và được đếm là câu làm lại', () => {
    const twoDifferent = traceTopic([obs(true, { questionId: 1 }), obs(true, { questionId: 2 })], NOW);
    const sameTwice = traceTopic([obs(true, { questionId: 7 }), obs(true, { questionId: 7 })], NOW);
    expect(sameTwice.pKnown).toBeLessThan(twoDifferent.pKnown);
    expect(sameTwice.repeatedAnswers).toBe(1);
    expect(twoDifferent.repeatedAnswers).toBe(0);
  });

  it('câu không có mã (dữ liệu cũ) không bị coi là câu làm lại', () => {
    const r = traceTopic([obs(true, { questionId: null as any }), obs(true, { questionId: null as any })], NOW);
    expect(r.repeatedAnswers).toBe(0);
  });

  it('đường quên: lâu không ôn thì xác suất giảm dần về pInit, không giảm thấp hơn pInit', () => {
    expect(applyForgetting(0.9, 30)).toBeCloseTo(0.3 + 0.6 * 0.5, 6); // sau 1 chu kỳ bán rã còn một nửa phần vượt pInit
    expect(applyForgetting(0.9, 0)).toBe(0.9);
    expect(applyForgetting(0.1, 100)).toBe(0.1); // dưới pInit thì giữ nguyên

    const answers = Array.from({ length: 8 }, () => obs(true, { difficulty: 'HARD' }));
    const fresh = traceTopic(answers, NOW).pKnown;
    const later = traceTopic(answers, new Date(NOW.getTime() + 60 * DAY)).pKnown;
    expect(later).toBeLessThan(fresh);
    expect(later).toBeGreaterThan(DEFAULT_BKT_PARAMS.pInit);
  });

  it('làm đúng liên tục nhiều câu khác nhau thì đạt ngưỡng nắm vững 95%', () => {
    const answers = Array.from({ length: 10 }, () => obs(true, { type: 'SHORT_ANSWER', difficulty: 'MEDIUM' }));
    const r = traceTopic(answers, NOW);
    expect(r.pKnown).toBeGreaterThanOrEqual(MASTERED_THRESHOLD);
    expect(r.mastered).toBe(true);
  });

  it('chỉ đoán mò (đúng sai xen kẽ câu dễ) thì không đạt nắm vững', () => {
    const answers = Array.from({ length: 12 }, (_, i) => obs(i % 2 === 0, { difficulty: 'EASY', daysAgo: 12 - i }));
    const r = traceTopic(answers, NOW);
    expect(r.mastered).toBe(false);
    expect(r.pKnown).toBeLessThan(0.5);
  });

  it('không phụ thuộc thứ tự truyền vào: tự sắp theo thời gian làm bài', () => {
    const a = obs(false, { daysAgo: 3 });
    const b = obs(true, { daysAgo: 2 });
    const c = obs(true, { daysAgo: 1 });
    expect(traceTopic([c, a, b], NOW).pKnown).toBeCloseTo(traceTopic([a, b, c], NOW).pKnown, 10);
  });
});
