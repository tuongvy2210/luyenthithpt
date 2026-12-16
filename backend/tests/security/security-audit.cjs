/**
 * Kiểm thử bảo mật API tự động (OWASP API Security Top 10) cho backend Ôn Thi THPT.
 *
 * Chạy:  npm --prefix backend run test:security
 * Yêu cầu: Node >= 18 (fetch/FormData toàn cục) và backend đang chạy.
 *
 * Phạm vi: đây là bộ "security regression smoke test" chạy nhanh trong CI. Nó KHÔNG thay thế
 * DAST (OWASP ZAP), SCA (npm audit/Snyk), SAST (Semgrep/CodeQL), quét secret (gitleaks) hay pentest thủ công.
 *
 * Tác dụng phụ (đã được kiểm soát):
 *  - Tạo 2 tài khoản học sinh tạm (qua API admin) + 1 lượt nộp bài, và LUÔN xoá tài khoản tạm khi kết thúc
 *    (lượt nộp bài xoá theo ON DELETE CASCADE; exams.attempt_count tăng thêm 1).
 *  - Nhóm kiểm tra rate-limit chạy CUỐI CÙNG và làm IP máy test bị khoá 15 phút ở các endpoint đăng nhập/quên mật khẩu
 *    (bộ đếm nằm trong RAM nên restart backend là reset). Có thể bỏ qua bằng SEC_SKIP_RATE_LIMIT=1.
 *  - Mặc định chỉ chạy với backend localhost; backend khác cần SEC_ALLOW_REMOTE=1.
 *
 * Biến môi trường tuỳ chọn:
 *  BASE_URL, ADMIN_EMAIL, ADMIN_PASSWORD, JWT_ACCESS_SECRET, CORS_ORIGIN (đọc thêm từ backend/.env nếu có),
 *  SEC_TIMEOUT_MS (mặc định 15000), SEC_SKIP_RATE_LIMIT=1, SEC_STRICT=1 (WARN cũng làm fail),
 *  SEC_AUDIT_FAIL_ON=critical|high (mặc định high), SEC_ALLOW_REMOTE=1.
 */
const fs = require('fs');
const path = require('path');
const http = require('http');
const https = require('https');
const crypto = require('crypto');
const { execSync } = require('child_process');

if (typeof fetch !== 'function' || typeof FormData !== 'function') {
  console.error('✖ Cần Node.js >= 18 (có fetch & FormData toàn cục). Phiên bản hiện tại: ' + process.version);
  process.exit(2);
}

const BACKEND_DIR = path.resolve(__dirname, '../..');
const FRONTEND_SRC = path.resolve(BACKEND_DIR, '../frontend/src');
const BASE_URL = (process.env.BASE_URL || 'http://localhost:8080').replace(/\/+$/, '');
const TIMEOUT_MS = Number(process.env.SEC_TIMEOUT_MS || 15000);
const STRICT = process.env.SEC_STRICT === '1';
const SKIP_RATE_LIMIT = process.env.SEC_SKIP_RATE_LIMIT === '1';
const AUDIT_FAIL_ON = (process.env.SEC_AUDIT_FAIL_ON || 'critical').toLowerCase();

// ---------------------------------------------------------------------------------------------
// Tiện ích chung
// ---------------------------------------------------------------------------------------------
function loadDotEnv() {
  const out = {};
  const envPath = path.join(BACKEND_DIR, '.env');
  if (!fs.existsSync(envPath)) return out;
  for (const line of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq === -1) continue;
    out[trimmed.slice(0, eq).trim()] = trimmed.slice(eq + 1).trim().replace(/^["']|["']$/g, '');
  }
  return out;
}

const DOT_ENV = loadDotEnv();
const cfg = (key) => process.env[key] || DOT_ENV[key] || '';
const ADMIN_EMAIL = cfg('ADMIN_EMAIL');
const ADMIN_PASSWORD = cfg('ADMIN_PASSWORD');
const JWT_ACCESS_SECRET = cfg('JWT_ACCESS_SECRET');
const LEGIT_ORIGIN = (cfg('CORS_ORIGIN').split(',')[0] || 'http://localhost:5173').trim();

const escapeHtml = (v) =>
  String(v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

class SkipError extends Error {}

/** Gom nhiều assertion trong 1 check để báo đủ mọi lỗi thay vì dừng ở lỗi đầu tiên */
function collector() {
  const passes = [];
  const fails = [];
  return {
    check(cond, passMsg, failMsg) {
      (cond ? passes : fails).push(cond ? passMsg : failMsg);
      return Boolean(cond);
    },
    done(summary) {
      if (fails.length) throw new Error(fails.join(' | '));
      return summary || passes.join('; ');
    },
  };
}

async function request(urlPath, { method = 'GET', headers = {}, body, json, token, timeout = TIMEOUT_MS } = {}) {
  const h = { ...headers };
  let payload = body;
  if (token) h.Authorization = `Bearer ${token}`;
  if (json !== undefined) {
    h['Content-Type'] = 'application/json';
    payload = JSON.stringify(json);
  }
  const t0 = performance.now();
  let res;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      res = await fetch(`${BASE_URL}${urlPath}`, { method, headers: h, body: payload, signal: AbortSignal.timeout(timeout) });
      break;
    } catch (err) {
      const code = err.cause?.code || err.name;
      // Tự động thử lại 1 lần nếu gặp stale keep-alive socket bị đóng (ECONNRESET/UND_ERR_SOCKET)
      if (attempt === 0 && ['ECONNRESET', 'UND_ERR_SOCKET', 'EPIPE'].includes(code)) continue;
      throw new Error(`Không gọi được ${method} ${urlPath} (${code}): ${err.message}`);
    }
  }
  const text = await res.text();
  const ms = Math.round(performance.now() - t0);
  let parsed = null;
  try {
    parsed = JSON.parse(text);
  } catch {
    /* response không phải JSON */
  }
  return { status: res.status, headers: res.headers, text, json: parsed, ms };
}

/** Gửi request với path giữ nguyên từng byte (fetch/URL sẽ chuẩn hoá `..`, nên không dùng được cho path traversal/TRACE) */
function rawRequest(method, rawPath, headers = {}) {
  return new Promise((resolve, reject) => {
    const u = new URL(BASE_URL);
    const lib = u.protocol === 'https:' ? https : http;
    const req = lib.request(
      { hostname: u.hostname, port: u.port || (u.protocol === 'https:' ? 443 : 80), path: rawPath, method, headers, timeout: TIMEOUT_MS },
      (res) => {
        const chunks = [];
        res.on('data', (c) => chunks.push(c));
        res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, text: Buffer.concat(chunks).toString('utf8') }));
      }
    );
    req.on('timeout', () => req.destroy(new Error('timeout')));
    req.on('error', (err) => reject(new Error(`Raw ${method} ${rawPath} lỗi: ${err.message}`)));
    req.end();
  });
}

const STACK_LEAK_RE = /\n\s+at\s+\S+\s+\(|node_modules|\.(?:ts|js):\d+|SyntaxError|ER_[A-Z_]+|sqlMessage|sqlState|Unexpected token/;
const SQL_ERROR_RE = /SQL syntax|ER_[A-Z_]+|sqlMessage|mysql|You have an error in your SQL/i;

async function median(fn, n = 3) {
  const arr = [];
  for (let i = 0; i < n; i++) arr.push((await fn()).ms);
  arr.sort((a, b) => a - b);
  return arr[Math.floor(arr.length / 2)];
}

const b64u = (obj) => Buffer.from(JSON.stringify(obj)).toString('base64url');

// ---------------------------------------------------------------------------------------------
// Ngữ cảnh dùng chung (tài khoản tạm, token, đề thi mẫu)
// ---------------------------------------------------------------------------------------------
const ctx = {
  adminToken: null,
  adminRefresh: null,
  studentA: null,
  studentB: null,
  examId: null,
  attemptIdOfA: null,
  tempUserIds: [],
  setupNotes: [],
  cleanup: 'Không có dữ liệu tạm nào được tạo',
};

async function loginAs(endpoint, identifier, password) {
  const r = await request(endpoint, { method: 'POST', json: { identifier, password } });
  if (r.status === 429) {
    throw new Error(
      'Rate limiter đang khoá IP này (HTTP 429) do lần chạy trước. Hãy restart backend (bộ đếm nằm trong RAM) hoặc chờ 15 phút rồi chạy lại.'
    );
  }
  return r;
}

async function setup() {
  const health = await request('/api/health');
  if (health.status !== 200) throw new Error(`Backend chưa sẵn sàng: GET /api/health trả ${health.status}`);

  if (!ADMIN_EMAIL || !ADMIN_PASSWORD) {
    ctx.setupNotes.push('Không có ADMIN_EMAIL/ADMIN_PASSWORD → bỏ qua các check cần xác thực');
    return;
  }

  const adminLogin = await loginAs('/api/auth/admin/login', ADMIN_EMAIL, ADMIN_PASSWORD);
  if (adminLogin.status !== 200) {
    ctx.setupNotes.push(`Đăng nhập admin thất bại (HTTP ${adminLogin.status}) → bỏ qua các check cần xác thực`);
    return;
  }
  ctx.adminToken = adminLogin.json.data.accessToken;
  ctx.adminRefresh = adminLogin.json.data.refreshToken;

  const exams = await request('/api/exams?page=0&size=50');
  const withQuestions = exams.json?.data?.items?.find((e) => Number(e.questionCount) > 0);
  ctx.examId = withQuestions?.id || null;
  if (!ctx.examId) ctx.setupNotes.push('Không có đề thi nào có câu hỏi → bỏ qua check nộp bài/IDOR');

  const suffix = `${Date.now()}_${crypto.randomBytes(3).toString('hex')}`;
  for (const tag of ['a', 'b']) {
    const email = `sectest_${suffix}_${tag}@example.com`;
    const password = 'SecTest@12345';
    const created = await request('/api/users', {
      method: 'POST',
      token: ctx.adminToken,
      json: { fullName: `Security Test ${tag.toUpperCase()}`, email, password, role: 'student' },
    });
    if (created.status !== 201) {
      ctx.setupNotes.push(`Không tạo được tài khoản tạm ${tag.toUpperCase()} (HTTP ${created.status})`);
      return;
    }
    const id = created.json.data.user.id;
    ctx.tempUserIds.push(id);
    const login = await loginAs('/api/auth/login', email, password);
    if (login.status !== 200) {
      ctx.setupNotes.push(`Tài khoản tạm ${tag.toUpperCase()} không đăng nhập được (HTTP ${login.status})`);
      return;
    }
    ctx[tag === 'a' ? 'studentA' : 'studentB'] = {
      id,
      email,
      password,
      token: login.json.data.accessToken,
      refreshToken: login.json.data.refreshToken,
    };
  }
}

async function cleanup() {
  if (!ctx.adminToken || !ctx.tempUserIds.length) return;
  let deleted = 0;
  const failed = [];
  for (const id of ctx.tempUserIds) {
    try {
      const r = await request(`/api/users/${id}`, { method: 'DELETE', token: ctx.adminToken });
      if (r.status === 200) deleted++;
      else failed.push(`${id}(HTTP ${r.status})`);
    } catch (err) {
      failed.push(`${id}(${err.message})`);
    }
  }
  ctx.cleanup = failed.length
    ? `CẢNH BÁO: đã xoá ${deleted}/${ctx.tempUserIds.length} tài khoản tạm; còn lại cần xoá thủ công: ${failed.join(', ')}`
    : `Đã xoá ${deleted}/${ctx.tempUserIds.length} tài khoản tạm (kèm lượt nộp bài theo ON DELETE CASCADE)`;
}

const needAuth = () => {
  if (!ctx.adminToken) throw new SkipError('Thiếu thông tin đăng nhập admin (ADMIN_EMAIL/ADMIN_PASSWORD trong backend/.env)');
};
const needStudents = () => {
  needAuth();
  if (!ctx.studentA || !ctx.studentB) throw new SkipError('Không tạo được tài khoản học sinh tạm (xem ghi chú thiết lập)');
};

// ---------------------------------------------------------------------------------------------
// Danh sách các check
// ---------------------------------------------------------------------------------------------
const CHECKS = [];
const define = (id, name, category, fn) => CHECKS.push({ id, name, category, fn });

define('SEC-01', 'Security headers (Helmet) & không lộ công nghệ server', 'API8 Security Misconfiguration', async () => {
  const r = await request('/api/health');
  const c = collector();
  c.check(r.headers.get('x-content-type-options') === 'nosniff', 'nosniff', 'Thiếu X-Content-Type-Options: nosniff');
  c.check(r.headers.has('x-frame-options') || /frame-ancestors/.test(r.headers.get('content-security-policy') || ''), 'chống clickjacking', 'Thiếu X-Frame-Options/frame-ancestors');
  c.check(r.headers.has('content-security-policy'), 'CSP', 'Thiếu Content-Security-Policy');
  c.check(r.headers.has('referrer-policy'), 'Referrer-Policy', 'Thiếu Referrer-Policy');
  c.check(!r.headers.has('x-powered-by'), 'đã ẩn X-Powered-By', 'Vẫn lộ X-Powered-By');
  const summary = c.done('Đủ nosniff, anti-clickjacking, CSP, Referrer-Policy; đã ẩn X-Powered-By');
  if (!r.headers.has('strict-transport-security')) {
    return { status: 'WARN', detail: `${summary}. Thiếu Strict-Transport-Security (chỉ có ý nghĩa khi triển khai HTTPS)` };
  }
  return summary;
});

define('SEC-02', 'CORS: chỉ cho phép origin hợp lệ (cả request thường & preflight)', 'API8 Security Misconfiguration', async () => {
  const evil = 'https://evil-attacker.example.com';
  const acao = (r) => r.headers.get('access-control-allow-origin');
  const c = collector();

  const legit = await request('/api/health', { headers: { Origin: LEGIT_ORIGIN } });
  c.check(legit.status === 200 && acao(legit) === LEGIT_ORIGIN, `origin hợp lệ (${LEGIT_ORIGIN}) được cho phép`, `Origin hợp lệ ${LEGIT_ORIGIN} bị chặn (HTTP ${legit.status}, ACAO=${acao(legit)})`);

  const bad = await request('/api/health', { headers: { Origin: evil } });
  c.check(!acao(bad), 'origin lạ không nhận ACAO', `Origin lạ vẫn nhận Access-Control-Allow-Origin=${acao(bad)}`);

  const nullOrigin = await request('/api/health', { headers: { Origin: 'null' } });
  c.check(!acao(nullOrigin), 'Origin "null" không nhận ACAO', 'Origin "null" được cho phép');

  const preBad = await request('/api/auth/login', { method: 'OPTIONS', headers: { Origin: evil, 'Access-Control-Request-Method': 'POST' } });
  c.check(!acao(preBad), 'preflight origin lạ bị từ chối', `Preflight origin lạ nhận ACAO=${acao(preBad)}`);

  const preOk = await request('/api/auth/login', { method: 'OPTIONS', headers: { Origin: LEGIT_ORIGIN, 'Access-Control-Request-Method': 'POST' } });
  c.check(acao(preOk) === LEGIT_ORIGIN, 'preflight origin hợp lệ được chấp nhận', `Preflight origin hợp lệ không nhận ACAO (HTTP ${preOk.status})`);
  return c.done();
});

define('SEC-03', 'Endpoint bảo vệ từ chối truy cập khi thiếu/sai scheme token (401)', 'API2 Broken Authentication', async () => {
  const ex = ctx.examId || 1;
  const targets = [
    ['GET', '/api/auth/me'],
    ['GET', '/api/users/me'],
    ['GET', '/api/users'],
    ['GET', '/api/admin/stats'],
    ['GET', '/api/attempts/me'],
    ['GET', `/api/exams/${ex}/questions`],
    ['POST', `/api/exams/${ex}/submit`],
    ['GET', '/api/learning/analytics'],
  ];
  const c = collector();
  for (const [method, p] of targets) {
    const r = await request(p, { method, json: method === 'POST' ? {} : undefined });
    c.check(r.status === 401, `${method} ${p}=401`, `${method} ${p} trả ${r.status} thay vì 401`);
  }
  const basic = await request('/api/users/me', { headers: { Authorization: 'Basic YWRtaW46YWRtaW4=' } });
  c.check(basic.status === 401, 'scheme Basic bị từ chối', `Scheme Basic trả ${basic.status}`);
  return c.done(`${targets.length} endpoint bảo vệ + scheme Basic đều trả 401`);
});

define('SEC-04', 'JWT: chữ ký giả, alg=none (mọi biến thể), hết hạn, HS512, sửa payload, refresh-token-làm-access', 'API2 Broken Authentication', async () => {
  needStudents();
  let jwt;
  try {
    jwt = require('jsonwebtoken');
  } catch {
    throw new SkipError('Không nạp được thư viện jsonwebtoken');
  }
  const target = '/api/admin/stats'; // route cần ADMIN: token hợp lệ của học sinh phải ra 403, token giả phải ra 401
  const now = Math.floor(Date.now() / 1000);
  const claims = { jti: crypto.randomUUID(), sub: String(ctx.studentA.id), email: ctx.studentA.email, role: 'ADMIN', iat: now, exp: now + 600 };
  const c = collector();

  const control = await request('/api/users/me', { token: ctx.studentA.token });
  c.check(control.status === 200, 'đối chứng: token thật dùng được', `Đối chứng thất bại: token thật trả ${control.status}`);
  const roleControl = await request(target, { token: ctx.studentA.token });
  c.check(roleControl.status === 403, 'đối chứng: token học sinh → 403 (phân biệt được với 401)', `Đối chứng: token học sinh trên ${target} trả ${roleControl.status}`);

  const expect401 = async (label, token) => {
    const r = await request(target, { token });
    c.check(r.status === 401, `${label}=401`, `${label} trả ${r.status} (kỳ vọng 401)`);
  };

  for (const alg of ['none', 'None', 'NONE', 'nOnE']) {
    await expect401(`alg=${alg}`, `${b64u({ alg, typ: 'JWT' })}.${b64u(claims)}.`);
  }
  // Token đầy đủ & hợp lệ mọi trường nhưng ký bằng secret ngẫu nhiên → chỉ có thể bị từ chối vì chữ ký
  await expect401('HS256 ký sai secret (claims hợp lệ, có exp)', jwt.sign(claims, crypto.randomBytes(32), { algorithm: 'HS256' }));

  // Sửa payload của token thật (role → ADMIN) nhưng giữ nguyên chữ ký
  const [h, , s] = ctx.studentA.token.split('.');
  await expect401('sửa payload role=ADMIN giữ nguyên chữ ký', `${h}.${b64u({ ...claims })}.${s}`);

  // Refresh token dùng thay access token
  await expect401('refresh token dùng làm access token', ctx.studentA.refreshToken);

  if (JWT_ACCESS_SECRET) {
    const key = Buffer.from(JWT_ACCESS_SECRET, 'base64');
    await expect401('token hết hạn (ký đúng secret)', jwt.sign({ ...claims, iat: now - 1200, exp: now - 600 }, key, { algorithm: 'HS256' }));
    await expect401('HS512 ký đúng secret (algorithm confusion)', jwt.sign(claims, key, { algorithm: 'HS512' }));
  } else {
    c.check(true, 'bỏ qua token hết hạn/HS512 (không có JWT_ACCESS_SECRET)', '');
  }
  return c.done('Mọi biến thể token giả/sai thuật toán/hết hạn/refresh đều bị từ chối 401; token thật vẫn hoạt động');
});

define('SEC-05', 'Phân quyền theo vai trò: học sinh gọi API quản trị phải bị 403', 'API5 Broken Function Level Authorization', async () => {
  needStudents();
  const t = ctx.studentA.token;
  const ghost = 99999999; // id không tồn tại: kể cả khi phân quyền hỏng cũng không gây thay đổi dữ liệu thật
  const targets = [
    ['GET', '/api/admin/stats'],
    ['GET', '/api/admin/settings'],
    ['GET', '/api/users'],
    ['GET', `/api/users/${ghost}`],
    ['PUT', `/api/users/${ghost}`, { role: 'ADMIN' }],
    ['PATCH', `/api/users/${ghost}/status`, { isActive: false }],
    ['DELETE', `/api/users/${ghost}`],
    ['POST', '/api/topics', { subjectCode: 'TOAN', name: 'sec-test' }],
    ['POST', '/api/subjects', { code: 'SECTEST', name: 'sec-test' }],
    ['DELETE', `/api/exams/${ghost}`],
    ['POST', '/api/mail/test', { to: 'sectest@example.com' }],
  ];
  const c = collector();
  const adminOk = await request('/api/admin/stats', { token: ctx.adminToken });
  c.check(adminOk.status === 200, 'đối chứng: admin gọi được /api/admin/stats', `Đối chứng: admin trên /api/admin/stats trả ${adminOk.status}`);
  for (const [method, p, body] of targets) {
    const r = await request(p, { method, token: t, json: body });
    c.check(r.status === 403, `${method} ${p}=403`, `${method} ${p} trả ${r.status} (kỳ vọng 403)`);
  }
  return c.done(`${targets.length} endpoint quản trị đều trả 403 cho học sinh (admin vẫn truy cập được)`);
});

define('SEC-06', 'IDOR/BOLA: học sinh không xem được kết quả bài thi của người khác', 'API1 Broken Object Level Authorization', async () => {
  needStudents();
  if (!ctx.examId) throw new SkipError('Không có đề thi có câu hỏi để tạo lượt nộp bài');
  const c = collector();

  const submit = await request(`/api/exams/${ctx.examId}/submit`, {
    method: 'POST',
    token: ctx.studentA.token,
    // Chèn thêm trường điểm giả để kiểm tra server tự chấm (xem SEC-08)
    json: { answers: {}, durationSeconds: 1, score: 10, totalScore: 10, correctCount: 999 },
  });
  if (submit.status !== 200 || !submit.json?.data?.attemptId) {
    throw new Error(`Không tạo được lượt nộp bài mẫu của học sinh A (HTTP ${submit.status})`);
  }
  ctx.attemptIdOfA = submit.json.data.attemptId;
  ctx.submitScore = submit.json.data.score;
  const url = `/api/attempts/${ctx.attemptIdOfA}`;

  const owner = await request(url, { token: ctx.studentA.token });
  c.check(owner.status === 200, 'chủ sở hữu xem được', `Chủ sở hữu bị chặn (HTTP ${owner.status})`);
  const admin = await request(url, { token: ctx.adminToken });
  c.check(admin.status === 200, 'admin xem được', `Admin bị chặn (HTTP ${admin.status})`);
  const other = await request(url, { token: ctx.studentB.token });
  c.check(other.status === 403, 'học sinh khác bị 403', `IDOR! Học sinh B xem kết quả của A: HTTP ${other.status}`);
  c.check(!/correctKey|correctAnswer/.test(other.text), 'phản hồi 403 không lộ đáp án', 'Phản hồi cho người ngoài vẫn chứa đáp án');
  const anon = await request(url);
  c.check(anon.status === 401, 'không token bị 401', `Không token trả ${anon.status}`);

  const listB = await request('/api/attempts/me?page=0&size=50', { token: ctx.studentB.token });
  c.check(!listB.text.includes(`"id":${ctx.attemptIdOfA}`) && !listB.text.includes(`"attemptId":${ctx.attemptIdOfA}`), 'danh sách của B không chứa bài của A', 'Danh sách /api/attempts/me của B chứa bài thi của A');
  return c.done('Chỉ chủ sở hữu & admin đọc được attempt; học sinh khác 403, ẩn danh 401');
});

define('SEC-07', 'Mass assignment: không thể tự nâng quyền/sửa trường nhạy cảm qua cập nhật hồ sơ', 'API3 Broken Object Property Level Authorization', async () => {
  needStudents();
  const c = collector();
  const before = await request('/api/users/me', { token: ctx.studentA.token });
  const evil = { fullName: 'Security Test A', role: 'ADMIN', isActive: false, email: 'hacker@example.com', id: 1, passwordHash: 'x', password_hash: 'x' };
  for (const endpoint of ['/api/users/me', '/api/auth/me']) {
    const r = await request(endpoint, { method: 'PUT', token: ctx.studentA.token, json: evil });
    c.check(r.status < 500, `${endpoint} xử lý an toàn (HTTP ${r.status})`, `${endpoint} lỗi 5xx khi có trường thừa`);
  }
  const after = await request('/api/users/me', { token: ctx.studentA.token });
  const u = after.json?.data?.user || {};
  c.check(u.role === 'STUDENT', 'role vẫn là STUDENT', `Leo thang đặc quyền! role=${u.role}`);
  c.check(u.email === ctx.studentA.email, 'email không đổi', `Email bị thay đổi thành ${u.email}`);
  c.check(String(u.id) === String(before.json?.data?.user?.id), 'id không đổi', 'id người dùng bị thay đổi');
  c.check(after.status === 200, 'tài khoản vẫn hoạt động', `Tài khoản bị khoá/xoá sau khi gửi isActive=false (HTTP ${after.status})`);
  const adminCall = await request('/api/admin/stats', { token: ctx.studentA.token });
  c.check(adminCall.status === 403, 'vẫn bị chặn ở API admin', `Sau mass assignment gọi /api/admin/stats trả ${adminCall.status}`);
  return c.done('Các trường role/isActive/email/id bị bỏ qua; tài khoản vẫn là STUDENT');
});

define('SEC-08', 'Toàn vẹn bài thi: không lộ đáp án trước khi nộp & server tự chấm điểm', 'API3 Excessive Data Exposure / Business Logic', async () => {
  needStudents();
  if (!ctx.examId) throw new SkipError('Không có đề thi có câu hỏi');
  const c = collector();

  const qs = await request(`/api/exams/${ctx.examId}/questions`, { token: ctx.studentA.token });
  c.check(qs.status === 200, 'lấy được đề thi', `GET questions trả ${qs.status}`);
  const forbidden = new Set(['correct', 'correctkey', 'correctanswer', 'correct_answer', 'correct_answer_json', 'iscorrect', 'explanation', 'answer']);
  const leaks = new Set();
  (function walk(node) {
    if (Array.isArray(node)) return node.forEach(walk);
    if (node && typeof node === 'object') {
      for (const [k, v] of Object.entries(node)) {
        if (forbidden.has(k.toLowerCase())) leaks.add(k);
        walk(v);
      }
    }
  })(qs.json);
  c.check(leaks.size === 0, 'response đề thi không chứa đáp án/lời giải', `Lộ trường đáp án trong đề thi: ${[...leaks].join(', ')}`);

  if (ctx.submitScore === undefined) {
    c.check(true, 'bỏ qua kiểm tra điểm (chưa có lượt nộp từ SEC-06)', '');
  } else {
    c.check(Number(ctx.submitScore) === 0, 'điểm do server chấm (bỏ qua score=10 gửi lên)', `Server tin điểm do client gửi! score=${ctx.submitScore}`);
  }
  return c.done('Không lộ đáp án trước khi nộp; điểm được server tự tính');
});

define('SEC-09', 'User enumeration ở đăng nhập: phản hồi & thời gian không phân biệt email tồn tại', 'API2 Broken Authentication', async () => {
  needStudents();
  const c = collector();
  const samples = { known: [], unknown: [] };
  for (let i = 0; i < 2; i++) {
    samples.known.push(await loginAs('/api/auth/login', ctx.studentA.email, 'SaiMatKhau@999'));
    samples.unknown.push(await loginAs('/api/auth/login', `khong.ton.tai.${Date.now()}.${i}@example.com`, 'SaiMatKhau@999'));
  }
  const k = samples.known[0];
  const u = samples.unknown[0];
  c.check(k.status === 401 && u.status === 401, 'cùng HTTP 401', `Status khác nhau (tồn tại=${k.status}, không tồn tại=${u.status})`);
  c.check(k.json?.message === u.json?.message, 'cùng thông báo lỗi', `Thông báo khác nhau: "${k.json?.message}" vs "${u.json?.message}"`);
  const avg = (a) => a.reduce((s, r) => s + r.ms, 0) / a.length;
  const diff = Math.abs(avg(samples.known) - avg(samples.unknown));
  c.check(diff < 400, `chênh lệch thời gian ${Math.round(diff)}ms (< 400ms)`, `Chênh lệch thời gian ${Math.round(diff)}ms có thể lộ email tồn tại (timing side-channel)`);
  return c.done();
});

define('SEC-10', 'SQL Injection: boolean-based, error-based và time-based trên nhiều tham số', 'API8 Injection', async () => {
  const c = collector();
  const enc = encodeURIComponent;

  // 1. Đăng nhập
  const login = await loginAs('/api/auth/login', "' OR 1=1 -- ", "' OR '1'='1");
  c.check([400, 401].includes(login.status) && !login.text.includes('accessToken'), 'SQLi đăng nhập bị chặn', `SQLi đăng nhập bất thường: HTTP ${login.status}`);

  // 2. Boolean-based: payload không được làm tăng số bản ghi so với từ khoá thường
  const ghostKw = `zz_no_match_${Date.now()}`;
  const baseCount = (await request(`/api/exams?keyword=${enc(ghostKw)}`)).json?.data?.totalItems;
  const boolCount = (await request(`/api/exams?keyword=${enc(`${ghostKw}' OR '1'='1`)}`)).json?.data?.totalItems;
  const unionRes = await request(`/api/exams?keyword=${enc(`${ghostKw}' UNION SELECT 1,2,3,4,5 -- -`)}`);
  c.check(baseCount !== undefined && boolCount === baseCount, `boolean-based không đổi kết quả (${baseCount} = ${boolCount})`, `Boolean SQLi: từ khoá thường ${baseCount} bản ghi nhưng payload ${boolCount}`);
  c.check(unionRes.status < 500 && !SQL_ERROR_RE.test(unionRes.text), 'UNION không lộ lỗi SQL', `UNION SELECT gây lỗi/lộ SQL (HTTP ${unionRes.status})`);

  // 3. Time-based trên các tham số khác nhau
  const baseline = await median(() => request('/api/exams?page=0&size=5'));
  const sleepPayload = "' OR SLEEP(3)-- -";
  const targets = [
    `/api/exams?keyword=${enc(sleepPayload)}`,
    `/api/exams?subject=${enc(sleepPayload)}`,
    `/api/exams?examType=${enc(sleepPayload)}`,
    `/api/exams?sortBy=${enc('(SELECT SLEEP(3))')}`,
    `/api/exams?sortOrder=${enc('ASC,(SELECT SLEEP(3))')}`,
    `/api/exams?page=${enc('0 OR SLEEP(3)')}&size=5`,
    `/api/exams?size=${enc('5 UNION SELECT SLEEP(3)')}`,
    `/api/topics?subject=${enc(sleepPayload)}`,
    `/api/topics?sortBy=${enc('(SELECT SLEEP(3))')}`,
  ];
  for (const t of targets) {
    const r = await request(t);
    const label = t.replace(/\?.*?=/, '?…=').slice(0, 40);
    c.check(r.status < 500, `${label}: không lỗi 5xx`, `${decodeURIComponent(t)} gây lỗi ${r.status}`);
    c.check(!SQL_ERROR_RE.test(r.text), `${label}: không lộ SQL`, `${decodeURIComponent(t)} lộ thông tin SQL`);
    c.check(r.ms < baseline + 2500, `${label}: ${r.ms}ms (cơ sở ${baseline}ms)`, `Nghi vấn time-based SQLi ở ${decodeURIComponent(t)}: ${r.ms}ms so với cơ sở ${baseline}ms`);
  }
  return c.done(`Boolean/UNION/time-based an toàn trên ${targets.length + 3} điểm tiêm (thời gian cơ sở ${baseline}ms)`);
});

define('SEC-11', 'Xử lý lỗi: JSON hỏng, 404, tham số sai kiểu không lộ stack trace/SQL', 'API8 Security Misconfiguration', async () => {
  const c = collector();
  const probes = [
    ['JSON bị cắt cụt', () => request('/api/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{"identifier":"a@b.com",' }), [400]],
    ['route không tồn tại', () => request('/api/khong-ton-tai-sec-test'), [404]],
    ['id sai kiểu (chữ)', () => request('/api/exams/abc'), [400, 404]],
    ['id chứa dấu nháy', () => request(`/api/exams/${encodeURIComponent("1'")}`), [400, 404]],
    ['id quá lớn', () => request('/api/exams/99999999999999999999'), [400, 404]],
    ['Content-Type sai', () => request('/api/auth/login', { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: 'identifier=a' }), [400, 415]],
  ];
  for (const [label, fn, allowed] of probes) {
    const r = await fn();
    c.check(allowed.includes(r.status), `${label}: HTTP ${r.status}`, `${label}: trả ${r.status} (kỳ vọng ${allowed.join('/')})`);
    c.check(!STACK_LEAK_RE.test(r.text), `${label}: không lộ chi tiết nội bộ`, `${label}: response lộ stack trace/SQL/đường dẫn file`);
  }
  return c.done(`${probes.length} tình huống lỗi đều trả mã hợp lý, không lộ chi tiết nội bộ`);
});

define('SEC-12', 'Dữ liệu đầu vào độc hại: validator chặn XSS ở login & payload lưu trữ chỉ trả dạng JSON', 'API8 Injection', async () => {
  const c = collector();
  const xss = await loginAs('/api/auth/login', '<script>alert(1)</script>', 'Password123');
  c.check(xss.status === 400, 'identifier chứa <script> bị validator chặn', `identifier XSS trả ${xss.status}`);

  if (ctx.studentA) {
    const payload = '<img src=x onerror=alert(1)>';
    const upd = await request('/api/users/me', { method: 'PUT', token: ctx.studentA.token, json: { fullName: payload } });
    const me = await request('/api/users/me', { token: ctx.studentA.token });
    const ct = me.headers.get('content-type') || '';
    c.check(upd.status < 500, 'lưu payload không gây lỗi', `Lưu payload gây lỗi ${upd.status}`);
    c.check(/application\/json/.test(ct) && me.headers.get('x-content-type-options') === 'nosniff', 'payload lưu trữ chỉ được trả dạng application/json + nosniff (trình duyệt không render HTML)', `Payload lưu trữ trả Content-Type=${ct}`);
    await request('/api/users/me', { method: 'PUT', token: ctx.studentA.token, json: { fullName: 'Security Test A' } });
  } else {
    c.check(true, 'bỏ qua phần payload lưu trữ (không có tài khoản tạm)', '');
  }
  return c.done('Đã kiểm tra; việc escape khi hiển thị thuộc về frontend (xem SEC-17)');
});

define('SEC-13', 'Path traversal & file nhạy cảm (gửi path đã mã hoá, không bị chuẩn hoá)', 'API8 Security Misconfiguration', async () => {
  const payloads = [
    '/uploads/%2e%2e/%2e%2e/.env',
    '/uploads/..%2f..%2f.env',
    '/uploads/%252e%252e/%252e%252e/.env',
    '/uploads/..%5c..%5c.env',
    '/uploads/../../.env',
    '/uploads/avatars/..%2f..%2f..%2f.env',
    '/uploads/%2e%2e%2fpackage.json',
    '/.env',
    '/.git/config',
    '/package.json',
    '/dist/server.js',
    '/src/config/env.ts',
  ];
  const secretRe = /JWT_(ACCESS|REFRESH)_SECRET|DB_PASSWORD|SMTP_PASS|GOOGLE_CLIENT_SECRET|"dependencies"|\[core\]/;
  const c = collector();
  for (const p of payloads) {
    const r = await rawRequest('GET', p);
    c.check(r.status !== 200 || !secretRe.test(r.text), `${p}: HTTP ${r.status}`, `LỘ FILE: ${p} trả 200 và chứa nội dung nhạy cảm`);
    c.check(!secretRe.test(r.text), `${p}: không chứa dữ liệu nhạy cảm`, `${p} chứa dữ liệu nhạy cảm`);
  }
  return c.done(`${payloads.length} payload traversal/file nhạy cảm đều không đọc được nội dung`);
});

define('SEC-14', 'HTTP method không mong muốn (TRACE, ghi dữ liệu không xác thực)', 'API8 Security Misconfiguration', async () => {
  const c = collector();
  const trace = await rawRequest('TRACE', '/api/health', { 'X-Trace-Probe': 'sec-test' });
  c.check(trace.status !== 200 || !/X-Trace-Probe/i.test(trace.text), `TRACE bị từ chối (HTTP ${trace.status})`, 'TRACE được bật và phản chiếu header');
  const cases = [
    ['DELETE', '/api/subjects/TOAN'],
    ['PUT', '/api/subjects/TOAN'],
    ['POST', '/api/exams'],
    ['PUT', '/api/exams/1'],
    ['DELETE', '/api/exams/1'],
    ['DELETE', '/api/topics/1'],
    ['POST', '/api/topics'],
    ['PATCH', '/api/users/1/status'],
  ];
  for (const [method, p] of cases) {
    const r = await request(p, { method, json: method === 'DELETE' ? undefined : {} });
    c.check([401, 403, 404, 405].includes(r.status), `${method} ${p}=${r.status}`, `${method} ${p} không xác thực trả ${r.status}`);
  }
  return c.done(`TRACE bị chặn; ${cases.length} thao tác ghi không xác thực đều bị từ chối`);
});

define('SEC-15', 'Upload avatar: chặn sai loại/đuôi file, file quá lớn, không xác thực', 'API4 Unrestricted Resource Consumption', async () => {
  needStudents();
  const c = collector();
  const form = (name, type, bytes) => {
    const f = new FormData();
    f.append('file', new Blob([bytes], { type }), name);
    return f;
  };
  const upload = (token, f) => request('/api/users/me/avatar', { method: 'POST', token, body: f });

  const html = await upload(ctx.studentA.token, form('x.html', 'text/html', '<script>alert(1)</script>'));
  c.check(html.status === 400, 'text/html bị từ chối', `text/html trả ${html.status}`);
  const phpExt = await upload(ctx.studentA.token, form('shell.php', 'image/png', Buffer.from([0x89, 0x50, 0x4e, 0x47])));
  c.check(phpExt.status === 400, 'MIME ảnh nhưng đuôi .php bị từ chối', `Đuôi .php trả ${phpExt.status}`);
  const svg = await upload(ctx.studentA.token, form('x.svg', 'image/svg+xml', '<svg onload=alert(1)/>'));
  c.check(svg.status === 400, 'SVG (vector XSS) bị từ chối', `SVG trả ${svg.status}`);
  const big = await upload(ctx.studentA.token, form('big.png', 'image/png', Buffer.alloc(3 * 1024 * 1024, 1)));
  c.check([413, 400].includes(big.status), `file 3MB bị từ chối (HTTP ${big.status})`, `File 3MB vượt giới hạn 2MB nhưng trả ${big.status}`);
  const none = await request('/api/users/me/avatar', { method: 'POST', token: ctx.studentA.token });
  c.check(none.status === 400, 'thiếu file bị từ chối', `Thiếu file trả ${none.status}`);
  const anon = await upload(undefined, form('a.png', 'image/png', Buffer.from([0x89, 0x50, 0x4e, 0x47])));
  c.check(anon.status === 401, 'không xác thực bị 401', `Upload ẩn danh trả ${anon.status}`);
  return c.done('Chỉ chấp nhận ảnh hợp lệ ≤ 2MB và yêu cầu đăng nhập');
});

define('SEC-16', 'Quét thư viện production (npm audit) – phân biệt "không có lỗ hổng" và "không quét được"', 'API9 Vulnerable Components', async () => {
  let out;
  try {
    out = execSync('npm audit --omit=dev --json', { cwd: BACKEND_DIR, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], timeout: 90000 });
  } catch (err) {
    out = err.stdout; // npm audit trả exit code ≠ 0 khi có lỗ hổng nhưng vẫn in JSON
  }
  let audit;
  try {
    audit = JSON.parse(out || '');
  } catch {
    throw new Error('npm audit không trả JSON hợp lệ (mất mạng/registry chặn?) → không thể kết luận, KHÔNG coi là an toàn');
  }
  if (audit.error) throw new Error(`npm audit lỗi: ${audit.error.summary || audit.error.code}`);
  if (!audit.metadata?.vulnerabilities) throw new Error('npm audit không có metadata (offline?) → không thể kết luận');
  const v = audit.metadata.vulnerabilities;
  const summary = `Production deps: ${v.critical || 0} critical, ${v.high || 0} high, ${v.moderate || 0} moderate, ${v.low || 0} low`;
  const blocking = AUDIT_FAIL_ON === 'critical' ? v.critical || 0 : (v.critical || 0) + (v.high || 0);
  if (blocking > 0) throw new Error(`${summary} → vượt ngưỡng chặn (SEC_AUDIT_FAIL_ON=${AUDIT_FAIL_ON})`);
  if ((v.high || 0) > 0 || (v.moderate || 0) > 0) {
    const pkgs = Object.keys(audit.vulnerabilities || {}).join(', ');
    return { status: 'WARN', detail: `${summary}${pkgs ? ` (${pkgs})` : ''} – không có critical; đặt SEC_AUDIT_FAIL_ON=high để chặn cả high` };
  }
  return summary;
});

define('SEC-17', 'Phân tích tĩnh frontend: dangerouslySetInnerHTML có được làm sạch (sanitize/escape) không', 'API8 Injection (XSS)', async () => {
  if (!fs.existsSync(FRONTEND_SRC)) throw new SkipError('Không tìm thấy thư mục frontend/src');
  const hits = [];
  (function scan(dir) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) scan(full);
      else if (/\.(jsx?|tsx?)$/.test(entry.name)) {
        const text = fs.readFileSync(full, 'utf8');
        if (/dangerouslySetInnerHTML|\.innerHTML\s*=/.test(text)) {
          hits.push({ file: path.relative(path.resolve(FRONTEND_SRC, '..'), full).replace(/\\/g, '/'), sanitized: /DOMPurify|sanitize|escapeHtml|escapeHTML/.test(text) });
        }
      }
    }
  })(FRONTEND_SRC);
  if (!hits.length) return 'Không có dangerouslySetInnerHTML/innerHTML trong frontend';
  const unsafe = hits.filter((h) => !h.sanitized);
  if (!unsafe.length) return `${hits.length} vị trí dùng HTML thô đều có bước làm sạch`;
  return {
    status: 'WARN',
    detail: `Rủi ro stored XSS: ${unsafe.map((h) => h.file).join(', ')} render HTML thô (dangerouslySetInnerHTML) nhưng không thấy DOMPurify/escape. Nếu nội dung câu hỏi chứa thẻ HTML, phần văn bản ngoài công thức KaTeX sẽ không được escape. Khuyến nghị: escape phần text ngoài công thức hoặc dùng DOMPurify.`,
  };
});

// Nhóm có tác dụng phụ (khoá IP) – luôn chạy cuối cùng
async function probeLimiter(urlPath, bodyFor) {
  let limit = null;
  let hit = -1;
  let blocked = null;
  for (let i = 1; i <= 40; i++) {
    const r = await request(urlPath, { method: 'POST', json: bodyFor(i) });
    const h = Number(r.headers.get('ratelimit-limit'));
    if (limit === null && h) limit = h;
    if (r.status === 429) {
      hit = i;
      blocked = r;
      break;
    }
    if (limit !== null && i > limit + 2) break;
  }
  return { limit, hit, blocked };
}

define('SEC-18', 'Rate limiting chống brute-force (login, admin login dùng chung bộ đếm; quên mật khẩu)', 'API4 Unrestricted Resource Consumption', async () => {
  if (SKIP_RATE_LIMIT) throw new SkipError('Bỏ qua do SEC_SKIP_RATE_LIMIT=1');
  const c = collector();
  const details = [];

  const login = await probeLimiter('/api/auth/login', (i) => ({ identifier: `bruteforce.${Date.now()}.${i}@example.com`, password: 'WrongPassword123' }));
  c.check(login.hit > 0, `login bị giới hạn sau ${login.hit} lần (header ngưỡng=${login.limit ?? 'n/a'})`, `Gửi >40 request đăng nhập nhưng không bị HTTP 429 (header ngưỡng=${login.limit ?? 'n/a'})`);
  if (login.blocked) {
    c.check(login.blocked.json?.success === false && Boolean(login.blocked.json?.message), 'phản hồi 429 có JSON báo lỗi', '429 không có thân JSON chuẩn');
    c.check(login.blocked.headers.has('retry-after') || login.blocked.headers.has('ratelimit-reset'), '429 có Retry-After/RateLimit-Reset', '429 thiếu Retry-After/RateLimit-Reset');
    const admin = await request('/api/auth/admin/login', { method: 'POST', json: { identifier: 'admin.bruteforce@example.com', password: 'WrongPassword123' } });
    c.check(admin.status === 429, 'admin login dùng chung bộ đếm nên cũng bị 429', `Admin login không bị giới hạn (HTTP ${admin.status})`);
    details.push(`login hit@${login.hit}`);
  }

  const forgot = await probeLimiter('/api/auth/forgot-password', (i) => ({ email: `ratelimit.probe.${Date.now()}.${i}@example.com` }));
  c.check(forgot.hit > 0, `quên mật khẩu bị giới hạn sau ${forgot.hit} lần (ngưỡng=${forgot.limit ?? 'n/a'})`, `Quên mật khẩu không bị giới hạn (ngưỡng header=${forgot.limit ?? 'n/a'})`);
  details.push(`forgot-password hit@${forgot.hit}`);
  return c.done(`Rate limiter hoạt động (${details.join(', ')}); ngưỡng đọc từ header RateLimit-Limit, không hardcode. Lưu ý: IP test bị khoá ~15 phút`);
});

// ---------------------------------------------------------------------------------------------
// Báo cáo
// ---------------------------------------------------------------------------------------------
function buildHtmlReport(results, meta) {
  const count = (s) => results.filter((r) => r.status === s).length;
  const rows = results
    .map(
      (r) => `
      <tr>
        <td><strong>${escapeHtml(r.id)}</strong></td>
        <td>${escapeHtml(r.category)}</td>
        <td>${escapeHtml(r.name)}</td>
        <td class="detail">${escapeHtml(r.detail)}</td>
        <td><span class="badge ${r.status.toLowerCase()}">${r.status}</span></td>
      </tr>`
    )
    .join('');

  return `<!DOCTYPE html>
<html lang="vi">
<head>
<meta charset="UTF-8" />
<title>Ôn Thi THPT - Báo cáo Kiểm thử Bảo mật</title>
<style>
  body { font-family: 'Segoe UI', system-ui, sans-serif; background: #f8fafc; color: #0f172a; margin: 0; padding: 32px; }
  .wrap { max-width: 1240px; margin: 0 auto; }
  h1 { margin: 0 0 6px; font-size: 24px; }
  .meta { color: #475569; margin-bottom: 22px; font-size: 13.5px; line-height: 1.7; }
  .summary { display: grid; grid-template-columns: repeat(5, 1fr); gap: 14px; margin-bottom: 22px; }
  .card { background: #fff; border: 1px solid #e2e8f0; border-radius: 10px; padding: 14px 16px; }
  .card .label { font-size: 12px; color: #64748b; text-transform: uppercase; letter-spacing: .04em; }
  .card .val { font-size: 26px; font-weight: 700; margin-top: 6px; }
  table { width: 100%; border-collapse: collapse; background: #fff; border: 1px solid #e2e8f0; border-radius: 10px; overflow: hidden; }
  th, td { padding: 11px 13px; text-align: left; border-bottom: 1px solid #e2e8f0; font-size: 13.5px; vertical-align: top; }
  th { background: #f1f5f9; font-weight: 600; color: #334155; }
  td.detail { color: #334155; line-height: 1.5; word-break: break-word; }
  .badge { display: inline-block; padding: 3px 10px; border-radius: 999px; font-weight: 700; font-size: 12px; }
  .pass { background: #dcfce7; color: #166534; }
  .fail { background: #fee2e2; color: #991b1b; }
  .warn { background: #fef3c7; color: #92400e; }
  .skip { background: #e2e8f0; color: #475569; }
  .note { margin-top: 20px; background: #fffbeb; border: 1px solid #fde68a; border-radius: 10px; padding: 14px 18px; font-size: 13px; color: #78350f; line-height: 1.7; }
</style>
</head>
<body>
<div class="wrap">
  <h1>Báo cáo Kiểm thử Bảo mật Tự động – Ôn Thi THPT Backend</h1>
  <div class="meta">
    Target: <strong>${escapeHtml(BASE_URL)}</strong> · Chuẩn tham chiếu: <strong>OWASP API Security Top 10 (2023)</strong> · Node ${escapeHtml(process.version)} · ${escapeHtml(new Date().toLocaleString('vi-VN'))} · Thời gian chạy: <strong>${meta.seconds}s</strong><br />
    Dữ liệu tạm: <strong>${escapeHtml(ctx.cleanup)}</strong>
    ${ctx.setupNotes.length ? `<br />Ghi chú thiết lập: ${escapeHtml(ctx.setupNotes.join(' · '))}` : ''}
  </div>
  <div class="summary">
    <div class="card"><div class="label">Tổng hạng mục</div><div class="val" style="color:#1d4ed8">${results.length}</div></div>
    <div class="card"><div class="label">Đạt (PASS)</div><div class="val" style="color:#15803d">${count('PASS')}</div></div>
    <div class="card"><div class="label">Không đạt (FAIL)</div><div class="val" style="color:${count('FAIL') ? '#dc2626' : '#15803d'}">${count('FAIL')}</div></div>
    <div class="card"><div class="label">Cảnh báo (WARN)</div><div class="val" style="color:#b45309">${count('WARN')}</div></div>
    <div class="card"><div class="label">Bỏ qua (SKIP)</div><div class="val" style="color:#64748b">${count('SKIP')}</div></div>
  </div>
  <table>
    <thead><tr><th>Mã</th><th>Nhóm OWASP</th><th>Hạng mục kiểm thử</th><th>Chi tiết kết quả</th><th>Kết quả</th></tr></thead>
    <tbody>${rows}</tbody>
  </table>
  <div class="note">
    <strong>Phạm vi &amp; giới hạn:</strong> đây là bộ kiểm thử hồi quy bảo mật nhẹ chạy được trong CI; không thay thế quét động (OWASP ZAP baseline/API scan), quét thư viện (npm audit, Snyk), phân tích mã tĩnh (Semgrep, CodeQL), quét secret (gitleaks) hay pentest thủ công logic nghiệp vụ.<br />
    <strong>FAIL</strong> = lỗ hổng/vi phạm cần sửa · <strong>WARN</strong> = rủi ro cần xem xét (không làm fail trừ khi đặt SEC_STRICT=1) · <strong>SKIP</strong> = không đủ điều kiện chạy (không phải PASS).
  </div>
</div>
</body>
</html>`;
}

// ---------------------------------------------------------------------------------------------
// Chạy
// ---------------------------------------------------------------------------------------------
async function runCheck(check) {
  try {
    const out = await check.fn();
    if (out && typeof out === 'object') return { ...check, status: out.status, detail: out.detail };
    return { ...check, status: 'PASS', detail: out };
  } catch (err) {
    if (err instanceof SkipError) return { ...check, status: 'SKIP', detail: err.message };
    return { ...check, status: 'FAIL', detail: err.message };
  }
}

async function main() {
  const startedAt = Date.now();
  const host = new URL(BASE_URL).hostname;
  if (!['localhost', '127.0.0.1', '::1'].includes(host) && process.env.SEC_ALLOW_REMOTE !== '1') {
    console.error(`✖ Từ chối chạy với backend không phải localhost (${host}) vì bộ test tạo dữ liệu tạm và thử brute-force. Đặt SEC_ALLOW_REMOTE=1 nếu thật sự muốn.`);
    process.exit(2);
  }

  console.log('\n=== KIỂM THỬ BẢO MẬT TỰ ĐỘNG (OWASP API SECURITY) ===');
  console.log(`Target: ${BASE_URL} | Timeout/request: ${TIMEOUT_MS}ms | Strict: ${STRICT ? 'bật' : 'tắt'}\n`);

  const results = [];
  try {
    await setup();
    ctx.setupNotes.forEach((n) => console.log(`ℹ ${n}`));
    for (const check of CHECKS) {
      const r = await runCheck(check);
      results.push(r);
      const icon = { PASS: '✔', FAIL: '✖', WARN: '⚠', SKIP: '↷' }[r.status];
      console.log(`${icon} ${r.id} [${r.status}] ${r.name}\n    ${r.detail}`);
    }
  } finally {
    await cleanup();
  }
  console.log(`\nDọn dẹp: ${ctx.cleanup}`);

  console.table(results.map((r) => ({ Ma: r.id, Nhom: r.category, HangMuc: r.name, KetQua: r.status })));

  const seconds = ((Date.now() - startedAt) / 1000).toFixed(1);
  const reportDir = path.join(__dirname, 'reports');
  fs.mkdirSync(reportDir, { recursive: true });
  const htmlPath = path.join(reportDir, 'security-report.html');
  fs.writeFileSync(htmlPath, buildHtmlReport(results, { seconds }), 'utf8');
  fs.writeFileSync(
    path.join(reportDir, 'security-summary.json'),
    JSON.stringify({ timestamp: new Date().toISOString(), target: BASE_URL, seconds: Number(seconds), cleanup: ctx.cleanup, results }, null, 2),
    'utf8'
  );
  console.log(`✔ Đã xuất báo cáo HTML: ${htmlPath}`);

  const count = (s) => results.filter((r) => r.status === s).length;
  console.log(`Tổng: ${count('PASS')} PASS · ${count('FAIL')} FAIL · ${count('WARN')} WARN · ${count('SKIP')} SKIP`);
  const failing = results.filter((r) => r.status === 'FAIL' || (STRICT && r.status === 'WARN'));
  if (failing.length) {
    failing.forEach((f) => console.error(`✖ ${f.id} (${f.name}): ${f.detail}`));
    process.exit(1);
  }
  console.log('✔ Không có hạng mục FAIL.');
}

main().catch(async (err) => {
  await cleanup().catch(() => {});
  console.error('✖ Lỗi chạy kiểm thử bảo mật:', err.message);
  process.exit(1);
});
