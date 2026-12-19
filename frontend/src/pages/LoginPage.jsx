import { useState } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { getErrorMessage, getFieldErrors } from '../api/client'
import GoogleButton from '../components/GoogleButton'
import { Check, Eye, EyeOff } from 'lucide-react'

const GOOGLE_ERROR_MESSAGES = {
  google_denied: 'Bạn đã huỷ đăng nhập bằng Google.',
  account_locked: 'Tài khoản này đã bị khoá, vui lòng liên hệ quản trị viên.',
  google_failed: 'Không thể đăng nhập bằng Google, vui lòng thử lại.',
}

export default function LoginPage() {
  const { login } = useAuth()
  const location = useLocation()
  const [searchParams] = useSearchParams()
  const [form, setForm] = useState({ identifier: '', password: '' })
  const [showPassword, setShowPassword] = useState(false)
  const [errors, setErrors] = useState({})
  const [error, setError] = useState(GOOGLE_ERROR_MESSAGES[searchParams.get('error')] || '')
  const [loading, setLoading] = useState(false)

  const onChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value })
    setErrors({ ...errors, [e.target.name]: undefined })
  }

  const validate = () => {
    const errs = {}
    if (!form.identifier.trim()) errs.identifier = 'Vui lòng nhập email hoặc số điện thoại'
    if (!form.password) errs.password = 'Vui lòng nhập mật khẩu'
    setErrors(errs)
    return Object.keys(errs).length === 0
  }

  const onSubmit = async (e) => {
    e.preventDefault()
    setError('')
    if (!validate()) return
    setLoading(true)
    try {
      // GuestRoute se tu chuyen huong sau khi user duoc set
      await login(form.identifier, form.password)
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
          <h1 className="auth-title">Đăng nhập</h1>
          <p className="auth-subtitle">Chào mừng bạn quay lại với Ôn Thi THPT</p>

          {location.state?.notice && !error && (
            <div className="alert alert--success">{location.state.notice}</div>
          )}
          {location.state?.from && !error && !location.state?.notice && (
            <div className="alert alert--info">Vui lòng đăng nhập để tiếp tục</div>
          )}
          {error && <div className="alert alert--error">{error}</div>}

          <form onSubmit={onSubmit} noValidate>
            <div className="form-group">
              <label htmlFor="identifier">Email hoặc số điện thoại</label>
              <input
                id="identifier"
                name="identifier"
                className={`input ${errors.identifier ? 'input--error' : ''}`}
                placeholder="example@gmail.com"
                value={form.identifier}
                onChange={onChange}
                autoComplete="username"
                autoFocus
              />
              {errors.identifier && <span className="field-error">{errors.identifier}</span>}
            </div>

            <div className="form-group">
              <label htmlFor="password">Mật khẩu</label>
              <div className="input-password">
                <input
                  id="password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  className={`input ${errors.password ? 'input--error' : ''}`}
                  placeholder="Nhập mật khẩu"
                  value={form.password}
                  onChange={onChange}
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  className="input-password__toggle"
                  onClick={() => setShowPassword((s) => !s)}
                  aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                  title={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
              {errors.password && <span className="field-error">{errors.password}</span>}
              <Link to="/forgot-password" className="forgot-link">Quên mật khẩu?</Link>
            </div>

            <button type="submit" className="btn btn--primary btn--block btn--lg" disabled={loading}>
              {loading ? 'Đang đăng nhập...' : 'Đăng nhập'}
            </button>
          </form>

          <div className="auth-divider">hoặc</div>
          <GoogleButton onError={setError} />

          <p className="auth-switch">
            Chưa có tài khoản?{' '}
            <Link to="/register" state={location.state}>Đăng ký ngay</Link>
          </p>
        </div>
      </div>
    </div>
  )
}

export function AuthAside() {
  return (
    <div className="auth-card__aside">
      <div className="logo logo--light logo--lg">
        <img
          src="/logo/f2597866-eb4e-44fa-9b4b-79943d7595a8.png"
          alt="Ôn Thi THPT"
          className="logo__img"
        />
      </div>
      <h2>Luyện thi tốt nghiệp THPT và ĐGNL miễn phí</h2>
      <ul className="auth-benefits">
        <li><Check size={16} className="ico" /> Kho đề thi phong phú, cập nhật liên tục</li>
        <li><Check size={16} className="ico" /> Thi thử đúng format, chấm điểm tức thì</li>
        <li><Check size={16} className="ico" /> Lộ trình học cá nhân hóa</li>
        <li><Check size={16} className="ico" /> Theo dõi tiến độ luyện tập</li>
      </ul>
    </div>
  )
}
