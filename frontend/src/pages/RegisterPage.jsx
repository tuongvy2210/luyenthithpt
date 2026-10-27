import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { getErrorMessage, getFieldErrors } from '../api/client'
import { AuthAside } from './LoginPage'
import GoogleButton from '../components/GoogleButton'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const PHONE_RE = /^0[35789][0-9]{8}$/

const initialForm = {
  fullName: '',
  email: '',
  phone: '',
  password: '',
  confirmPassword: '',
  agree: false,
}

function EyeIcon({ off }) {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      {off ? (
        <>
          <path d="M17.94 17.94A10.94 10.94 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A10.94 10.94 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
          <line x1="1" y1="1" x2="23" y2="23" />
        </>
      ) : (
        <>
          <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
          <circle cx="12" cy="12" r="3" />
        </>
      )}
    </svg>
  )
}

export default function RegisterPage() {
  const { register } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const [form, setForm] = useState(initialForm)
  const [errors, setErrors] = useState({})
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)

  const onChange = (e) => {
    const { name, value, type, checked } = e.target
    setForm({ ...form, [name]: type === 'checkbox' ? checked : value })
    setErrors({ ...errors, [name]: undefined })
  }

  const validate = () => {
    const errs = {}
    if (!form.fullName.trim()) errs.fullName = 'Vui lòng nhập họ tên'
    if (!form.email.trim()) errs.email = 'Vui lòng nhập email'
    else if (!EMAIL_RE.test(form.email.trim())) errs.email = 'Email không hợp lệ'
    if (!form.phone.trim()) errs.phone = 'Vui lòng nhập số điện thoại'
    else if (!PHONE_RE.test(form.phone.trim())) errs.phone = 'Số điện thoại không hợp lệ'
    if (form.password.length < 6) errs.password = 'Mật khẩu phải có ít nhất 6 ký tự'
    if (form.confirmPassword !== form.password) errs.confirmPassword = 'Mật khẩu xác nhận không khớp'
    if (!form.agree) errs.agree = 'Bạn cần đồng ý với điều khoản sử dụng'
    setErrors(errs)
    return Object.keys(errs).length === 0
  }

  const onSubmit = async (e) => {
    e.preventDefault()
    setError('')
    if (!validate()) return
    setLoading(true)
    const email = form.email.trim()
    try {
      await register({
        fullName: form.fullName.trim(),
        email,
        phone: form.phone.trim() || null,
        password: form.password,
      })
      // Chua dang nhap ngay - phai nhap ma OTP gui qua email moi hoan tat dang ky
      navigate('/verify-otp', { state: { email, from: location.state?.from } })
    } catch (err) {
      setErrors(getFieldErrors(err))
      setError(getErrorMessage(err))
      setLoading(false)
    }
  }

  const field = (name, label, props = {}, required = false) => (
    <div className="form-group">
      <label htmlFor={name}>{label}{required && <span className="required-mark"> *</span>}</label>
      <input
        id={name}
        name={name}
        className={`input ${errors[name] ? 'input--error' : ''}`}
        value={form[name]}
        onChange={onChange}
        {...props}
      />
      {errors[name] && <span className="field-error">{errors[name]}</span>}
    </div>
  )

  const passwordField = (name, label, placeholder, show, setShow) => (
    <div className="form-group">
      <label htmlFor={name}>{label}<span className="required-mark"> *</span></label>
      <div className="input-password">
        <input
          id={name}
          name={name}
          type={show ? 'text' : 'password'}
          className={`input ${errors[name] ? 'input--error' : ''}`}
          placeholder={placeholder}
          value={form[name]}
          onChange={onChange}
          autoComplete="new-password"
        />
        <button type="button" className="input-password__toggle" onClick={() => setShow((s) => !s)}
          aria-label={show ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}>
          <EyeIcon off={show} />
        </button>
      </div>
      {errors[name] && <span className="field-error">{errors[name]}</span>}
    </div>
  )

  return (
    <div className="auth-page">
      <div className="auth-card">
        <AuthAside />
        <div className="auth-card__form">
          <h1 className="auth-title">Đăng ký tài khoản</h1>
          <p className="auth-subtitle">Tạo tài khoản miễn phí để bắt đầu luyện thi</p>

          {error && <div className="alert alert--error">{error}</div>}

          <form onSubmit={onSubmit} noValidate>
            {field('fullName', 'Họ và tên', { placeholder: 'Nguyễn Văn A', autoFocus: true }, true)}
            {field('email', 'Email', { type: 'email', placeholder: 'example@gmail.com', autoComplete: 'email' }, true)}

            {field('phone', 'Số điện thoại', { type: 'tel', placeholder: '0912345678' }, true)}

            {passwordField('password', 'Mật khẩu', 'Tối thiểu 6 ký tự', showPassword, setShowPassword)}
            {passwordField('confirmPassword', 'Xác nhận mật khẩu', 'Nhập lại mật khẩu', showConfirmPassword, setShowConfirmPassword)}

            <div className="form-group">
              <label className="checkbox">
                <input type="checkbox" name="agree" checked={form.agree} onChange={onChange} />
                <span>Tôi đồng ý với <a href="/terms" target="_blank" rel="noreferrer">Điều khoản sử dụng</a> và <a href="/privacy" target="_blank" rel="noreferrer">Chính sách bảo mật</a></span>
              </label>
              {errors.agree && <span className="field-error">{errors.agree}</span>}
            </div>

            <button type="submit" className="btn btn--primary btn--block btn--lg" disabled={loading}>
              {loading ? 'Đang tạo tài khoản...' : 'Đăng ký'}
            </button>
          </form>

          <div className="auth-divider">hoặc</div>
          <GoogleButton label="Đăng ký với Google" onError={setError} />

          <p className="auth-switch">
            Đã có tài khoản? <Link to="/login" state={location.state}>Đăng nhập</Link>
          </p>
        </div>
      </div>
    </div>
  )
}
