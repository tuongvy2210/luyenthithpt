import client from './client'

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
const STATEMENT_KEYS = ['a', 'b', 'c', 'd']

/**
 * Cau truc 3 phan theo dung de minh hoa cua Bo GD&DT (format thi THPT tu 2025):
 *  - Phan I: trac nghiem 4 phuong an, chon 1 - 0.25d/cau (12 cau = 3d)
 *  - Phan II: dung/sai, moi cau co 4 y a/b/c/d - cham theo so y dung (4 cau = 4d)
 *  - Phan III: tra loi ngan (dien so) - 0.5d/cau (6 cau = 3d)
 * Tong 10 diem, 90 phut lam bai.
 */
const PART_META = {
  I: {
    label: 'Phần I. Câu trắc nghiệm nhiều phương án lựa chọn',
    instruction: 'Mỗi câu hỏi thí sinh chỉ chọn một phương án.',
    type: 'MCQ',
    pointsPerQuestion: 0.25,
  },
  II: {
    label: 'Phần II. Câu trắc nghiệm đúng sai',
    instruction: 'Trong mỗi ý a), b), c), d) ở mỗi câu, thí sinh chọn đúng hoặc sai.',
    type: 'TRUE_FALSE',
    maxPointsPerQuestion: 1,
  },
  III: {
    label: 'Phần III. Câu trắc nghiệm trả lời ngắn',
    instruction: 'Thí sinh điền đáp án là một số vào ô trả lời.',
    type: 'SHORT_ANSWER',
    pointsPerQuestion: 0.5,
  },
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
        // Dong nhat theo cau truc 3 phan: 12 + 4 + 6 = 22 cau, xem buildQuestionBank()
        questionCount: 22,
        durationMinutes: 90,
        attemptCount: 300 + ((n * 137 + si * 71) % 2200),
        createdAt: new Date(2026, 8, 30 - n).toISOString(),
        description: `Đề gồm 3 phần theo đúng cấu trúc đề minh hoạ của Bộ GD&ĐT: trắc nghiệm nhiều phương án, trắc nghiệm đúng/sai và trắc nghiệm trả lời ngắn. Làm bài, nộp bài và xem lời giải chi tiết ngay sau khi hoàn thành.`,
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

function validationError(field, message) {
  const err = new Error(message)
  err.response = { status: 400, data: { status: 400, message, errors: field ? { [field]: message } : {} } }
  return err
}

/**
 * Noi dung cau hoi mon TOAN la de minh hoa THAT cua Bo GD&DT (lop 10) - dung lam demo
 * cho that, dung chung cho moi "de" mon Toan. Cac mon khac dung placeholder vi chua co
 * ngan hang cau hoi tu BE.
 */
function toanQuestionSource() {
  return {
    I: [
      { content: 'Mệnh đề toán học nào sau đây là mệnh đề sai?', options: ['Số 2 là số nguyên.', 'Số 2 là số hữu tỉ.', 'Số 2 là số hữu tỉ dương.', 'Số 2 không là số nguyên tố.'], correct: 3 },
      { content: 'Cho hai tập hợp A và B. Tập hợp A ∩ B là', options: ['tập hợp tất cả các phần tử thuộc A hoặc thuộc B.', 'tập hợp tất cả các phần tử vừa thuộc A vừa thuộc B.', 'tập hợp các phần tử thuộc A nhưng không thuộc B.', 'tập hợp tất cả các phần tử thuộc B nhưng không thuộc A.'], correct: 1 },
      { content: 'Tập hợp rỗng là', options: ['tập hợp có đúng 1 phần tử.', 'tập hợp có đúng 2 phần tử.', 'tập hợp có vô số phần tử.', 'tập hợp không có phần tử nào.'], correct: 3 },
      { content: 'Cho hai tập hợp A và B khác ∅. Tập hợp A là tập hợp con của tập hợp B khi và chỉ khi', options: ['có một phần tử của A là phần tử của B.', 'mọi phần tử của B đều là phần tử của A.', 'mọi phần tử của A đều là phần tử của B.', 'hiệu của A và B là tập hợp khác rỗng.'], correct: 2 },
      { content: 'Với hai vectơ bất kì a, b và số thực k, phát biểu nào sau đây đúng?', options: ['k(a + b) = ka + kb.', 'k(a + b) = ak + bk.', '(a + b)k = ak + bk.', 'k(a + b) = ka + bk.'], correct: 0 },
      { content: 'Cho góc nhọn α tùy ý. Phát biểu nào sau đây là đúng?', options: ['sin(90° − α) = cos α.', 'sin(90° − α) = sin α.', 'sin(90° − α) = −sin α.', 'sin(90° − α) = −cos α.'], correct: 0 },
      { content: 'Cho góc nhọn α tùy ý. Phát biểu nào sau đây là đúng?', options: ['cos(180° − α) = cos α.', 'cos(180° − α) = sin α.', 'cos(180° − α) = −cos α.', 'cos(180° − α) = −sin α.'], correct: 2 },
      { content: 'Cho G là trọng tâm tam giác ABC và điểm M tùy ý. Phát biểu nào sau đây là đúng?', options: ['MA + MB + MC = 0.', 'MA + MB + MC = MG.', 'MA + MB + MC = 2MG.', 'MA + MB + MC = 3MG.'], correct: 3 },
      { content: 'Cho tam giác nhọn ABC nội tiếp đường tròn bán kính R. Phát biểu nào sau đây là đúng?', options: ['BC/sin A = 2R.', 'BC/cos A = 2R.', 'AB/cos A = 2R.', 'AB/sin A = 2R.'], correct: 0 },
      { content: 'Cho tam giác ABC. Phát biểu nào sau đây là đúng?', options: ['BC² = AB² + AC² + 2.AB.AC.cos A.', 'BC² = AB² + AC² − 2.AB.AC.cos A.', 'BC² = AB² + AC² + 2.AB.AC.sin A.', 'BC² = AB² + AC² − 2.AB.AC.sin A.'], correct: 1 },
      { content: 'Cho đoạn thẳng AB và điểm M thuộc đường thẳng AB sao cho 2MA = 3MB. Phát biểu nào sau đây đúng?', options: ['2.vectơ MA = 3.vectơ MB.', '2.vectơ MA = −3.vectơ MB.', '2.vectơ AB = 3.vectơ AM.', '3.vectơ BM = vectơ BA.'], correct: 1 },
      { content: 'Cho hệ bất phương trình bậc nhất hai ẩn có miền nghiệm là tứ giác OABC. Giá trị lớn nhất của biểu thức L = 2x + y bằng bao nhiêu?', options: ['6', '7', '8', '5'], correct: 1 },
    ],
    II: [
      {
        content: 'Một cuộc thi bắn cung có 20 người tham gia. Trong lần bắn đầu tiên có 18 người bắn trúng mục tiêu. Trong lần bắn thứ hai có 15 người bắn trúng mục tiêu. Trong lần bắn thứ ba chỉ còn 10 người bắn trúng mục tiêu.',
        statements: [
          { text: 'Số người bắn trượt mục tiêu trong lần đầu tiên là 2.', correct: true },
          { text: 'Số người bắn trượt mục tiêu trong lần bắn thứ hai là 6.', correct: false },
          { text: 'Số người bắn trượt mục tiêu trong lần bắn thứ nhất và thứ hai nhiều nhất là 8.', correct: false },
          { text: 'Số người bắn trúng mục tiêu trong cả ba lần bắn ít nhất là 3.', correct: true },
        ],
      },
      {
        content: 'Cho tứ giác ABCD có M, N lần lượt là trung điểm của các cạnh AB, CD. Gọi O là trung điểm của đoạn thẳng MN và G là trọng tâm tam giác ABC.',
        statements: [
          { text: 'vectơ DA + vectơ DB = 2.vectơ DM.', correct: true },
          { text: 'vectơ DA + vectơ DB + vectơ DC = 2.vectơ DO.', correct: false },
          { text: 'vectơ DA + vectơ DB + vectơ DC = 2.vectơ DG.', correct: false },
          { text: 'vectơ DO = 2.vectơ DG.', correct: false },
        ],
      },
      {
        content: 'Cho hình bình hành ABCD. Gọi O là giao điểm của AC và BD.',
        statements: [
          { text: 'vectơ OA và vectơ OC là hai vectơ đối nhau.', correct: true },
          { text: 'vectơ OB và vectơ DO là hai vectơ đối nhau.', correct: false },
          { text: 'vectơ OA + vectơ OC = vectơ OB + vectơ OD.', correct: true },
          { text: 'vectơ OA + vectơ OB + vectơ OC + vectơ OD = vectơ AD + vectơ CB.', correct: true },
        ],
      },
      {
        content: 'Lớp 10A có 40 học sinh, trong đó có 27 học sinh tham gia câu lạc bộ bóng rổ và 25 học sinh tham gia câu lạc bộ bóng đá.',
        statements: [
          { text: 'Số học sinh tham gia câu lạc bộ bóng rổ hoặc bóng đá nhiều nhất là 40.', correct: true },
          { text: 'Số học sinh tham gia cả hai câu lạc bộ bóng rổ và bóng đá ít nhất là 10.', correct: false },
          { text: 'Số học sinh không tham gia cả hai câu lạc bộ bóng rổ và bóng đá ít nhất là 1.', correct: false },
          { text: 'Số học sinh không tham gia cả hai câu lạc bộ bóng rổ và bóng đá nhiều nhất là 10.', correct: false },
        ],
      },
    ],
    III: [
      { content: 'Cho hình chữ nhật ABCD có AB = 4, AD = 6. Độ dài của vectơ u = vectơ AB + vectơ AC bằng bao nhiêu?', answer: '10' },
      { content: 'Để đo khoảng cách từ vị trí A đến vị trí B ở hai bên bờ hồ, bạn Hà đo khoảng cách AC và các góc BAC, BCA. Kết quả nhận được là AC = 21m, góc BAC = 58°, góc BCA = 80°. Khoảng cách từ vị trí A đến vị trí B là bao nhiêu mét (làm tròn đến hàng đơn vị)?', answer: '31' },
      { content: 'Hai tàu đánh cá cùng xuất phát từ bến A, đi theo hai hướng tạo với nhau góc 60°. Tàu thứ nhất chạy với tốc độ 8 hải lí/giờ, tàu thứ hai chạy với tốc độ 12 hải lí/giờ. Sau đúng 2 giờ, khoảng cách giữa hai tàu là bao nhiêu hải lí (làm tròn đến hàng đơn vị)?', answer: '21' },
      { content: 'Có 100 tấm thẻ đánh số thứ tự từ 1 đến 100, đặt ngửa trên bàn. Lần thứ nhất lật ngược các thẻ có số thứ tự chia hết cho 2, lần thứ hai lật ngược tiếp các thẻ có số thứ tự chia hết cho 5. Hỏi sau lần thứ hai, có bao nhiêu tấm thẻ được đặt sấp?', answer: '50' },
      { content: 'Hộp thực phẩm A cần 0,2kg cà chua và 0,1kg thịt; hộp B cần 0,2kg cà chua và 0,3kg thịt. Lợi nhuận mỗi hộp A, B lần lượt là 4 000 và 5 000 đồng. Có 2kg cà chua và 2kg thịt, lợi nhuận lớn nhất thu được là bao nhiêu nghìn đồng?', answer: '45' },
      { content: 'Một công nhân hoàn thiện 1 bàn hết 120 phút, 1 ghế hết 30 phút. Xưởng có 4 công nhân, mỗi người làm không quá 6 giờ/ngày; mỗi bàn lãi 200 nghìn, mỗi ghế lãi 75 nghìn, số ghế không vượt quá 4 lần số bàn. Lợi nhuận lớn nhất trong một ngày là bao nhiêu triệu đồng?', answer: '3' },
    ],
  }
}

/** Placeholder cho cac mon chua co ngan hang cau hoi that tu BE */
function genericQuestionSource(exam) {
  const src = { I: [], II: [], III: [] }
  for (let i = 1; i <= 12; i++) {
    const correct = (exam.id * 7 + i * 3) % 4
    src.I.push({
      content: `Câu ${i} môn ${exam.subjectName}: đây là nội dung minh hoạ cho "${exam.title}".`,
      options: OPTION_KEYS.map((k) => `Phương án ${k}`),
      correct,
    })
  }
  for (let i = 1; i <= 4; i++) {
    src.II.push({
      content: `Câu ${i} (đúng/sai) môn ${exam.subjectName}: nhận định minh hoạ cho "${exam.title}".`,
      statements: STATEMENT_KEYS.map((k, idx) => ({
        text: `Ý ${k}) nhận định minh hoạ số ${idx + 1}.`,
        correct: (exam.id + i + idx) % 2 === 0,
      })),
    })
  }
  for (let i = 1; i <= 6; i++) {
    src.III.push({
      content: `Câu ${i} (trả lời ngắn) môn ${exam.subjectName}: tính giá trị minh hoạ cho "${exam.title}".`,
      answer: String(((exam.id * 11 + i * 5) % 90) + 10),
    })
  }
  return src
}

function buildQuestionBank(exam, src) {
  let seq = 1

  const partI = {
    key: 'I', ...PART_META.I,
    questions: src.I.map((q, idx) => ({
      id: exam.id * 1000 + seq++,
      part: 'I',
      order: idx + 1,
      type: 'MCQ',
      content: q.content,
      options: OPTION_KEYS.map((key, i) => ({ key, text: q.options[i] })),
      correctKey: OPTION_KEYS[q.correct],
    })),
  }

  const partII = {
    key: 'II', ...PART_META.II,
    questions: src.II.map((q, idx) => ({
      id: exam.id * 1000 + seq++,
      part: 'II',
      order: idx + 1,
      type: 'TRUE_FALSE',
      content: q.content,
      statements: STATEMENT_KEYS.map((key, i) => ({ key, text: q.statements[i].text })),
      correct: Object.fromEntries(STATEMENT_KEYS.map((key, i) => [key, q.statements[i].correct])),
    })),
  }

  const partIII = {
    key: 'III', ...PART_META.III,
    questions: src.III.map((q, idx) => ({
      id: exam.id * 1000 + seq++,
      part: 'III',
      order: idx + 1,
      type: 'SHORT_ANSWER',
      content: q.content,
      correctAnswer: q.answer,
    })),
  }

  return [partI, partII, partIII]
}

const QUESTION_BANK = new Map() // examId -> [parts] (ca dap an dung, chi dung noi bo)
const CUSTOM_SOURCES = new Map() // examId -> source da nhap tu Excel o trang quan tri, de len tren noi dung mac dinh
const ATTEMPTS = new Map() // attemptId -> ket qua bai lam, de ResultPage doc lai khi F5
const HISTORY = [] // tom tat cac lan nop bai, moi nhat o dau, dung cho trang Quan ly luyen tap
let nextAttemptId = 1

function partsOf(examId) {
  if (!QUESTION_BANK.has(examId)) {
    const exam = EXAMS.find((e) => e.id === examId)
    if (!exam) return null
    const src = CUSTOM_SOURCES.get(examId) || (exam.subjectCode === 'TOAN' ? toanQuestionSource() : genericQuestionSource(exam))
    QUESTION_BANK.set(examId, buildQuestionBank(exam, src))
  }
  return QUESTION_BANK.get(examId)
}

/** Bo het truong dap an dung truoc khi tra ve cho luc lam bai (giong API that, tranh lo dap an) */
function stripAnswers(parts) {
  return parts.map((part) => ({
    key: part.key,
    label: part.label,
    instruction: part.instruction,
    type: part.type,
    pointsPerQuestion: part.pointsPerQuestion,
    maxPointsPerQuestion: part.maxPointsPerQuestion,
    questions: part.questions.map((q) => {
      if (q.type === 'MCQ') return { id: q.id, part: q.part, order: q.order, type: q.type, content: q.content, options: q.options }
      if (q.type === 'TRUE_FALSE') return { id: q.id, part: q.part, order: q.order, type: q.type, content: q.content, statements: q.statements }
      return { id: q.id, part: q.part, order: q.order, type: q.type, content: q.content }
    }),
  }))
}

/** Cham diem 1 cau theo dung thang diem cua de minh hoa Bo GD&DT */
function gradeQuestion(q, answer) {
  if (q.type === 'MCQ') {
    const isCorrect = answer === q.correctKey
    return { selected: answer ?? null, isCorrect, earnedPoints: isCorrect ? PART_META.I.pointsPerQuestion : 0, maxPoints: PART_META.I.pointsPerQuestion }
  }
  if (q.type === 'TRUE_FALSE') {
    const selected = answer ?? {}
    const correctCount = STATEMENT_KEYS.filter((k) => selected[k] === q.correct[k]).length
    const scale = { 0: 0, 1: 0.1, 2: 0.25, 3: 0.5, 4: 1 }
    return { selected, correctCount, earnedPoints: scale[correctCount], maxPoints: 1 }
  }
  // SHORT_ANSWER: so sanh so neu parse duoc, khong thi so sanh chuoi (bo khoang trang, khong phan biet hoa/thuong)
  const norm = (v) => String(v ?? '').trim().toLowerCase()
  const a = parseFloat(answer)
  const b = parseFloat(q.correctAnswer)
  const isCorrect = !Number.isNaN(a) && !Number.isNaN(b) ? a === b : norm(answer) === norm(q.correctAnswer)
  return { selected: answer ?? '', isCorrect, earnedPoints: isCorrect ? PART_META.III.pointsPerQuestion : 0, maxPoints: PART_META.III.pointsPerQuestion }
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

  /** 3 phan cau hoi, KHONG kem dap an dung (giong luc lam bai that) */
  async questions(examId) {
    await delay()
    const parts = partsOf(Number(examId))
    if (!parts) throw notFound('Không tìm thấy đề thi')
    return stripAnswers(parts)
  },

  /**
   * answers: { [questionId]: 'A' | { a: true, b: false, c: true, d: false } | '10' }
   * tuy theo loai cau (MCQ / TRUE_FALSE / SHORT_ANSWER)
   */
  async submit(examId, answers, durationSeconds) {
    await delay(400)
    const exam = EXAMS.find((e) => e.id === Number(examId))
    const parts = partsOf(Number(examId))
    if (!exam || !parts) throw notFound('Không tìm thấy đề thi')

    const reviewParts = parts.map((part) => ({
      key: part.key,
      label: part.label,
      type: part.type,
      questions: part.questions.map((q) => ({ ...q, ...gradeQuestion(q, answers[q.id]) })),
    }))

    const partScores = reviewParts.map((part) => ({
      key: part.key,
      label: part.label,
      earned: Math.round(part.questions.reduce((sum, q) => sum + q.earnedPoints, 0) * 100) / 100,
      max: Math.round(part.questions.reduce((sum, q) => sum + q.maxPoints, 0) * 100) / 100,
    }))
    const score = Math.round(partScores.reduce((sum, p) => sum + p.earned, 0) * 100) / 100

    const allQuestions = reviewParts.flatMap((p) => p.questions)
    const correctCount = allQuestions.filter((q) => q.isCorrect ?? q.correctCount === 4).length

    const attemptId = nextAttemptId++
    const result = {
      attemptId,
      examId: exam.id,
      examTitle: exam.title,
      score,
      totalScore: exam.totalScore,
      correctCount,
      totalQuestions: allQuestions.length,
      durationSeconds,
      submittedAt: new Date().toISOString(),
      partScores,
      parts: reviewParts,
    }
    ATTEMPTS.set(attemptId, result)
    HISTORY.unshift({
      attemptId,
      examId: exam.id,
      examTitle: exam.title,
      subjectCode: exam.subjectCode,
      subjectName: exam.subjectName,
      examType: exam.examType,
      grade: exam.grade,
      score,
      totalScore: exam.totalScore,
      correctCount,
      totalQuestions: allQuestions.length,
      durationSeconds,
      submittedAt: result.submittedAt,
    })
    return { attemptId, score: result.score, totalScore: result.totalScore }
  },

  async attempt(attemptId) {
    await delay(150)
    const found = ATTEMPTS.get(Number(attemptId))
    if (!found) throw notFound('Không tìm thấy kết quả bài làm')
    return found
  },

  /** Lich su lam bai cua nguoi dung dang dang nhap (moi nhat truoc), dung cho trang Quan ly luyen tap */
  async myAttempts({ subject, page = 0, size = 10 } = {}) {
    await delay()
    const filtered = HISTORY.filter((h) => !subject || h.subjectCode === subject)
    const totalItems = filtered.length
    return {
      items: filtered.slice(page * size, page * size + size),
      page,
      size,
      totalItems,
      totalPages: Math.ceil(totalItems / size),
    }
  },

  /** Thong ke tong quan de hien thi cac the so lieu dau trang Quan ly luyen tap */
  async practiceStats() {
    await delay(150)
    if (HISTORY.length === 0) {
      return { totalAttempts: 0, avgPercent: 0, bestPercent: 0, bySubject: [] }
    }
    const totalAttempts = HISTORY.length
    const percents = HISTORY.map((h) => h.score / h.totalScore)
    const avgPercent = Math.round((percents.reduce((s, p) => s + p, 0) / totalAttempts) * 100)
    const bestPercent = Math.round(Math.max(...percents) * 100)

    const bySubjectMap = new Map()
    HISTORY.forEach((h) => {
      const cur = bySubjectMap.get(h.subjectCode) || { subjectCode: h.subjectCode, subjectName: h.subjectName, count: 0 }
      cur.count += 1
      bySubjectMap.set(h.subjectCode, cur)
    })
    const bySubject = Array.from(bySubjectMap.values()).sort((a, b) => b.count - a.count)

    return { totalAttempts, avgPercent, bestPercent, bySubject }
  },

  // --- Quan tri de thi: hoan toan mock (BE chua co API quan ly de thi/cau hoi) ---
  async adminStats() {
    await delay(150)
    return {
      totalExams: EXAMS.length,
      totalAttempts: EXAMS.reduce((sum, e) => sum + e.attemptCount, 0),
      bySubject: SUBJECTS.map((s) => ({
        code: s.code,
        name: s.name,
        count: EXAMS.filter((e) => e.subjectCode === s.code).length,
      })),
    }
  },

  async createSubject(data) {
    await delay(300)
    const code = data.code.trim().toUpperCase()
    if (!/^[A-Z0-9_]{2,10}$/.test(code)) {
      throw validationError('code', 'Mã môn chỉ gồm chữ in hoa/số, 2-10 ký tự')
    }
    if (SUBJECTS.some((s) => s.code === code)) {
      throw validationError('code', 'Mã môn này đã tồn tại')
    }
    const subject = { code, name: data.name.trim(), hot: !!data.hot }
    SUBJECTS.push(subject)
    return subject
  },

  async updateSubject(code, data) {
    await delay(300)
    const subject = SUBJECTS.find((s) => s.code === code)
    if (!subject) throw notFound('Không tìm thấy môn học')
    if (data.name !== undefined) {
      subject.name = data.name.trim()
      EXAMS.forEach((e) => { if (e.subjectCode === code) e.subjectName = subject.name })
    }
    if (data.hot !== undefined) subject.hot = !!data.hot
    return subject
  },

  async deleteSubject(code) {
    await delay(300)
    const idx = SUBJECTS.findIndex((s) => s.code === code)
    if (idx === -1) throw notFound('Không tìm thấy môn học')
    const examCount = EXAMS.filter((e) => e.subjectCode === code).length
    if (examCount > 0) {
      throw validationError(null, `Không thể xoá: còn ${examCount} đề thi thuộc môn này`)
    }
    SUBJECTS.splice(idx, 1)
  },

  async createExam(data) {
    await delay(300)
    const id = EXAMS.reduce((max, e) => Math.max(max, e.id), 0) + 1
    const subjectName = SUBJECTS.find((s) => s.code === data.subjectCode)?.name || data.subjectCode
    const exam = {
      id,
      title: data.title.trim(),
      subjectCode: data.subjectCode,
      subjectName,
      grade: Number(data.grade),
      examType: data.examType,
      questionCount: 22,
      durationMinutes: Number(data.durationMinutes) || 90,
      attemptCount: 0,
      createdAt: new Date().toISOString(),
      description: data.description?.trim() || '',
      totalScore: 10,
    }
    EXAMS.unshift(exam)
    return exam
  },

  async updateExam(id, data) {
    await delay(300)
    const exam = EXAMS.find((e) => e.id === Number(id))
    if (!exam) throw notFound('Không tìm thấy đề thi')
    if (data.title !== undefined) exam.title = data.title.trim()
    if (data.subjectCode !== undefined) {
      exam.subjectCode = data.subjectCode
      exam.subjectName = SUBJECTS.find((s) => s.code === data.subjectCode)?.name || data.subjectCode
      QUESTION_BANK.delete(exam.id) // doi mon thi phai build lai ngan hang cau hoi
    }
    if (data.grade !== undefined) exam.grade = Number(data.grade)
    if (data.examType !== undefined) exam.examType = data.examType
    if (data.durationMinutes !== undefined) exam.durationMinutes = Number(data.durationMinutes)
    if (data.description !== undefined) exam.description = data.description.trim()
    return exam
  },

  async deleteExam(id) {
    await delay(300)
    const idx = EXAMS.findIndex((e) => e.id === Number(id))
    if (idx === -1) throw notFound('Không tìm thấy đề thi')
    EXAMS.splice(idx, 1)
    QUESTION_BANK.delete(Number(id))
  },

  /** Nap noi dung cau hoi (3 phan) da parse tu file Excel, de len tren noi dung mac dinh cua de */
  async importQuestions(examId, source) {
    await delay(400)
    const exam = EXAMS.find((e) => e.id === Number(examId))
    if (!exam) throw notFound('Không tìm thấy đề thi')
    CUSTOM_SOURCES.set(exam.id, source)
    QUESTION_BANK.delete(exam.id) // build lai ngan hang cau hoi voi noi dung moi o lan doc tiep theo
    return { imported: true, questionCount: source.I.length + source.II.length + source.III.length }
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
  myAttempts: (params) => client.get('/api/attempts/me', { params }).then((r) => r.data),
  practiceStats: () => client.get('/api/attempts/me/stats').then((r) => r.data),
}

// Dung cho giao dien hoc sinh (Kho de thi, Lam bai, Ket qua, Quan ly luyen tap):
// BE da trien khai day du cac API nay tren du lieu that, dung thang real, khong qua mock nua.
export const examApi = real

/**
 * Rieng cho khu vuc quan tri (Quan ly de thi / Quan ly mon hoc): BE moi chi co API doc cong khai
 * (subjects/exams/questions) + API lam bai cua hoc sinh, CHUA co API tao/sua/xoa de thi hay mon hoc.
 * Vi vay khu vuc admin van tam dung du lieu mau rieng (mock) de demo giao dien, KHONG dong bo voi
 * du lieu that hoc sinh dang thay - tranh truong hop sua/xoa "thanh cong" tren mock nhung thuc ra
 * khong anh huong gi den de thi that. Chuyen sang real ngay khi BE bo sung cac API con thieu
 * (xem phan "Quan tri de thi" trong API_CONTRACT.md).
 */
export const examAdminApi = {
  subjects: mock.subjects,
  exams: mock.exams,
  adminStats: mock.adminStats,
  createExam: mock.createExam,
  updateExam: mock.updateExam,
  deleteExam: mock.deleteExam,
  importQuestions: mock.importQuestions,
  createSubject: mock.createSubject,
  updateSubject: mock.updateSubject,
  deleteSubject: mock.deleteSubject,
}

export const EXAM_TYPE_LABELS = EXAM_TYPES
export const OPTION_LETTERS = OPTION_KEYS
export const STATEMENT_LETTERS = STATEMENT_KEYS
