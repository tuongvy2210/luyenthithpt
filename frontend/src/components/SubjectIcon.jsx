import { subjectGradient } from '../utils/subjectVisuals'

// Hinh minh hoa net don gian (ve tay bang SVG, mau trang) cho tung mon; khong can asset anh
const GLYPHS = {
  TOAN: (
    <>
      <text x="24" y="33" textAnchor="middle" fontSize="30" fontWeight="800" fill="#fff" stroke="none">π</text>
      <path d="M36 9v6M33 12h6M8 38h6" />
    </>
  ),
  ANH: <text x="24" y="33" textAnchor="middle" fontSize="26" fontWeight="800" fill="#fff" stroke="none">Aa</text>,
  LY: (
    <>
      <ellipse cx="24" cy="24" rx="18" ry="7" />
      <ellipse cx="24" cy="24" rx="18" ry="7" transform="rotate(60 24 24)" />
      <ellipse cx="24" cy="24" rx="18" ry="7" transform="rotate(120 24 24)" />
      <circle cx="24" cy="24" r="3" fill="#fff" />
    </>
  ),
  HOA: (
    <>
      <path d="M19 6h10M21 6v12L10 38a3 3 0 0 0 2.6 4.5h22.8A3 3 0 0 0 38 38L27 18V6" />
      <path d="M14 31h20" />
      <circle cx="22" cy="36" r="1.6" fill="#fff" />
      <circle cx="28" cy="34" r="1.2" fill="#fff" />
    </>
  ),
  SINH: (
    <>
      <path d="M9 39C9 18 22 8 40 8c0 19-10 31-31 31z" />
      <path d="M9 39 28 20" />
    </>
  ),
  VAN: (
    <>
      <path d="M24 12c-5-3-12-3-18-1v26c6-2 13-2 18 1 5-3 12-3 18-1V11c-6-2-13-2-18 1z" />
      <path d="M24 12v26" />
    </>
  ),
  SU: (
    <>
      <path d="M6 18 24 8l18 10z" />
      <path d="M10 22v14M19 22v14M29 22v14M38 22v14M6 40h36" />
    </>
  ),
  DIA: (
    <>
      <circle cx="24" cy="24" r="16" />
      <ellipse cx="24" cy="24" rx="7" ry="16" />
      <path d="M8 24h32M11 15h26M11 33h26" />
    </>
  ),
  GDCD: (
    <>
      <path d="M24 8v32M13 40h22M9 14h30" />
      <path d="M9 14 4 26a5 5 0 0 0 10 0zM39 14l-5 12a5 5 0 0 0 10 0z" />
    </>
  ),
}

const FALLBACK = (
  <>
    <path d="M10 8h24a4 4 0 0 1 4 4v28H14a4 4 0 0 1-4-4z" />
    <path d="M10 36a4 4 0 0 1 4-4h24M17 16h14" />
  </>
)

/** Khung gradient bo goc + hinh minh hoa; kich thuoc/bo goc dieu chinh bang CSS cua phan tu cha (.subject-art) */
export default function SubjectIcon({ code, className = '' }) {
  return (
    <span className={`subject-art ${className}`} style={{ background: subjectGradient(code) }}>
      <svg viewBox="0 0 48 48" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        {GLYPHS[code] || FALLBACK}
      </svg>
    </span>
  )
}
