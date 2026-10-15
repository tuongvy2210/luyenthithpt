import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

// BE xu ly xong dang nhap Google roi redirect trinh duyet ve day kem accessToken/refreshToken
// tren query string (xem backend/src/controllers/auth.controller.ts#googleCallback).
export default function GoogleCallbackPage() {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const { loginWithTokens } = useAuth()
  const [error, setError] = useState('')
  const ranRef = useRef(false)

  useEffect(() => {
    if (ranRef.current) return
    ranRef.current = true

    const accessToken = params.get('accessToken')
    const refreshToken = params.get('refreshToken')
    if (!accessToken || !refreshToken) {
      setError('Thiếu thông tin đăng nhập từ Google, vui lòng thử lại.')
      return
    }

    loginWithTokens(accessToken, refreshToken)
      .then(() => navigate('/', { replace: true }))
      .catch(() => setError('Không thể hoàn tất đăng nhập Google, vui lòng thử lại.'))
  }, [params, loginWithTokens, navigate])

  if (error) {
    return (
      <div className="container exam-detail">
        <div className="alert alert--error">{error}</div>
        <Link to="/login" className="btn btn--ghost">← Về trang đăng nhập</Link>
      </div>
    )
  }

  return <div className="page-loading">Đang hoàn tất đăng nhập Google...</div>
}
