import client from './client'

// Dat false khi backend da co API /api/subjects va /api/exams
const USE_MOCK = true

const SUBJECTS = [
  { code: 'TOAN', name: 'Toán', hot: true },
  { code: 'ANH', name: 'Anh văn', hot: true },
  { code: 'LY', name: 'Vật lý' },
  { code: 'HOA', name: 'Hoá học' },
  { code: 'SINH', name: 'Sinh học' },
  { code: 'VAN', name: 'Ngữ văn', hot: true },
  { code: 'SU', name: 'Lịch sử' },
  { code: 'DIA', name: 'Địa lý' },
]

const EXAM_TYPES = {
  THPT: 'Thi tốt nghiệp THPT',
  DGNL_HCM: 'ĐGNL ĐHQG TP.HCM',
  DGNL_HN: 'ĐGNL ĐHQG Hà Nội',
  DGTD_BK: 'ĐGTD ĐH Bách khoa Hà Nội',
}

// Sinh du lieu gia co dinh (khong random) de moi lan tai trang deu giong nhau
function buildExams() {
  const exams = []
  let id = 1
  SUBJECTS.forEach((s, si) => {
    for (let n = 1; n <= 12; n++) {
      const grade = 10 + ((n + si) % 3)
      const type = grade === 12 ? (n % 4 === 0 ? 'DGNL_HCM' : 'THPT') : 'THPT'
      const isDgnl = type !== 'THPT'
      exams.push({
        id: id++,
        title: isDgnl
          ? `Đề ${EXAM_TYPES[type]} - ${s.name} - Đề ${String(n).padStart(2, '0')}`
          : `Đề thi thử ${grade === 12 ? 'tốt nghiệp THPT 2026' : `lớp ${grade}`} môn ${s.name} - Đề ${String(n).padStart(2, '0')}`,
        subjectCode: s.code,
        subjectName: s.name,
        grade,
        examType: type,
        questionCount: s.code === 'VAN' ? 4 : s.code === 'ANH' ? 50 : 40 + (n % 3) * 5,
        durationMinutes: s.code === 'VAN' ? 120 : 50 + (n % 3) * 20,
        attemptCount: 300 + ((n * 137 + si * 71) % 2200),
        createdAt: new Date(2026, 8, 30 - n).toISOString(),
        description: `Đề gồm các câu hỏi bám sát cấu trúc đề thi chính thức môn ${s.name}. Làm bài, nộp bài và xem lời giải chi tiết ngay sau khi hoàn thành.`,
        totalScore: 10,
      })
    }
  })
  // De moi nhat truoc
  return exams.sort((a, b) => b.createdAt.localeCompare(a.createdAt) || b.id - a.id)
}

const EXAMS = buildExams()
const delay = (ms = 300) => new Promise((r) => setTimeout(r, ms))

const mock = {
  async subjects() {
    await delay(150)
    return SUBJECTS.map((s) => ({
      ...s,
      examCount: EXAMS.filter((e) => e.subjectCode === s.code).length,
    }))
  },

  async exams({ subject, grade, examType, keyword, page = 0, size = 12 } = {}) {
    await delay()
    const kw = keyword?.trim().toLowerCase()
    const filtered = EXAMS.filter((e) =>
      (!subject || e.subjectCode === subject) &&
      (!grade || e.grade === Number(grade)) &&
      (!examType || e.examType === examType) &&
      (!kw || e.title.toLowerCase().includes(kw)))
    const totalItems = filtered.length
    return {
      items: filtered.slice(page * size, page * size + size),
      page,
      size,
      totalItems,
      totalPages: Math.ceil(totalItems / size),
    }
  },

  async exam(id) {
    await delay()
    const found = EXAMS.find((e) => e.id === Number(id))
    if (!found) {
      const err = new Error('Not found')
      err.response = { status: 404, data: { status: 404, message: 'Không tìm thấy đề thi' } }
      throw err
    }
    return found
  },
}

const real = {
  subjects: () => client.get('/api/subjects').then((r) => r.data),
  exams: (params) => client.get('/api/exams', { params }).then((r) => r.data),
  exam: (id) => client.get(`/api/exams/${id}`).then((r) => r.data),
}

export const examApi = USE_MOCK ? mock : real
export const EXAM_TYPE_LABELS = EXAM_TYPES
