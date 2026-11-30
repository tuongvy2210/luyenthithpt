/**
 * Runner chạy Grafana k6 với Web Dashboard built-in và xuất báo cáo HTML kèm biểu đồ timeline.
 * Chạy: npm --prefix backend run test:k6
 */
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const backendDir = path.resolve(__dirname, '../..');
const reportsDir = path.join(__dirname, 'reports');
fs.mkdirSync(reportsDir, { recursive: true });

function loadEnvCredentials() {
  let adminEmail = process.env.ADMIN_EMAIL || '';
  let adminPassword = process.env.ADMIN_PASSWORD || '';
  if (adminEmail && adminPassword) return { adminEmail, adminPassword };

  const envPath = path.join(backendDir, '.env');
  if (!fs.existsSync(envPath)) return { adminEmail: '', adminPassword: '' };

  for (const line of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    const val = trimmed.slice(eq + 1).trim().replace(/^["']|["']$/g, '');
    if (key === 'ADMIN_EMAIL' && !adminEmail) adminEmail = val;
    if (key === 'ADMIN_PASSWORD' && !adminPassword) adminPassword = val;
  }
  return { adminEmail, adminPassword };
}

function findK6Binary() {
  const candidates = ['k6', 'k6.exe'];
  if (process.platform === 'win32') {
    candidates.push(
      'C:\\Program Files\\k6\\k6.exe',
      path.join(process.env.LOCALAPPDATA || '', 'Programs', 'k6', 'k6.exe'),
      path.join(process.env.ProgramFiles || 'C:\\Program Files', 'k6', 'k6.exe')
    );
  }
  for (const bin of candidates) {
    const check = spawnSync(bin, ['version'], { encoding: 'utf8', shell: false });
    if (!check.error && check.status === 0) return bin;
  }
  return null;
}

const k6Bin = findK6Binary();
if (!k6Bin) {
  console.error('✖ Không tìm thấy k6 trên máy.');
  console.error('  → Cài đặt nhanh trên Windows: winget install Grafana.k6 --source winget');
  console.error('  → Hoặc macOS: brew install k6');
  process.exit(1);
}

const { adminEmail, adminPassword } = loadEnvCredentials();
const htmlReportPath = path.join('tests', 'performance', 'reports', 'k6-report.html');
const jsonSummaryPath = path.join('tests', 'performance', 'reports', 'k6-summary.json');

const env = {
  ...process.env,
  BASE_URL: process.env.BASE_URL || 'http://localhost:8080',
  ADMIN_EMAIL: adminEmail,
  ADMIN_PASSWORD: adminPassword,
  K6_WEB_DASHBOARD: 'true',
  K6_WEB_DASHBOARD_EXPORT: htmlReportPath,
  K6_SUMMARY_JSON: jsonSummaryPath,
};

console.log('=== CHẠY KIỂM THỬ HIỆU NĂNG GRAFANA k6 ===');
console.log(`Target: ${env.BASE_URL}`);
console.log(`Web Dashboard realtime: http://localhost:5665`);
console.log(`File báo cáo HTML sẽ xuất: ${path.join(backendDir, htmlReportPath)}\n`);

const result = spawnSync(k6Bin, ['run', 'tests/performance/k6-load-test.js'], {
  cwd: backendDir,
  env,
  stdio: 'inherit',
  shell: false,
});

if (result.status === 0) {
  console.log(`\n✔ Hoàn tất k6! Mở báo cáo HTML (có biểu đồ + metric) tại:`);
  console.log(`  ${path.join(backendDir, htmlReportPath)}`);
}
process.exit(result.status ?? 1);
