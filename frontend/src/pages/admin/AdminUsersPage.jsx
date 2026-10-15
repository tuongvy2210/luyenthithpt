import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { userApi } from '../../api/authApi'
import { getErrorMessage, getFieldErrors } from '../../api/client'
import { useAuth } from '../../context/AuthContext'
import Modal from '../../components/Modal'
import ConfirmDialog from '../../components/ConfirmDialog'
import Pagination from '../../components/Pagination'
import Avatar from '../../components/Avatar'

const PAGE_SIZE = 10
const ROLES = [
  { value: '', label: 'Tất cả' },
  { value: 'STUDENT', label: 'Học sinh' },
  { value: 'ADMIN', label: 'Quản trị' },
]
const ROLE_LABELS = { STUDENT: 'Học sinh', ADMIN: 'Quản trị' }

export default function AdminUsersPage() {
  const { user: currentUser } = useAuth()
  const [params, setParams] = useSearchParams()
  const role = params.get('role') || ''
  const page = Math.max(0, Number(params.get('page')) || 0) // 0-based o URL, API dung 1-based

  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [showCreate, setShowCreate] = useState(false)
  const [reloadTick, setReloadTick] = useState(0)
  const [statusTogglingId, setStatusTogglingId] = useState(null)
  const [statusError, setStatusError] = useState('')
  const [confirmDeleteUser, setConfirmDeleteUser] = useState(null) // null = dong, object = user dang cho xac nhan xoa
  const [deletingId, setDeletingId] = useState(null)
  const [deleteError, setDeleteError] = useState('')

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError('')
    userApi.list({ page: page + 1, limit: PAGE_SIZE, role: role || undefined })
      .then((res) => !cancelled && setData(res))
      .catch((err) => !cancelled && setError(getErrorMessage(err)))
      .finally(() => !cancelled && setLoading(false))
    return () => { cancelled = true }
  }, [role, page, reloadTick])

  const update = (changes) => {
    const next = new URLSearchParams(params)
    Object.entries(changes).forEach(([k, v]) => (v === '' || v == null ? next.delete(k) : next.set(k, v)))
    if (!('page' in changes)) next.delete('page')
    setParams(next)
  }

  const onCreated = () => {
    setShowCreate(false)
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

      <div className="chip-group" style={{ marginBottom: 16 }}>
        {ROLES.map((r) => (
          <button key={r.value} className={`chip ${role === r.value ? 'is-active' : ''}`}
            onClick={() => update({ role: r.value })}>
            {r.label}
          </button>
        ))}
      </div>

      {error && <div className="alert alert--error">{error}</div>}
      {statusError && <div className="alert alert--error">{statusError}</div>}

      <div className="card admin-panel">
        <table className="table">
          <thead>
            <tr>
              <th>Họ tên</th>
              <th>Email</th>
              <th>SĐT</th>
              <th>Lớp</th>
              <th>Vai trò</th>
              <th>Trạng thái</th>
              <th>Ngày tham gia</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {loading && !data ? (
              <tr><td colSpan={8} className="table__empty">Đang tải...</td></tr>
            ) : data?.items.length === 0 ? (
              <tr><td colSpan={8} className="table__empty">Không có người dùng nào</td></tr>
            ) : (
              data?.items.map((u) => {
                const isSelf = u.id === currentUser?.id
                return (
                  <tr key={u.id}>
                    <td>
                      <div className="table-user-cell">
                        <Avatar user={u} size={32} />
                        <span>{u.fullName}</span>
                      </div>
                    </td>
                    <td>{u.email}</td>
                    <td>{u.phone || '—'}</td>
                    <td>{u.grade || '—'}</td>
                    <td><span className={`tag ${u.role === 'ADMIN' ? 'tag--primary' : ''}`}>{ROLE_LABELS[u.role] || u.role}</span></td>
                    <td><span className={`tag ${u.isActive ? 'tag--success' : 'tag--danger'}`}>{u.isActive ? 'Hoạt động' : 'Đã khoá'}</span></td>
                    <td>{new Date(u.createdAt).toLocaleDateString('vi-VN')}</td>
                    <td className="table__actions">
                      <button className="table-action-btn" disabled={isSelf || statusTogglingId === u.id}
                        onClick={() => onToggleStatus(u)}>
                        {statusTogglingId === u.id ? 'Đang lưu...' : u.isActive ? 'Khoá' : 'Mở khoá'}
                      </button>
                      <button className="table-action-btn table-action-btn--danger" disabled={isSelf}
                        onClick={() => { setConfirmDeleteUser(u); setDeleteError('') }}>
                        Xoá
                      </button>
                    </td>
                  </tr>
                )
              })
            )}
          </tbody>
        </table>
      </div>

      {data && (
        <Pagination page={page} totalPages={data.pagination.totalPages}
          onChange={(p) => update({ page: p })} />
      )}

      {showCreate && <CreateUserModal onClose={() => setShowCreate(false)} onCreated={onCreated} />}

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
          <input id="password" name="password" type="password" className={`input ${errors.password ? 'input--error' : ''}`}
            value={form.password} onChange={onChange} placeholder="Tối thiểu 8 ký tự" />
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
