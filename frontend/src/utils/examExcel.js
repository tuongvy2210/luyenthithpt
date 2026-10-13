// Thu vien xlsx kha nang (~400KB) va chi trang quan tri dung, nen import dong (code-splitting)
// de hoc sinh khong phai tai no khi khong vao trang quan tri.

// Dinh dang file Excel nhap cau hoi: 3 sheet ung voi 3 phan cua de thi THPT,
// moi sheet co dong tieu de co dinh + 1 dong vi du de nguoi dung biet cach dien.
const SHEET_I = 'PhanI_TracNghiem'
const SHEET_II = 'PhanII_DungSai'
const SHEET_III = 'PhanIII_TraLoiNgan'

const HEADER_I = ['STT', 'Nội dung câu hỏi', 'Phương án A', 'Phương án B', 'Phương án C', 'Phương án D', 'Đáp án đúng (A/B/C/D)']
const HEADER_II = ['STT', 'Nội dung câu hỏi (đoạn dẫn)', 'Ý a)', 'Đúng/Sai a', 'Ý b)', 'Đúng/Sai b', 'Ý c)', 'Đúng/Sai c', 'Ý d)', 'Đúng/Sai d']
const HEADER_III = ['STT', 'Nội dung câu hỏi', 'Đáp án']

const SAMPLE_I = [1, 'Số nào sau đây là số nguyên tố?', '4', '6', '7', '9', 'C']
const SAMPLE_II = [1, 'Cho hình chữ nhật ABCD có AB = 4, AD = 6.', 'AB = CD', 'Đúng', 'AC = BD', 'Đúng', 'AB song song CD', 'Đúng', 'Chu vi ABCD bằng 24', 'Sai']
const SAMPLE_III = [1, 'Tính giá trị biểu thức 2 + 3 x 4', '14']

const OPTION_KEYS = ['A', 'B', 'C', 'D']

export async function downloadTemplate() {
  const XLSX = await import('xlsx')
  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([HEADER_I, SAMPLE_I]), SHEET_I)
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([HEADER_II, SAMPLE_II]), SHEET_II)
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([HEADER_III, SAMPLE_III]), SHEET_III)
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
 * Tra ve { errors: [] } neu hop le, kem "source"; neu co loi thi tra ve { errors: [...] } khong co source.
 */
export async function parseExamWorkbook(workbook) {
  const XLSX = await import('xlsx')
  const errors = []
  const rowsI = rowsOf(XLSX, workbook, SHEET_I)
  const rowsII = rowsOf(XLSX, workbook, SHEET_II)
  const rowsIII = rowsOf(XLSX, workbook, SHEET_III)

  if (!rowsI) errors.push(`Thiếu sheet "${SHEET_I}"`)
  if (!rowsII) errors.push(`Thiếu sheet "${SHEET_II}"`)
  if (!rowsIII) errors.push(`Thiếu sheet "${SHEET_III}"`)
  if (errors.length) return { errors }

  if (rowsI.length !== 12) errors.push(`Phần I cần đúng 12 câu, file hiện có ${rowsI.length} câu`)
  if (rowsII.length !== 4) errors.push(`Phần II cần đúng 4 câu, file hiện có ${rowsII.length} câu`)
  if (rowsIII.length !== 6) errors.push(`Phần III cần đúng 6 câu, file hiện có ${rowsIII.length} câu`)

  const I = rowsI.map((r, idx) => {
    const [, content, a, b, c, d, correctLetter] = r
    const correctIdx = OPTION_KEYS.indexOf(cell(correctLetter).toUpperCase())
    if (!cell(content)) errors.push(`Phần I, câu ${idx + 1}: thiếu nội dung câu hỏi`)
    if (correctIdx === -1) errors.push(`Phần I, câu ${idx + 1}: cột "Đáp án đúng" phải là A, B, C hoặc D`)
    return { content: cell(content), options: [a, b, c, d].map(cell), correct: correctIdx }
  })

  const II = rowsII.map((r, idx) => {
    const [, content, ta, ca, tb, cb, tc, cc, td, cd] = r
    if (!cell(content)) errors.push(`Phần II, câu ${idx + 1}: thiếu nội dung câu hỏi`)
    ;[ta, tb, tc, td].forEach((t, i) => {
      if (!cell(t)) errors.push(`Phần II, câu ${idx + 1}, ý ${'abcd'[i]}): thiếu nội dung`)
    })
    return {
      content: cell(content),
      statements: [
        { text: cell(ta), correct: toBool(ca) },
        { text: cell(tb), correct: toBool(cb) },
        { text: cell(tc), correct: toBool(cc) },
        { text: cell(td), correct: toBool(cd) },
      ],
    }
  })

  const III = rowsIII.map((r, idx) => {
    const [, content, answer] = r
    if (!cell(content)) errors.push(`Phần III, câu ${idx + 1}: thiếu nội dung câu hỏi`)
    if (!cell(answer)) errors.push(`Phần III, câu ${idx + 1}: thiếu đáp án`)
    return { content: cell(content), answer: cell(answer) }
  })

  if (errors.length) return { errors }
  return { errors: [], source: { I, II, III } }
}
