/**
 * Runner chạy Gitleaks quét rò rỉ secret (API key, JWT secret, mật khẩu, token)
 * trên toàn bộ lịch sử Git của dự án và xuất báo cáo JSON + HTML (đã --redact).
 *
 * Chạy: npm --prefix backend run test:secrets
 */
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const repoRoot = path.resolve(__dirname, '../../..');
const reportsDir = path.join(__dirname, 'reports');
fs.mkdirSync(reportsDir, { recursive: true });

const jsonReportPath = path.join(reportsDir, 'gitleaks-report.json');
const htmlReportPath = path.join(reportsDir, 'gitleaks-report.html');

function findGitleaksBinary() {
  const candidates = ['gitleaks', 'gitleaks.exe'];
  if (process.platform === 'win32') {
    candidates.push(
      path.join(process.env.LOCALAPPDATA || '', 'Programs', 'gitleaks', 'gitleaks.exe'),
      'C:\\Program Files\\gitleaks\\gitleaks.exe'
    );
  }
  for (const bin of candidates) {
    const check = spawnSync(bin, ['version'], { encoding: 'utf8', shell: false });
    if (!check.error && check.status === 0) {
      return { bin, version: (check.stdout || '').trim() };
    }
  }
  return null;
}

const escapeHtml = (v) =>
  String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function buildHtmlReport(findings, version) {
  const clean = findings.length === 0;
  const rows = findings
    .map(
      (f, idx) => `
      <tr>
        <td>${idx + 1}</td>
        <td><strong>${escapeHtml(f.RuleID)}</strong></td>
        <td>${escapeHtml(f.File)}:${escapeHtml(f.StartLine)}</td>
        <td><code>${escapeHtml((f.Commit || '').slice(0, 8))}</code></td>
        <td>${escapeHtml(f.Author || '')}</td>
        <td><code>${escapeHtml(f.Secret || 'REDACTED')}</code></td>
      </tr>`
    )
    .join('');

  return `<!DOCTYPE html>
<html lang="vi">
<head>
<meta charset="UTF-8" />
<title>Ôn Thi THPT - Báo cáo Quét Secret (Gitleaks)</title>
<style>
  body { font-family: 'Segoe UI', system-ui, sans-serif; background: #f8fafc; color: #0f172a; margin: 0; padding: 32px; }
  .wrap { max-width: 1150px; margin: 0 auto; }
  h1 { margin: 0 0 6px; font-size: 24px; }
  .meta { color: #475569; margin-bottom: 22px; font-size: 13.5px; }
  .cards { display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; margin-bottom: 22px; }
  .card { background: #fff; border: 1px solid #e2e8f0; border-radius: 10px; padding: 16px; }
  .card .label { font-size: 12px; color: #64748b; text-transform: uppercase; }
  .card .val { font-size: 26px; font-weight: 700; margin-top: 6px; color: ${clean ? '#15803d' : '#dc2626'}; }
  .empty { background: #dcfce7; border: 1px solid #86efac; color: #166534; padding: 18px 20px; border-radius: 10px; font-weight: 600; }
  table { width: 100%; border-collapse: collapse; background: #fff; border: 1px solid #e2e8f0; border-radius: 10px; overflow: hidden; }
  th, td { padding: 11px 13px; text-align: left; border-bottom: 1px solid #e2e8f0; font-size: 13.5px; }
  th { background: #f1f5f9; font-weight: 600; color: #334155; }
</style>
</head>
<body>
<div class="wrap">
  <h1>Báo cáo Quét Rò rỉ Secret – Ôn Thi THPT (Gitleaks ${escapeHtml(version)})</h1>
  <div class="meta">Phạm vi: <strong>Toàn bộ lịch sử Git (git detect --redact)</strong> · Thời điểm: ${escapeHtml(new Date().toLocaleString('vi-VN'))}</div>
  <div class="cards">
    <div class="card"><div class="label">Trạng thái</div><div class="val">${clean ? 'PASS (Sạch)' : 'FAIL (Có cảnh báo)'}</div></div>
    <div class="card"><div class="label">Số secret phát hiện</div><div class="val">${findings.length}</div></div>
    <div class="card"><div class="label">Công cụ</div><div class="val" style="color:#1d4ed8">Gitleaks ${escapeHtml(version)}</div></div>
  </div>
  ${
    clean
      ? '<div class="empty">✔ Không phát hiện bất kỳ API key, mật khẩu hay token nhạy cảm nào bị lộ trong lịch sử Git.</div>'
      : `<table><thead><tr><th>#</th><th>Rule</th><th>File:Line</th><th>Commit</th><th>Author</th><th>Secret (Redacted)</th></tr></thead><tbody>${rows}</tbody></table>`
  }
</div>
</body>
</html>`;
}

const found = findGitleaksBinary();
if (!found) {
  console.error('✖ Không tìm thấy gitleaks trên máy.');
  console.error('  → Xem hướng dẫn cài đặt trong backend/tests/security/README.md');
  process.exit(1);
}

console.log(`=== QUÉT RÒ RỈ SECRET VỚI GITLEAKS (${found.version}) ===`);
console.log(`Repository: ${repoRoot}\n`);

// Xóa file báo cáo cũ trước khi quét
if (fs.existsSync(jsonReportPath)) fs.unlinkSync(jsonReportPath);

const res = spawnSync(
  found.bin,
  ['git', repoRoot, '--redact', '--report-format', 'json', '--report-path', jsonReportPath, '-v'],
  { encoding: 'utf8', stdio: 'inherit', shell: false }
);

let findings = [];
if (fs.existsSync(jsonReportPath)) {
  try {
    findings = JSON.parse(fs.readFileSync(jsonReportPath, 'utf8')) || [];
  } catch {
    findings = [];
  }
}

fs.writeFileSync(htmlReportPath, buildHtmlReport(findings, found.version), 'utf8');
console.log(`\n✔ Đã xuất báo cáo HTML: ${htmlReportPath}`);
console.log(`✔ Đã xuất báo cáo JSON: ${jsonReportPath}`);

if (findings.length > 0) {
  console.error(`⚠ Gitleaks phát hiện ${findings.length} cảnh báo secret trong lịch sử Git (xem chi tiết trong gitleaks-report.html).`);
  process.exit(1);
}

if (res.status !== 0) {
  console.error(`✖ Gitleaks kết thúc với mã lỗi ${res.status}.`);
  process.exit(res.status ?? 1);
}

console.log('✔ Không phát hiện rò rỉ secret nào trong lịch sử Git (0 leaks).');
