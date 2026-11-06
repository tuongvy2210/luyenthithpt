import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { userApi } from '../api/authApi'
import { getErrorMessage, getFieldErrors } from '../api/client'
import Avatar from '../components/Avatar'
import CustomSelect from '../components/CustomSelect'
import { Eye, EyeOff } from 'lucide-react'

const TARGET_EXAMS = [
  { value: 'THPT', label: 'Tốt nghiệp THPT' },
  { value: 'DGNL_HCM', label: 'ĐGNL ĐHQG TP.HCM' },
  { value: 'DGNL_HN', label: 'ĐGNL ĐHQG Hà Nội' },
  { value: 'DGTD_BK', label: 'ĐGTD ĐH Bách khoa Hà Nội' },
]

const GENDERS = [
  { value: 'MALE', label: 'Nam' },
  { value: 'FEMALE', label: 'Nữ' },
  { value: 'OTHER', label: 'Khác' },
]

const GRADES = [
  { value: '10', label: 'Lớp 10' },
  { value: '11', label: 'Lớp 11' },
  { value: '12', label: 'Lớp 12' },
]

// 34 tinh/thanh pho sau sap nhap 2025
const PROVINCES = [
  'Hà Nội', 'TP. Hồ Chí Minh', 'Hải Phòng', 'Đà Nẵng', 'Cần Thơ', 'Huế',
  'An Giang', 'Bắc Ninh', 'Cà Mau', 'Cao Bằng', 'Đắk Lắk', 'Điện Biên', 'Đồng Nai',
  'Đồng Tháp', 'Gia Lai', 'Hà Tĩnh', 'Hưng Yên', 'Khánh Hòa', 'Lai Châu', 'Lâm Đồng',
  'Lạng Sơn', 'Lào Cai', 'Nghệ An', 'Ninh Bình', 'Phú Thọ', 'Quảng Ngãi', 'Quảng Ninh',
  'Quảng Trị', 'Sơn La', 'Tây Ninh', 'Thái Nguyên', 'Thanh Hóa', 'Tuyên Quang', 'Vĩnh Long',
]

const toForm = (u) => ({
  fullName: u.fullName || '',
  phone: u.phone || '',
  birthDate: u.birthDate || '',
  gender: u.gender || '',
  grade: u.grade ? String(u.grade) : '',
  school: u.school || '',
  province: u.province || '',
  targetExam: u.targetExam || '',
})

export default function ProfilePage() {
  const { user, setUser, logout } = useAuth()
  const navigate = useNavigate()
  const [tab, setTab] = useState('info')

  const handleLogout = async () => {
    await logout()
    navigate('/')
  }

  return (
    <div className="container profile-page">
      <aside className="profile-sidebar card">
        <AvatarUploader user={user} onUploaded={setUser} />
        <h2 className="profile-sidebar__name">{user.fullName}</h2>
        <p className="profile-sidebar__email">{user.email}</p>
        <div className="profile-sidebar__meta">
          {user.grade && <span className="tag">Lớp {user.grade}</span>}
          {user.targetExam && (
            <span className="tag tag--primary">
              {TARGET_EXAMS.find((t) => t.value === user.targetExam)?.label}
            </span>
          )}
        </div>
        <p className="profile-sidebar__joined">
          Tham gia từ {new Date(user.createdAt).toLocaleDateString('vi-VN')}
        </p>

        <nav className="profile-tabs">
          <button className={`profile-tabs__item ${tab === 'info' ? 'is-active' : ''}`}
            onClick={() => setTab('info')}>
            Thông tin cá nhân
          </button>
          <button className={`profile-tabs__item ${tab === 'password' ? 'is-active' : ''}`}
            onClick={() => setTab('password')}>
            Đổi mật khẩu
          </button>
          <button className="profile-tabs__item profile-tabs__item--danger" onClick={handleLogout}>
            Đăng xuất
          </button>
        </nav>
      </aside>

      <section className="profile-content card">
        {tab === 'info'
          ? <ProfileForm user={user} onSaved={setUser} />
          : <ChangePasswordForm />}
      </section>
    </div>
  )
}

function AvatarUploader({ user, onUploaded }) {
  const inputRef = useRef(null)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState('')

  const onFileChange = async (e) => {
    const file = e.target.files[0]
    e.target.value = ''
    if (!file) return
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setError('Chỉ chấp nhận ảnh JPG, PNG hoặc WEBP')
      return
    }
    if (file.size > 2 * 1024 * 1024) {
      setError('Ảnh tối đa 2MB')
      return
    }
    setError('')
    setUploading(true)
    try {
      onUploaded(await userApi.uploadAvatar(file))
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setUploading(false)
    }
  }

  return (
    <div className="avatar-uploader">
      <Avatar user={user} size={112} />
      <button type="button" className="avatar-uploader__btn"
        onClick={() => inputRef.current.click()} disabled={uploading}>
        {uploading ? 'Đang tải...' : 'Đổi ảnh'}
      </button>
      <input ref={inputRef} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={onFileChange} />
      {error && <span className="field-error">{error}</span>}
    </div>
  )
}

function ProfileForm({ user, onSaved }) {
  const [form, setForm] = useState(() => toForm(user))
  const [errors, setErrors] = useState({})
  const [message, setMessage] = useState(null)
  const [saving, setSaving] = useState(false)

  // Đồng bộ form khi dữ liệu user từ props thay đổi
  useEffect(() => {
    setForm(toForm(user))
  }, [user])

  // Kiểm tra dữ liệu có bị thay đổi so với dữ liệu gốc không
  const isDirty = useMemo(() => {
    const original = toForm(user)
    return Object.keys(original).some((k) => String(form[k] ?? '') !== String(original[k] ?? ''))
  }, [form, user])

  const onChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value })
    setErrors({ ...errors, [e.target.name]: undefined })
    setMessage(null)
  }

  const handleReset = () => {
    setForm(toForm(user))
    setErrors({})
    setMessage(null)
  }

  const onSubmit = async (e) => {
    e.preventDefault()
    if (!form.fullName.trim()) {
      setErrors({ fullName: 'Vui lòng nhập họ tên' })
      return
    }
    setSaving(true)
    try {
      const updated = await userApi.updateProfile({
        ...form,
        fullName: form.fullName.trim(),
        birthDate: form.birthDate || null,
        gender: form.gender || null,
        grade: form.grade ? Number(form.grade) : null,
      })
      onSaved(updated)
      setForm(toForm(updated))
      setMessage({ type: 'success', text: 'Cập nhật hồ sơ thành công' })
    } catch (err) {
      setErrors(getFieldErrors(err))
      setMessage({ type: 'error', text: getErrorMessage(err) })
    } finally {
      setSaving(false)
    }
  }

  const err = (name) => errors[name] && <span className="field-error">{errors[name]}</span>
  const cls = (name) => `input ${errors[name] ? 'input--error' : ''}`

  return (
    <form onSubmit={onSubmit} noValidate>
      <h2 className="section-title">Thông tin cá nhân</h2>
      {message && <div className={`alert alert--${message.type}`}>{message.text}</div>}

      <div className="form-row">
        <div className="form-group">
          <label htmlFor="fullName">Họ và tên *</label>
          <input id="fullName" name="fullName" className={cls('fullName')} value={form.fullName} onChange={onChange} />
          {err('fullName')}
        </div>
        <div className="form-group">
          <label htmlFor="email">Email</label>
          <input id="email" className="input" value={user.email} disabled />
        </div>
      </div>

      <div className="form-row">
        <div className="form-group">
          <label htmlFor="phone">Số điện thoại</label>
          <input id="phone" name="phone" type="tel" className={cls('phone')} value={form.phone}
            onChange={onChange} placeholder="0912345678" />
          {err('phone')}
        </div>
        <div className="form-group">
          <label htmlFor="birthDate">Ngày sinh</label>
          <input id="birthDate" name="birthDate" type="date" className={cls('birthDate')}
            value={form.birthDate} onChange={onChange} />
          {err('birthDate')}
        </div>
      </div>

      <div className="form-row">
        <div className="form-group">
          <label htmlFor="gender">Giới tính</label>
          <CustomSelect
            id="gender"
            name="gender"
            value={form.gender}
            options={GENDERS}
            placeholder="-- Chọn giới tính --"
            onChange={onChange}
            clearable
          />
        </div>
        <div className="form-group">
          <label htmlFor="grade">Lớp</label>
          <CustomSelect
            id="grade"
            name="grade"
            value={form.grade}
            options={GRADES}
            placeholder="-- Chọn lớp --"
            onChange={onChange}
            clearable
          />
        </div>
      </div>

      <div className="form-row">
        <div className="form-group">
          <label htmlFor="school">Trường THPT</label>
          <input id="school" name="school" className={cls('school')} value={form.school}
            onChange={onChange} placeholder="THPT Nguyễn Thị Minh Khai" />
          {err('school')}
        </div>
        <div className="form-group">
          <label htmlFor="province">Tỉnh / Thành phố</label>
          <CustomSelect
            id="province"
            name="province"
            value={form.province}
            options={PROVINCES}
            placeholder="-- Chọn Tỉnh / Thành phố --"
            onChange={onChange}
            searchable
            clearable
          />
        </div>
      </div>

      <div className="form-group">
        <label htmlFor="targetExam">Mục tiêu thi</label>
        <CustomSelect
          id="targetExam"
          name="targetExam"
          value={form.targetExam}
          options={TARGET_EXAMS}
          placeholder="-- Chọn mục tiêu thi --"
          onChange={onChange}
          clearable
        />
      </div>

      <div className="form-actions">
        {isDirty && (
          <button type="button" className="btn btn--ghost" onClick={handleReset}>
            Hủy thay đổi
          </button>
        )}
        <button type="submit" className="btn btn--primary" disabled={!isDirty || saving}>
          {saving ? 'Đang lưu...' : 'Lưu thay đổi'}
        </button>
      </div>
    </form>
  )
}

function ChangePasswordForm() {
  const empty = { currentPassword: '', newPassword: '', confirmPassword: '' }
  const [form, setForm] = useState(empty)
  const [showFields, setShowFields] = useState({})
  const [errors, setErrors] = useState({})
  const [message, setMessage] = useState(null)
  const [saving, setSaving] = useState(false)

  const onChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value })
    setErrors({ ...errors, [e.target.name]: undefined })
    setMessage(null)
  }

  const onSubmit = async (e) => {
    e.preventDefault()
    const errs = {}
    if (!form.currentPassword) errs.currentPassword = 'Vui lòng nhập mật khẩu hiện tại'
    if (form.newPassword.length < 6) errs.newPassword = 'Mật khẩu mới phải có ít nhất 6 ký tự'
    if (form.confirmPassword !== form.newPassword) errs.confirmPassword = 'Mật khẩu xác nhận không khớp'
    setErrors(errs)
    if (Object.keys(errs).length) return

    setSaving(true)
    try {
      const res = await userApi.changePassword({
        currentPassword: form.currentPassword,
        newPassword: form.newPassword,
      })
      setForm(empty)
      setMessage({ type: 'success', text: res.message })
    } catch (err) {
      setErrors(getFieldErrors(err))
      setMessage({ type: 'error', text: getErrorMessage(err) })
    } finally {
      setSaving(false)
    }
  }

  const input = (name, label, autoComplete) => {
    const isVisible = Boolean(showFields[name])
    return (
      <div className="form-group">
        <label htmlFor={name}>{label}</label>
        <div className="input-password">
          <input
            id={name}
            name={name}
            type={isVisible ? 'text' : 'password'}
            autoComplete={autoComplete}
            className={`input ${errors[name] ? 'input--error' : ''}`}
            value={form[name]}
            onChange={onChange}
          />
          <button
            type="button"
            className="input-password__toggle"
            onClick={() => setShowFields((prev) => ({ ...prev, [name]: !prev[name] }))}
            aria-label={isVisible ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
            title={isVisible ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
          >
            {isVisible ? <EyeOff size={18} /> : <Eye size={18} />}
          </button>
        </div>
        {errors[name] && <span className="field-error">{errors[name]}</span>}
      </div>
    )
  }

  return (
    <form onSubmit={onSubmit} noValidate className="password-form">
      <h2 className="section-title">Đổi mật khẩu</h2>
      {message && <div className={`alert alert--${message.type}`}>{message.text}</div>}
      {input('currentPassword', 'Mật khẩu hiện tại', 'current-password')}
      {input('newPassword', 'Mật khẩu mới', 'new-password')}
      {input('confirmPassword', 'Xác nhận mật khẩu mới', 'new-password')}
      <div className="form-actions">
        <button type="submit" className="btn btn--primary" disabled={saving}>
          {saving ? 'Đang lưu...' : 'Đổi mật khẩu'}
        </button>
      </div>
    </form>
  )
}
