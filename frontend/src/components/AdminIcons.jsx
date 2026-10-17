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

export function IconEdit(props) {
  return (
    <svg {...base} {...props}>
      <path d="M4 20h4L19 9l-4-4L4 16v4z" />
      <path d="M13.5 6.5l4 4" />
    </svg>
  )
}

export function IconLock(props) {
  return (
    <svg {...base} {...props}>
      <rect x="5" y="11" width="14" height="9" rx="2" />
      <path d="M8 11V8a4 4 0 0 1 8 0v3" />
    </svg>
  )
}

export function IconUnlock(props) {
  return (
    <svg {...base} {...props}>
      <rect x="5" y="11" width="14" height="9" rx="2" />
      <path d="M8 11V8a4 4 0 0 1 7.5-2" />
    </svg>
  )
}

export function IconTrash(props) {
  return (
    <svg {...base} {...props}>
      <path d="M4 7h16M10 7V4h4v3M6 7l1 13h10l1-13" />
      <path d="M10 11v6M14 11v6" />
    </svg>
  )
}

export function IconActivity(props) {
  return (
    <svg {...base} {...props}>
      <path d="M3 12h4l3-8 4 16 3-8h4" />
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

// Hinh minh hoa o cuoi sidebar quan tri: linh vat do dang do chong the thong ke (ve tay bang SVG, khong can asset anh)
export function AdminSidebarArt() {
  return (
    <svg viewBox="0 0 240 150" aria-hidden="true">
      <defs>
        <linearGradient id="adminMascotGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ff7a7a" />
          <stop offset="1" stopColor="#d42b2b" />
        </linearGradient>
      </defs>
      <ellipse cx="60" cy="172" rx="150" ry="85" fill="#fcc9c5" />
      <ellipse cx="195" cy="176" rx="120" ry="76" fill="#f9b3ae" />
      <ellipse cx="170" cy="139" rx="54" ry="7" fill="#d9c2f5" />

      <rect x="120" y="104" width="96" height="30" rx="9" fill="#fff" />
      <circle cx="138" cy="119" r="9" fill="#8b5cf6" />
      <path d="M138 119 L138 110 A9 9 0 0 1 146.5 122 Z" fill="#c4b5fd" />
      <rect x="154" y="111" width="48" height="5" rx="2.5" fill="#8b5cf6" />
      <rect x="154" y="121" width="34" height="5" rx="2.5" fill="#cbd5e1" />
      <circle cx="206" cy="128" r="5" fill="#22c55e" />

      <rect x="120" y="70" width="96" height="30" rx="9" fill="#fff" />
      <circle cx="138" cy="85" r="9" fill="#fbbf24" />
      <text x="138" y="89" textAnchor="middle" fontSize="11" fill="#fff">★</text>
      <rect x="154" y="77" width="48" height="5" rx="2.5" fill="#f59e0b" />
      <rect x="154" y="87" width="34" height="5" rx="2.5" fill="#cbd5e1" />
      <circle cx="206" cy="94" r="5" fill="#22c55e" />

      <rect x="120" y="36" width="96" height="30" rx="9" fill="#fff" />
      <rect x="130" y="52" width="5" height="8" rx="1.5" fill="#60a5fa" />
      <rect x="138" y="47" width="5" height="13" rx="1.5" fill="#3b82f6" />
      <rect x="146" y="42" width="5" height="18" rx="1.5" fill="#2563eb" />
      <rect x="156" y="43" width="46" height="5" rx="2.5" fill="#3b82f6" />
      <rect x="156" y="53" width="32" height="5" rx="2.5" fill="#cbd5e1" />
      <circle cx="206" cy="60" r="5" fill="#22c55e" />

      <path d="M92 102 Q108 98 120 88" stroke="#d42b2b" strokeWidth="9" strokeLinecap="round" fill="none" />
      <path d="M38 106 Q24 114 22 126" stroke="#d42b2b" strokeWidth="9" strokeLinecap="round" fill="none" />
      <ellipse cx="52" cy="131" rx="11" ry="6" fill="#b01f1f" />
      <ellipse cx="80" cy="131" rx="11" ry="6" fill="#b01f1f" />
      <ellipse cx="64" cy="97" rx="30" ry="34" fill="url(#adminMascotGrad)" />
      <circle cx="48" cy="68" r="8" fill="#ee4a4a" />
      <circle cx="80" cy="68" r="8" fill="#ee4a4a" />
      <circle cx="54" cy="92" r="9" fill="#fff" />
      <circle cx="76" cy="92" r="9" fill="#fff" />
      <circle cx="56" cy="93" r="4.5" fill="#1d2433" />
      <circle cx="78" cy="93" r="4.5" fill="#1d2433" />
      <circle cx="57.5" cy="91" r="1.6" fill="#fff" />
      <circle cx="79.5" cy="91" r="1.6" fill="#fff" />
      <path d="M52 108 Q65 123 78 108 Z" fill="#7a1515" />
      <ellipse cx="65" cy="114" rx="6" ry="3.5" fill="#ff8a8a" />

      <path d="M200 22 l2.5 6 6 2.5 -6 2.5 -2.5 6 -2.5 -6 -6 -2.5 6 -2.5z" fill="#f3b94f" />
      <path d="M224 44 l1.8 4.2 4.2 1.8 -4.2 1.8 -1.8 4.2 -1.8 -4.2 -4.2 -1.8 4.2 -1.8z" fill="#f3b94f" />
      <circle cx="26" cy="104" r="3" fill="#f59e0b" />
      <circle cx="104" cy="126" r="3.5" fill="#8b5cf6" />
      <circle cx="30" cy="70" r="2.5" fill="#60a5fa" />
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
