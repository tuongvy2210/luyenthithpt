import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { userApi } from '../../api/authApi'
import { getErrorMessage, getFieldErrors } from '../../api/client'
import { useAuth } from '../../context/AuthContext'
import Modal from '../../components/Modal'
import ConfirmDialog from '../../components/ConfirmDialog'
import Pagination from '../../components/Pagination'
import SortTh from '../../components/SortTh'
import TableToolbar from '../../components/TableToolbar'
import { useSort } from '../../utils/useSort'
import { useDebounce } from '../../utils/useDebounce'
import Avatar from '../../components/Avatar'
import { Eye, EyeOff, Lock, LockOpen, Pencil, Trash2 } from 'lucide-react'

const PAGE_SIZE = 10
const ROLES = [
  { value: '', label: 'Tất cả vai trò' },
  { value: 'STUDENT', label: 'Học sinh' },
  { value: 'ADMIN', label: 'Quản trị' },
]
const STATUSES = [
  { value: '', label: 'Tất cả trạng thái' },
  { value: 'true', label: 'Hoạt động' },
  { value: 'false', label: 'Đã khoá' },
]
const ROLE_LABELS = { STUDENT: 'Học sinh', ADMIN: 'Quản trị' }
const GENDERS = [
  { value: '', label: '-- Chọn --' },
  { value: 'MALE', label: 'Nam' },
  { value: 'FEMALE', label: 'Nữ' },
  { value: 'OTHER', label: 'Khác' },
]
const TARGET_EXAMS = [
  { value: '', label: '-- Chọn --' },
  { value: 'THPT', label: 'Tốt nghiệp THPT' },
  { value: 'DGNL_HCM', label: 'ĐGNL ĐHQG TP.HCM' },
  { value: 'DGNL_HN', label: 'ĐGNL ĐHQG Hà Nội' },
  { value: 'DGTD_BK', label: 'ĐGTD ĐH Bách khoa Hà Nội' },
]

export default function AdminUsersPage() {
  const { user: currentUser } = useAuth()
  const [params, setParams] = useSearchParams()
  const role = params.get('role') || ''
  const status = params.get('status') || ''
  const keyword = params.get('keyword') || ''
  const page = Math.max(0, Number(params.get('page')) || 0) // 0-based o URL, API dung 1-based

  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [search, setSearch] = useState(keyword)
  const debouncedSearch = useDebounce(search)
  const [showCreate, setShowCreate] = useState(false)
  const [editingUser, setEditingUser] = useState(null) // null = dong, object = user dang sua
  const [reloadTick, setReloadTick] = useState(0)
  const [statusTogglingId, setStatusTogglingId] = useState(null)
  const [statusError, setStatusError] = useState('')
  const [confirmDeleteUser, setConfirmDeleteUser] = useState(null) // null = dong, object = user dang cho xac nhan xoa
  const [deletingId, setDeletingId] = useState(null)
  const [deleteError, setDeleteError] = useState('')

  const { sorted: userRows, sort, toggle } = useSort(data?.items, {
    fullName: (u) => u.fullName,
    phone: (u) => u.phone,
    grade: (u) => u.grade,
    role: (u) => u.role,
    isActive: (u) => (u.isActive ? 1 : 0),
    createdAt: (u) => new Date(u.createdAt).getTime(),
  })

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError('')
    userApi.list({
      page: page + 1,
      limit: PAGE_SIZE,
      role: role || undefined,
      isActive: status || undefined,
      keyword: keyword || undefined,
      sortBy: sort.key || undefined,
      sortOrder: sort.key ? sort.dir : undefined,
    })
      .then((res) => !cancelled && setData(res))
      .catch((err) => !cancelled && setError(getErrorMessage(err)))
      .finally(() => !cancelled && setLoading(false))
    return () => { cancelled = true }
  }, [role, status, keyword, page, sort.key, sort.dir, reloadTick])

  const update = (changes) => {
    setParams((prev) => {
      const next = new URLSearchParams(prev)
      Object.entries(changes).forEach(([k, v]) => (v === '' || v == null ? next.delete(k) : next.set(k, v)))
      if (!('page' in changes)) next.delete('page')
      return next
    }, { replace: true })
  }

  useEffect(() => {
    setSearch(keyword)
  }, [keyword])

  // Tim kiem phia server: dong bo tu khoa (da debounce) len URL
  useEffect(() => {
    const kw = debouncedSearch.trim()
    if (kw !== keyword) update({ keyword: kw })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearch])

  const resetFilters = () => {
    setSearch('')
    setParams(new URLSearchParams(), { replace: true })
  }

  const onCreated = () => {
    setShowCreate(false)
    setReloadTick((t) => t + 1)
  }

  const onEdited = () => {
    setEditingUser(null)
    setReloadTick((t) => t + 1)
  }

  const onToggleStatus = async (u) => {
    setStatusTogglingId(u.id)
    setStatusError('')
    try {
      await userApi.updateStatus(u.id, !u.isActive)
      setReloadTick((t) => t + 1)
    } catch (err) {
      setStatusError(getErrorMessage(err))
    } finally {
      setStatusTogglingId(null)
    }
  }

  const onConfirmDeleteUser = async () => {
    setDeletingId(confirmDeleteUser.id)
    setDeleteError('')
    try {
      await userApi.remove(confirmDeleteUser.id)
      setConfirmDeleteUser(null)
      setReloadTick((t) => t + 1)
    } catch (err) {
      setDeleteError(getErrorMessage(err))
    } finally {
      setDeletingId(null)
    }
  }

  return (
    <div className="admin-page">
      <div className="admin-page__head">
        <div>
          <h1 className="page-title">Quản lý người dùng</h1>
          <p className="page-subtitle">Danh sách tài khoản học sinh và quản trị trong hệ thống.</p>
        </div>
        <button className="btn btn--primary" onClick={() => setShowCreate(true)}>+ Tạo tài khoản</button>
      </div>

      {error && <div className="alert alert--error">{error}</div>}
      {statusError && <div className="alert alert--error">{statusError}</div>}

      <div className="card admin-panel">
        <TableToolbar
          searchValue={search}
          onSearchChange={setSearch}
          searchPlaceholder="Tìm theo tên, email, SĐT..."
          filters={[
            { key: 'role', label: 'Vai trò', value: role, options: ROLES, onChange: (v) => update({ role: v }) },
            { key: 'status', label: 'Trạng thái', value: status, options: STATUSES, onChange: (v) => update({ status: v }) },
          ]}
          onReset={resetFilters}
          meta={data ? `${data.pagination.total} người dùng` : null}
        />
        <div className="table-responsive">
          <table className="table">
            <thead>
              <tr>
                <SortTh label="Người dùng" sortKey="fullName" sort={sort} onSort={toggle} />
                <SortTh label="SĐT" sortKey="phone" sort={sort} onSort={toggle} />
                <SortTh label="Lớp" sortKey="grade" sort={sort} onSort={toggle} />
                <SortTh label="Vai trò" sortKey="role" sort={sort} onSort={toggle} />
                <SortTh label="Trạng thái" sortKey="isActive" sort={sort} onSort={toggle} />
                <SortTh label="Ngày tham gia" sortKey="createdAt" sort={sort} onSort={toggle} />
                <th className="table__actions">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {loading && !data ? (
                <tr><td colSpan={7} className="table__empty">Đang tải...</td></tr>
              ) : data?.items.length === 0 ? (
                <tr><td colSpan={7} className="table__empty">Không có người dùng nào</td></tr>
              ) : (
                userRows?.map((u) => {
                  const isSelf = u.id === currentUser?.id
                  return (
                    <tr key={u.id}>
                      <td>
                        <div className="table-user-cell">
                          <Avatar user={u} size={38} />
                          <div className="table-user-cell__text">
                            <strong>{u.fullName}{isSelf && <span className="table-user-cell__me">Bạn</span>}</strong>
                            <span>{u.email}</span>
                          </div>
                        </div>
                      </td>
                      <td>{u.phone || '—'}</td>
                      <td>{u.grade || '—'}</td>
                      <td><span className={`tag ${u.role === 'ADMIN' ? 'tag--primary' : 'tag--info'}`}>{ROLE_LABELS[u.role] || u.role}</span></td>
                      <td><span className={`tag ${u.isActive ? 'tag--success' : 'tag--danger'}`}>{u.isActive ? 'Hoạt động' : 'Đã khoá'}</span></td>
                      <td>{new Date(u.createdAt).toLocaleDateString('vi-VN')}</td>
                      <td className="table__actions">
                        <button className="icon-btn" title="Sửa thông tin" aria-label="Sửa thông tin"
                          onClick={() => setEditingUser(u)}>
                          <Pencil size={15} />
                        </button>
                        <button className="icon-btn" disabled={isSelf || statusTogglingId === u.id}
                          title={u.isActive ? 'Khoá tài khoản' : 'Mở khoá tài khoản'}
                          aria-label={u.isActive ? 'Khoá tài khoản' : 'Mở khoá tài khoản'}
                          onClick={() => onToggleStatus(u)}>
                          {u.isActive ? <Lock size={15} /> : <LockOpen size={15} />}
                        </button>
                        <button className="icon-btn icon-btn--danger" disabled={isSelf} title="Xoá người dùng"
                          aria-label="Xoá người dùng"
                          onClick={() => { setConfirmDeleteUser(u); setDeleteError('') }}>
                          <Trash2 size={15} />
                        </button>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {data && (
        <Pagination page={page} totalPages={data.pagination.totalPages}
          onChange={(p) => update({ page: p })} />
      )}

      {showCreate && <CreateUserModal onClose={() => setShowCreate(false)} onCreated={onCreated} />}

      {editingUser && (
        <EditUserModal user={editingUser} onClose={() => setEditingUser(null)} onSaved={onEdited} />
      )}

      {confirmDeleteUser && (
        <ConfirmDialog
          title="Xoá người dùng"
          message={`Xoá tài khoản "${confirmDeleteUser.fullName}" (${confirmDeleteUser.email})? Hành động này không thể hoàn tác.`}
          confirmLabel="Xoá người dùng"
          loading={deletingId === confirmDeleteUser.id}
          error={deleteError}
          onConfirm={onConfirmDeleteUser}
          onCancel={() => { setConfirmDeleteUser(null); setDeleteError('') }}
        />
      )}
    </div>
  )
}

function CreateUserModal({ onClose, onCreated }) {
  const [form, setForm] = useState({ fullName: '', email: '', password: '', role: 'STUDENT' })
  const [showPassword, setShowPassword] = useState(false)
  const [errors, setErrors] = useState({})
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  const onChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value })
    setErrors({ ...errors, [e.target.name]: undefined })
  }

  const onSubmit = async (e) => {
    e.preventDefault()
    setError('')
    const errs = {}
    if (!form.fullName.trim()) errs.fullName = 'Vui lòng nhập họ tên'
    if (!form.email.trim()) errs.email = 'Vui lòng nhập email'
    if (form.password.length < 8) errs.password = 'Mật khẩu phải từ 8 ký tự trở lên'
    setErrors(errs)
    if (Object.keys(errs).length) return

    setSaving(true)
    try {
      await userApi.create(form)
      onCreated()
    } catch (err) {
      setErrors(getFieldErrors(err))
      setError(getErrorMessage(err))
      setSaving(false)
    }
  }

  return (
    <Modal title="Tạo tài khoản mới" onClose={onClose}>
      <form onSubmit={onSubmit} noValidate>
        {error && <div className="alert alert--error">{error}</div>}

        <div className="form-group">
          <label htmlFor="fullName">Họ và tên *</label>
          <input id="fullName" name="fullName" className={`input ${errors.fullName ? 'input--error' : ''}`}
            value={form.fullName} onChange={onChange} autoFocus />
          {errors.fullName && <span className="field-error">{errors.fullName}</span>}
        </div>

        <div className="form-group">
          <label htmlFor="email">Email *</label>
          <input id="email" name="email" type="email" className={`input ${errors.email ? 'input--error' : ''}`}
            value={form.email} onChange={onChange} />
          {errors.email && <span className="field-error">{errors.email}</span>}
        </div>

        <div className="form-group">
          <label htmlFor="password">Mật khẩu *</label>
          <div className="input-password">
            <input
              id="password"
              name="password"
              type={showPassword ? 'text' : 'password'}
              className={`input ${errors.password ? 'input--error' : ''}`}
              value={form.password}
              onChange={onChange}
              placeholder="Tối thiểu 8 ký tự"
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
        </div>

        <div className="form-group">
          <label htmlFor="role">Vai trò</label>
          <select id="role" name="role" className="input" value={form.role} onChange={onChange}>
            <option value="STUDENT">Học sinh</option>
            <option value="ADMIN">Quản trị</option>
          </select>
        </div>

        <div className="form-actions">
          <button type="button" className="btn btn--ghost" onClick={onClose}>Hủy</button>
          <button type="submit" className="btn btn--primary" disabled={saving}>
            {saving ? 'Đang tạo...' : 'Tạo tài khoản'}
          </button>
        </div>
      </form>
    </Modal>
  )
}

const toEditForm = (u) => ({
  fullName: u.fullName || '',
  phone: u.phone || '',
  role: u.role || 'STUDENT',
  birthDate: u.birthDate || '',
  gender: u.gender || '',
  grade: u.grade ? String(u.grade) : '',
  school: u.school || '',
  province: u.province || '',
  targetExam: u.targetExam || '',
})

function EditUserModal({ user, onClose, onSaved }) {
  const [form, setForm] = useState(() => toEditForm(user))
  const [errors, setErrors] = useState({})
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  const onChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value })
    setErrors({ ...errors, [e.target.name]: undefined })
  }

  const onSubmit = async (e) => {
    e.preventDefault()
    setError('')
    const errs = {}
    if (!form.fullName.trim()) errs.fullName = 'Vui lòng nhập họ tên'
    setErrors(errs)
    if (Object.keys(errs).length) return

    setSaving(true)
    try {
      await userApi.adminUpdate(user.id, {
        ...form,
        fullName: form.fullName.trim(),
        phone: form.phone.trim() || null,
        birthDate: form.birthDate || null,
        gender: form.gender || null,
        grade: form.grade ? Number(form.grade) : null,
        school: form.school.trim() || null,
        province: form.province.trim() || null,
        targetExam: form.targetExam || null,
      })
      onSaved()
    } catch (err) {
      setErrors(getFieldErrors(err))
      setError(getErrorMessage(err))
      setSaving(false)
    }
  }

  const err = (name) => errors[name] && <span className="field-error">{errors[name]}</span>
  const cls = (name) => `input ${errors[name] ? 'input--error' : ''}`

  return (
    <Modal title={`Sửa thông tin: ${user.fullName}`} onClose={onClose}>
      <form onSubmit={onSubmit} noValidate>
        {error && <div className="alert alert--error">{error}</div>}

        <div className="form-row">
          <div className="form-group">
            <label htmlFor="fullName">Họ và tên *</label>
            <input id="fullName" name="fullName" className={cls('fullName')} value={form.fullName}
              onChange={onChange} autoFocus />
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
            <label htmlFor="role">Vai trò</label>
            <select id="role" name="role" className="input" value={form.role} onChange={onChange}>
              <option value="STUDENT">Học sinh</option>
              <option value="ADMIN">Quản trị</option>
            </select>
          </div>
        </div>

        <div className="form-row">
          <div className="form-group">
            <label htmlFor="birthDate">Ngày sinh</label>
            <input id="birthDate" name="birthDate" type="date" className={cls('birthDate')}
              value={form.birthDate} onChange={onChange} />
            {err('birthDate')}
          </div>
          <div className="form-group">
            <label htmlFor="gender">Giới tính</label>
            <select id="gender" name="gender" className="input" value={form.gender} onChange={onChange}>
              {GENDERS.map((g) => <option key={g.value} value={g.value}>{g.label}</option>)}
            </select>
          </div>
        </div>

        <div className="form-row">
          <div className="form-group">
            <label htmlFor="grade">Lớp</label>
            <select id="grade" name="grade" className="input" value={form.grade} onChange={onChange}>
              <option value="">-- Chọn --</option>
              <option value="10">Lớp 10</option>
              <option value="11">Lớp 11</option>
              <option value="12">Lớp 12</option>
            </select>
          </div>
          <div className="form-group">
            <label htmlFor="targetExam">Mục tiêu thi</label>
            <select id="targetExam" name="targetExam" className="input" value={form.targetExam} onChange={onChange}>
              {TARGET_EXAMS.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
            </select>
          </div>
        </div>

        <div className="form-row">
          <div className="form-group">
            <label htmlFor="school">Trường THPT</label>
            <input id="school" name="school" className={cls('school')} value={form.school}
              onChange={onChange} placeholder="VD: THPT Nguyễn Thị Minh Khai" />
            {err('school')}
          </div>
          <div className="form-group">
            <label htmlFor="province">Tỉnh / Thành phố</label>
            <input id="province" name="province" className="input" value={form.province} onChange={onChange} />
          </div>
        </div>

        <div className="form-actions">
          <button type="button" className="btn btn--ghost" onClick={onClose}>Hủy</button>
          <button type="submit" className="btn btn--primary" disabled={saving}>
            {saving ? 'Đang lưu...' : 'Lưu thay đổi'}
          </button>
        </div>
      </form>
    </Modal>
  )
}
