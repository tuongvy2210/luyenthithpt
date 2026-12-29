/**
 * Đo metric 3.1 trên 15 hồ sơ học sinh giả lập (xem profiles.ts). Chạy: npm run test:recommendation
 *
 * Gọi đúng hàm getRecommendations / generatePlan của hệ thống; chỉ thay phần đọc/ghi CSDL bằng
 * dữ liệu giả lập, nên không cần .env, không chạm CSDL và không gọi OpenAI.
 * Kết quả ghi vào tests/evaluation/reports/ (HTML để xem, JSON kèm toàn bộ câu trả lời của 15 hồ sơ).
 */
import fs from 'fs';
import path from 'path';
import { buildProfiles, Profile, SITUATION_LABEL, TOPICS } from './profiles';

jest.mock('../../src/models/subject.model', () => ({ findByCode: jest.fn() }));
jest.mock('../../src/models/topic.model', () => ({ findAllWithQuestions: jest.fn() }));
jest.mock('../../src/models/recommendation.model', () => ({ getAnswerHistory: jest.fn() }));
jest.mock('../../src/models/setting.model', () => ({ findAllSettings: async () => ({}) }));
jest.mock('../../src/models/studyPlan.model', () => ({ create: jest.fn(), findLatest: jest.fn() }));
jest.mock('../../src/ai/llmPlanner', () => ({ isEnabled: () => false, planWithLlm: jest.fn(), logPlanCall: jest.fn() }));

const subjectModel = require('../../src/models/subject.model');
const topicModel = require('../../src/models/topic.model');
const recommendationModel = require('../../src/models/recommendation.model');
const studyPlanModel = require('../../src/models/studyPlan.model');
const { getRecommendations, generatePlan } = require('../../src/services/recommendation.service');

const NOW = new Date('2026-12-15T01:00:00Z');
const MAIN_SEED = 2025; // bộ 15 hồ sơ chính thức
const STABILITY_RUNS = 1000; // số bộ 15 hồ sơ khác dùng để kiểm tra kết quả có ổn định không
const TOP_K = 3;
const DAY_MS = 86_400_000;

const pct = (part: number, total: number) => (total ? (part / total) * 100 : 0);
const vn = (n: number) => n.toFixed(1).replace('.', ',');
const nameOf = (id: number) => TOPICS.find((t) => t.id === id)!.name;

function load(profile: Profile) {
  recommendationModel.getAnswerHistory.mockResolvedValue(profile.answers);
}

/**
 * Cách xếp hạng thông thường: tỉ lệ đúng thô thấp hơn xếp trước.
 * Chủ đề chưa làm không có tỉ lệ đúng nên mặc định đứng cuối; untriedFirst = true coi như đúng 0% (đứng đầu).
 */
function rankByRawAccuracy(profile: Profile, untriedFirst = false): number[] {
  const score = (topicId: number) => {
    const rows = profile.answers.filter((a) => a.topic_id === topicId);
    if (!rows.length) return untriedFirst ? -1 : 101;
    return pct(rows.filter((a) => a.is_correct).length, rows.length);
  };
  return TOPICS.map((t) => t.id).sort((a, b) => score(a) - score(b) || a - b);
}

async function rankAll(profiles: Profile[]) {
  const rows: Array<{ profile: Profile; recs: any; system: number; raw: number; rawUntriedFirst: number }> = [];
  for (const p of profiles) {
    load(p);
    const recs = await getRecommendations(1, 'TOAN');
    const place = (ids: number[]) => ids.indexOf(p.targetTopicId) + 1;
    rows.push({
      profile: p,
      recs,
      system: place(recs.map((r: any) => r.topicId)),
      raw: place(rankByRawAccuracy(p)),
      rawUntriedFirst: place(rankByRawAccuracy(p, true)),
    });
  }
  return rows;
}

const hits = (places: number[]) => places.filter((p) => p <= TOP_K).length;

/** Tính lại số liệu từ câu trả lời gốc rồi so với từng con số hệ thống nêu trong lời khuyên */
function checkAdvice(profile: Profile, rec: any): string[] {
  const errors: string[] = [];
  const rows = profile.answers.filter((a) => a.topic_id === rec.topicId);
  const text: string = rec.reasons.join(' ');
  const close = (shown: number, real: number) => Math.abs(shown - real) <= 1;

  if (rec.totalAnswered !== rows.length) errors.push('sai tổng số câu đã làm');
  if (!rows.length) {
    if (rec.accuracy !== null || !text.includes('chưa làm câu hỏi nào')) errors.push('không báo chủ đề chưa làm');
    return errors;
  }

  const correct = rows.filter((a) => a.is_correct).length;
  if (!close(rec.accuracy, pct(correct, rows.length))) errors.push('sai tỉ lệ đúng');
  const shown = text.match(/đúng (\d+)\/(\d+) câu, (\d+)%/);
  if (!shown) errors.push('thiếu số câu đúng');
  else if (+shown[1] !== correct || +shown[2] !== rows.length || !close(+shown[3], pct(correct, rows.length))) {
    errors.push('sai số câu đúng hoặc phần trăm trong lời giải thích');
  }

  const days = (NOW.getTime() - Math.max(...rows.map((a) => a.submitted_at.getTime()))) / DAY_MS;
  const shownDays = text.match(/Đã (\d+) ngày chưa ôn/);
  if (Boolean(shownDays) !== days >= 14) errors.push('báo thiếu hoặc thừa số ngày chưa ôn');
  if (shownDays && +shownDays[1] !== Math.floor(days)) errors.push('sai số ngày chưa ôn');

  const hard = rows.filter((a) => a.difficulty === 'HARD');
  const hardAcc = pct(hard.filter((a) => a.is_correct).length, hard.length);
  const shownHard = text.match(/Chỉ đúng (\d+)% các câu khó/);
  if (Boolean(shownHard) !== (hard.length >= 3 && hardAcc < 40)) errors.push('báo thiếu hoặc thừa tỉ lệ câu khó');
  if (shownHard && !close(+shownHard[1], hardAcc)) errors.push('sai tỉ lệ câu khó');
  return errors;
}

function checkPlan(plan: any, totalDays: number): string[] {
  const errors: string[] = [];
  if (plan.days.length !== totalDays || plan.days.some((d: any, i: number) => d.day !== i + 1)) errors.push('không đủ số ngày');
  plan.days.forEach((d: any, i: number) => {
    if (d.topicId !== null && i >= 2 && plan.days[i - 1].topicId === d.topicId && plan.days[i - 2].topicId === d.topicId) {
      errors.push(`chủ đề ${d.topicId} lặp quá 2 ngày liên tiếp ở ngày ${d.day}`);
    }
  });
  return errors;
}

describe('Metric 3.1: gợi ý ôn tập trên 15 hồ sơ giả lập', () => {
  const report: any = {};
  let official: Awaited<ReturnType<typeof rankAll>>;

  beforeAll(async () => {
    jest.useFakeTimers({ now: NOW, doNotFake: ['nextTick', 'setImmediate', 'queueMicrotask'] });
  });

  beforeEach(async () => {
    subjectModel.findByCode.mockResolvedValue({ code: 'TOAN', name: 'Toán học' });
    topicModel.findAllWithQuestions.mockResolvedValue(TOPICS);
    studyPlanModel.create.mockResolvedValue(1);
    official ??= await rankAll(buildProfiles(MAIN_SEED, NOW));
  });

  afterAll(() => {
    jest.useRealTimers();
    writeReport(report, official);
  });

  it('bộ hồ sơ đúng mô tả: 15 hồ sơ, 9 chủ đề, mỗi hồ sơ 60–120 câu', () => {
    expect(official).toHaveLength(15);
    for (const { profile, recs } of official) {
      expect(recs).toHaveLength(9);
      expect(profile.answers.length).toBeGreaterThanOrEqual(60);
      expect(profile.answers.length).toBeLessThanOrEqual(120);
    }
  });

  it('ghi nhận độ ổn định trên nhiều bộ hồ sơ khác (chỉ để tham khảo, không có ngưỡng)', async () => {
    let passed = 0;
    let system = 0;
    let raw = 0;
    let rawUntriedFirst = 0;
    const missed: Record<string, number> = {};
    for (let seed = 1; seed <= STABILITY_RUNS; seed += 1) {
      const rows = await rankAll(buildProfiles(seed, NOW));
      const s = hits(rows.map((r) => r.system));
      const b = hits(rows.map((r) => r.raw));
      system += s;
      raw += b;
      rawUntriedFirst += hits(rows.map((r) => r.rawUntriedFirst));
      if (s >= 14 && pct(s - b, 15) >= 20) passed += 1;
      for (const r of rows) if (r.system > TOP_K) missed[r.profile.situation] = (missed[r.profile.situation] ?? 0) + 1;
    }
    const total = STABILITY_RUNS * 15;
    report.stability = {
      runs: STABILITY_RUNS,
      systemAvg: pct(system, total),
      rawAvg: pct(raw, total),
      rawUntriedFirstAvg: pct(rawUntriedFirst, total),
      runsMeetingTarget: pct(passed, STABILITY_RUNS),
      hitRateBySituation: Object.fromEntries(
        Object.keys(SITUATION_LABEL).map((k) => [k, 100 - pct(missed[k] ?? 0, STABILITY_RUNS * 3)])
      ),
    };
  }, 120_000);

  it('chủ đề đáng lo nhất nằm trong top 3: ít nhất 14/15 và hơn cách xếp thông thường 20 điểm phần trăm', () => {
    const system = hits(official.map((r) => r.system));
    const raw = hits(official.map((r) => r.raw));
    const rawUntriedFirst = hits(official.map((r) => r.rawUntriedFirst));
    const gap = pct(system - raw, 15);
    report.ranking = { system, raw, rawUntriedFirst, gap, passed: system >= 14 && gap >= 20 };
    expect(system).toBeGreaterThanOrEqual(14);
    expect(gap).toBeGreaterThanOrEqual(20);
  });

  it('135/135 lời khuyên nêu đúng số liệu làm bài', () => {
    const wrong = official.flatMap(({ profile, recs }) =>
      recs.flatMap((r: any) => {
        const errors = checkAdvice(profile, r);
        return errors.length ? [`Hồ sơ ${profile.id}, chủ đề ${r.topicId}: ${errors.join('; ')}`] : [];
      })
    );
    const total = official.reduce((s, r) => s + r.recs.length, 0);
    report.advice = { total, correct: total - wrong.length, wrong, passed: total === 135 && wrong.length === 0 };
    expect(total).toBe(135);
    expect(wrong).toEqual([]);
  });

  it('lộ trình 7 ngày và 30 ngày: đủ ngày, không lặp một chủ đề quá 2 ngày liên tiếp', async () => {
    const wrong: string[] = [];
    let total = 0;
    for (const { profile } of official) {
      load(profile);
      for (const days of [7, 30]) {
        const errors = checkPlan(await generatePlan(1, 'TOAN', { days }), days);
        total += 1;
        if (errors.length) wrong.push(`Hồ sơ ${profile.id}, ${days} ngày: ${errors.join('; ')}`);
      }
    }
    report.plans = { total, correct: total - wrong.length, wrong, passed: wrong.length === 0 };
    expect(wrong).toEqual([]);
  });
});

function writeReport(report: any, rows: Awaited<ReturnType<typeof rankAll>>) {
  const { ranking, advice, plans, stability } = report;
  if (!ranking || !advice || !plans || !stability) return; // chạy dở hoặc chỉ chạy một phần
  const dir = path.join(__dirname, 'reports');
  fs.mkdirSync(dir, { recursive: true });

  const profiles = rows.map((r) => ({
    id: r.profile.id,
    situation: SITUATION_LABEL[r.profile.situation],
    severity: r.profile.severity,
    questions: r.profile.answers.length,
    targetTopic: nameOf(r.profile.targetTopicId),
    systemRank: r.system,
    rawAccuracyRank: r.raw,
    rawAccuracyRankUntriedFirst: r.rawUntriedFirst,
    recommendations: r.recs.map((x: any) => ({
      topic: x.topicName, priorityScore: x.priorityScore, mastery: x.mastery, accuracy: x.accuracy, reasons: x.reasons,
    })),
    answers: r.profile.answers,
  }));
  fs.writeFileSync(
    path.join(dir, 'recommendation-summary.json'),
    JSON.stringify({ measuredAt: new Date().toISOString(), seed: MAIN_SEED, ...report, profiles }, null, 2)
  );

  const mark = (ok: boolean) => `<td class="${ok ? 'ok' : 'bad'}">${ok ? 'Đạt' : 'Chưa đạt'}</td>`;
  const rank = (n: number) => `<td class="${n <= TOP_K ? 'ok' : 'bad'}">${n}</td>`;
  const html = `<!doctype html><html lang="vi"><meta charset="utf-8"><title>Đo gợi ý ôn tập trên 15 hồ sơ giả lập</title>
<style>body{font:15px/1.5 system-ui,sans-serif;max-width:1000px;margin:32px auto;padding:0 16px;color:#1f2937}
table{border-collapse:collapse;width:100%;margin:12px 0 28px}th,td{border:1px solid #d1d5db;padding:7px 10px;text-align:left}
th{background:#f3f4f6}.ok{color:#15803d;font-weight:600}.bad{color:#b91c1c;font-weight:600}</style>
<h1>Đo gợi ý ôn tập trên 15 hồ sơ giả lập</h1>
<p>Môn Toán, 9 chủ đề, seed ${MAIN_SEED}, đo ngày ${new Date().toLocaleDateString('vi-VN')}.</p>
<table><tr><th>Chỉ số</th><th>Ngưỡng</th><th>Kết quả</th><th></th></tr>
<tr><td>Chủ đề đáng lo nhất nằm trong top 3</td><td>≥ 14/15 và hơn cách thường ≥ 20 điểm %</td><td>${ranking.system}/15 (${vn(pct(ranking.system, 15))}%); cách thường ${ranking.raw}/15 (${vn(pct(ranking.raw, 15))}%); chênh ${vn(ranking.gap)} điểm %</td>${mark(ranking.passed)}</tr>
<tr><td>Lời khuyên nêu đúng số liệu</td><td>135/135</td><td>${advice.correct}/${advice.total}</td>${mark(advice.passed)}</tr>
<tr><td>Lộ trình mẫu 7 và 30 ngày đủ ngày, không lặp chủ đề quá 2 ngày liên tiếp</td><td>100%</td><td>${plans.correct}/${plans.total}</td>${mark(plans.passed)}</tr></table>
<h2>Thứ hạng của chủ đề đáng lo nhất trong từng hồ sơ</h2>
<table><tr><th>#</th><th>Tình huống</th><th>Mức độ</th><th>Số câu</th><th>Chủ đề đáng lo nhất</th><th>Hệ thống</th><th>Theo tỉ lệ đúng</th></tr>
${profiles.map((p) => `<tr><td>${p.id}</td><td>${p.situation}</td><td>${p.severity}</td><td>${p.questions}</td><td>${p.targetTopic}</td>${rank(p.systemRank)}${rank(p.rawAccuracyRank)}</tr>`).join('\n')}</table>
<h2>Độ ổn định trên ${stability.runs} bộ hồ sơ khác</h2>
<p>Hệ thống đúng trung bình ${vn(stability.systemAvg)}%, cách thường ${vn(stability.rawAvg)}%. Có ${vn(stability.runsMeetingTarget)}% số bộ đạt cả hai ngưỡng.</p>
<table><tr><th>Tình huống</th><th>Hệ thống đưa vào top 3</th></tr>
${Object.entries(stability.hitRateBySituation).map(([k, v]) => `<tr><td>${(SITUATION_LABEL as any)[k]}</td><td>${vn(v as number)}%</td></tr>`).join('\n')}</table>
<p>Cách thường không có tỉ lệ đúng cho chủ đề chưa làm nên xếp cuối. Nếu coi chủ đề chưa làm là đúng 0% (xếp đầu), cách thường đúng ${ranking.rawUntriedFirst}/15; trung bình ${vn(stability.rawUntriedFirstAvg)}% trên ${stability.runs} bộ.</p>
</html>`;
  fs.writeFileSync(path.join(dir, 'recommendation-report.html'), html);
}
