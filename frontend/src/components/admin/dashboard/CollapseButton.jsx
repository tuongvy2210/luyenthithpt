import { ChevronDown, ChevronUp } from 'lucide-react'

export default function CollapseButton({ open, onClick }) {
  return (
    <button
      type="button"
      className="dash-collapse-btn"
      onClick={onClick}
      title={open ? 'Thu gọn' : 'Mở rộng'}
      aria-label={open ? 'Thu gọn phần này' : 'Mở rộng phần này'}
      aria-expanded={open}
    >
      {open ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
    </button>
  )
}

