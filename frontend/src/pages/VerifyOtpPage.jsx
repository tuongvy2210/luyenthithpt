import { useEffect, useRef, useState } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { getErrorMessage, getFieldErrors } from '../api/client'
import { AuthAside } from './LoginPage'

const RESEND_COOLDOWN = 60 // giay, khop voi gioi han phia backend (otpLimiter)

export default function VerifyOtpPage() {
  const { verifyRegister, resendCode } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const email = location.state?.email

  const [code, setCode] = useState('')
  const [error, setError] = useState('')
  const [fieldError, setFieldError] = useState('')
  const [loading, setLoading] = useState(false)
  const [resending, setResending] = useState(false)
  const [cooldown, setCooldown] = useState(RESEND_COOLDOWN)
  const [notice, setNotice] = useState('')
  const intervalRef = useRef(null)

  useEffect(() => {
    intervalRef.current = setInterval(() => setCooldown((c) => Math.max(0, c - 1)), 1000)
    return () => clearInterval(intervalRef.current)
  }, [])

  // Khong co email (vao thang trang nay khong qua dang ky) -> quay lai dang ky
  if (!email) return <Navigate to="/register" replace />

  const onSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setFieldError('')
    if (code.trim().length !== 6) {
      setFieldError('Mã OTP gồm 6 chữ số')
      return
    }
    setLoading(true)
    try {
      // verifyRegister tu luu token va dang nhap luon neu dung
      await verifyRegister(email, code.trim())
      navigate(location.state?.from || '/', { replace: true })
    } catch (err) {
      setFieldError(getFieldErrors(err).code || '')
      setError(getErrorMessage(err))
      setLoading(false)
    }
  }

  const onResend = async () => {
    setError('')
    setNotice('')
    setResending(true)
    try {
      await resendCode(email)
      setNotice('Đã gửi lại mã OTP, vui lòng kiểm tra email.')
      setCooldown(RESEND_COOLDOWN)
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setResending(false)
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-card">
        <AuthAside />
        <div className="auth-card__form">
          <h1 className="auth-title">Xác thực email</h1>
          <p className="auth-subtitle">
            Nhập mã OTP gồm 6 chữ số đã gửi tới <strong>{email}</strong>
          </p>

          {error && <div className="alert alert--error">{error}</div>}
          {notice && <div className="alert alert--success">{notice}</div>}

          <form onSubmit={onSubmit} noValidate>
            <div className="form-group">
              <label htmlFor="code">Mã OTP</label>
              <input
                id="code"
                className={`input otp-input ${fieldError ? 'input--error' : ''}`}
                inputMode="numeric"
                maxLength={6}
                placeholder="------"
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                autoFocus
              />
              {fieldError && <span className="field-error">{fieldError}</span>}
            </div>

            <button type="submit" className="btn btn--primary btn--block btn--lg" disabled={loading}>
              {loading ? 'Đang xác thực...' : 'Xác thực và hoàn tất đăng ký'}
            </button>
          </form>

          <p className="auth-switch">
            Chưa nhận được mã?{' '}
            {cooldown > 0 ? (
              <span className="text-muted">Gửi lại sau {cooldown}s</span>
            ) : (
              <button type="button" className="link-btn" onClick={onResend} disabled={resending}>
                {resending ? 'Đang gửi...' : 'Gửi lại mã'}
              </button>
            )}
          </p>
        </div>
      </div>
    </div>
  )
}
