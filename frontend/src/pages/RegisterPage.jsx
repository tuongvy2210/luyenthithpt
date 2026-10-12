import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { getErrorMessage, getFieldErrors } from '../api/client'
import { AuthAside } from './LoginPage'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const PHONE_RE = /^0[35789][0-9]{8}$/

const initialForm = {
  fullName: '',
  email: '',
  phone: '',
  grade: '12',
  password: '',
  confirmPassword: '',
  agree: false,
}

export default function RegisterPage() {
  const { register } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const [form, setForm] = useState(initialForm)
  const [errors, setErrors] = useState({})
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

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
    if (form.phone && !PHONE_RE.test(form.phone.trim())) errs.phone = 'Số điện thoại không hợp lệ'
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
        grade: form.grade ? Number(form.grade) : null,
        password: form.password,
      })
      // Chua dang nhap ngay - phai nhap ma OTP gui qua email moi hoan tat dang ky
      navigate('/xac-thuc-otp', { state: { email, from: location.state?.from } })
    } catch (err) {
      setErrors(getFieldErrors(err))
      setError(getErrorMessage(err))
      setLoading(false)
    }
  }

  const field = (name, label, props = {}) => (
    <div className="form-group">
      <label htmlFor={name}>{label}</label>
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

  return (
    <div className="auth-page">
      <div className="auth-card">
        <AuthAside />
        <div className="auth-card__form">
          <h1 className="auth-title">Đăng ký tài khoản</h1>
          <p className="auth-subtitle">Tạo tài khoản miễn phí để bắt đầu luyện thi</p>

          {error && <div className="alert alert--error">{error}</div>}

          <form onSubmit={onSubmit} noValidate>
            {field('fullName', 'Họ và tên *', { placeholder: 'Nguyễn Văn A', autoFocus: true })}
            {field('email', 'Email *', { type: 'email', placeholder: 'example@gmail.com', autoComplete: 'email' })}

            <div className="form-row">
              {field('phone', 'Số điện thoại', { type: 'tel', placeholder: '0912345678' })}
              <div className="form-group">
                <label htmlFor="grade">Lớp</label>
                <select id="grade" name="grade" className="input" value={form.grade} onChange={onChange}>
                  <option value="10">Lớp 10</option>
                  <option value="11">Lớp 11</option>
                  <option value="12">Lớp 12</option>
                </select>
              </div>
            </div>

            {field('password', 'Mật khẩu *', { type: 'password', placeholder: 'Tối thiểu 6 ký tự', autoComplete: 'new-password' })}
            {field('confirmPassword', 'Xác nhận mật khẩu *', { type: 'password', placeholder: 'Nhập lại mật khẩu', autoComplete: 'new-password' })}

            <div className="form-group">
              <label className="checkbox">
                <input type="checkbox" name="agree" checked={form.agree} onChange={onChange} />
                <span>Tôi đồng ý với <a href="#">Điều khoản sử dụng</a> và <a href="#">Chính sách bảo mật</a></span>
              </label>
              {errors.agree && <span className="field-error">{errors.agree}</span>}
            </div>

            <button type="submit" className="btn btn--primary btn--block btn--lg" disabled={loading}>
              {loading ? 'Đang tạo tài khoản...' : 'Đăng ký'}
            </button>
          </form>

          <p className="auth-switch">
            Đã có tài khoản? <Link to="/dang-nhap" state={location.state}>Đăng nhập</Link>
          </p>
        </div>
      </div>
    </div>
  )
}
