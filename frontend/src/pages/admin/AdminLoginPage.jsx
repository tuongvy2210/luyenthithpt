import { useState } from 'react'
import { Navigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import SessionLoading from '../../components/SessionLoading'
import { useSettings } from '../../context/SettingsContext'
import { getErrorMessage, getFieldErrors } from '../../api/client'
import { Eye, EyeOff } from 'lucide-react'

/**
 * Trang dang nhap rieng cho quan tri vien (/admin/login).
 * Tach biet hoan toan voi form dang nhap hoc sinh: goi API /api/auth/admin/login,
 * khong co dang ky / Google, BE tu choi moi tai khoan khong phai ADMIN.
 */
export default function AdminLoginPage() {
  const { adminLogin, isAuthenticated, isAdmin, initializing } = useAuth()
  const { settings } = useSettings()
  const [form, setForm] = useState({ identifier: '', password: '' })
  const [showPassword, setShowPassword] = useState(false)
  const [errors, setErrors] = useState({})
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  if (initializing) return <SessionLoading />
  // Da dang nhap: admin vao thang trang quan tri, hoc sinh quay ve trang chu
  if (isAuthenticated) return <Navigate to={isAdmin ? '/admin' : '/'} replace />

  const onChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value })
    setErrors({ ...errors, [e.target.name]: undefined })
  }

  const onSubmit = async (e) => {
    e.preventDefault()
    setError('')
    const errs = {}
    if (!form.identifier.trim()) errs.identifier = 'Vui lòng nhập email hoặc số điện thoại'
    if (!form.password) errs.password = 'Vui lòng nhập mật khẩu'
    setErrors(errs)
    if (Object.keys(errs).length) return

    setLoading(true)
    try {
      // Sau khi user duoc set, nhanh isAuthenticated o tren se tu dieu huong sang /admin
      await adminLogin(form.identifier, form.password)
    } catch (err) {
      setErrors(getFieldErrors(err))
      setError(getErrorMessage(err))
      setLoading(false)
    }
  }

  return (
    <div className="admin-login">
      <div className="admin-login__card">
        <div className="admin-login__brand">
          <img
            src={settings.logoUrl || '/logo/dfe2f346-4ebe-4d58-bb71-335af22dc8bc.png'}
            alt={settings.siteName || 'Ôn Thi THPT'}
            className="admin-login__logo"
          />
        </div>

        <h1 className="admin-login__title">Đăng nhập quản trị</h1>
        <p className="admin-login__subtitle">Chỉ dành cho tài khoản có quyền quản trị viên</p>

        {error && <div className="alert alert--error">{error}</div>}

        <form onSubmit={onSubmit} noValidate>
          <div className="form-group">
            <label htmlFor="admin-identifier">Email hoặc số điện thoại</label>
            <input
              id="admin-identifier"
              name="identifier"
              className={`input ${errors.identifier ? 'input--error' : ''}`}
              placeholder="admin@example.com"
              value={form.identifier}
              onChange={onChange}
              autoComplete="username"
              autoFocus
            />
            {errors.identifier && <span className="field-error">{errors.identifier}</span>}
          </div>

          <div className="form-group">
            <label htmlFor="admin-password">Mật khẩu</label>
            <div className="input-password">
              <input
                id="admin-password"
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
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
            {errors.password && <span className="field-error">{errors.password}</span>}
          </div>

          <button type="submit" className="btn btn--primary btn--block btn--lg" disabled={loading}>
            {loading ? 'Đang đăng nhập...' : 'Đăng nhập'}
          </button>
        </form>
      </div>
    </div>
  )
}

