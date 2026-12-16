/**
 * Mock API & tiện ích dùng chung cho các bộ test Playwright E2E.
 * Chỉ chặn các đường dẫn /api/... (không khớp với ES modules /src/api/*.js của Vite).
 */
export const MOCK_SUBJECTS = [
  { id: 1, code: 'TOAN', name: 'Toán học', examCount: 2 },
  { id: 2, code: 'VAT_LY', name: 'Vật lý', examCount: 1 },
  { id: 3, code: 'TIENG_ANH', name: 'Tiếng Anh', examCount: 1 },
]

export const MOCK_EXAMS = [
  {
    id: 101,
    title: 'Đề minh họa Toán THPT 2026 - Số 01',
    description: 'Đề thi thử chuẩn cấu trúc Bộ GD&ĐT năm 2026.',
    subjectCode: 'TOAN',
    subjectName: 'Toán học',
    examType: 'THPT',
    durationMinutes: 90,
    questionCount: 22,
    attemptCount: 145,
    totalScore: 10,
    createdAt: '2026-10-15T08:00:00Z',
  },
  {
    id: 102,
    title: 'Đề luyện tập Vật lý Chương 1',
    description: 'Ôn tập dao động điều hòa và sóng cơ.',
    subjectCode: 'VAT_LY',
    subjectName: 'Vật lý',
    examType: 'THPT',
    durationMinutes: 50,
    questionCount: 28,
    attemptCount: 89,
    totalScore: 10,
    createdAt: '2026-10-20T08:00:00Z',
  },
  {
    id: 103,
    title: 'Đề thi thử ĐGNL Tiếng Anh 2026',
    description: 'Luyện đọc hiểu và ngữ pháp ĐGNL ĐHQG TP.HCM.',
    subjectCode: 'TIENG_ANH',
    subjectName: 'Tiếng Anh',
    examType: 'DGNL_HCM',
    durationMinutes: 60,
    questionCount: 40,
    attemptCount: 210,
    totalScore: 10,
    createdAt: '2026-11-01T08:00:00Z',
  },
]

export const MOCK_STUDENT = {
  id: 10,
  fullName: 'Nguyễn Minh Quân',
  email: 'student@luyenthithpt.vn',
  role: 'STUDENT',
}

export const MOCK_ADMIN = {
  id: 1,
  fullName: 'Quản trị viên Hệ thống',
  email: 'admin@luyenthithpt.vn',
  role: 'ADMIN',
}

export function buildAdminStats({ totalAttempts = 540, avgScore = 7.6 } = {}) {
  return {
    totalUsers: 128,
    totalExams: 35,
    totalSubjects: 8,
    totalQuestions: 1450,
    totalAttempts,
    avgScore,
    trend: [
      { date: '2026-11-24', attempts: 18, practice: 12 },
      { date: '2026-11-25', attempts: 24, practice: 15 },
      { date: '2026-11-26', attempts: 31, practice: 20 },
    ],
    scoreDistribution: [
      { range: '0-2', count: 2 },
      { range: '2-4', count: 5 },
      { range: '4-6', count: 14 },
      { range: '6-8', count: 38 },
      { range: '8-10', count: 27 },
    ],
    bySubject: [
      { code: 'TOAN', name: 'Toán học', exams: 12, attempts: 240, avgScore: 7.8 },
      { code: 'VAT_LY', name: 'Vật lý', exams: 8, attempts: 150, avgScore: 7.4 },
    ],
    targetExamBreakdown: [
      { exam: 'THPT', count: 95 },
      { exam: 'DGNL_HCM', count: 33 },
    ],
    recentAttempts: [],
    hotExams: [],
  }
}

/** Ghi nhận mọi lỗi JavaScript chưa được bắt (uncaught pageerror) trong quá trình test */
export function trackPageErrors(page) {
  const errors = []
  page.on('pageerror', (err) => errors.push(err.message))
  return errors
}

/** Khởi tạo sẵn phiên đăng nhập (STUDENT hoặc ADMIN) vào localStorage trước khi load trang */
export async function seedSession(page, role) {
  if (role === 'ADMIN') {
    await page.addInitScript(() => {
      localStorage.setItem('dol_admin_access_token', 'mock-admin-token')
      localStorage.setItem('dol_admin_refresh_token', 'mock-admin-refresh')
    })
  } else if (role === 'STUDENT') {
    await page.addInitScript(() => {
      localStorage.setItem('dol_access_token', 'mock-student-token')
      localStorage.setItem('dol_refresh_token', 'mock-student-refresh')
    })
  }
}

/** Thiết lập mock API mặc định cho mọi kịch bản E2E */
export async function setupBaseMocks(page, overrides = {}) {
  await page.route(/^https?:\/\/[^/]+\/api\//, async (route) => {
    const req = route.request()
    const url = new URL(req.url())
    const path = url.pathname

    if (overrides.handler) {
      const handled = await overrides.handler(route, url, req)
      if (handled) return
    }

    if (path === '/api/settings/public') {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          data: { siteName: 'Ôn Thi THPT', announcementEnabled: false, announcementText: '' },
        }),
      })
    }

    if (path === '/api/subjects') {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ success: true, data: MOCK_SUBJECTS }),
      })
    }

    if (path === '/api/exams') {
      const subject = url.searchParams.get('subject') || ''
      const keyword = (url.searchParams.get('keyword') || '').toLowerCase()
      const filtered = MOCK_EXAMS.filter((e) => {
        if (subject && e.subjectCode !== subject) return false
        if (keyword && !e.title.toLowerCase().includes(keyword)) return false
        return true
      })
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          data: { items: filtered, totalItems: filtered.length, page: 0, totalPages: 1 },
        }),
      })
    }

    const examDetailMatch = /^\/api\/exams\/(\d+)$/.exec(path)
    if (examDetailMatch) {
      const exam = MOCK_EXAMS.find((e) => e.id === Number(examDetailMatch[1]))
      if (!exam) {
        return route.fulfill({
          status: 404,
          contentType: 'application/json',
          body: JSON.stringify({ status: 404, message: 'Không tìm thấy đề thi' }),
        })
      }
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ success: true, data: exam }),
      })
    }

    if (path === '/api/auth/me') {
      const auth = req.headers()['authorization'] || ''
      if (auth.includes('mock-admin-token')) {
        return route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ success: true, data: { user: MOCK_ADMIN } }),
        })
      }
      if (auth.includes('mock-student-token')) {
        return route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ success: true, data: { user: MOCK_STUDENT } }),
        })
      }
      return route.fulfill({
        status: 401,
        contentType: 'application/json',
        body: JSON.stringify({ status: 401, message: 'Unauthorized' }),
      })
    }

    if (path === '/api/users') {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          data: {
            items: [{ ...MOCK_STUDENT, createdAt: '2026-11-10T08:00:00Z' }],
            pagination: { total: 128, page: 1, limit: 5, totalPages: 26 },
          },
        }),
      })
    }

    if (path === '/api/admin/stats') {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ success: true, data: buildAdminStats() }),
      })
    }

    return route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ success: true, data: {} }),
    })
  })
}
