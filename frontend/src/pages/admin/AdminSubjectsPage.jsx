import { useEffect, useState } from 'react'
import { examAdminApi } from '../../api/examApi'
import { getErrorMessage, getFieldErrors } from '../../api/client'
import SortTh from '../../components/SortTh'
import { useSort } from '../../utils/useSort'
import Modal from '../../components/Modal'
import ConfirmDialog from '../../components/ConfirmDialog'

export default function AdminSubjectsPage() {
  const [subjects, setSubjects] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [reloadTick, setReloadTick] = useState(0)
  const [editingSubject, setEditingSubject] = useState(null) // null = dong, {} = tao moi, object = sua
  const [deletingCode, setDeletingCode] = useState(null)
  const [confirmDeleteSubject, setConfirmDeleteSubject] = useState(null) // null = dong, object = mon dang cho xac nhan xoa
  const [deleteError, setDeleteError] = useState('')

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError('')
    examAdminApi.subjects()
      .then((res) => !cancelled && setSubjects(res))
      .catch((err) => !cancelled && setError(getErrorMessage(err)))
      .finally(() => !cancelled && setLoading(false))
    return () => { cancelled = true }
  }, [reloadTick])

  const onSaved = () => {
    setEditingSubject(null)
    setReloadTick((t) => t + 1)
  }

  const onConfirmDelete = async () => {
    setDeletingCode(confirmDeleteSubject.code)
    setDeleteError('')
    try {
      await examAdminApi.deleteSubject(confirmDeleteSubject.code)
      setConfirmDeleteSubject(null)
      setReloadTick((t) => t + 1)
    } catch (err) {
      setDeleteError(getErrorMessage(err))
    } finally {
      setDeletingCode(null)
    }
  }

  const { sorted: subjectRows, sort, toggle } = useSort(subjects, {
    code: (s) => s.code, name: (s) => s.name, hot: (s) => (s.hot ? 1 : 0), count: (s) => s.examCount,
  })

  return (
    <div className="admin-page">
      <div className="admin-page__head">
        <div>
          <h1 className="page-title">Quản lý môn học</h1>
          <p className="page-subtitle">Danh sách môn học dùng để phân loại đề thi trong kho đề.</p>
        </div>
        <button className="btn btn--primary" onClick={() => setEditingSubject({})}>+ Thêm môn học</button>
      </div>

      {error && <div className="alert alert--error">{error}</div>}

      <div className="card admin-panel">
        <table className="table">
          <thead>
            <tr>
              <SortTh label="Mã môn" sortKey="code" sort={sort} onSort={toggle} />
              <SortTh label="Tên môn học" sortKey="name" sort={sort} onSort={toggle} />
              <SortTh label="Nổi bật" sortKey="hot" sort={sort} onSort={toggle} />
              <SortTh label="Số đề thi" sortKey="count" sort={sort} onSort={toggle} />
              <th></th>
            </tr>
          </thead>
          <tbody>
            {loading && subjects.length === 0 ? (
              <tr><td colSpan={5} className="table__empty">Đang tải...</td></tr>
            ) : subjects.length === 0 ? (
              <tr><td colSpan={5} className="table__empty">Chưa có môn học nào</td></tr>
            ) : (
              subjectRows.map((s) => (
                <tr key={s.code}>
                  <td><span className="tag">{s.code}</span></td>
                  <td className="table__title-cell">{s.name}</td>
                  <td>{s.hot ? <span className="tag tag--primary">Hot</span> : '—'}</td>
                  <td>{s.examCount}</td>
                  <td className="table__actions">
                    <button className="table-action-btn" onClick={() => setEditingSubject(s)}>Sửa</button>
                    <button className="table-action-btn table-action-btn--danger"
                      onClick={() => { setConfirmDeleteSubject(s); setDeleteError('') }}>
                      Xoá
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {editingSubject && (
        <SubjectFormModal subject={editingSubject} onClose={() => setEditingSubject(null)} onSaved={onSaved} />
      )}

      {confirmDeleteSubject && (
        <ConfirmDialog
          title="Xoá môn học"
          message={`Xoá môn học "${confirmDeleteSubject.name}"?`}
          confirmLabel="Xoá môn học"
          loading={deletingCode === confirmDeleteSubject.code}
          error={deleteError}
          onConfirm={onConfirmDelete}
          onCancel={() => { setConfirmDeleteSubject(null); setDeleteError('') }}
        />
      )}
    </div>
  )
}

function SubjectFormModal({ subject, onClose, onSaved }) {
  const isEdit = !!subject.code
  const [form, setForm] = useState(() => isEdit
    ? { code: subject.code, name: subject.name, hot: !!subject.hot }
    : { code: '', name: '', hot: false })
  const [errors, setErrors] = useState({})
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  const onChange = (e) => {
    const { name, value, type, checked } = e.target
    setForm({ ...form, [name]: type === 'checkbox' ? checked : value })
    setErrors({ ...errors, [name]: undefined })
  }

  const onSubmit = async (e) => {
    e.preventDefault()
    setError('')
    const errs = {}
    if (!isEdit && !form.code.trim()) errs.code = 'Vui lòng nhập mã môn'
    if (!form.name.trim()) errs.name = 'Vui lòng nhập tên môn học'
    setErrors(errs)
    if (Object.keys(errs).length) return

    setSaving(true)
    try {
      if (isEdit) await examAdminApi.updateSubject(subject.code, { name: form.name, hot: form.hot })
      else await examAdminApi.createSubject(form)
      onSaved()
    } catch (err) {
      setErrors(getFieldErrors(err))
      setError(getErrorMessage(err))
      setSaving(false)
    }
  }

  return (
    <Modal title={isEdit ? 'Sửa môn học' : 'Thêm môn học mới'} onClose={onClose}>
      <form onSubmit={onSubmit} noValidate>
        {error && <div className="alert alert--error">{error}</div>}

        <div className="form-group">
          <label htmlFor="code">Mã môn {!isEdit && '*'}</label>
          <input id="code" name="code" className={`input ${errors.code ? 'input--error' : ''}`}
            value={form.code} onChange={onChange} placeholder="VD: GDCD" disabled={isEdit} autoFocus={!isEdit} />
          {errors.code && <span className="field-error">{errors.code}</span>}
          {!isEdit && <span className="import-filename">Chữ in hoa/số, 2-10 ký tự, không trùng môn đã có</span>}
        </div>

        <div className="form-group">
          <label htmlFor="name">Tên môn học *</label>
          <input id="name" name="name" className={`input ${errors.name ? 'input--error' : ''}`}
            value={form.name} onChange={onChange} placeholder="VD: Giáo dục kinh tế & pháp luật" autoFocus={isEdit} />
          {errors.name && <span className="field-error">{errors.name}</span>}
        </div>

        <div className="form-group">
          <label className="checkbox">
            <input type="checkbox" name="hot" checked={form.hot} onChange={onChange} />
            <span>Đánh dấu môn nổi bật (hiển thị nhãn "Hot" ở trang chủ)</span>
          </label>
        </div>

        <div className="form-actions">
          <button type="button" className="btn btn--ghost" onClick={onClose}>Hủy</button>
          <button type="submit" className="btn btn--primary" disabled={saving}>
            {saving ? 'Đang lưu...' : isEdit ? 'Lưu thay đổi' : 'Tạo môn học'}
          </button>
        </div>
      </form>
    </Modal>
  )
}
