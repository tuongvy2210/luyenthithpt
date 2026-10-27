import { useEffect, useState } from 'react'
import { X, ZoomIn, ZoomOut, RotateCcw } from 'lucide-react'

export default function ImageLightboxModal({ src, alt = 'Hình minh họa', title = 'Hình ảnh minh họa', onClose }) {
  const [scale, setScale] = useState(1)

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  if (!src) return null

  const zoomIn = () => setScale((s) => Math.min(3, Math.round((s + 0.25) * 100) / 100))
  const zoomOut = () => setScale((s) => Math.max(0.5, Math.round((s - 0.25) * 100) / 100))
  const resetZoom = () => setScale(1)

  return (
    <div className="lightbox-backdrop" onClick={onClose}>
      <div className="lightbox-dialog" onClick={(e) => e.stopPropagation()}>
        <div className="lightbox-header">
          <span className="lightbox-title">{title}</span>
          <div className="lightbox-controls">
            <button
              type="button"
              className="lightbox-btn"
              onClick={zoomOut}
              title="Thu nhỏ"
              disabled={scale <= 0.5}
            >
              <ZoomOut size={16} />
            </button>
            <span className="lightbox-scale">{Math.round(scale * 100)}%</span>
            <button
              type="button"
              className="lightbox-btn"
              onClick={zoomIn}
              title="Phóng to"
              disabled={scale >= 3}
            >
              <ZoomIn size={16} />
            </button>
            {scale !== 1 && (
              <button
                type="button"
                className="lightbox-btn"
                onClick={resetZoom}
                title="Khôi phục kích thước ban đầu"
              >
                <RotateCcw size={16} />
              </button>
            )}
            <button
              type="button"
              className="lightbox-btn lightbox-btn--close"
              onClick={onClose}
              title="Đóng (ESC)"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        <div className="lightbox-body">
          <img
            src={src}
            alt={alt}
            className="lightbox-img"
            style={{ transform: `scale(${scale})` }}
          />
        </div>
      </div>
    </div>
  )
}
