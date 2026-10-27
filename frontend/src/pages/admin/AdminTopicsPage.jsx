import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { examAdminApi } from '../../api/examApi'
import { topicApi } from '../../api/topicApi'
import { getErrorMessage, getFieldErrors } from '../../api/client'
import SortTh from '../../components/SortTh'
import { useSort } from '../../utils/useSort'
import Modal from '../../components/Modal'
import ConfirmDialog from '../../components/ConfirmDialog'

export default function AdminTopicsPage() {
  const [params, setParams] = useSearchParams()
  const selectedSubject = params.get('subject') || ''

  const [subjects, setSubjects] = useState([])
  const [topics, setTopics] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [reloadTick, setReloadTick] = useState(0)
  const [editingTopic, setEditingTopic] = useState(null) // null = dong, {} = tao moi, object = sua
  const [deletingId, setDeletingId] = useState(null)
  const [confirmDeleteTopic, setConfirmDeleteTopic] = useState(null)
  const [deleteError, setDeleteError] = useState('')

  useEffect(() => {
    examAdminApi.subjects()
      .then((res) => {
        setSubjects(res)
        // Mac dinh chon mon dau tien neu URL chua co ?subject
        if (!selectedSubject && res.length > 0) {
          const next = new URLSearchParams(params)
          next.set('subject', res[0].code)
          setParams(next, { replace: true })
        }
      })
      .catch(() => {})
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (!selectedSubject) return
    let cancelled = false
    setLoading(true)
    setError('')
    topicApi.list(selectedSubject)
      .then((res) => !cancelled && setTopics(res))
      .catch((err) => !cancelled && setError(getErrorMessage(err)))
      .finally(() => !cancelled && setLoading(false))
    return () => { cancelled = true }
  }, [selectedSubject, reloadTick])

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

  const { sorted: topicRows, sort, toggle } = useSort(topics, {
    name: (t) => t.name, subject: (t) => subjects.find((s) => s.code === t.subjectCode)?.name || t.subjectCode,
  })

  return (
    <div className="admin-page">
      <div className="admin-page__head">
        <div>
          <h1 className="page-title">Quản lý chủ đề</h1>
          <p className="page-subtitle">Chia nhỏ từng môn học thành các chủ đề kiến thức, làm nền tảng để phân tích năng lực học sinh theo từng chủ đề (Topic Mastery).</p>
        </div>
        <button className="btn btn--primary" onClick={() => setEditingTopic({ subjectCode: selectedSubject })}>
          + Thêm chủ đề
        </button>
      </div>

      <div className="chip-group" style={{ margin: '16px 0' }}>
        {subjects.map((s) => (
          <button key={s.code} className={`chip ${selectedSubject === s.code ? 'is-active' : ''}`}
            onClick={() => setParams({ subject: s.code })}>
            {s.name}
          </button>
        ))}
      </div>

      {error && <div className="alert alert--error">{error}</div>}

      <div className="card admin-panel">
        <table className="table">
          <thead>
            <tr>
              <SortTh label="Chủ đề" sortKey="name" sort={sort} onSort={toggle} />
              <SortTh label="Môn" sortKey="subject" sort={sort} onSort={toggle} />
              <th></th>
            </tr>
          </thead>
          <tbody>
            {loading && topics.length === 0 ? (
              <tr><td colSpan={3} className="table__empty">Đang tải...</td></tr>
            ) : topics.length === 0 ? (
              <tr><td colSpan={3} className="table__empty">Môn này chưa có chủ đề nào</td></tr>
            ) : (
              topicRows.map((t) => (
                <tr key={t.id}>
                  <td className="table__title-cell">{t.name}</td>
                  <td><span className="tag tag--primary">{subjects.find((s) => s.code === t.subjectCode)?.name || t.subjectCode}</span></td>
                  <td className="table__actions">
                    <button className="table-action-btn" onClick={() => setEditingTopic(t)}>Sửa</button>
                    <button className="table-action-btn table-action-btn--danger"
                      onClick={() => { setConfirmDeleteTopic(t); setDeleteError('') }}>
                      Xoá
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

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
