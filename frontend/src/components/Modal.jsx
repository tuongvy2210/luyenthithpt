import { X } from 'lucide-react'
/** Modal dung chung: bam ra ngoai hoac nut X de dong */
export default function Modal({ title, onClose, children, size }) {
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className={`modal card ${size ? `modal--${size}` : ''}`} onClick={(e) => e.stopPropagation()}>
        <div className="modal__head">
          <h2>{title}</h2>
          <button type="button" className="modal__close" onClick={onClose} aria-label="Đóng"><X size={18} /></button>
        </div>
        <div className="modal__body">{children}</div>
      </div>
    </div>
  )
}
