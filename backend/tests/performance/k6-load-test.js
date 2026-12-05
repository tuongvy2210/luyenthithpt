/**
 * Kịch bản Kiểm thử Hiệu năng bằng Grafana k6 (Ramp-up + Steady + Peak + Ramp-down)
 *
 * Chạy chuẩn (tự bật Web Dashboard & xuất báo cáo HTML kèm biểu đồ timeline):
 *   npm --prefix backend run test:k6
 *
 * Hoặc chạy trực tiếp bằng k6 CLI:
 *   K6_WEB_DASHBOARD=true K6_WEB_DASHBOARD_EXPORT=tests/performance/reports/k6-report.html k6 run tests/performance/k6-load-test.js
 */
import http from "k6/http";
import { check, group, sleep } from "k6";
import { Trend, Rate } from "k6/metrics";
import { textSummary } from "https://jslib.k6.io/k6-summary/0.0.2/index.js";

const BASE_URL = (__ENV.BASE_URL || "http://localhost:8080").replace(
  /\/+$/,
  "",
);
const ADMIN_EMAIL = __ENV.ADMIN_EMAIL || "";
const ADMIN_PASSWORD = __ENV.ADMIN_PASSWORD || "";

// Custom metrics theo nhóm nghiệp vụ
const publicFlowDuration = new Trend("dol_public_flow_ms", true);
const adminStatsDuration = new Trend("dol_admin_stats_ms", true);
const businessErrorRate = new Rate("dol_business_errors");

export const options = {
  // Mô hình tải nhiều giai đoạn: Warm-up -> Normal Load -> Peak -> Ramp-down
  stages: [
    {
      duration: __ENV.K6_STAGE_WARMUP || "10s",
      target: Number(__ENV.K6_VUS_WARMUP || 5),
    },
    {
      duration: __ENV.K6_STAGE_LOAD || "20s",
      target: Number(__ENV.K6_VUS_LOAD || 10),
    },
    {
      duration: __ENV.K6_STAGE_PEAK || "15s",
      target: Number(__ENV.K6_VUS_PEAK || 15),
    },
    { duration: __ENV.K6_STAGE_DOWN || "5s", target: 0 },
  ],
  thresholds: {
    http_req_failed: ["rate<0.01"], // Tỷ lệ lỗi HTTP < 1%
    http_req_duration: ["p(95)<2000", "p(99)<3000"], // Đúng chuẩn p95 & p99 của k6
    checks: ["rate>0.99"], // > 99% check nghiệp vụ đạt
    dol_business_errors: ["rate<0.01"],
    "http_req_duration{endpoint:GET /api/exams}": ["p(95)<200"],
  },
  summaryTrendStats: ["avg", "min", "med", "p(90)", "p(95)", "p(99)", "max"],
};

/**
 * setup() chạy 1 lần duy nhất trước khi sinh tải:
 * - Lấy 1 examId thực tế từ DB để test chi tiết đề thi.
 * - Đăng nhập 1 lần (nếu có ADMIN_EMAIL/ADMIN_PASSWORD) để lấy JWT dùng cho các API có xác thực
 *   (tránh bị loginLimiter 10 req/15m chặn khi chạy nhiều VU).
 */
export function setup() {
  let examId = null;
  let adminToken = null;

  const examsRes = http.get(`${BASE_URL}/api/exams?page=0&size=5`, {
    tags: { name: "setup_exams" },
  });
  if (examsRes.status === 200) {
    try {
      const parsed = examsRes.json();
      if (parsed?.data?.items?.length > 0) {
        examId = parsed.data.items[0].id;
      }
    } catch (_) {
      // ignore
    }
  }

  if (ADMIN_EMAIL && ADMIN_PASSWORD) {
    const loginRes = http.post(
      `${BASE_URL}/api/auth/admin/login`,
      JSON.stringify({ identifier: ADMIN_EMAIL, password: ADMIN_PASSWORD }),
      {
        headers: { "Content-Type": "application/json" },
        tags: { name: "setup_admin_login" },
      },
    );
    if (loginRes.status === 200) {
      try {
        adminToken = loginRes.json()?.data?.accessToken || null;
      } catch (_) {
        // ignore
      }
    }
  }

  return { examId, adminToken };
}

export default function (data) {
  // 1. Luồng người dùng công khai: Health -> Cấu hình -> Môn học -> Danh sách đề -> Chi tiết đề -> Chủ đề
  group("01. Luồng học sinh duyệt đề thi (Public)", () => {
    const t0 = Date.now();

    const rHealth = http.get(`${BASE_URL}/api/health`, {
      tags: { endpoint: "GET /api/health" },
    });
    const okHealth = check(rHealth, {
      "health status 200": (r) => r.status === 200,
      "health success=true": (r) => r.json("success") === true,
    });
    businessErrorRate.add(!okHealth);

    const rSettings = http.get(`${BASE_URL}/api/settings/public`, {
      tags: { endpoint: "GET /api/settings/public" },
    });
    const okSettings = check(rSettings, {
      "settings status 200": (r) => r.status === 200,
    });
    businessErrorRate.add(!okSettings);

    const rSubjects = http.get(`${BASE_URL}/api/subjects`, {
      tags: { endpoint: "GET /api/subjects" },
    });
    const okSubjects = check(rSubjects, {
      "subjects status 200": (r) => r.status === 200,
      "subjects có dữ liệu": (r) =>
        Array.isArray(r.json("data")) && r.json("data").length > 0,
    });
    businessErrorRate.add(!okSubjects);

    sleep(0.4); // Think time: học sinh chọn môn

    const rExams = http.get(`${BASE_URL}/api/exams?page=0&size=12`, {
      tags: { endpoint: "GET /api/exams" },
    });
    const okExams = check(rExams, {
      "exams status 200": (r) => r.status === 200,
      "exams có mảng items": (r) => Array.isArray(r.json("data.items")),
    });
    businessErrorRate.add(!okExams);

    if (data.examId) {
      const rDetail = http.get(`${BASE_URL}/api/exams/${data.examId}`, {
        tags: { endpoint: "GET /api/exams/:id" },
      });
      const okDetail = check(rDetail, {
        "exam detail status 200": (r) => r.status === 200,
        "exam detail khớp ID": (r) =>
          String(r.json("data.id")) === String(data.examId),
      });
      businessErrorRate.add(!okDetail);
    }

    const rTopics = http.get(`${BASE_URL}/api/topics?subject=TOAN`, {
      tags: { endpoint: "GET /api/topics" },
    });
    const okTopics = check(rTopics, {
      "topics status 200": (r) => r.status === 200,
    });
    businessErrorRate.add(!okTopics);

    publicFlowDuration.add(Date.now() - t0);
  });

  // 2. Luồng có xác thực JWT (chạy nếu setup() lấy được token quản trị)
  if (data.adminToken) {
    sleep(0.4); // Think time
    group("02. Luồng xác thực JWT & Dashboard (Authenticated)", () => {
      const authHeaders = { Authorization: `Bearer ${data.adminToken}` };

      const rMe = http.get(`${BASE_URL}/api/users/me`, {
        headers: authHeaders,
        tags: { endpoint: "GET /api/users/me" },
      });
      const okMe = check(rMe, {
        "users/me status 200": (r) => r.status === 200,
        "users/me có role": (r) => Boolean(r.json("data.user.role")),
      });
      businessErrorRate.add(!okMe);

      const rStats = http.get(`${BASE_URL}/api/admin/stats`, {
        headers: authHeaders,
        tags: { endpoint: "GET /api/admin/stats" },
      });
      adminStatsDuration.add(rStats.timings.duration);
      const okStats = check(rStats, {
        "admin/stats status 200": (r) => r.status === 200,
        "admin/stats có totalExams": (r) =>
          r.json("data.totalExams") !== undefined,
      });
      businessErrorRate.add(!okStats);
    });
  }

  sleep(0.8); // Think time giữa các phiên người dùng
}

export function handleSummary(data) {
  const summaryPath =
    __ENV.K6_SUMMARY_JSON || "tests/performance/reports/k6-summary.json";
  return {
    stdout: textSummary(data, { indent: " ", enableColors: true }), // in bảng kết quả ra màn hình
    [summaryPath]: JSON.stringify(data, null, 2),                    // vẫn lưu file JSON như cũ
  };
}
