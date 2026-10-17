// Icon + mau pastel rieng cho tung mon hoc, dung chung cho trang chu va the de thi (ExamCard)
// de giao dien dong nhat, khong can anh minh hoa rieng (khong co asset that).
export const SUBJECT_ICONS = {
  TOAN: '📐', ANH: '🇬🇧', LY: '⚛️', HOA: '🧪',
  SINH: '🧬', VAN: '📖', SU: '🏛️', DIA: '🌏', GDCD: '⚖️',
}

export const SUBJECT_COLORS = {
  TOAN: '#fef3c7', ANH: '#fee2e2', LY: '#dcfce7', HOA: '#dbeafe',
  SINH: '#f3e8ff', VAN: '#ffedd5', SU: '#ccfbf1', DIA: '#cffafe', GDCD: '#fce7f3',
}

export function subjectIcon(code) {
  return SUBJECT_ICONS[code] || '📚'
}

export function subjectColor(code) {
  return SUBJECT_COLORS[code] || '#f1f5f9'
}

// Cap mau dam (gradient) cho khung hinh minh hoa tung mon
export const SUBJECT_GRADIENTS = {
  TOAN: ['#f59e0b', '#ea580c'], ANH: ['#ef4444', '#b91c1c'], LY: ['#22c55e', '#15803d'],
  HOA: ['#3b82f6', '#1d4ed8'], SINH: ['#a855f7', '#7e22ce'], VAN: ['#fb923c', '#c2410c'],
  SU: ['#14b8a6', '#0f766e'], DIA: ['#06b6d4', '#0e7490'], GDCD: ['#ec4899', '#be185d'],
}

export function subjectGradient(code) {
  const [a, b] = SUBJECT_GRADIENTS[code] || ['#64748b', '#334155']
  return `linear-gradient(135deg, ${a}, ${b})`
}
