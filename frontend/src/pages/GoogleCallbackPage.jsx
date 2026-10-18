import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

import { getErrorMessage } from '../api/client'
import { ArrowLeft } from 'lucide-react'

// BE xu ly xong dang nhap Google roi redirect trinh duyet ve day kem one-time code
// tren query string (xem backend/src/controllers/auth.controller.ts#googleCallback).
export default function GoogleCallbackPage() {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const { loginWithGoogleCode, loginWithTokens } = useAuth()
  const [error, setError] = useState('')
  const ranRef = useRef(false)

  useEffect(() => {
    if (ranRef.current) return
    ranRef.current = true

    const code = params.get('code')
    const accessToken = params.get('accessToken')
    const refreshToken = params.get('refreshToken')

    if (code) {
      // Cách A: Gửi one-time code lên backend để đổi lấy tokens an toàn
      loginWithGoogleCode(code)
        .then(() => navigate('/', { replace: true }))
        .catch((err) => setError(getErrorMessage(err, 'Không thể hoàn tất đăng nhập Google, vui lòng thử lại.')))
    } else if (accessToken && refreshToken) {
      // Fallback nếu backend redirect kèm tokens trực tiếp
      loginWithTokens(accessToken, refreshToken)
        .then(() => navigate('/', { replace: true }))
        .catch((err) => setError(getErrorMessage(err, 'Không thể hoàn tất đăng nhập Google, vui lòng thử lại.')))
    } else {
      setError('Thiếu thông tin xác thực từ Google, vui lòng thử lại.')
    }
  }, [params, loginWithGoogleCode, loginWithTokens, navigate])

  if (error) {
    return (
      <div className="container exam-detail">
        <div className="alert alert--error">{error}</div>
        <Link to="/login" className="btn btn--ghost"><ArrowLeft size={16} className="ico" /> Về trang đăng nhập</Link>
      </div>
    )
  }

  return <div className="page-loading">Đang hoàn tất đăng nhập Google...</div>
}
