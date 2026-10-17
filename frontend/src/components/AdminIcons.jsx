// Bo icon don gian (feather-style, stroke) dung rieng cho khu vuc quan tri, khong can them thu vien icon.
const base = {
  width: 18,
  height: 18,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
}

export function IconDashboard(props) {
  return (
    <svg {...base} {...props}>
      <rect x="3" y="3" width="7" height="9" rx="1.5" />
      <rect x="14" y="3" width="7" height="5" rx="1.5" />
      <rect x="14" y="12" width="7" height="9" rx="1.5" />
      <rect x="3" y="16" width="7" height="5" rx="1.5" />
    </svg>
  )
}

export function IconUsers(props) {
  return (
    <svg {...base} {...props}>
      <circle cx="9" cy="8" r="3.2" />
      <path d="M3 20c0-3.5 2.7-6 6-6s6 2.5 6 6" />
      <circle cx="17.5" cy="9" r="2.4" />
      <path d="M21.5 20c0-2.8-1.8-5-4.3-5.6" />
    </svg>
  )
}

export function IconExam(props) {
  return (
    <svg {...base} {...props}>
      <path d="M7 2.5h7l4 4V20a1.5 1.5 0 0 1-1.5 1.5h-9A1.5 1.5 0 0 1 6 20V4a1.5 1.5 0 0 1 1.5-1.5z" />
      <path d="M14 2.5V7h4" />
      <path d="M9 12.5h6M9 16h6M9 9h2" />
    </svg>
  )
}

// Duong gon song trang tri cho the thong ke (khong gan voi so lieu lich su that, chi de tao cam giac dashboard)
const SPARK_SHAPES = {
  wave: '0,22 10,16 20,24 30,10 40,18 50,6 60,14 70,4',
  rising: '0,26 10,24 20,20 30,22 40,14 50,16 60,8 70,2',
  steady: '0,16 10,20 20,12 30,18 40,10 50,14 60,8 70,12',
}

export function Sparkline({ shape = 'wave', color = 'var(--primary)', width = 70, height = 32 }) {
  return (
    <svg width={width} height={height} viewBox="0 0 70 32" fill="none" className="admin-stat-card__spark">
      <polyline points={SPARK_SHAPES[shape]} stroke={color} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

export function IconSubject(props) {
  return (
    <svg {...base} {...props}>
      <path d="M4 19.5V5a2 2 0 0 1 2-2h13v15H6a2 2 0 0 0 0 4h13" />
      <path d="M8 7h8M8 10.5h8" />
    </svg>
  )
}

export function IconTopic(props) {
  return (
    <svg {...base} {...props}>
      <path d="M11.5 3.5 20 12l-8.5 8.5L3 12V5a1.5 1.5 0 0 1 1.5-1.5h7z" />
      <circle cx="8" cy="8" r="1.4" fill="currentColor" stroke="none" />
    </svg>
  )
}

export function IconLogout(props) {
  return (
    <svg {...base} {...props}>
      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
      <path d="M16 17l5-5-5-5" />
      <path d="M21 12H9" />
    </svg>
  )
}
