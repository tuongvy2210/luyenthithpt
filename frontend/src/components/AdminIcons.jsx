import {
  LayoutDashboard as IconDashboard, Users as IconUsers, FileText as IconExam, Pencil as IconEdit,
  Lock as IconLock, LockOpen as IconUnlock, Trash2 as IconTrash, Activity as IconActivity,
  Tag as IconTopic, Settings as IconSettings, LogOut as IconLogout,
  BookOpenText,
} from 'lucide-react'

// Icon khu vuc quan tri: dung chung bo lucide-react (dat lai ten cu de cac trang khong phai doi)
export {
  IconDashboard, IconUsers, IconExam, IconEdit,
  IconLock, IconUnlock, IconTrash, IconActivity,
  IconTopic, IconSettings, IconLogout,
}

export function IconSubject({ fill = 'none', size = 20, className = '', ...props }) {
  const isFilled = fill && fill !== 'none'

  if (isFilled) {
    return (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={`lucide lucide-book-open-text ${className}`}
        aria-hidden="true"
        {...props}
      >
        {/* Than sach to mau chu dao */}
        <path
          d="M20.001 19A2 2 0 0022 17V5a2 2 0 00-1.999-2L16 3.002A5 5 0 0012 5a5 5 0 00-4-2H4a2 2 0 00-2 2v12a2 2 0 001.999 2H8a5 5 0 014 2 5 5 0 014-2z"
          fill="currentColor"
          stroke="currentColor"
        />
        {/* Cac chi tiet trang o giua giong icon de thi */}
        <path d="M12 5v16" stroke="#ffffff" fill="none" />
        <path d="M6 9h2" stroke="#ffffff" fill="none" />
        <path d="M6 13h2" stroke="#ffffff" fill="none" />
        <path d="M16 9h2" stroke="#ffffff" fill="none" />
        <path d="M16 13h2" stroke="#ffffff" fill="none" />
      </svg>
    )
  }

  return (
    <BookOpenText
      size={size}
      className={className}
      fill="none"
      stroke="currentColor"
      {...props}
    />
  )
}


export function AdminSidebarArt() {
  return (
    <svg viewBox="0 0 240 150" aria-hidden="true">
      <defs>
        <linearGradient id="adminMascotGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#60a5fa" />
          <stop offset="1" stopColor="#1d4ed8" />
        </linearGradient>
      </defs>
      <ellipse cx="60" cy="172" rx="150" ry="85" fill="#dbeafe" />
      <ellipse cx="195" cy="176" rx="120" ry="76" fill="#bfdbfe" />
      <ellipse cx="170" cy="139" rx="54" ry="7" fill="#c7d2fe" />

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

      <path d="M92 102 Q108 98 120 88" stroke="#1d4ed8" strokeWidth="9" strokeLinecap="round" fill="none" />
      <path d="M38 106 Q24 114 22 126" stroke="#1d4ed8" strokeWidth="9" strokeLinecap="round" fill="none" />
      <ellipse cx="52" cy="131" rx="11" ry="6" fill="#1e40af" />
      <ellipse cx="80" cy="131" rx="11" ry="6" fill="#1e40af" />
      <ellipse cx="64" cy="97" rx="30" ry="34" fill="url(#adminMascotGrad)" />
      <circle cx="48" cy="68" r="8" fill="#3b82f6" />
      <circle cx="80" cy="68" r="8" fill="#3b82f6" />
      <circle cx="54" cy="92" r="9" fill="#fff" />
      <circle cx="76" cy="92" r="9" fill="#fff" />
      <circle cx="56" cy="93" r="4.5" fill="#1d2433" />
      <circle cx="78" cy="93" r="4.5" fill="#1d2433" />
      <circle cx="57.5" cy="91" r="1.6" fill="#fff" />
      <circle cx="79.5" cy="91" r="1.6" fill="#fff" />
      <path d="M52 108 Q65 123 78 108 Z" fill="#1e3a8a" />
      <ellipse cx="65" cy="114" rx="6" ry="3.5" fill="#93c5fd" />

      <path d="M200 22 l2.5 6 6 2.5 -6 2.5 -2.5 6 -2.5 -6 -6 -2.5 6 -2.5z" fill="#f3b94f" />
      <path d="M224 44 l1.8 4.2 4.2 1.8 -4.2 1.8 -1.8 4.2 -1.8 -4.2 -4.2 -1.8 4.2 -1.8z" fill="#f3b94f" />
      <circle cx="26" cy="104" r="3" fill="#f59e0b" />
      <circle cx="104" cy="126" r="3.5" fill="#8b5cf6" />
      <circle cx="30" cy="70" r="2.5" fill="#60a5fa" />
    </svg>
  )
}
