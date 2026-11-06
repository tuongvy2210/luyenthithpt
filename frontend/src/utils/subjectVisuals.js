// Mau pastel + gradient rieng cho tung mon hoc, dung chung cho trang chu va the de thi (ExamCard)
export const SUBJECT_COLORS = {
  TOAN: '#fef3c7', ANH: '#fee2e2', LY: '#dcfce7', HOA: '#dbeafe',
  SINH: '#f3e8ff', VAN: '#ffedd5', SU: '#ccfbf1', DIA: '#cffafe', GDCD: '#fce7f3',
  TIN: '#e0f2fe', GDKTPL: '#fce7f3',
}

export function subjectColor(code) {
  return SUBJECT_COLORS[code] || '#f1f5f9'
}

// Cap mau dam (gradient) cho khung hinh minh hoa tung mon
export const SUBJECT_GRADIENTS = {
  TOAN: ['#f59e0b', '#ea580c'], ANH: ['#ef4444', '#b91c1c'], LY: ['#22c55e', '#15803d'],
  HOA: ['#3b82f6', '#1d4ed8'], SINH: ['#a855f7', '#7e22ce'], VAN: ['#fb923c', '#c2410c'],
  SU: ['#14b8a6', '#0f766e'], DIA: ['#06b6d4', '#0e7490'], GDCD: ['#ec4899', '#be185d'],
  TIN: ['#0284c7', '#0369a1'], GDKTPL: ['#ec4899', '#be185d'],
}

export function subjectGradient(code) {
  const [a, b] = SUBJECT_GRADIENTS[code] || ['#64748b', '#334155']
  return `linear-gradient(135deg, ${a}, ${b})`
}

// Duong dan anh minh hoa mon hoc tu folder public/subjects
export const SUBJECT_IMAGES = {
  TOAN: '/subjects/toan.avif',
  LY: '/subjects/vat-li.avif',
  VATLY: '/subjects/vat-li.avif',
  VAT_LY: '/subjects/vat-li.avif',
  HOA: '/subjects/hoa-hoc.avif',
  HOAHOC: '/subjects/hoa-hoc.avif',
  SINH: '/subjects/sinh-hoc.avif',
  SINHHOC: '/subjects/sinh-hoc.avif',
  VAN: '/subjects/ngu-van.avif',
  NGUVAN: '/subjects/ngu-van.avif',
  SU: '/subjects/lich-su.avif',
  LICHSU: '/subjects/lich-su.avif',
  DIA: '/subjects/dia-li.avif',
  DIALI: '/subjects/dia-li.avif',
  ANH: '/subjects/ngoai-ngu.avif',
  TIENG_ANH: '/subjects/ngoai-ngu.avif',
  TIENGANH: '/subjects/ngoai-ngu.avif',
  NGOAI_NGU: '/subjects/ngoai-ngu.avif',
  NGOAINGU: '/subjects/ngoai-ngu.avif',
  GDKTPL: '/subjects/gdktpl.avif',
  GDCD: '/subjects/gdktpl.avif',
  TIN: '/subjects/tin-hoc.avif',
  TINHOC: '/subjects/tin-hoc.avif',
}

export function subjectImage(code, name = '') {
  const c = String(code || '').toUpperCase().trim()
  if (SUBJECT_IMAGES[c]) return SUBJECT_IMAGES[c]

  const n = String(name || '').toLowerCase()
  if (n.includes('toán')) return '/subjects/toan.avif'
  if (n.includes('vật lý') || n.includes('vật lí') || n.includes('lý') || n.includes('lí')) return '/subjects/vat-li.avif'
  if (n.includes('hoá') || n.includes('hóa')) return '/subjects/hoa-hoc.avif'
  if (n.includes('sinh')) return '/subjects/sinh-hoc.avif'
  if (n.includes('văn')) return '/subjects/ngu-van.avif'
  if (n.includes('sử')) return '/subjects/lich-su.avif'
  if (n.includes('địa')) return '/subjects/dia-li.avif'
  if (n.includes('anh') || n.includes('ngoại ngữ') || n.includes('tiếng anh')) return '/subjects/ngoai-ngu.avif'
  if (n.includes('kinh tế') || n.includes('pháp luật') || n.includes('công dân') || n.includes('gdktpl') || n.includes('gdcd')) return '/subjects/gdktpl.avif'
  if (n.includes('tin')) return '/subjects/tin-hoc.avif'

  return null
}
