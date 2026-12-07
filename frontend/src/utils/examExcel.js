// Thu vien xlsx kha nang (~400KB) va chi trang quan tri dung, nen import dong (code-splitting)
// de hoc sinh khong phai tai no khi khong vao trang quan tri.

// Dinh dang file Excel nhap cau hoi: 3 sheet ung voi 3 phan cua de thi THPT,
// moi sheet co dong tieu de co dinh + 1 dong vi du de nguoi dung biet cach dien.
const SHEET_I = 'PhanI_TracNghiem'
// Giới hạn số câu mỗi phần (khớp với BE)
const MAX_I = 60
const MAX_II = 20
const MAX_III = 20
const SHEET_II = 'PhanII_DungSai'
const SHEET_III = 'PhanIII_TraLoiNgan'

// Cot Chu de + Do kho o cuoi moi sheet: can thiet de sau nay tinh Topic Mastery /
// Learning Analytics theo tung chu de (xem Dac_ta_yeu_cau_AI...). BE hien chua luu
// 2 truong nay, nhung FE van gui kem trong source de san sang khi BE bo sung.
const DIFFICULTY_LABELS = ['Dễ', 'Trung bình', 'Khó']
const DIFFICULTY_CODES = { 'dễ': 'EASY', de: 'EASY', 'trung bình': 'MEDIUM', 'trung binh': 'MEDIUM', khó: 'HARD', kho: 'HARD' }

const TAIL_HEADER = ['Chủ đề', 'Độ khó (Dễ/Trung bình/Khó)', 'Link ảnh minh họa (tùy chọn)']

const HEADER_I = ['STT', 'Nội dung câu hỏi', 'Phương án A', 'Phương án B', 'Phương án C', 'Phương án D', 'Đáp án đúng (A/B/C/D)', ...TAIL_HEADER]
const HEADER_II = ['STT', 'Nội dung câu hỏi (đoạn dẫn)', 'Ý a)', 'Đúng/Sai a', 'Ý b)', 'Đúng/Sai b', 'Ý c)', 'Đúng/Sai c', 'Ý d)', 'Đúng/Sai d', ...TAIL_HEADER]
const HEADER_III = ['STT', 'Nội dung câu hỏi', 'Đáp án', ...TAIL_HEADER]

const OPTION_KEYS = ['A', 'B', 'C', 'D']

// Sheet huong dan viet cong thuc; khi doc file chi doc 3 sheet cau hoi nen sheet nay duoc bo qua
const SHEET_GUIDE = 'HuongDan_CongThuc'

/** Vi du cach viet cong thuc toan (LaTeX) trong o Excel: [cach go, y nghia]. Dung chung cho file mau va trang quan tri. */
export const MATH_EXAMPLES = [
  ['$x^2$', 'Lũy thừa (số mũ một ký tự)'],
  ['$e^{g(t)}$', 'Lũy thừa nhiều ký tự: bọc số mũ trong { }'],
  ['$x_{1}$', 'Chỉ số dưới'],
  ['$\\frac{2x+1}{x-1}$', 'Phân số'],
  ['$\\sqrt{x^2+1}$', 'Căn bậc hai'],
  ["$y'(t)=k\\cdot y(t)$", 'Đạo hàm, dấu nhân'],
  ['$\\int_{0}^{1} 2x\\,dx$', 'Tích phân'],
  ['$\\log_{2} 8$', 'Lôgarit'],
  ['$\\lim_{x \\to 0} \\frac{\\sin x}{x}$', 'Giới hạn'],
  ['$\\overrightarrow{AB}$', 'Vectơ'],
  ['$\\le \\quad \\ge \\quad \\ne \\quad \\pi \\quad \\alpha$', 'Dấu ≤ ≥ ≠, số π, góc α'],
  ['$$\\begin{cases} x+y=3 \\\\ x-y=1 \\end{cases}$$', 'Hệ phương trình, tách thành một dòng riêng'],
]

const GUIDE_ROWS = [
  ['HƯỚNG DẪN VIẾT CÔNG THỨC TOÁN (sheet này chỉ để đọc, hệ thống bỏ qua khi nhập)'],
  [],
  ['1. Đặt công thức giữa hai dấu $ ... $ (nằm cùng dòng với chữ) hoặc $$ ... $$ (tách thành một dòng riêng).'],
  ["2. Phần ngoài dấu $ là chữ thường. Ví dụ: Cho hàm số $y=x^3-3x$. Tính $y'(1)$."],
  ['3. Số mũ, chỉ số có nhiều ký tự phải bọc trong { }: viết $e^{g(t)}$, KHÔNG viết $e^g(t)$.'],
  ['4. Dùng được ở mọi ô có chữ: nội dung câu hỏi, phương án, ý Đúng/Sai, đáp án.'],
  ['5. Ô có công thức không cần thêm dấu nháy hay định dạng gì; Excel giữ nguyên chữ.'],
  ['6. Sau khi nhập, mở đề ở trang quản trị để xem trước công thức đã hiển thị đúng chưa.'],
  [],
  ['Cách gõ trong ô Excel', 'Ý nghĩa'],
  ...MATH_EXAMPLES,
]

function sampleTopic(topics) {
  return topics[0] || '(tên chủ đề, xem ở trang Quản lý chủ đề)'
}

/**
 * Tai file mau Excel. Neu truyen vao danh sach ten chu de cua mon (topics), dong vi du
 * se dung dung 1 ten chu de that de nguoi dien de doi chieu, thay vi placeholder chung chung.
 */
export async function downloadTemplate(topics = []) {
  const XLSX = await import('xlsx')
  const t = sampleTopic(topics)
  const sampleI = [1, 'Cho hàm số $y=x^2-4x+3$. Giá trị của $y(1)$ là', '$0$', '$1$', '$-1$', '$8$', 'A', t, 'Dễ', '']
  const sampleII = [1, 'Cho hình chữ nhật ABCD có AB = 4, AD = 6.', 'AB = CD', 'Đúng', 'AC = BD', 'Đúng', 'AB song song CD', 'Đúng', 'Chu vi ABCD bằng 24', 'Sai', t, 'Trung bình', '']
  const sampleIII = [1, 'Tính tích phân $\\int_{0}^{1} 2x\\,dx$', '1', t, 'Khó', '']

  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([HEADER_I, sampleI]), SHEET_I)
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([HEADER_II, sampleII]), SHEET_II)
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([HEADER_III, sampleIII]), SHEET_III)
  const guide = XLSX.utils.aoa_to_sheet(GUIDE_ROWS)
  guide['!cols'] = [{ wch: 70 }, { wch: 45 }]
  XLSX.utils.book_append_sheet(wb, guide, SHEET_GUIDE)
  XLSX.writeFile(wb, 'mau-nhap-cau-hoi-de-thi.xlsx')
}

function toBool(v) {
  const s = String(v ?? '').trim().toLowerCase()
  return ['đúng', 'dung', 'true', '1', 'x'].includes(s)
}

function cell(v) {
  return String(v ?? '').trim()
}

/** Doc 1 sheet thanh mang cac dong (bo dong tieu de, bo dong trong) */
function rowsOf(XLSX, workbook, sheetName) {
  const sheet = workbook.Sheets[sheetName]
  if (!sheet) return null
  const rows = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '' })
  return rows.slice(1).filter((r) => r.some((c) => cell(c) !== ''))
}

/** Kiem tra cot Chu de/Do kho, tra ve { topicName, difficulty } hoac day loi vao `errors` */
function parseTail(topicRaw, difficultyRaw, label, topics, errors) {
  const topicName = cell(topicRaw)
  if (!topicName) {
    errors.push(`${label}: thiếu chủ đề`)
  } else if (topics.length > 0 && !topics.some((t) => t.toLowerCase() === topicName.toLowerCase())) {
    errors.push(`${label}: chủ đề "${topicName}" chưa có trong danh sách chủ đề của môn này (xem trang Quản lý chủ đề)`)
  }

  const difficultyLabel = cell(difficultyRaw)
  const difficulty = DIFFICULTY_CODES[difficultyLabel.toLowerCase()]
  if (!difficulty) {
    errors.push(`${label}: cột "Độ khó" phải là một trong: ${DIFFICULTY_LABELS.join(', ')}`)
  }

  return { topicName, difficulty: difficulty || null }
}

/**
 * Doc file Excel upload tu input[type=file] -> workbook cua thu vien xlsx.
 */
export async function readWorkbookFile(file) {
  const XLSX = await import('xlsx')
  const buf = await file.arrayBuffer()
  return XLSX.read(buf, { type: 'array' })
}

/**
 * Parse workbook theo dung dinh dang mau (3 sheet co dinh) thanh "source" co cau truc
 * giong het toanQuestionSource() trong examApi.js (de dung chung ham build ngan hang cau hoi).
 * `topics`: danh sach ten chu de hop le cua mon dang chon (tu topicApi.list), dung de doi chieu
 * cot "Chủ đề" - truyen mang rong thi bo qua buoc doi chieu nay (chi kiem co dien hay khong).
 * Tra ve { errors: [] } neu hop le, kem "source"; neu co loi thi tra ve { errors: [...] } khong co source.
 */
export async function parseExamWorkbook(workbook, topics = []) {
  const XLSX = await import('xlsx')
  const errors = []
  const rowsIRaw = rowsOf(XLSX, workbook, SHEET_I)
  const rowsIIRaw = rowsOf(XLSX, workbook, SHEET_II)
  const rowsIIIRaw = rowsOf(XLSX, workbook, SHEET_III)

  // Mỗi phần là tuỳ chọn (sheet thiếu hoặc để trống = môn không có phần đó), nhưng đề cần ít nhất 1 câu
  const rowsI = rowsIRaw || []
  const rowsII = rowsIIRaw || []
  const rowsIII = rowsIIIRaw || []
  if (rowsI.length + rowsII.length + rowsIII.length === 0) {
    return { errors: ['File không có câu hỏi nào. Hãy điền ít nhất một câu vào một trong các sheet.'] }
  }
  if (rowsI.length > MAX_I) errors.push(`Phần I tối đa ${MAX_I} câu, file hiện có ${rowsI.length} câu`)
  if (rowsII.length > MAX_II) errors.push(`Phần II tối đa ${MAX_II} câu, file hiện có ${rowsII.length} câu`)
  if (rowsIII.length > MAX_III) errors.push(`Phần III tối đa ${MAX_III} câu, file hiện có ${rowsIII.length} câu`)

  const I = rowsI.map((r, idx) => {
    const [, content, a, b, c, d, correctLetter, topicRaw, difficultyRaw, imageRaw] = r
    const correctIdx = OPTION_KEYS.indexOf(cell(correctLetter).toUpperCase())
    if (!cell(content)) errors.push(`Phần I, câu ${idx + 1}: thiếu nội dung câu hỏi`)
    if (correctIdx === -1) errors.push(`Phần I, câu ${idx + 1}: cột "Đáp án đúng" phải là A, B, C hoặc D`)
    const tail = parseTail(topicRaw, difficultyRaw, `Phần I, câu ${idx + 1}`, topics, errors)
    return {
      content: cell(content),
      imageUrl: cell(imageRaw) || undefined,
      options: [a, b, c, d].map(cell),
      correct: correctIdx,
      ...tail,
    }
  })

  const II = rowsII.map((r, idx) => {
    const [, content, ta, ca, tb, cb, tc, cc, td, cd, topicRaw, difficultyRaw, imageRaw] = r
    if (!cell(content)) errors.push(`Phần II, câu ${idx + 1}: thiếu nội dung câu hỏi`)
    ;[ta, tb, tc, td].forEach((t, i) => {
      if (!cell(t)) errors.push(`Phần II, câu ${idx + 1}, ý ${'abcd'[i]}): thiếu nội dung`)
    })
    const tail = parseTail(topicRaw, difficultyRaw, `Phần II, câu ${idx + 1}`, topics, errors)
    return {
      content: cell(content),
      imageUrl: cell(imageRaw) || undefined,
      statements: [
        { text: cell(ta), correct: toBool(ca) },
        { text: cell(tb), correct: toBool(cb) },
        { text: cell(tc), correct: toBool(cc) },
        { text: cell(td), correct: toBool(cd) },
      ],
      ...tail,
    }
  })

  const III = rowsIII.map((r, idx) => {
    const [, content, answer, topicRaw, difficultyRaw, imageRaw] = r
    if (!cell(content)) errors.push(`Phần III, câu ${idx + 1}: thiếu nội dung câu hỏi`)
    if (!cell(answer)) errors.push(`Phần III, câu ${idx + 1}: thiếu đáp án`)
    const tail = parseTail(topicRaw, difficultyRaw, `Phần III, câu ${idx + 1}`, topics, errors)
    return {
      content: cell(content),
      imageUrl: cell(imageRaw) || undefined,
      answer: cell(answer),
      ...tail,
    }
  })

  if (errors.length) return { errors }
  return { errors: [], source: { I, II, III } }
}
