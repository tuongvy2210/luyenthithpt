/** page bat dau tu 0 (giong API); hien thi cho nguoi dung tu 1 */
export default function Pagination({ page, totalPages, onChange }) {
  if (totalPages <= 1) return null

  // Hien toi da 5 so trang quanh trang hien tai
  const start = Math.max(0, Math.min(page - 2, totalPages - 5))
  const end = Math.min(totalPages, start + 5)
  const pages = Array.from({ length: end - start }, (_, i) => start + i)

  return (
    <nav className="pagination" aria-label="Phân trang">
      <button className="pagination__btn" disabled={page === 0} onClick={() => onChange(page - 1)}>‹</button>
      {start > 0 && <span className="pagination__gap">…</span>}
      {pages.map((p) => (
        <button key={p} className={`pagination__btn ${p === page ? 'is-active' : ''}`} onClick={() => onChange(p)}>
          {p + 1}
        </button>
      ))}
      {end < totalPages && <span className="pagination__gap">…</span>}
      <button className="pagination__btn" disabled={page >= totalPages - 1} onClick={() => onChange(page + 1)}>›</button>
    </nav>
  )
}
