import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { examAdminApi } from '../../api/examApi'
import { topicApi } from '../../api/topicApi'
import { getErrorMessage, getFieldErrors } from '../../api/client'
import SortTh from '../../components/SortTh'
import TableToolbar from '../../components/TableToolbar'
import { useSort } from '../../utils/useSort'
import { useDebounce } from '../../utils/useDebounce'
import Modal from '../../components/Modal'
import ConfirmDialog from '../../components/ConfirmDialog'
import Pagination from '../../components/Pagination'
import { Pencil, Trash2 } from 'lucide-react'

const PAGE_SIZE = 10

export default function AdminTopicsPage() {
  const [params, setParams] = useSearchParams()
  const selectedSubject = params.get('subject') || ''
  const keyword = params.get('keyword') || ''
  const page = Math.max(0, Number(params.get('page')) || 0)

  const [subjects, setSubjects] = useState([])
  const [data, setData] = useState(null) // { items: [], pagination: { page, limit, total, totalPages } }
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [search, setSearch] = useState(keyword)
  const debouncedSearch = useDebounce(search)
  const [reloadTick, setReloadTick] = useState(0)
  const [editingTopic, setEditingTopic] = useState(null) // null = dong, {} = tao moi, object = sua
  const [deletingId, setDeletingId] = useState(null)
  const [confirmDeleteTopic, setConfirmDeleteTopic] = useState(null)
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
    if (kw !== keyword) update({ keyword: kw, page: 0 })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearch])

  const { sorted: topicRows, sort, toggle } = useSort(data?.items, {
    name: (t) => t.name,
    subjectCode: (t) => subjects.find((s) => s.code === t.subjectCode)?.name || t.subjectCode,
  })

  useEffect(() => {
    examAdminApi.subjects()
      .then((res) => setSubjects(res))
      .catch(() => {})
  }, [])

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError('')
    topicApi.list({
      page: page + 1,
      limit: PAGE_SIZE,
      subject: selectedSubject || undefined,
      keyword: keyword || undefined,
      sortBy: sort.key || undefined,
      sortOrder: sort.key ? sort.dir : undefined,
    })
      .then((res) => {
        if (cancelled) return
        if (res && res.pagination) {
          setData(res)
        } else if (Array.isArray(res)) {
          setData({
            items: res,
            pagination: { page: 1, limit: res.length, total: res.length, totalPages: 1 }
          })
        }
      })
      .catch((err) => !cancelled && setError(getErrorMessage(err)))
      .finally(() => !cancelled && setLoading(false))
    return () => { cancelled = true }
  }, [page, selectedSubject, keyword, sort.key, sort.dir, reloadTick])

  const onSaved = () => {
    setEditingTopic(null)
    setReloadTick((t) => t + 1)
  }

  const onConfirmDelete = async () => {
    setDeletingId(confirmDeleteTopic.id)
    setDeleteError('')
    try {
      await topicApi.delete(confirmDeleteTopic.id)
      setConfirmDeleteTopic(null)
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
          <h1 className="page-title">Quản lý chủ đề</h1>
          <p className="page-subtitle">Chia nhỏ từng môn học thành các chủ đề kiến thức, làm nền tảng để phân tích năng lực học sinh theo từng chủ đề (Topic Mastery).</p>
        </div>
        <button className="btn btn--primary" onClick={() => setEditingTopic({ subjectCode: selectedSubject || subjects[0]?.code || '' })}>
          + Thêm chủ đề
        </button>
      </div>

      {error && <div className="alert alert--error">{error}</div>}

      <div className="card admin-panel">
        <TableToolbar
          searchValue={search}
          onSearchChange={setSearch}
          searchPlaceholder="Tìm theo tên chủ đề..."
          filters={[
            {
              key: 'subject',
              label: 'Môn học',
              value: selectedSubject,
              options: [{ value: '', label: 'Tất cả môn' }, ...subjects.map((s) => ({ value: s.code, label: s.name }))],
              onChange: (v) => update({ subject: v, page: 0 }),
            },
          ]}
          onReset={() => { setSearch(''); setParams(new URLSearchParams(), { replace: true }) }}
          meta={data ? `${data.pagination.total} chủ đề` : null}
        />
        <div className="table-responsive">
          <table className="table">
            <thead>
              <tr>
                <SortTh label="Chủ đề" sortKey="name" sort={sort} onSort={toggle} />
                <SortTh label="Môn" sortKey="subjectCode" sort={sort} onSort={toggle} />
                <th className="table__actions">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {loading && !data ? (
                <tr><td colSpan={3} className="table__empty">Đang tải...</td></tr>
              ) : topicRows.length === 0 ? (
                <tr><td colSpan={3} className="table__empty">
                  {!keyword && !selectedSubject ? 'Chưa có chủ đề nào' : 'Không tìm thấy chủ đề phù hợp'}
                </td></tr>
              ) : (
                topicRows.map((t) => (
                  <tr key={t.id}>
                    <td className="table__title-cell">{t.name}</td>
                    <td><span className="tag tag--primary">{subjects.find((s) => s.code === t.subjectCode)?.name || t.subjectCode}</span></td>
                    <td className="table__actions">
                      <button
                        className="icon-btn"
                        title="Sửa chủ đề"
                        aria-label="Sửa chủ đề"
                        onClick={() => setEditingTopic(t)}
                      >
                        <Pencil size={15} />
                      </button>
                      <button
                        className="icon-btn icon-btn--danger"
                        title="Xoá chủ đề"
                        aria-label="Xoá chủ đề"
                        onClick={() => { setConfirmDeleteTopic(t); setDeleteError('') }}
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

      {data && (
        <Pagination
          page={page}
          totalPages={data.pagination.totalPages}
          onChange={(p) => update({ page: p })}
        />
      )}

      {editingTopic && (
        <TopicFormModal topic={editingTopic} subjects={subjects} onClose={() => setEditingTopic(null)} onSaved={onSaved} />
      )}

      {confirmDeleteTopic && (
        <ConfirmDialog
          title="Xoá chủ đề"
          message={`Xoá chủ đề "${confirmDeleteTopic.name}"?`}
          confirmLabel="Xoá chủ đề"
          loading={deletingId === confirmDeleteTopic.id}
          error={deleteError}
          onConfirm={onConfirmDelete}
          onCancel={() => { setConfirmDeleteTopic(null); setDeleteError('') }}
        />
      )}
    </div>
  )
}

function TopicFormModal({ topic, subjects, onClose, onSaved }) {
  const isEdit = !!topic.id
  const [form, setForm] = useState(() => ({
    subjectCode: topic.subjectCode || subjects[0]?.code || '',
    name: topic.name || '',
  }))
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
    if (!form.subjectCode) errs.subjectCode = 'Vui lòng chọn môn học'
    if (!form.name.trim()) errs.name = 'Vui lòng nhập tên chủ đề'
    setErrors(errs)
    if (Object.keys(errs).length) return

    setSaving(true)
    try {
      if (isEdit) await topicApi.update(topic.id, { name: form.name })
      else await topicApi.create(form)
      onSaved()
    } catch (err) {
      setErrors(getFieldErrors(err))
      setError(getErrorMessage(err))
      setSaving(false)
    }
  }

  return (
    <Modal title={isEdit ? 'Sửa chủ đề' : 'Thêm chủ đề mới'} onClose={onClose}>
      <form onSubmit={onSubmit} noValidate>
        {error && <div className="alert alert--error">{error}</div>}

        <div className="form-group">
          <label htmlFor="subjectCode">Môn học *</label>
          <select id="subjectCode" name="subjectCode" className="input" value={form.subjectCode}
            onChange={onChange} disabled={isEdit}>
            {subjects.map((s) => <option key={s.code} value={s.code}>{s.name}</option>)}
          </select>
          {errors.subjectCode && <span className="field-error">{errors.subjectCode}</span>}
        </div>

        <div className="form-group">
          <label htmlFor="name">Tên chủ đề *</label>
          <input id="name" name="name" className={`input ${errors.name ? 'input--error' : ''}`}
            value={form.name} onChange={onChange} placeholder="VD: Mũ - Logarit" autoFocus />
          {errors.name && <span className="field-error">{errors.name}</span>}
        </div>

        <div className="form-actions">
          <button type="button" className="btn btn--ghost" onClick={onClose}>Hủy</button>
          <button type="submit" className="btn btn--primary" disabled={saving}>
            {saving ? 'Đang lưu...' : isEdit ? 'Lưu thay đổi' : 'Tạo chủ đề'}
          </button>
        </div>
      </form>
    </Modal>
  )
}
