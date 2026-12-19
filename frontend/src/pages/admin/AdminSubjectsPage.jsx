import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { examAdminApi } from '../../api/examApi'
import { getErrorMessage, getFieldErrors } from '../../api/client'
import SortTh from '../../components/SortTh'
import TableToolbar from '../../components/TableToolbar'
import { useSort } from '../../utils/useSort'
import { useDebounce } from '../../utils/useDebounce'
import Modal from '../../components/Modal'
import ConfirmDialog from '../../components/ConfirmDialog'
import { Pencil, Trash2 } from 'lucide-react'

const HOT_OPTIONS = [
  { value: '', label: 'Tất cả trạng thái' },
  { value: 'hot', label: 'Nổi bật (Hot)' },
  { value: 'normal', label: 'Môn thường' },
]

export default function AdminSubjectsPage() {
  const [params, setParams] = useSearchParams()
  const hotFilter = params.get('hot') || ''
  const keyword = params.get('keyword') || ''

  const [subjects, setSubjects] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [search, setSearch] = useState(keyword)
  const debouncedSearch = useDebounce(search)
  const [reloadTick, setReloadTick] = useState(0)
  const [editingSubject, setEditingSubject] = useState(null) // null = dong, {} = tao moi, object = sua
  const [deletingCode, setDeletingCode] = useState(null)
  const [confirmDeleteSubject, setConfirmDeleteSubject] = useState(null) // null = dong, object = mon dang cho xac nhan xoa
  const [deleteError, setDeleteError] = useState('')

  const update = (changes) => {
    setParams((prev) => {
      const next = new URLSearchParams(prev)
      Object.entries(changes).forEach(([k, v]) => (v === '' || v == null ? next.delete(k) : next.set(k, v)))
      return next
    }, { replace: true })
  }

  useEffect(() => {
    setSearch(keyword)
  }, [keyword])

  useEffect(() => {
    const kw = debouncedSearch.trim()
    if (kw !== keyword) update({ keyword: kw })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearch])

  const filteredSubjects = useMemo(() => {
    const q = keyword.trim().toLowerCase()
    return subjects.filter((s) => {
      if (hotFilter === 'hot' && !s.hot) return false
      if (hotFilter === 'normal' && s.hot) return false
      if (!q) return true
      return (
        (s.code || '').toLowerCase().includes(q) ||
        (s.name || '').toLowerCase().includes(q)
      )
    })
  }, [subjects, keyword, hotFilter])

  const { sorted: subjectRows, sort, toggle } = useSort(filteredSubjects, {
    code: (s) => s.code,
    name: (s) => s.name,
    hot: (s) => (s.hot ? 1 : 0),
    examCount: (s) => s.examCount,
  })

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError('')
    examAdminApi.subjects({
      sortBy: sort.key || undefined,
      sortOrder: sort.key ? sort.dir : undefined,
    })
      .then((res) => !cancelled && setSubjects(res))
      .catch((err) => !cancelled && setError(getErrorMessage(err)))
      .finally(() => !cancelled && setLoading(false))
    return () => { cancelled = true }
  }, [sort.key, sort.dir, reloadTick])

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

  return (
    <div className="admin-page">
      <div className="admin-page__head">
        <div>
          <h1 className="page-title">Quản lý môn học</h1>
        </div>
        <button className="btn btn--primary" onClick={() => setEditingSubject({})}>+ Thêm môn học</button>
      </div>

      {error && <div className="alert alert--error">{error}</div>}

      <div className="card admin-panel">
        <TableToolbar
          searchValue={search}
          onSearchChange={setSearch}
          searchPlaceholder="Tìm theo mã môn hoặc tên môn học..."
          filters={[
            {
              key: 'hot',
              label: 'Nổi bật',
              value: hotFilter,
              options: HOT_OPTIONS,
              onChange: (v) => update({ hot: v }),
            },
          ]}
          onReset={() => { setSearch(''); setParams(new URLSearchParams(), { replace: true }) }}
          meta={`${subjectRows.length} / ${subjects.length} môn học`}
        />
        <div className="table-responsive">
          <table className="table table--cards">
            <thead>
              <tr>
                <SortTh label="Mã môn" sortKey="code" sort={sort} onSort={toggle} />
                <SortTh label="Tên môn học" sortKey="name" sort={sort} onSort={toggle} />
                <SortTh label="Nổi bật" sortKey="hot" sort={sort} onSort={toggle} />
                <SortTh label="Số đề thi" sortKey="examCount" sort={sort} onSort={toggle} />
                <th className="table__actions">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {loading && subjects.length === 0 ? (
                <tr><td colSpan={5} className="table__empty">Đang tải...</td></tr>
              ) : subjectRows.length === 0 ? (
                <tr><td colSpan={5} className="table__empty">
                  {subjects.length === 0 ? 'Chưa có môn học nào' : 'Không tìm thấy môn học phù hợp'}
                </td></tr>
              ) : (
                subjectRows.map((s) => (
                  <tr key={s.code}>
                    <td data-label="Mã môn"><span className="tag">{s.code}</span></td>
                    <td className="table__title-cell">{s.name}</td>
                    <td data-label="Nổi bật">{s.hot ? <span className="tag tag--primary">Hot</span> : '—'}</td>
                    <td data-label="Số đề thi">{s.examCount}</td>
                    <td className="table__actions">
                      <button
                        className="icon-btn"
                        title="Sửa môn học"
                        aria-label="Sửa môn học"
                        onClick={() => setEditingSubject(s)}
                      >
                        <Pencil size={15} />
                      </button>
                      <button
                        className="icon-btn icon-btn--danger"
                        title="Xoá môn học"
                        aria-label="Xoá môn học"
                        onClick={() => { setConfirmDeleteSubject(s); setDeleteError('') }}
                      >
                        <Trash2 size={15} />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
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
          <label htmlFor="code">Mã môn {!isEdit && <span className="required-mark">*</span>}</label>
          <input id="code" name="code" className={`input ${errors.code ? 'input--error' : ''}`}
            value={form.code} onChange={onChange} placeholder="VD: GDCD" disabled={isEdit} autoFocus={!isEdit} />
          {errors.code && <span className="field-error">{errors.code}</span>}
          {!isEdit && <span className="import-filename">Chữ in hoa/số, 2-10 ký tự, không trùng môn đã có</span>}
        </div>

        <div className="form-group">
          <label htmlFor="name">Tên môn học <span className="required-mark">*</span></label>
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
