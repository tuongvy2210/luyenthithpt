import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { getErrorMessage, getFieldErrors } from '../api/client'
import { AuthAside } from './LoginPage'
import { ArrowLeft } from 'lucide-react'

export default function ForgotPasswordPage() {
  const { forgotPassword } = useAuth()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [error, setError] = useState('')
  const [fieldError, setFieldError] = useState('')
  const [loading, setLoading] = useState(false)

  const onSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setFieldError('')
    if (!email.trim()) {
      setFieldError('Vui lòng nhập email')
      return
    }
    setLoading(true)
    try {
      await forgotPassword(email.trim())
      navigate('/reset-password', { state: { email: email.trim() } })
    } catch (err) {
      setFieldError(getFieldErrors(err).email || '')
      setError(getErrorMessage(err))
      setLoading(false)
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-card">
        <AuthAside />
        <div className="auth-card__form">
          <h1 className="auth-title">Quên mật khẩu</h1>
          <p className="auth-subtitle">Nhập email đã đăng ký, chúng tôi sẽ gửi mã OTP để đặt lại mật khẩu</p>

          {error && <div className="alert alert--error">{error}</div>}

          <form onSubmit={onSubmit} noValidate>
            <div className="form-group">
              <label htmlFor="email">Email</label>
              <input
                id="email"
                type="email"
                className={`input ${fieldError ? 'input--error' : ''}`}
                placeholder="example@gmail.com"
                value={email}
                onChange={(e) => { setEmail(e.target.value); setFieldError('') }}
                autoFocus
              />
              {fieldError && <span className="field-error">{fieldError}</span>}
            </div>

            <button type="submit" className="btn btn--primary btn--block btn--lg" disabled={loading}>
              {loading ? 'Đang gửi...' : 'Gửi mã OTP'}
            </button>
          </form>

          <p className="auth-switch">
            <Link to="/login"><ArrowLeft size={14} className="ico" /> Quay lại đăng nhập</Link>
          </p>
        </div>
      </div>
    </div>
  )
}
