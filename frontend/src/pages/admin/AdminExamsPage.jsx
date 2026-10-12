import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { examApi, EXAM_TYPE_LABELS } from '../../api/examApi'
import { getErrorMessage, getFieldErrors } from '../../api/client'
import Modal from '../../components/Modal'
import Pagination from '../../components/Pagination'

const PAGE_SIZE = 10

export default function AdminExamsPage() {
  const [params, setParams] = useSearchParams()
  const subject = params.get('subject') || ''
  const keyword = params.get('keyword') || ''
  const page = Math.max(0, Number(params.get('page')) || 0)

  const [subjects, setSubjects] = useState([])
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [search, setSearch] = useState(keyword)
  const [reloadTick, setReloadTick] = useState(0)
  const [editingExam, setEditingExam] = useState(null) // null = dong, {} = tao moi, object = sua
  const [deletingId, setDeletingId] = useState(null)

  useEffect(() => {
    examApi.subjects().then(setSubjects).catch(() => {})
  }, [])

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError('')
    examApi.exams({ subject, keyword, page, size: PAGE_SIZE })
      .then((res) => !cancelled && setData(res))
      .catch((err) => !cancelled && setError(getErrorMessage(err)))
      .finally(() => !cancelled && setLoading(false))
    return () => { cancelled = true }
  }, [subject, keyword, page, reloadTick])

  const update = (changes) => {
    const next = new URLSearchParams(params)
    Object.entries(changes).forEach(([k, v]) => (v === '' || v == null ? next.delete(k) : next.set(k, v)))
    if (!('page' in changes)) next.delete('page')
    setParams(next)
  }

  const onSearch = (e) => {
    e.preventDefault()
    update({ keyword: search.trim() })
  }

  const onSaved = () => {
    setEditingExam(null)
    setReloadTick((t) => t + 1)
  }

  const onDelete = async (exam) => {
    if (!window.confirm(`Xoá đề thi "${exam.title}"? Hành động này không thể hoàn tác.`)) return
    setDeletingId(exam.id)
    try {
      await examApi.deleteExam(exam.id)
      setReloadTick((t) => t + 1)
    } catch (err) {
      alert(getErrorMessage(err))
    } finally {
      setDeletingId(null)
    }
  }

  return (
    <div className="admin-page">
      <div className="admin-page__head">
        <h1 className="page-title">Quản lý đề thi</h1>
        <button className="btn btn--primary" onClick={() => setEditingExam({})}>+ Thêm đề thi mới</button>
      </div>

      <form className="search-bar" onSubmit={onSearch}>
        <input className="input" placeholder="Tìm đề thi theo tên..." value={search}
          onChange={(e) => setSearch(e.target.value)} />
        <button type="submit" className="btn btn--primary">Tìm kiếm</button>
      </form>

      <div className="chip-group" style={{ margin: '16px 0' }}>
        <button className={`chip ${!subject ? 'is-active' : ''}`} onClick={() => update({ subject: '' })}>Tất cả môn</button>
        {subjects.map((s) => (
          <button key={s.code} className={`chip ${subject === s.code ? 'is-active' : ''}`}
            onClick={() => update({ subject: s.code })}>
            {s.name}
          </button>
        ))}
      </div>

      {error && <div className="alert alert--error">{error}</div>}

      <div className="card admin-panel">
        <table className="table">
          <thead>
            <tr>
              <th>Tên đề thi</th>
              <th>Môn</th>
              <th>Lớp</th>
              <th>Loại đề</th>
              <th>Thời lượng</th>
              <th>Lượt làm</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {loading && !data ? (
              <tr><td colSpan={7} className="table__empty">Đang tải...</td></tr>
            ) : data?.items.length === 0 ? (
              <tr><td colSpan={7} className="table__empty">Không tìm thấy đề thi nào</td></tr>
            ) : (
              data?.items.map((e) => (
                <tr key={e.id}>
                  <td className="table__title-cell">{e.title}</td>
                  <td>{e.subjectName}</td>
                  <td>{e.grade}</td>
                  <td>{EXAM_TYPE_LABELS[e.examType]}</td>
                  <td>{e.durationMinutes} phút</td>
                  <td>{e.attemptCount.toLocaleString('vi-VN')}</td>
                  <td className="table__actions">
                    <button className="link-btn" onClick={() => setEditingExam(e)}>Sửa</button>
                    <button className="link-btn link-btn--danger" disabled={deletingId === e.id}
                      onClick={() => onDelete(e)}>
                      {deletingId === e.id ? 'Đang xoá...' : 'Xoá'}
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {data && (
        <Pagination page={page} totalPages={data.totalPages} onChange={(p) => update({ page: p })} />
      )}

      {editingExam && (
        <ExamFormModal exam={editingExam} subjects={subjects} onClose={() => setEditingExam(null)} onSaved={onSaved} />
      )}
    </div>
  )
}

const empty = { title: '', subjectCode: '', grade: '12', examType: 'THPT', durationMinutes: '90', description: '' }

function ExamFormModal({ exam, subjects, onClose, onSaved }) {
  const isEdit = !!exam.id
  const [form, setForm] = useState(() => isEdit ? {
    title: exam.title,
    subjectCode: exam.subjectCode,
    grade: String(exam.grade),
    examType: exam.examType,
    durationMinutes: String(exam.durationMinutes),
    description: exam.description || '',
  } : { ...empty, subjectCode: subjects[0]?.code || '' })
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
    if (!form.title.trim()) errs.title = 'Vui lòng nhập tên đề thi'
    if (!form.subjectCode) errs.subjectCode = 'Vui lòng chọn môn học'
    setErrors(errs)
    if (Object.keys(errs).length) return

    setSaving(true)
    try {
      if (isEdit) await examApi.updateExam(exam.id, form)
      else await examApi.createExam(form)
      onSaved()
    } catch (err) {
      setErrors(getFieldErrors(err))
      setError(getErrorMessage(err))
      setSaving(false)
    }
  }

  return (
    <Modal title={isEdit ? 'Sửa đề thi' : 'Thêm đề thi mới'} onClose={onClose}>
      <form onSubmit={onSubmit} noValidate>
        {error && <div className="alert alert--error">{error}</div>}

        <div className="form-group">
          <label htmlFor="title">Tên đề thi *</label>
          <input id="title" name="title" className={`input ${errors.title ? 'input--error' : ''}`}
            value={form.title} onChange={onChange} autoFocus />
          {errors.title && <span className="field-error">{errors.title}</span>}
        </div>

        <div className="form-row">
          <div className="form-group">
            <label htmlFor="subjectCode">Môn học *</label>
            <select id="subjectCode" name="subjectCode" className="input" value={form.subjectCode} onChange={onChange}>
              {subjects.map((s) => <option key={s.code} value={s.code}>{s.name}</option>)}
            </select>
            {errors.subjectCode && <span className="field-error">{errors.subjectCode}</span>}
          </div>
          <div className="form-group">
            <label htmlFor="grade">Lớp</label>
            <select id="grade" name="grade" className="input" value={form.grade} onChange={onChange}>
              <option value="10">Lớp 10</option>
              <option value="11">Lớp 11</option>
              <option value="12">Lớp 12</option>
            </select>
          </div>
        </div>

        <div className="form-row">
          <div className="form-group">
            <label htmlFor="examType">Loại đề</label>
            <select id="examType" name="examType" className="input" value={form.examType} onChange={onChange}>
              {Object.entries(EXAM_TYPE_LABELS).map(([value, label]) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label htmlFor="durationMinutes">Thời lượng (phút)</label>
            <input id="durationMinutes" name="durationMinutes" type="number" min="1" className="input"
              value={form.durationMinutes} onChange={onChange} />
          </div>
        </div>

        <div className="form-group">
          <label htmlFor="description">Mô tả</label>
          <textarea id="description" name="description" className="input" rows={3}
            value={form.description} onChange={onChange} />
        </div>

        <div className="form-actions">
          <button type="button" className="btn btn--ghost" onClick={onClose}>Hủy</button>
          <button type="submit" className="btn btn--primary" disabled={saving}>
            {saving ? 'Đang lưu...' : isEdit ? 'Lưu thay đổi' : 'Tạo đề thi'}
          </button>
        </div>
      </form>
    </Modal>
  )
}
