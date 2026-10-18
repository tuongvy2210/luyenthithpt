import { useEffect } from 'react'
import { Outlet, useNavigate } from 'react-router-dom'
import { X } from 'lucide-react'

/** Khung modal cho cac trang dang nhap / dang ky / quen mat khau: noi tren trang chu, bam nen, Esc hoac nut X de dong */
export default function AuthModalLayout() {
  const navigate = useNavigate()
  const close = () => navigate('/')

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && navigate('/')
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = prev
      window.removeEventListener('keydown', onKey)
    }
  }, [navigate])

  return (
    <div className="auth-overlay" onMouseDown={(e) => e.target === e.currentTarget && close()}>
      <div className="auth-modal" role="dialog" aria-modal="true">
        <button type="button" className="auth-modal__close" onClick={close} aria-label="Đóng">
          <X size={20} />
        </button>
        <Outlet />
      </div>
    </div>
  )
}
