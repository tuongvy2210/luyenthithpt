/**
 * Phân tích độ nhạy trọng số priority_score (0,55 / 0,15 / 0,15 / 0,15). Chạy: npm run test:recommendation
 *
 * Câu hỏi: đổi trọng số một chút thì gợi ý có đổi nhiều không? Với mỗi cấu hình trọng số, đo trên
 * cùng bộ 15 hồ sơ chính thức (seed 2025) và trên 200 bộ hồ sơ khác:
 * - Hit@3: chủ đề đáng lo nhất (đáp án chuẩn của hồ sơ) nằm trong top 3.
 * - Độ trùng top 3 so với cấu hình gốc (trung bình số chủ đề giống nhau, tối đa 3).
 * Không chạm CSDL, không gọi OpenAI. Kết quả ghi vào tests/evaluation/reports/weight-sensitivity.{json,md}.
 */
import fs from 'fs';
import path from 'path';
import { buildProfiles, Profile, SITUATION_LABEL, Situation, TOPICS } from './profiles';

jest.mock('../../src/models/subject.model', () => ({ findByCode: jest.fn() }));
jest.mock('../../src/models/topic.model', () => ({ findAllWithQuestions: jest.fn() }));
jest.mock('../../src/models/recommendation.model', () => ({ getAnswerHistory: jest.fn() }));
jest.mock('../../src/models/setting.model', () => ({ findAllSettings: async () => ({}) }));
jest.mock('../../src/models/studyPlan.model', () => ({ create: jest.fn(), findLatest: jest.fn() }));
jest.mock('../../src/ai/llmPlanner', () => ({ isEnabled: () => false, planWithLlm: jest.fn(), logPlanCall: jest.fn() }));

const subjectModel = require('../../src/models/subject.model');
const topicModel = require('../../src/models/topic.model');
const recommendationModel = require('../../src/models/recommendation.model');
const { getRecommendations, setPriorityWeights, DEFAULT_WEIGHTS } = require('../../src/services/recommendation.service');

type Weights = { weakness: number; recency: number; trend: number; hardGap: number };
const KEYS: Array<keyof Weights> = ['weakness', 'recency', 'trend', 'hardGap'];
const LABEL: Record<keyof Weights, string> = { weakness: 'điểm yếu', recency: 'lâu chưa ôn', trend: 'xu hướng', hardGap: 'câu khó' };

const NOW = new Date('2026-12-15T01:00:00Z');
const MAIN_SEED = 2025;
const EXTRA_RUNS = 200;
const TOP_K = 3;

/** Đổi một trọng số thêm delta, các trọng số còn lại co giãn theo tỉ lệ để tổng vẫn bằng 1 */
function shift(base: Weights, key: keyof Weights, delta: number): Weights {
  const target = Math.min(1, Math.max(0, base[key] + delta));
  const rest = 1 - base[key];
  const out = { ...base, [key]: target };
  for (const k of KEYS) if (k !== key) out[k] = rest ? (base[k] / rest) * (1 - target) : (1 - target) / 3;
  return out;
}

const r2 = (n: number) => Math.round(n * 100) / 100;
const fmtW = (w: Weights) => KEYS.map((k) => r2(w[k]).toFixed(2).replace('.', ',')).join(' / ');

function configs(): Array<{ name: string; w: Weights }> {
  const base = { ...DEFAULT_WEIGHTS } as Weights;
  const list = [{ name: 'Gốc', w: base }];
  for (const k of KEYS) for (const d of [-0.1, -0.05, 0.05, 0.1]) {
    list.push({ name: `${LABEL[k]} ${d > 0 ? '+' : '−'}${Math.abs(d).toFixed(2).replace('.', ',')}`, w: shift(base, k, d) });
  }
  list.push({ name: 'Bằng nhau', w: { weakness: 0.25, recency: 0.25, trend: 0.25, hardGap: 0.25 } });
  list.push({ name: 'Chỉ điểm yếu', w: { weakness: 1, recency: 0, trend: 0, hardGap: 0 } });
  list.push({ name: 'Bỏ điểm yếu', w: { weakness: 0, recency: 1 / 3, trend: 1 / 3, hardGap: 1 / 3 } });
  return list;
}

async function rankProfiles(profiles: Profile[]): Promise<number[][]> {
  const out: number[][] = [];
  for (const p of profiles) {
    recommendationModel.getAnswerHistory.mockResolvedValue(p.answers);
    const recs = await getRecommendations(1, 'TOAN');
    out.push(recs.map((r: any) => r.topicId));
  }
  return out;
}

function measure(profiles: Profile[], ranks: number[][], baseRanks: number[][]) {
  let hit = 0;
  let overlap = 0;
  const bySituation: Record<string, number> = {};
  profiles.forEach((p, i) => {
    const top = ranks[i].slice(0, TOP_K);
    const ok = top.includes(p.targetTopicId);
    if (ok) { hit += 1; bySituation[p.situation] = (bySituation[p.situation] ?? 0) + 1; }
    overlap += top.filter((id) => baseRanks[i].slice(0, TOP_K).includes(id)).length;
  });
  return { hit, overlap: overlap / profiles.length, bySituation };
}

describe('Độ nhạy trọng số priority_score', () => {
  const rows: any[] = [];

  beforeAll(() => {
    jest.useFakeTimers({ now: NOW, doNotFake: ['nextTick', 'setImmediate', 'queueMicrotask'] });
    subjectModel.findByCode.mockResolvedValue({ code: 'TOAN', name: 'Toán học' });
    topicModel.findAllWithQuestions.mockResolvedValue(TOPICS);
  });

  afterAll(() => {
    setPriorityWeights();
    jest.useRealTimers();
  });

  it('đo Hit@3 và độ trùng top 3 cho từng cấu hình trọng số', async () => {
    const main = buildProfiles(MAIN_SEED, NOW);
    const extra = Array.from({ length: EXTRA_RUNS }, (_, i) => buildProfiles(i + 1, NOW)).flat();
    const list = configs();

    setPriorityWeights();
    const baseMain = await rankProfiles(main);
    const baseExtra = await rankProfiles(extra);

    for (const c of list) {
      setPriorityWeights(c.w);
      const m = measure(main, await rankProfiles(main), baseMain);
      const e = measure(extra, await rankProfiles(extra), baseExtra);
      rows.push({
        name: c.name, weights: c.w,
        mainHit: m.hit, mainOverlap: m.overlap,
        extraHitPct: (e.hit / extra.length) * 100, extraOverlap: e.overlap,
        extraHitBySituation: Object.fromEntries(
          (Object.keys(SITUATION_LABEL) as Situation[]).map((s) => [s, ((e.bySituation[s] ?? 0) / (EXTRA_RUNS * 3)) * 100])
        ),
      });
    }
    setPriorityWeights();

    writeReport(rows);
    // Trọng số gốc phải giữ đúng kết quả đã công bố (metric 3.1: ít nhất 14/15)
    expect(rows[0].mainHit).toBeGreaterThanOrEqual(14);
  }, 300_000);
});

function writeReport(rows: any[]) {
  const dir = path.join(__dirname, 'reports');
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'weight-sensitivity.json'), JSON.stringify({ generatedAt: new Date().toISOString(), extraRuns: EXTRA_RUNS, rows }, null, 2));
  const vn = (n: number, d = 1) => n.toFixed(d).replace('.', ',');
  const sit = Object.keys(SITUATION_LABEL) as Situation[];
  const lines = [
    '# Độ nhạy trọng số priority_score',
    '',
    `Trọng số theo thứ tự: ${KEYS.map((k) => LABEL[k]).join(' / ')}. Bộ chính: 15 hồ sơ (seed ${MAIN_SEED}). Bộ thêm: ${EXTRA_RUNS} × 15 = ${EXTRA_RUNS * 15} hồ sơ.`,
    '',
    '| Cấu hình | Trọng số | Hit@3 (15 hồ sơ) | Trùng top 3 với gốc | Hit@3 bộ thêm | Trùng top 3 bộ thêm |',
    '|---|---|---|---|---|---|',
    ...rows.map((r) => `| ${r.name} | ${fmtW(r.weights)} | ${r.mainHit}/15 | ${vn(r.mainOverlap, 2)}/3 | ${vn(r.extraHitPct)}% | ${vn(r.extraOverlap, 2)}/3 |`),
    '',
    '## Hit@3 bộ thêm theo tình huống (%)',
    '',
    `| Cấu hình | ${sit.map((s) => SITUATION_LABEL[s]).join(' | ')} |`,
    `|---|${sit.map(() => '---').join('|')}|`,
    ...rows.map((r) => `| ${r.name} | ${sit.map((s) => vn(r.extraHitBySituation[s])).join(' | ')} |`),
    '',
  ];
  fs.writeFileSync(path.join(dir, 'weight-sensitivity.md'), lines.join('\n'));
}
