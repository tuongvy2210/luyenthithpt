// Quan ly Chu de (topic/chuong kien thuc ben trong 1 mon hoc).
// BE CHUA co bang/API topics (xem Dac_ta_yeu_cau_AI...: chu de la nen tang bat buoc truoc khi
// lam Learning Analytics / Topic Mastery / Recommendation Engine), nen trang nay tam chay tren
// du lieu mau o FE de demo giao diện va lam co so gui BE lam schema that.
const delay = (ms = 250) => new Promise((r) => setTimeout(r, ms))

// Du lieu mau: vai chu de tieu bieu cho moi mon dang co trong he thong (chua phai danh sach
// day du theo chuong trinh GDPT 2018 - phan do se bo sung khi lam that voi BE).
let TOPICS = [
  { id: 1, subjectCode: 'TOAN', name: 'Hàm số' },
  { id: 2, subjectCode: 'TOAN', name: 'Mũ - Logarit' },
  { id: 3, subjectCode: 'TOAN', name: 'Nguyên hàm - Tích phân' },
  { id: 4, subjectCode: 'TOAN', name: 'Số phức' },
  { id: 5, subjectCode: 'TOAN', name: 'Hình học không gian' },
  { id: 6, subjectCode: 'TOAN', name: 'Xác suất - Thống kê' },
  { id: 7, subjectCode: 'LY', name: 'Dao động cơ' },
  { id: 8, subjectCode: 'LY', name: 'Sóng cơ' },
  { id: 9, subjectCode: 'LY', name: 'Dòng điện xoay chiều' },
  { id: 10, subjectCode: 'LY', name: 'Lượng tử ánh sáng' },
  { id: 11, subjectCode: 'HOA', name: 'Hoá hữu cơ' },
  { id: 12, subjectCode: 'HOA', name: 'Hoá vô cơ' },
  { id: 13, subjectCode: 'HOA', name: 'Điện phân' },
  { id: 14, subjectCode: 'SINH', name: 'Di truyền học' },
  { id: 15, subjectCode: 'SINH', name: 'Tiến hoá' },
  { id: 16, subjectCode: 'SINH', name: 'Sinh thái học' },
  { id: 17, subjectCode: 'VAN', name: 'Thơ hiện đại' },
  { id: 18, subjectCode: 'VAN', name: 'Văn xuôi kháng chiến' },
  { id: 19, subjectCode: 'VAN', name: 'Nghị luận xã hội' },
  { id: 20, subjectCode: 'ANH', name: 'Ngữ pháp' },
  { id: 21, subjectCode: 'ANH', name: 'Từ vựng' },
  { id: 22, subjectCode: 'ANH', name: 'Đọc hiểu' },
  { id: 23, subjectCode: 'SU', name: 'Lịch sử thế giới cận đại' },
  { id: 24, subjectCode: 'SU', name: 'Việt Nam 1945-1975' },
  { id: 25, subjectCode: 'DIA', name: 'Địa lý tự nhiên' },
  { id: 26, subjectCode: 'DIA', name: 'Địa lý kinh tế - xã hội' },
]
let nextId = TOPICS.length + 1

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

export const topicApi = {
  async list(subjectCode) {
    await delay()
    return TOPICS
      .filter((t) => !subjectCode || t.subjectCode === subjectCode)
      .map((t) => ({ ...t }))
  },

  async create(data) {
    await delay(300)
    const name = (data.name || '').trim()
    const subjectCode = data.subjectCode
    if (!name) throw validationError('name', 'Vui lòng nhập tên chủ đề')
    if (!subjectCode) throw validationError('subjectCode', 'Vui lòng chọn môn học')
    if (TOPICS.some((t) => t.subjectCode === subjectCode && t.name.toLowerCase() === name.toLowerCase())) {
      throw validationError('name', 'Môn này đã có chủ đề trùng tên')
    }
    const topic = { id: nextId++, subjectCode, name }
    TOPICS.push(topic)
    return topic
  },

  async update(id, data) {
    await delay(300)
    const topic = TOPICS.find((t) => t.id === Number(id))
    if (!topic) throw notFound('Không tìm thấy chủ đề')
    const name = (data.name || '').trim()
    if (!name) throw validationError('name', 'Vui lòng nhập tên chủ đề')
    topic.name = name
    return topic
  },

  async delete(id) {
    await delay(300)
    const idx = TOPICS.findIndex((t) => t.id === Number(id))
    if (idx === -1) throw notFound('Không tìm thấy chủ đề')
    TOPICS.splice(idx, 1)
  },
}
