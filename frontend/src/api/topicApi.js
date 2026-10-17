// Quan ly Chu de (topic/chuong kien thuc ben trong 1 mon hoc).
// BE CHUA co bang/API topics (xem Dac_ta_yeu_cau_AI...: chu de la nen tang bat buoc truoc khi
// lam Learning Analytics / Topic Mastery / Recommendation Engine), nen trang nay tam chay tren
// du lieu mau o FE de demo giao dien va lam du lieu seed san khi BE tao xong bang that.
const delay = (ms = 250) => new Promise((r) => setTimeout(r, ms))

// Danh sach chu de day du (gop lop 10-12) theo khung chuong trinh GDPT 2018, soan tay lam du
// lieu mau/seed ban dau - NEN RA SOAT LAI theo dung bo SGK truong dang dung (Ket noi tri thuc /
// Chan troi sang tao / Canh dieu co the dat ten chuong hoi khac nhau) truoc khi dung chinh thuc.
const TOPICS_BY_SUBJECT = {
  TOAN: [
    'Mệnh đề - Tập hợp',
    'Bất phương trình, hệ bất phương trình bậc nhất hai ẩn',
    'Hàm số bậc hai và đồ thị',
    'Hệ thức lượng trong tam giác',
    'Vectơ',
    'Phương pháp toạ độ trong mặt phẳng',
    'Hàm số lượng giác và phương trình lượng giác',
    'Dãy số - Cấp số cộng - Cấp số nhân',
    'Giới hạn - Hàm số liên tục',
    'Đạo hàm',
    'Quan hệ song song trong không gian',
    'Quan hệ vuông góc trong không gian',
    'Hàm số mũ - Hàm số lôgarit',
    'Ứng dụng đạo hàm để khảo sát hàm số',
    'Nguyên hàm - Tích phân',
    'Vectơ và hệ toạ độ trong không gian',
    'Phương trình mặt phẳng - đường thẳng - mặt cầu',
    'Thống kê',
    'Xác suất',
  ],
  LY: [
    'Mở đầu Vật lý - Các đại lượng vật lý',
    'Động học',
    'Động lực học',
    'Công - Năng lượng - Công suất',
    'Động lượng',
    'Chuyển động tròn',
    'Biến dạng của vật rắn - Áp suất chất lưu',
    'Chất khí - Khí lý tưởng',
    'Vật lý nhiệt - Nội năng',
    'Điện trường',
    'Dòng điện không đổi',
    'Từ trường',
    'Cảm ứng điện từ',
    'Dao động',
    'Sóng',
    'Dòng điện xoay chiều',
    'Lượng tử ánh sáng - Hiện tượng quang điện',
    'Vật lý hạt nhân',
  ],
  HOA: [
    'Cấu tạo nguyên tử',
    'Bảng tuần hoàn các nguyên tố hoá học',
    'Liên kết hoá học',
    'Phản ứng oxi hoá - khử và năng lượng phản ứng',
    'Tốc độ phản ứng',
    'Cân bằng hoá học',
    'Nhóm Halogen',
    'Nhóm Oxi - Lưu huỳnh',
    'Đại cương hoá học hữu cơ',
    'Hydrocarbon',
    'Dẫn xuất halogen - Alcohol - Phenol',
    'Hợp chất carbonyl - Carboxylic acid',
    'Ester - Lipid',
    'Carbohydrate',
    'Amine - Amino acid - Protein',
    'Polymer',
    'Đại cương về kim loại',
    'Kim loại kiềm - Kiềm thổ - Nhôm',
    'Sắt và một số kim loại chuyển tiếp',
    'Pin điện và điện phân',
  ],
  SINH: [
    'Sinh học tế bào',
    'Trao đổi chất và chuyển hoá năng lượng ở sinh vật',
    'Cảm ứng ở sinh vật',
    'Sinh trưởng và phát triển ở sinh vật',
    'Sinh sản ở sinh vật',
    'Di truyền học phân tử (ADN - Gene)',
    'Nhiễm sắc thể và cơ chế di truyền',
    'Quy luật di truyền',
    'Di truyền quần thể',
    'Ứng dụng di truyền học (công nghệ gene, chọn giống)',
    'Di truyền học người',
    'Tiến hoá',
    'Sinh thái học cá thể và quần thể',
    'Sinh thái học quần xã và hệ sinh thái',
  ],
  VAN: [
    'Truyện (truyện ngắn, tiểu thuyết)',
    'Thơ hiện đại',
    'Thơ Đường luật - Thơ trung đại',
    'Kí - Tuỳ bút - Tản văn',
    'Kịch',
    'Nghị luận xã hội',
    'Nghị luận văn học',
    'Văn bản thông tin',
    'Tiếng Việt - Phong cách ngôn ngữ',
  ],
  ANH: [
    'Ngữ âm - Trọng âm',
    'Thì động từ',
    'Câu điều kiện - Câu bị động - Câu gián tiếp',
    'Mệnh đề quan hệ',
    'Từ loại - Cấu tạo từ (Word formation)',
    'Từ vựng theo chủ đề',
    'Đọc hiểu (Reading)',
    'Viết câu - Viết đoạn (Writing)',
    'Chức năng giao tiếp',
  ],
  SU: [
    'Lịch sử thế giới cổ - trung đại',
    'Các cuộc cách mạng công nghiệp',
    'Chủ nghĩa xã hội từ 1917 đến nay',
    'Quá trình giành độc lập của các quốc gia Đông Nam Á',
    'Văn minh Việt Nam cổ - trung đại',
    'Cách mạng tháng Tám năm 1945',
    'Kháng chiến chống Pháp (1945-1954)',
    'Kháng chiến chống Mỹ (1954-1975)',
    'Việt Nam từ 1975 đến thời kỳ Đổi mới',
    'ASEAN và hội nhập quốc tế',
    'Lịch sử bảo vệ chủ quyền biển đảo Việt Nam',
  ],
  DIA: [
    'Địa lý tự nhiên đại cương',
    'Địa lý dân cư',
    'Địa lý nông nghiệp - lâm nghiệp - thuỷ sản',
    'Địa lý công nghiệp',
    'Địa lý dịch vụ (giao thông, thương mại, du lịch)',
    'Địa lý tự nhiên Việt Nam',
    'Địa lý dân cư Việt Nam',
    'Các vùng kinh tế Việt Nam',
    'Biển đảo Việt Nam',
    'Kỹ năng địa lý (biểu đồ - bản đồ - Atlat)',
    'Địa lý khu vực và thế giới',
  ],
  GDCD: [
    'Kinh tế vĩ mô (cung cầu, lạm phát, thất nghiệp, tăng trưởng)',
    'Kinh tế vi mô (thị trường, cạnh tranh, cung-cầu)',
    'Quyền và nghĩa vụ cơ bản của công dân',
    'Pháp luật dân sự',
    'Pháp luật hôn nhân và gia đình',
    'Pháp luật lao động',
    'Pháp luật hình sự',
    'Hệ thống chính trị Việt Nam',
    'Quốc phòng và an ninh',
  ],
}

function seedTopics() {
  let id = 1
  const topics = []
  for (const [subjectCode, names] of Object.entries(TOPICS_BY_SUBJECT)) {
    for (const name of names) topics.push({ id: id++, subjectCode, name })
  }
  return topics
}

let TOPICS = seedTopics()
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
