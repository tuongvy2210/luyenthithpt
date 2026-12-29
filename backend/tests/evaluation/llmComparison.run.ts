/**
 * So sánh lộ trình do LLM sắp xếp với lộ trình mẫu (rule-based) trên 15 hồ sơ giả lập.
 *
 * GỌI OPENAI THẬT, TỐN TIỀN: không chạy cùng npm test / npm run test:recommendation.
 * Chạy: npm run eval:llm   (cần OPENAI_API_KEY trong backend/.env)
 *
 * Mỗi hồ sơ tạo 2 lộ trình (7 ngày và 30 ngày, 45 phút/ngày) bằng đúng hàm generatePlan của hệ thống.
 * Số câu mỗi chủ đề lấy đúng số câu khác nhau đang có trong CSDL thật (đếm ngày 27/12/2026), không giả định.
 * Lộ trình mẫu dựng bằng buildRuleBasedDays trên cùng bảng xếp hạng. Không chạm CSDL (đọc/ghi được giả lập).
 * Kết quả: tests/evaluation/reports/llm-comparison.{json,md} (không có thông tin cá nhân, không có khóa API).
 */
import fs from 'fs';
import path from 'path';
import { buildProfiles, TOPICS } from './profiles';
import { minutesPerQuestion } from '../../src/utils/studyTime';

jest.mock('../../src/models/subject.model', () => ({ findByCode: jest.fn() }));
jest.mock('../../src/models/topic.model', () => ({ findAllWithQuestions: jest.fn() }));
jest.mock('../../src/models/recommendation.model', () => ({ getAnswerHistory: jest.fn() }));
jest.mock('../../src/models/setting.model', () => ({ findAllSettings: async () => ({}) }));
jest.mock('../../src/models/studyPlan.model', () => ({ create: jest.fn(), findLatest: jest.fn() }));

const subjectModel = require('../../src/models/subject.model');
const topicModel = require('../../src/models/topic.model');
const recommendationModel = require('../../src/models/recommendation.model');
const studyPlanModel = require('../../src/models/studyPlan.model');
const logger = require('../../src/utils/logger').default;
const llmPlanner = require('../../src/ai/llmPlanner');
const { generatePlan, getRecommendations, buildRuleBasedDays } = require('../../src/services/recommendation.service');

const MAIN_SEED = 2025;
const MINUTES = 45;
const LENGTHS = [7, 30];
const SUBJECT = 'TOAN';
const MPQ = minutesPerQuestion(SUBJECT); // Toán: 90 phút / 22 câu
/** Số câu khác nhau từng chủ đề Toán trong CSDL thật (topicModel.findAllWithQuestions, đếm ngày 27/12/2026) */
const REAL_COUNTS: Record<string, number> = {
  'Hàm số, bất phương trình và quy hoạch tuyến tính': 6,
  'Lượng giác, vectơ và hình học phẳng': 2,
  'Dãy số và giới hạn': 4,
  'Đạo hàm và khảo sát hàm số': 19,
  'Mũ và Lôgarit': 9,
  'Nguyên hàm và Tích phân': 15,
  'Hình học không gian': 16,
  'Toạ độ trong không gian Oxyz': 25,
  'Tổ hợp, Xác suất và Thống kê': 22,
};
const REAL_TOPICS = TOPICS.map((t) => ({ ...t, availableQuestions: REAL_COUNTS[t.name] }));
const ONLY = Number(process.env.LLM_EVAL_LIMIT) || 15; // LLM_EVAL_LIMIT=1 để chạy thử 1 hồ sơ

type Day = { day: number; topicId: number | null; questionCount: number; reviewMinutes?: number };

/** Đo một lộ trình: các ràng buộc hậu kiểm, khớp số phút, độ phủ chủ đề yếu */
function measure(days: Day[], totalDays: number, recs: any[]) {
  let valid = true;
  let error: string | null = null;
  try {
    llmPlanner.validatePlan(
      { summary: '', tips: [], days: days.map((d: any) => ({ ...d, activity: d.activity || 'x', reason: d.reason ?? null })) },
      totalDays, recs, MINUTES, SUBJECT,
    );
  } catch (e: any) { valid = false; error = e.message; }
  const topicDays = days.filter((d) => d.topicId !== null);
  const practice = (d: Day) => d.questionCount * MPQ;
  const total = (d: Day) => practice(d) + (d.reviewMinutes ?? 0);
  const within = (pctTol: number) => topicDays.filter((d) => Math.abs(total(d) - MINUTES) <= MINUTES * pctTol).length;
  const avg = (f: (d: Day) => number) => topicDays.reduce((a, d) => a + f(d), 0) / (topicDays.length || 1);
  const top3 = new Set(recs.slice(0, 3).map((r: any) => r.topicId));
  const top1 = recs[0].topicId;
  return {
    valid, error,
    topicDays: topicDays.length,
    minutesWithin10: within(0.1), minutesWithin20: within(0.2),
    avgMinutes: avg(total), avgPracticeMinutes: avg(practice), avgReviewMinutes: avg((d) => d.reviewMinutes ?? 0),
    reviewDays: topicDays.filter((d) => (d.reviewMinutes ?? 0) > 0).length,
    top3Days: topicDays.filter((d) => top3.has(d.topicId)).length,
    top1Days: topicDays.filter((d) => d.topicId === top1).length,
    distinctTopics: new Set(topicDays.map((d) => d.topicId)).size,
  };
}

describe('So sánh LLM và lộ trình mẫu (gọi OpenAI thật)', () => {
  it('tạo và đo lộ trình cho 15 hồ sơ', async () => {
    expect(llmPlanner.isEnabled()).toBe(true);
    subjectModel.findByCode.mockResolvedValue({ code: 'TOAN', name: 'Toán học' });
    topicModel.findAllWithQuestions.mockResolvedValue(REAL_TOPICS);
    studyPlanModel.create.mockResolvedValue(1);
    studyPlanModel.findLatest.mockResolvedValue(null);

    const logs: any[] = [];
    const grab = (_msg: string, ctx: any) => { if (ctx?.event === 'llm_plan') logs.push(ctx); };
    jest.spyOn(logger, 'info').mockImplementation(grab as any);
    jest.spyOn(logger, 'warn').mockImplementation(grab as any);

    const profiles = buildProfiles(MAIN_SEED, new Date()).slice(0, ONLY);
    const rows: any[] = [];
    for (const p of profiles) {
      recommendationModel.getAnswerHistory.mockResolvedValue(p.answers);
      const recs = await getRecommendations(1, SUBJECT);
      for (const totalDays of LENGTHS) {
        const before = logs.length;
        const plan = await generatePlan(1, SUBJECT, { days: totalDays, minutesPerDay: MINUTES, refresh: true });
        const log = logs.slice(before).pop() ?? null;
        const rule = buildRuleBasedDays(recs, totalDays, MINUTES, SUBJECT);
        rows.push({
          profile: p.id, situation: p.situation, totalDays,
          llmSource: plan.source, fallbackReason: plan.source === 'AI' ? null : log?.reason ?? null,
          llm: plan.source === 'AI' ? measure(plan.days, totalDays, recs) : null,
          rule: measure(rule, totalDays, recs),
          durationMs: log?.durationMs ?? null, model: log?.model ?? null,
          promptTokens: log?.promptTokens ?? null, completionTokens: log?.completionTokens ?? null,
          totalTokens: log?.totalTokens ?? null, costUsd: log?.estimatedCostUsd ?? null,
          adjustedDays: log?.adjustedDays ?? null, // số ngày hậu kiểm phải chỉnh số câu cho khớp thời gian
        });
        process.stdout.write(`hồ sơ ${p.id} ${totalDays} ngày: ${plan.source}\n`);
      }
    }
    writeReport(rows);
  }, 30 * 60_000);
});

function writeReport(rows: any[]) {
  const dir = path.join(__dirname, 'reports');
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'llm-comparison.json'), JSON.stringify({ generatedAt: new Date().toISOString(), minutesPerDay: MINUTES, rows }, null, 2));
  const vn = (n: number, d = 1) => n.toFixed(d).replace('.', ',');
  const lines = ['# So sánh lộ trình LLM và lộ trình mẫu', '', `Mỗi ngày ${MINUTES} phút; Toán ${vn(MPQ, 2)} phút/câu (đề thi thật 22 câu/90 phút); số câu mỗi chủ đề theo CSDL thật (27/12/2026). Mô hình: ${[...new Set(rows.map((r) => r.model).filter(Boolean))].join(', ') || 'không rõ'}.`, ''];
  for (const totalDays of LENGTHS) {
    const rs = rows.filter((r) => r.totalDays === totalDays);
    const ai = rs.filter((r) => r.llm);
    const sum = (list: any[], k: string, side: 'llm' | 'rule') => list.reduce((a, r) => a + r[side][k], 0);
    const line = (label: string, side: 'llm' | 'rule', list: any[]) => {
      const td = sum(list, 'topicDays', side) || 1;
      const n = list.length || 1;
      return `| ${label} | ${list.filter((r) => r[side].valid).length}/${list.length} | ${vn((sum(list, 'minutesWithin10', side) / td) * 100)}% | ${vn((sum(list, 'minutesWithin20', side) / td) * 100)}% | ${vn(sum(list, 'avgMinutes', side) / n)} | ${vn(sum(list, 'avgPracticeMinutes', side) / n)} | ${vn(sum(list, 'avgReviewMinutes', side) / n)} | ${vn((sum(list, 'reviewDays', side) / td) * 100)}% | ${vn((sum(list, 'top3Days', side) / td) * 100)}% | ${vn((sum(list, 'top1Days', side) / td) * 100)}% | ${vn(sum(list, 'distinctTopics', side) / n)} |`;
    };
    const dur = ai.map((r) => r.durationMs).filter((x) => x != null);
    const cost = ai.map((r) => r.costUsd).filter((x) => x != null);
    lines.push(
      `## Lộ trình ${totalDays} ngày`, '',
      `LLM sắp xếp được ${ai.length}/${rs.length} lần; còn lại hệ thống tự dùng lộ trình mẫu.`, '',
      '| Phương án | Qua hậu kiểm | Ngày khớp số phút ±10% | ±20% | Phút TB/ngày | Phút làm câu | Phút xem lại | Ngày có xem lại | Ngày học top 3 | Ngày học top 1 | Số chủ đề khác nhau |',
      '|---|---|---|---|---|---|---|---|---|---|---|',
      line('LLM (các lần thành công)', 'llm', ai),
      line('Lộ trình mẫu (cùng hồ sơ)', 'rule', ai),
      line('Lộ trình mẫu (cả 15 hồ sơ)', 'rule', rs),
      '',
      `Thời gian gọi LLM: trung bình ${dur.length ? vn(dur.reduce((a, b) => a + b, 0) / dur.length / 1000) : '—'} giây, lâu nhất ${dur.length ? vn(Math.max(...dur) / 1000) : '—'} giây. Token trung bình: ${ai.length ? Math.round(ai.reduce((a, r) => a + (r.totalTokens ?? 0), 0) / ai.length) : '—'}. Chi phí ước tính: ${cost.length ? `${cost.reduce((a, b) => a + b, 0).toFixed(5)} USD` : 'không rõ giá mô hình'}.`,
      `Hậu kiểm phải chỉnh số câu ${ai.reduce((a, r) => a + (r.adjustedDays ?? 0), 0)}/${sum(ai, 'topicDays', 'llm')} ngày luyện chủ đề của LLM (LLM tự giao đúng khoảng thời gian ${vn(((sum(ai, 'topicDays', 'llm') - ai.reduce((a, r) => a + (r.adjustedDays ?? 0), 0)) / (sum(ai, 'topicDays', 'llm') || 1)) * 100)}% số ngày).`,
      ...rs.filter((r) => !r.llm).map((r) => `- Hồ sơ ${r.profile}: dùng lộ trình mẫu, lý do: ${r.fallbackReason ?? 'không rõ'}`),
      '',
    );
  }
  fs.writeFileSync(path.join(dir, 'llm-comparison.md'), lines.join('\n'));
}
