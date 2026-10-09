import client from './client'

// Dat false khi backend da co day du API /api/subjects, /api/exams, /api/exams/:id/questions...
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

const OPTION_KEYS = ['A', 'B', 'C', 'D']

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
        // Gioi han so cau de demo khong qua dai; de that se lay dung so cau cua ngan hang de
        questionCount: Math.min(s.code === 'ANH' ? 50 : 40 + (n % 3) * 5, 20),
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

function notFound(message) {
  const err = new Error(message)
  err.response = { status: 404, data: { status: 404, message } }
  return err
}

/**
 * Sinh ngan hang cau hoi gia lap, co dinh theo examId (seed) de lan sau tai lai van giong.
 * Noi dung chi la placeholder minh hoa giao dien - se thay bang ngan hang cau hoi that cua BE.
 * correctKey duoc giu rieng, KHONG tra ve o questions() (giong API that de tranh lo dap an).
 */
function buildQuestionBank(exam) {
  const questions = []
  for (let i = 1; i <= exam.questionCount; i++) {
    const seed = exam.id * 131 + i * 17
    const correctKey = OPTION_KEYS[seed % 4]
    questions.push({
      id: exam.id * 1000 + i,
      order: i,
      content: `Câu ${i}. Đây là câu hỏi minh hoạ môn ${exam.subjectName} thuộc "${exam.title}".`,
      options: OPTION_KEYS.map((key) => ({
        key,
        text: `Phương án ${key} cho câu ${i}`,
      })),
      correctKey,
      explanation: `Đáp án đúng là phương án ${correctKey}. Phần giải thích chi tiết sẽ được bổ sung cùng ngân hàng câu hỏi thật.`,
    })
  }
  return questions
}

const QUESTION_BANK = new Map() // examId -> cau hoi (ca dap an dung, chi dung noi bo)
const ATTEMPTS = new Map() // attemptId -> ket qua bai lam, de ResultPage doc lai khi F5
let nextAttemptId = 1

function questionsOf(examId) {
  if (!QUESTION_BANK.has(examId)) {
    const exam = EXAMS.find((e) => e.id === examId)
    if (!exam) return null
    QUESTION_BANK.set(examId, buildQuestionBank(exam))
  }
  return QUESTION_BANK.get(examId)
}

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
    if (!found) throw notFound('Không tìm thấy đề thi')
    return found
  },

  /** Danh sach cau hoi KHONG kem dap an dung (giong luc lam bai that) */
  async questions(examId) {
    await delay()
    const bank = questionsOf(Number(examId))
    if (!bank) throw notFound('Không tìm thấy đề thi')
    return bank.map(({ correctKey, explanation, ...q }) => q)
  },

  /** answers: { [questionId]: 'A' | 'B' | 'C' | 'D' } */
  async submit(examId, answers, durationSeconds) {
    await delay(400)
    const exam = EXAMS.find((e) => e.id === Number(examId))
    const bank = questionsOf(Number(examId))
    if (!exam || !bank) throw notFound('Không tìm thấy đề thi')

    const review = bank.map((q) => {
      const selectedKey = answers[q.id] ?? null
      return {
        id: q.id,
        order: q.order,
        content: q.content,
        options: q.options,
        correctKey: q.correctKey,
        explanation: q.explanation,
        selectedKey,
        isCorrect: selectedKey === q.correctKey,
      }
    })
    const correctCount = review.filter((q) => q.isCorrect).length
    const score = Math.round((correctCount / bank.length) * exam.totalScore * 100) / 100

    const attemptId = nextAttemptId++
    const result = {
      attemptId,
      examId: exam.id,
      examTitle: exam.title,
      score,
      totalScore: exam.totalScore,
      correctCount,
      totalQuestions: bank.length,
      durationSeconds,
      submittedAt: new Date().toISOString(),
      questions: review,
    }
    ATTEMPTS.set(attemptId, result)
    return { attemptId, score: result.score, totalScore: result.totalScore }
  },

  async attempt(attemptId) {
    await delay(150)
    const found = ATTEMPTS.get(Number(attemptId))
    if (!found) throw notFound('Không tìm thấy kết quả bài làm')
    return found
  },
}

const real = {
  subjects: () => client.get('/api/subjects').then((r) => r.data),
  exams: (params) => client.get('/api/exams', { params }).then((r) => r.data),
  exam: (id) => client.get(`/api/exams/${id}`).then((r) => r.data),
  questions: (examId) => client.get(`/api/exams/${examId}/questions`).then((r) => r.data),
  submit: (examId, answers, durationSeconds) =>
    client.post(`/api/exams/${examId}/submit`, { answers, durationSeconds }).then((r) => r.data),
  attempt: (attemptId) => client.get(`/api/attempts/${attemptId}`).then((r) => r.data),
}

export const examApi = USE_MOCK ? mock : real
export const EXAM_TYPE_LABELS = EXAM_TYPES
export const OPTION_LETTERS = OPTION_KEYS
