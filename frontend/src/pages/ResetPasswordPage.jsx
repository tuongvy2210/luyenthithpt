import { useState } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { getErrorMessage, getFieldErrors } from '../api/client'
import { AuthAside } from './LoginPage'
import { Eye, EyeOff } from 'lucide-react'

export default function ResetPasswordPage() {
  const { resetPassword } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const email = location.state?.email

  const [form, setForm] = useState({ code: '', newPassword: '', confirmPassword: '' })
  const [showNew, setShowNew] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)
  const [errors, setErrors] = useState({})
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  if (!email) return <Navigate to="/forgot-password" replace />

  const onChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value })
    setErrors({ ...errors, [e.target.name]: undefined })
  }

  const onSubmit = async (e) => {
    e.preventDefault()
    setError('')
    const errs = {}
    if (form.code.trim().length !== 6) errs.code = 'Mã OTP gồm 6 chữ số'
    if (form.newPassword.length < 6) errs.newPassword = 'Mật khẩu mới phải có ít nhất 6 ký tự'
    if (form.confirmPassword !== form.newPassword) errs.confirmPassword = 'Mật khẩu xác nhận không khớp'
    setErrors(errs)
    if (Object.keys(errs).length) return

    setLoading(true)
    try {
      await resetPassword(email, form.code.trim(), form.newPassword)
      navigate('/login', { state: { notice: 'Đặt lại mật khẩu thành công, vui lòng đăng nhập' } })
    } catch (err) {
      setErrors(getFieldErrors(err))
      setError(getErrorMessage(err))
      setLoading(false)
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-card">
        <AuthAside />
        <div className="auth-card__form">
          <h1 className="auth-title">Đặt lại mật khẩu</h1>
          <p className="auth-subtitle">Nhập mã OTP đã gửi tới <strong>{email}</strong> và mật khẩu mới</p>

          {error && <div className="alert alert--error">{error}</div>}

          <form onSubmit={onSubmit} noValidate>
            <div className="form-group">
              <label htmlFor="code">Mã OTP</label>
              <input
                id="code"
                className={`input otp-input ${errors.code ? 'input--error' : ''}`}
                inputMode="numeric"
                maxLength={6}
                placeholder="------"
                value={form.code}
                onChange={(e) => setForm({ ...form, code: e.target.value.replace(/\D/g, '').slice(0, 6) })}
                autoFocus
              />
              {errors.code && <span className="field-error">{errors.code}</span>}
            </div>

            <div className="form-group">
              <label htmlFor="newPassword">Mật khẩu mới</label>
              <div className="input-password">
                <input
                  id="newPassword"
                  name="newPassword"
                  type={showNew ? 'text' : 'password'}
                  autoComplete="new-password"
                  className={`input ${errors.newPassword ? 'input--error' : ''}`}
                  value={form.newPassword}
                  onChange={onChange}
                  placeholder="Tối thiểu 6 ký tự"
                />
                <button
                  type="button"
                  className="input-password__toggle"
                  onClick={() => setShowNew((s) => !s)}
                  aria-label={showNew ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                  title={showNew ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                >
                  {showNew ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
              {errors.newPassword && <span className="field-error">{errors.newPassword}</span>}
            </div>

            <div className="form-group">
              <label htmlFor="confirmPassword">Xác nhận mật khẩu mới</label>
              <div className="input-password">
                <input
                  id="confirmPassword"
                  name="confirmPassword"
                  type={showConfirm ? 'text' : 'password'}
                  autoComplete="new-password"
                  className={`input ${errors.confirmPassword ? 'input--error' : ''}`}
                  value={form.confirmPassword}
                  onChange={onChange}
                  placeholder="Nhập lại mật khẩu mới"
                />
                <button
                  type="button"
                  className="input-password__toggle"
                  onClick={() => setShowConfirm((s) => !s)}
                  aria-label={showConfirm ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                  title={showConfirm ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                >
                  {showConfirm ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
              {errors.confirmPassword && <span className="field-error">{errors.confirmPassword}</span>}
            </div>

            <button type="submit" className="btn btn--primary btn--block btn--lg" disabled={loading}>
              {loading ? 'Đang lưu...' : 'Đặt lại mật khẩu'}
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}
