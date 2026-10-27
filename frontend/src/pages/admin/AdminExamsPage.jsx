import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { examAdminApi, EXAM_TYPE_LABELS } from '../../api/examApi'
import { topicApi } from '../../api/topicApi'
import { getErrorMessage, getFieldErrors } from '../../api/client'
import { downloadTemplate, parseExamWorkbook, readWorkbookFile } from '../../utils/examExcel'
import SortTh from '../../components/SortTh'
import { useSort } from '../../utils/useSort'
import Modal from '../../components/Modal'
import ConfirmDialog from '../../components/ConfirmDialog'
import Pagination from '../../components/Pagination'
import QuestionImageManagerModal from '../../components/QuestionImageManagerModal'
import ExamQuestionsEditor from '../../components/ExamQuestionsEditor'
import { FileSpreadsheet, Image as ImageIcon, Pencil, Trash2 } from 'lucide-react'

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
  const [confirmDeleteExam, setConfirmDeleteExam] = useState(null) // null = dong, object = de dang cho xac nhan xoa
  const [deleteError, setDeleteError] = useState('')
  const [importingExam, setImportingExam] = useState(null) // null = dong, object = de dang nhap cau hoi
  const [managingQuestionsExam, setManagingQuestionsExam] = useState(null) // null = dong, object = de dang quan ly cau hoi va anh

  useEffect(() => {
    examAdminApi.subjects().then(setSubjects).catch(() => {})
  }, [])

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError('')
    examAdminApi.exams({ subject, keyword, page, size: PAGE_SIZE })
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

  const { sorted: examRows, sort, toggle } = useSort(data?.items, {
    title: (e) => e.title, subject: (e) => e.subjectName, grade: (e) => e.grade, type: (e) => EXAM_TYPE_LABELS[e.examType],
    duration: (e) => e.durationMinutes, attempts: (e) => e.attemptCount,
  })

  return (
    <div className="admin-page">
      <div className="admin-page__head">
        <div>
          <h1 className="page-title">Quản lý đề thi</h1>
          <p className="page-subtitle">Tạo, chỉnh sửa và nhập câu hỏi cho các đề thi trong kho đề.</p>
        </div>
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
        <table className="table table--fixed">
          <colgroup>
            <col style={{ width: '34%' }} />
            <col style={{ width: '11%' }} />
            <col style={{ width: '8%' }} />
            <col style={{ width: '13%' }} />
            <col style={{ width: '10%' }} />
            <col style={{ width: '9%' }} />
            <col style={{ width: '15%' }} />
          </colgroup>
          <thead>
            <tr>
              <SortTh label="Tên đề thi" sortKey="title" sort={sort} onSort={toggle} />
              <SortTh label="Môn" sortKey="subject" sort={sort} onSort={toggle} />
              <SortTh label="Lớp" sortKey="grade" sort={sort} onSort={toggle} />
              <SortTh label="Loại đề" sortKey="type" sort={sort} onSort={toggle} />
              <SortTh label="Thời lượng" sortKey="duration" sort={sort} onSort={toggle} />
              <SortTh label="Lượt làm" sortKey="attempts" sort={sort} onSort={toggle} />
              <th style={{ textAlign: 'right' }}>Thao tác</th>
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
                  <td className="table__title-cell">{e.title}</td>
                  <td><span className="tag tag--primary">{e.subjectName}</span></td>
                  <td>Lớp {e.grade}</td>
                  <td>{EXAM_TYPE_LABELS[e.examType]}</td>
                  <td>{e.durationMinutes} phút</td>
                  <td>{e.attemptCount.toLocaleString('vi-VN')}</td>
                  <td className="table__actions">
                    <button
                      className="icon-btn icon-btn--image"
                      onClick={() => setManagingQuestionsExam(e)}
                      title="Quản lý hình ảnh câu hỏi"
                      aria-label="Quản lý hình ảnh câu hỏi"
                    >
                      <ImageIcon size={15} />
                    </button>
                    <button
                      className="icon-btn icon-btn--excel"
                      onClick={() => setImportingExam(e)}
                      title="Nhập câu hỏi từ file Excel"
                      aria-label="Nhập câu hỏi từ file Excel"
                    >
                      <FileSpreadsheet size={15} />
                    </button>
                    <button
                      className="icon-btn"
                      onClick={() => setEditingExam(e)}
                      title="Chỉnh sửa thông tin đề thi"
                      aria-label="Chỉnh sửa thông tin đề thi"
                    >
                      <Pencil size={15} />
                    </button>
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

      {data && (
        <Pagination page={page} totalPages={data.totalPages} onChange={(p) => update({ page: p })} />
      )}

      {editingExam && (
        <ExamFormModal exam={editingExam} subjects={subjects} onClose={() => setEditingExam(null)} onSaved={onSaved} />
      )}

      {importingExam && (
        <ImportQuestionsModal exam={importingExam} onClose={() => setImportingExam(null)}
          onImported={() => {
            const currentExam = importingExam
            setImportingExam(null)
            setManagingQuestionsExam(currentExam)
          }} />
      )}

      {managingQuestionsExam && (
        <QuestionImageManagerModal
          exam={managingQuestionsExam}
          onClose={() => setManagingQuestionsExam(null)}
        />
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

const empty = { title: '', subjectCode: '', grade: '12', examType: 'THPT', durationMinutes: '90', description: '' }

function ExamFormModal({ exam, subjects, onClose, onSaved }) {
  const isEdit = !!exam.id
  const [activeTab, setActiveTab] = useState('INFO') // 'INFO' | 'QUESTIONS'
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
  const [questionSource, setQuestionSource] = useState(null)
  const [filePending, setFilePending] = useState(false) // da chon file nhung chua doc xong / con loi
  const [topics, setTopics] = useState([])

  useEffect(() => {
    if (!form.subjectCode) { setTopics([]); return }
    let cancelled = false
    topicApi.list(form.subjectCode).then((res) => !cancelled && setTopics(res.map((t) => t.name))).catch(() => {})
    return () => { cancelled = true }
  }, [form.subjectCode])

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
    if (!isEdit && filePending) {
      setError('File câu hỏi Excel chưa hợp lệ hoặc chưa đọc xong, vui lòng kiểm tra lại (hoặc bỏ chọn file để tạo đề với nội dung mặc định).')
      return
    }

    setSaving(true)
    try {
      if (isEdit) {
        await examAdminApi.updateExam(exam.id, form)
      } else {
        const created = await examAdminApi.createExam(form)
        if (questionSource) await examAdminApi.importQuestions(created.id, questionSource)
      }
      onSaved()
    } catch (err) {
      setErrors(getFieldErrors(err))
      setError(getErrorMessage(err))
      setSaving(false)
    }
  }

  return (
    <Modal
      title={isEdit ? (activeTab === 'QUESTIONS' ? `Nội dung câu hỏi - ${exam.title}` : 'Sửa thông tin đề thi') : 'Thêm đề thi mới'}
      onClose={onClose}
      size={isEdit && activeTab === 'QUESTIONS' ? 'lg' : undefined}
    >
      {isEdit && (
        <div className="qimg-tabs" style={{ marginBottom: '16px' }}>
          <button
            type="button"
            className={`qimg-tab ${activeTab === 'INFO' ? 'is-active' : ''}`}
            onClick={() => setActiveTab('INFO')}
          >
            Thông tin đề thi
          </button>
          <button
            type="button"
            className={`qimg-tab ${activeTab === 'QUESTIONS' ? 'is-active' : ''}`}
            onClick={() => setActiveTab('QUESTIONS')}
          >
            Nội dung câu hỏi ({exam.questionCount || 0})
          </button>
        </div>
      )}

      {isEdit && activeTab === 'QUESTIONS' ? (
        <ExamQuestionsEditor examId={exam.id} />
      ) : (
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

          {!isEdit && (
            <div className="form-group">
              <label>Nội dung câu hỏi (tuỳ chọn)</label>
              <p className="import-hint">
                Có thể nhập sẵn câu hỏi từ Excel ngay khi tạo đề (Phần I trắc nghiệm, Phần II đúng/sai, Phần III trả lời ngắn).
                Bỏ qua bước này thì đề sẽ được tạo với nội dung mặc định, nhập sau cũng được.
              </p>
              <ExcelQuestionPicker source={questionSource} onChange={setQuestionSource} onPendingChange={setFilePending} topics={topics} />
            </div>
          )}

          <div className="form-actions">
            <button type="button" className="btn btn--ghost" onClick={onClose}>Hủy</button>
            <button type="submit" className="btn btn--primary" disabled={saving}>
              {saving ? 'Đang lưu...' : isEdit ? 'Lưu thay đổi' : 'Tạo đề thi'}
            </button>
          </div>
        </form>
      )}
    </Modal>
  )
}

function ImportQuestionsModal({ exam, onClose, onImported }) {
  const [source, setSource] = useState(null)
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState('')
  const [topics, setTopics] = useState([])

  useEffect(() => {
    let cancelled = false
    topicApi.list(exam.subjectCode).then((res) => !cancelled && setTopics(res.map((t) => t.name))).catch(() => {})
    return () => { cancelled = true }
  }, [exam.subjectCode])

  const onConfirm = async () => {
    setSaving(true)
    setSaveError('')
    try {
      await examAdminApi.importQuestions(exam.id, source)
      onImported()
    } catch (err) {
      setSaveError(getErrorMessage(err))
      setSaving(false)
    }
  }

  return (
    <Modal title={`Nhập câu hỏi cho "${exam.title}"`} onClose={onClose}>
      <p className="import-hint">
        Tải file mẫu và điền câu hỏi vào các sheet. Môn không có phần nào thì để trống sheet đó (ví dụ Tiếng Anh chỉ có Phần I,
        Sử/Địa/GDCD không có Phần III); xoá dòng mẫu ở sheet không dùng. Tổng điểm đề bằng tổng điểm các câu
        (mỗi câu Phần I 0,25đ, Phần II 1đ, Phần III 0,5đ). Tải file lên sẽ thay toàn bộ câu hỏi của đề này.
      </p>

      <ExcelQuestionPicker source={source} onChange={setSource} topics={topics} />

      {saveError && <div className="alert alert--error">{saveError}</div>}

      <div className="form-actions">
        <button type="button" className="btn btn--ghost" onClick={onClose}>Đóng</button>
        <button type="button" className="btn btn--primary" disabled={!source || saving} onClick={onConfirm}>
          {saving ? 'Đang lưu...' : 'Xác nhận nhập'}
        </button>
      </div>
    </Modal>
  )
}
