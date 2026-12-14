import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { examAdminApi, EXAM_TYPE_LABELS } from '../../api/examApi'
import { topicApi } from '../../api/topicApi'
import { getErrorMessage, getFieldErrors } from '../../api/client'
import { downloadTemplate, parseExamWorkbook, readWorkbookFile } from '../../utils/examExcel'
import MathSyntaxHint from '../../components/admin/MathSyntaxHint'
import SortTh from '../../components/SortTh'
import TableToolbar from '../../components/TableToolbar'
import { useSort } from '../../utils/useSort'
import { defaultDurationMinutes } from '../../utils/examStandard'
import { useDebounce } from '../../utils/useDebounce'
import Modal from '../../components/Modal'
import ConfirmDialog from '../../components/ConfirmDialog'
import Pagination from '../../components/Pagination'
import { Eye, EyeOff, FileSpreadsheet, Image as ImageIcon, Pencil, Plus, Trash2 } from 'lucide-react'

const PAGE_SIZE = 10
const TYPE_OPTIONS = [
  { value: '', label: 'Tất cả loại đề' },
  ...Object.entries(EXAM_TYPE_LABELS).map(([value, label]) => ({ value, label })),
]
const STATUS_OPTIONS = [
  { value: '', label: 'Tất cả trạng thái' },
  { value: 'published', label: 'Công khai' },
  { value: 'hidden', label: 'Đang ẩn' },
]

export default function AdminExamsPage() {
  const [params, setParams] = useSearchParams()
  const subject = params.get('subject') || ''
  const examType = params.get('examType') || ''
  const keyword = params.get('keyword') || ''
  const status = params.get('status') || ''
  const page = Math.max(0, Number(params.get('page')) || 0)

  const [subjects, setSubjects] = useState([])
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [search, setSearch] = useState(keyword)
  const debouncedSearch = useDebounce(search)
  const [reloadTick, setReloadTick] = useState(0)
  const [creatingExam, setCreatingExam] = useState(false)
  const [deletingId, setDeletingId] = useState(null)
  const [confirmDeleteExam, setConfirmDeleteExam] = useState(null) // null = dong, object = de dang cho xac nhan xoa
  const [deleteError, setDeleteError] = useState('')
  const [visibilityTogglingId, setVisibilityTogglingId] = useState(null)
  const [visibilityError, setVisibilityError] = useState('')

  const { sorted: examRows, sort, toggle } = useSort(data?.items, {
    title: (e) => e.title,
    subjectName: (e) => e.subjectName,
    examType: (e) => EXAM_TYPE_LABELS[e.examType],
    durationMinutes: (e) => e.durationMinutes,
    attemptCount: (e) => e.attemptCount,
    isPublished: (e) => (e.isPublished ? 1 : 0),
  })

  useEffect(() => {
    examAdminApi.subjects().then(setSubjects).catch(() => { })
  }, [])

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError('')
    examAdminApi.exams({
      subject: subject || undefined,
      examType: examType || undefined,
      keyword: keyword || undefined,
      status: status || undefined,
      sortBy: sort.key || undefined,
      sortOrder: sort.key ? sort.dir : undefined,
      page,
      size: PAGE_SIZE,
    })
      .then((res) => !cancelled && setData(res))
      .catch((err) => !cancelled && setError(getErrorMessage(err)))
      .finally(() => !cancelled && setLoading(false))
    return () => { cancelled = true }
  }, [subject, examType, keyword, status, page, sort.key, sort.dir, reloadTick])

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

  useEffect(() => {
    const kw = debouncedSearch.trim()
    if (kw !== keyword) update({ keyword: kw })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearch])

  const resetFilters = () => {
    setSearch('')
    setParams(new URLSearchParams(), { replace: true })
  }

  const onSaved = () => {
    setCreatingExam(false)
    setReloadTick((t) => t + 1)
  }

  const onToggleVisibility = async (exam) => {
    setVisibilityTogglingId(exam.id)
    setVisibilityError('')
    try {
      await examAdminApi.setExamVisibility(exam.id, !exam.isPublished)
      setReloadTick((t) => t + 1)
    } catch (err) {
      setVisibilityError(getErrorMessage(err))
    } finally {
      setVisibilityTogglingId(null)
    }
  }

  const onConfirmDelete = async () => {
    setDeletingId(confirmDeleteExam.id)
    setDeleteError('')
    try {
      await examAdminApi.deleteExam(confirmDeleteExam.id)
      setConfirmDeleteExam(null)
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
          <h1 className="page-title">Quản lý đề thi</h1>
        </div>
        <button className="btn btn--primary" onClick={() => setCreatingExam(true)}><Plus size={15} />Thêm đề thi mới</button>
      </div>

      {error && <div className="alert alert--error">{error}</div>}
      {visibilityError && <div className="alert alert--error">{visibilityError}</div>}

      <div className="card admin-panel">
        <TableToolbar
          searchValue={search}
          onSearchChange={setSearch}
          searchPlaceholder="Tìm đề thi theo tên..."
          filters={[
            {
              key: 'subject',
              label: 'Môn học',
              value: subject,
              options: [{ value: '', label: 'Tất cả môn' }, ...subjects.map((s) => ({ value: s.code, label: s.name }))],
              onChange: (v) => update({ subject: v }),
            },
            {
              key: 'examType',
              label: 'Loại đề',
              value: examType,
              options: TYPE_OPTIONS,
              onChange: (v) => update({ examType: v }),
            },
            {
              key: 'status',
              label: 'Trạng thái',
              value: status,
              options: STATUS_OPTIONS,
              onChange: (v) => update({ status: v }),
            },
          ]}
          onReset={resetFilters}
          meta={data ? `${data.totalItems} đề thi` : null}
        />
        <div className="table-responsive">
          <table className="table table--fixed">
            <colgroup>
              <col style={{ width: '31%' }} />
              <col style={{ width: '11%' }} />
              <col style={{ width: '12%' }} />
              <col style={{ width: '10%' }} />
              <col style={{ width: '8%' }} />
              <col style={{ width: '10%' }} />
              <col style={{ width: '18%' }} />
            </colgroup>
            <thead>
              <tr>
                <SortTh label="Tên đề thi" sortKey="title" sort={sort} onSort={toggle} />
                <SortTh label="Môn" sortKey="subjectName" sort={sort} onSort={toggle} />
                <SortTh label="Loại đề" sortKey="examType" sort={sort} onSort={toggle} />
                <SortTh label="Thời lượng" sortKey="durationMinutes" sort={sort} onSort={toggle} />
                <SortTh label="Lượt làm" sortKey="attemptCount" sort={sort} onSort={toggle} />
                <SortTh label="Trạng thái" sortKey="isPublished" sort={sort} onSort={toggle} />
                <th className="table__actions">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {loading && !data ? (
                <tr><td colSpan={7} className="table__empty">Đang tải...</td></tr>
              ) : data?.items.length === 0 ? (
                <tr><td colSpan={7} className="table__empty">Không tìm thấy đề thi nào</td></tr>
              ) : (
                examRows?.map((e) => (
                  <tr key={e.id}>
                    <td className="table__title-cell">
                      <Link to={`/admin/exams/${e.id}`} className="exam-title-link">
                        {e.title}
                      </Link>
                    </td>
                    <td><span className="tag tag--primary">{e.subjectName}</span></td>
                    <td>{EXAM_TYPE_LABELS[e.examType]}</td>
                    <td>{e.durationMinutes} phút</td>
                    <td>{e.attemptCount.toLocaleString('vi-VN')}</td>
                    <td>
                      <span className={`tag ${e.isPublished ? 'tag--success' : 'tag--muted'}`}>
                        {e.isPublished ? 'Công khai' : 'Đang ẩn'}
                      </span>
                    </td>
                    <td className="table__actions">
                      <button
                        className="icon-btn"
                        disabled={visibilityTogglingId === e.id}
                        onClick={() => onToggleVisibility(e)}
                        title={e.isPublished ? 'Ẩn đề thi với học sinh' : 'Công khai đề thi cho học sinh'}
                        aria-label={e.isPublished ? 'Ẩn đề thi với học sinh' : 'Công khai đề thi cho học sinh'}
                      >
                        {e.isPublished ? <EyeOff size={15} /> : <Eye size={15} />}
                      </button>
                      <Link
                        to={`/admin/exams/${e.id}/edit?tab=images`}
                        className="icon-btn icon-btn--image"
                        title="Quản lý hình ảnh câu hỏi"
                        aria-label="Quản lý hình ảnh câu hỏi"
                      >
                        <ImageIcon size={15} />
                      </Link>
                      <Link
                        to={`/admin/exams/${e.id}/edit?tab=import`}
                        className="icon-btn icon-btn--excel"
                        title="Nhập câu hỏi từ file Excel"
                        aria-label="Nhập câu hỏi từ file Excel"
                      >
                        <FileSpreadsheet size={15} />
                      </Link>
                      <Link
                        to={`/admin/exams/${e.id}/edit`}
                        className="icon-btn"
                        title="Chỉnh sửa thông tin đề thi"
                        aria-label="Chỉnh sửa thông tin đề thi"
                      >
                        <Pencil size={15} />
                      </Link>
                      <button
                        className="icon-btn icon-btn--danger"
                        onClick={() => { setConfirmDeleteExam(e); setDeleteError('') }}
                        title="Xoá đề thi"
                        aria-label="Xoá đề thi"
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
        <Pagination page={page} totalPages={data.totalPages} onChange={(p) => update({ page: p })} />
      )}

      {creatingExam && (
        <ExamCreateModal subjects={subjects} onClose={() => setCreatingExam(false)} onSaved={onSaved} />
      )}

      {confirmDeleteExam && (
        <ConfirmDialog
          title="Xoá đề thi"
          message={`Xoá đề thi "${confirmDeleteExam.title}"? Hành động này không thể hoàn tác.`}
          confirmLabel="Xoá đề thi"
          loading={deletingId === confirmDeleteExam.id}
          error={deleteError}
          onConfirm={onConfirmDelete}
          onCancel={() => { setConfirmDeleteExam(null); setDeleteError('') }}
        />
      )}
    </div>
  )
}

/** Chon + doc + validate file Excel, dung chung cho luc tao de va luc nhap lai cau hoi cho de co san.
 * Bao source=null ra ngoai khi chua co file/dang doc/file loi; chi bao source khac null khi file hop le.
 * `topics`: danh sach ten chu de hop le cua mon dang chon, dung de doi chieu cot "Chủ đề" trong file. */
function ExcelQuestionPicker({ source, onChange, onPendingChange, topics = [] }) {
  const [fileName, setFileName] = useState('')
  const [parseErrors, setParseErrors] = useState([])
  const [reading, setReading] = useState(false)

  const onFileChange = async (e) => {
    const file = e.target.files[0]
    e.target.value = ''
    if (!file) return
    setFileName(file.name)
    setParseErrors([])
    onChange(null)
    onPendingChange?.(true)
    setReading(true)
    try {
      const workbook = await readWorkbookFile(file)
      const result = await parseExamWorkbook(workbook, topics)
      if (result.errors.length) {
        setParseErrors(result.errors)
        onPendingChange?.(true)
      } else {
        onChange(result.source)
        onPendingChange?.(false)
      }
    } catch {
      setParseErrors(['Không đọc được file. Hãy chắc chắn đây là file Excel (.xlsx) đúng định dạng mẫu.'])
      onPendingChange?.(true)
    } finally {
      setReading(false)
    }
  }

  return (
    <div className="excel-picker">
      {topics.length > 0 ? (
        <div className="import-hint">
          Chủ đề hợp lệ của môn này (gõ đúng tên vào cột "Chủ đề" trong Excel): {topics.join(', ')}.
        </div>
      ) : (
        <div className="alert alert--info">
          Môn này chưa có chủ đề nào ở trang Quản lý chủ đề, nên cột "Chủ đề" trong file sẽ không được đối chiếu —
          nên thêm chủ đề trước khi nhập câu hỏi để sau này phân tích năng lực theo chủ đề chính xác hơn.
        </div>
      )}

      <MathSyntaxHint />

      <div className="excel-picker__template">
        <div className="excel-picker__template-text">
          <strong>Chưa có file mẫu?</strong>
          <span>Tải mẫu Excel đúng cấu trúc 3 phần để điền câu hỏi</span>
        </div>
        <button type="button" className="btn btn--ghost btn--sm" onClick={() => downloadTemplate(topics)}>⬇ Tải mẫu</button>
      </div>

      <div className="form-group" style={{ marginBottom: 0 }}>
        <label htmlFor="importFile">Chọn file Excel đã điền (.xlsx)</label>
        <input id="importFile" type="file" accept=".xlsx,.xls" className="input" onChange={onFileChange} />
        {fileName && <span className="import-filename"><FileSpreadsheet size={14} className="ico" /> {fileName}</span>}
      </div>

      {reading && <div className="alert alert--info">Đang đọc file...</div>}

      {parseErrors.length > 0 && (
        <div className="alert alert--error">
          <strong>File chưa hợp lệ:</strong>
          <ul className="import-error-list">
            {parseErrors.map((e, i) => <li key={i}>{e}</li>)}
          </ul>
        </div>
      )}

      {source && (
        <div className="alert alert--success">
          File hợp lệ: {source.I.length} câu Phần I, {source.II.length} câu Phần II, {source.III.length} câu Phần III.
        </div>
      )}
    </div>
  )
}

const empty = { title: '', subjectCode: '', examType: 'THPT', durationMinutes: '', description: '' }

function ExamCreateModal({ subjects, onClose, onSaved }) {
  const [form, setForm] = useState(() => {
    const subjectCode = subjects[0]?.code || ''
    return { ...empty, subjectCode, durationMinutes: String(defaultDurationMinutes(subjectCode)) }
  })
  const [durationEdited, setDurationEdited] = useState(false) // admin da tu nhap thoi luong thi khong tu doi nua
  const [errors, setErrors] = useState({})
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const [questionSource, setQuestionSource] = useState(null)
  const [filePending, setFilePending] = useState(false) // da chon file nhung chua doc xong / con loi
  const [topics, setTopics] = useState([])

  useEffect(() => {
    if (!form.subjectCode) { setTopics([]); return }
    let cancelled = false
    topicApi.list(form.subjectCode).then((res) => !cancelled && setTopics(res.map((t) => t.name))).catch(() => { })
    return () => { cancelled = true }
  }, [form.subjectCode])

  const onChange = (e) => {
    const { name, value } = e.target
    const next = { ...form, [name]: value }
    if (name === 'durationMinutes') setDurationEdited(true)
    else if (!durationEdited) next.durationMinutes = String(defaultDurationMinutes(next.subjectCode, next.examType))
    setForm(next)
    setErrors({ ...errors, [name]: undefined })
  }

  const onSubmit = async (e) => {
    e.preventDefault()
    setError('')
    const errs = {}
    if (!form.title.trim()) errs.title = 'Vui lòng nhập tên đề thi'
    if (!form.subjectCode) errs.subjectCode = 'Vui lòng chọn môn học'
    setErrors(errs)
    if (Object.keys(errs).length) return
    if (filePending) {
      setError('File câu hỏi Excel chưa hợp lệ hoặc chưa đọc xong, vui lòng kiểm tra lại (hoặc bỏ chọn file để tạo đề với nội dung mặc định).')
      return
    }

    setSaving(true)
    try {
      const created = await examAdminApi.createExam(form)
      if (questionSource) await examAdminApi.importQuestions(created.id, questionSource)
      onSaved()
    } catch (err) {
      setErrors(getFieldErrors(err))
      setError(getErrorMessage(err))
      setSaving(false)
    }
  }

  return (
    <Modal title="Thêm đề thi mới" onClose={onClose} size="lg">
      <form onSubmit={onSubmit} noValidate>
        {error && <div className="alert alert--error">{error}</div>}

        <div className="form-group">
          <label htmlFor="title">Tên đề thi <span className="required-mark">*</span></label>
          <input id="title" name="title" className={`input ${errors.title ? 'input--error' : ''}`}
            value={form.title} onChange={onChange} autoFocus />
          {errors.title && <span className="field-error">{errors.title}</span>}
        </div>

        <div className="form-row">
          <div className="form-group">
            <label htmlFor="subjectCode">Môn học <span className="required-mark">*</span></label>
            <select id="subjectCode" name="subjectCode" className="input" value={form.subjectCode} onChange={onChange}>
              {subjects.map((s) => <option key={s.code} value={s.code}>{s.name}</option>)}
            </select>
            {errors.subjectCode && <span className="field-error">{errors.subjectCode}</span>}
          </div>
          <div className="form-group">
            <label htmlFor="examType">Loại đề</label>
            <select id="examType" name="examType" className="input" value={form.examType} onChange={onChange}>
              {Object.entries(EXAM_TYPE_LABELS).map(([value, label]) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="form-group">
          <label htmlFor="durationMinutes">Thời lượng (phút)</label>
          <input id="durationMinutes" name="durationMinutes" type="number" min="1" className="input"
            value={form.durationMinutes} onChange={onChange} />
        </div>

        <div className="form-group">
          <label htmlFor="description">Mô tả</label>
          <textarea id="description" name="description" className="input" rows={3}
            value={form.description} onChange={onChange} />
        </div>

        <div className="form-group">
          <label>Nội dung câu hỏi (tuỳ chọn)</label>
          <p className="import-hint">
            Có thể nhập sẵn câu hỏi từ Excel ngay khi tạo đề (Phần I trắc nghiệm, Phần II đúng/sai, Phần III trả lời ngắn).
            Bỏ qua bước này thì đề sẽ được tạo với nội dung mặc định, nhập sau cũng được.
          </p>
          <ExcelQuestionPicker source={questionSource} onChange={setQuestionSource} onPendingChange={setFilePending} topics={topics} />
        </div>

        <div className="form-actions">
          <button type="button" className="btn btn--ghost" onClick={onClose}>Hủy</button>
          <button type="submit" className="btn btn--primary" disabled={saving}>
            {saving ? 'Đang lưu...' : 'Tạo đề thi'}
          </button>
        </div>
      </form>
    </Modal>
  )
}
