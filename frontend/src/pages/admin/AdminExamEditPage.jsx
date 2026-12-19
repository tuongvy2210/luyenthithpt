import { useEffect, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { examAdminApi, EXAM_TYPE_LABELS } from '../../api/examApi'
import { topicApi } from '../../api/topicApi'
import { getErrorMessage, getFieldErrors } from '../../api/client'
import { downloadTemplate, parseExamWorkbook, readWorkbookFile } from '../../utils/examExcel'
import MathSyntaxHint from '../../components/admin/MathSyntaxHint'
import ExamQuestionsEditor from '../../components/ExamQuestionsEditor'
import QuestionImageManagerModal from '../../components/QuestionImageManagerModal'
import {
  ArrowLeft,
  CheckCircle2,
  Download,
  Eye,
  FileSpreadsheet,
  FileText,
  Image as ImageIcon,
  ListChecks,
  Save,
} from 'lucide-react'

const TABS = [
  { key: 'info', label: 'Thông tin đề thi', Icon: FileText },
  { key: 'questions', label: 'Nội dung câu hỏi & LaTeX', Icon: ListChecks },
  { key: 'images', label: 'Hình ảnh câu hỏi', Icon: ImageIcon },
  { key: 'import', label: 'Nhập câu hỏi từ Excel', Icon: FileSpreadsheet },
]

export default function AdminExamEditPage() {
  const { id } = useParams()
  const [searchParams, setSearchParams] = useSearchParams()
  const activeTab = TABS.some((t) => t.key === searchParams.get('tab'))
    ? searchParams.get('tab')
    : 'info'

  const [exam, setExam] = useState(null)
  const [subjects, setSubjects] = useState([])
  const [topics, setTopics] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')

  const [form, setForm] = useState({
    title: '',
    subjectCode: '',
    examType: 'THPT',
    durationMinutes: '90',
    description: '',
    isPublished: true,
  })
  const [errors, setErrors] = useState({})
  const [saveError, setSaveError] = useState('')
  const [saveSuccess, setSaveSuccess] = useState('')
  const [saving, setSaving] = useState(false)

  // State cho tab Nhập Excel
  const [excelSource, setExcelSource] = useState(null)
  const [excelFileName, setExcelFileName] = useState('')
  const [excelParseErrors, setExcelParseErrors] = useState([])
  const [excelReading, setExcelReading] = useState(false)
  const [importing, setImporting] = useState(false)
  const [importError, setImportError] = useState('')
  const [importSuccess, setImportSuccess] = useState('')

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setLoadError('')
    Promise.all([examAdminApi.exam(id), examAdminApi.subjects()])
      .then(([examRes, subRes]) => {
        if (cancelled) return
        setExam(examRes)
        setSubjects(subRes)
        setForm({
          title: examRes.title || '',
          subjectCode: examRes.subjectCode || subRes[0]?.code || '',
          examType: examRes.examType || 'THPT',
          durationMinutes: String(examRes.durationMinutes || 90),
          description: examRes.description || '',
          isPublished: examRes.isPublished !== false,
        })
      })
      .catch((err) => !cancelled && setLoadError(getErrorMessage(err)))
      .finally(() => !cancelled && setLoading(false))
    return () => {
      cancelled = true
    }
  }, [id])

  useEffect(() => {
    const code = form.subjectCode || exam?.subjectCode
    if (!code) {
      setTopics([])
      return
    }
    let cancelled = false
    topicApi
      .list(code)
      .then((res) => !cancelled && setTopics(res.map((t) => t.name)))
      .catch(() => { })
    return () => {
      cancelled = true
    }
  }, [form.subjectCode, exam?.subjectCode])

  const selectTab = (tabKey) => {
    setSearchParams(tabKey === 'info' ? {} : { tab: tabKey }, { replace: true })
  }

  const onChange = (e) => {
    const value = e.target.type === 'checkbox' ? e.target.checked : e.target.value
    setForm({ ...form, [e.target.name]: value })
    setErrors({ ...errors, [e.target.name]: undefined })
    setSaveSuccess('')
  }

  const onSubmitInfo = async (e) => {
    e.preventDefault()
    setSaveError('')
    setSaveSuccess('')
    const errs = {}
    if (!form.title.trim()) errs.title = 'Vui lòng nhập tên đề thi'
    if (!form.subjectCode) errs.subjectCode = 'Vui lòng chọn môn học'
    setErrors(errs)
    if (Object.keys(errs).length) return

    setSaving(true)
    try {
      const updated = await examAdminApi.updateExam(id, form)
      setExam((prev) => ({
        ...prev,
        ...updated,
        title: form.title.trim(),
        subjectCode: form.subjectCode,
        subjectName: subjects.find((s) => s.code === form.subjectCode)?.name || prev?.subjectName,
        examType: form.examType,
        durationMinutes: Number(form.durationMinutes),
        description: form.description,
        isPublished: form.isPublished,
      }))
      setSaveSuccess('Đã lưu thông tin đề thi thành công!')
    } catch (err) {
      setErrors(getFieldErrors(err))
      setSaveError(getErrorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  const onExcelFileChange = async (e) => {
    const file = e.target.files[0]
    e.target.value = ''
    if (!file) return
    setExcelFileName(file.name)
    setExcelParseErrors([])
    setExcelSource(null)
    setImportError('')
    setImportSuccess('')
    setExcelReading(true)
    try {
      const workbook = await readWorkbookFile(file)
      const result = await parseExamWorkbook(workbook, topics)
      if (result.errors.length) {
        setExcelParseErrors(result.errors)
      } else {
        setExcelSource(result.source)
      }
    } catch {
      setExcelParseErrors([
        'Không đọc được file. Hãy chắc chắn đây là file Excel (.xlsx) đúng định dạng mẫu.',
      ])
    } finally {
      setExcelReading(false)
    }
  }

  const onConfirmImport = async () => {
    if (!excelSource) return
    setImporting(true)
    setImportError('')
    setImportSuccess('')
    try {
      await examAdminApi.importQuestions(id, excelSource)
      const totalImported =
        excelSource.I.length + excelSource.II.length + excelSource.III.length
      setExam((prev) => (prev ? { ...prev, questionCount: totalImported } : prev))
      setImportSuccess(
        `Đã nhập thành công ${totalImported} câu hỏi (${excelSource.I.length} câu Phần I, ${excelSource.II.length} câu Phần II, ${excelSource.III.length} câu Phần III)!`
      )
      setExcelSource(null)
      setExcelFileName('')
    } catch (err) {
      setImportError(getErrorMessage(err))
    } finally {
      setImporting(false)
    }
  }

  if (loading) {
    return <div className="page-loading">Đang tải thông tin đề thi...</div>
  }

  if (loadError || !exam) {
    return (
      <div className="admin-page">
        <div className="alert alert--error">{loadError || 'Không tìm thấy đề thi'}</div>
        <Link to="/admin/exams" className="btn btn--ghost">
          <ArrowLeft size={15} className="ico" /> Danh sách đề thi
        </Link>
      </div>
    )
  }

  return (
    <div className="admin-page">
      <div className="admin-page__head">
        <div>
          <div style={{ marginBottom: '6px' }}>
            <Link to="/admin/exams" className="link-btn" style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '13.5px' }}>
              <ArrowLeft size={14} /> Danh sách đề thi
            </Link>
          </div>
          <h1 className="page-title" style={{ marginBottom: '4px' }}>Chỉnh sửa: {exam.title}</h1>
          <p className="text-muted" style={{ fontSize: '13.5px' }}>
            Môn {exam.subjectName} · {EXAM_TYPE_LABELS[exam.examType] || exam.examType} · {exam.durationMinutes} phút
            {exam.isPublished === false && <> · <span className="tag tag--muted">Đang ẩn</span></>}
          </p>
        </div>

        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
          <Link to={`/admin/exams/${exam.id}`} className="btn btn--outline">
            <Eye size={16} className="ico" /> Xem chi tiết
          </Link>
        </div>
      </div>

      {/* Thanh chuyển Tab */}
      <div className="qimg-tabs" style={{ marginBottom: '20px' }}>
        {TABS.map(({ key, label, Icon }) => (
          <button
            key={key}
            type="button"
            className={`qimg-tab ${activeTab === key ? 'is-active' : ''}`}
            onClick={() => selectTab(key)}
            style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
          >
            <Icon size={15} />
            {label}
          </button>
        ))}
      </div>

      {/* Tab 1: Thông tin đề thi */}
      {activeTab === 'info' && (
        <div className="card admin-panel" style={{ padding: '24px' }}>
          <form onSubmit={onSubmitInfo} noValidate>
            {saveError && <div className="alert alert--error">{saveError}</div>}
            {saveSuccess && (
              <div className="alert alert--success" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <CheckCircle2 size={16} /> {saveSuccess}
              </div>
            )}

            <div className="form-group">
              <label htmlFor="title">Tên đề thi <span className="required-mark">*</span></label>
              <input
                id="title"
                name="title"
                className={`input ${errors.title ? 'input--error' : ''}`}
                value={form.title}
                onChange={onChange}
              />
              {errors.title && <span className="field-error">{errors.title}</span>}
            </div>

            <div className="form-row">
              <div className="form-group">
                <label htmlFor="subjectCode">Môn học <span className="required-mark">*</span></label>
                <select
                  id="subjectCode"
                  name="subjectCode"
                  className="input"
                  value={form.subjectCode}
                  onChange={onChange}
                >
                  {subjects.map((s) => (
                    <option key={s.code} value={s.code}>
                      {s.name}
                    </option>
                  ))}
                </select>
                {errors.subjectCode && <span className="field-error">{errors.subjectCode}</span>}
              </div>
              <div className="form-group">
                <label htmlFor="examType">Loại đề</label>
                <select
                  id="examType"
                  name="examType"
                  className="input"
                  value={form.examType}
                  onChange={onChange}
                >
                  {Object.entries(EXAM_TYPE_LABELS).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="durationMinutes">Thời lượng (phút)</label>
              <input
                id="durationMinutes"
                name="durationMinutes"
                type="number"
                min="1"
                className="input"
                value={form.durationMinutes}
                onChange={onChange}
              />
            </div>

            <div className="form-group">
              <label htmlFor="description">Mô tả đề thi</label>
              <textarea
                id="description"
                name="description"
                className="input"
                rows={4}
                value={form.description}
                onChange={onChange}
                placeholder="Nhập mô tả cấu trúc đề, nguồn đề hoặc ghi chú hướng dẫn cho học sinh..."
              />
            </div>

            <div className="form-group">
              <label className="checkbox">
                <input type="checkbox" name="isPublished" checked={form.isPublished} onChange={onChange} />
                <span>Công khai cho học sinh (bỏ chọn để ẩn đề: học sinh không thấy và không làm được đề này)</span>
              </label>
            </div>

            <div className="form-actions" style={{ justifyContent: 'flex-start' }}>
              <button type="submit" className="btn btn--primary" disabled={saving}>
                <Save size={15} className="ico" /> {saving ? 'Đang lưu...' : 'Lưu thay đổi'}
              </button>
              <Link to="/admin/exams" className="btn btn--ghost">
                Quay lại
              </Link>
            </div>
          </form>
        </div>
      )}

      {/* Tab 2: Nội dung câu hỏi & LaTeX */}
      {activeTab === 'questions' && (
        <div className="card admin-panel" style={{ padding: '24px' }}>
          <ExamQuestionsEditor examId={exam.id} fullPage />
        </div>
      )}

      {/* Tab 3: Quản lý hình ảnh câu hỏi */}
      {activeTab === 'images' && (
        <div className="card admin-panel" style={{ padding: '24px' }}>
          <QuestionImageManagerModal exam={exam} inline />
        </div>
      )}

      {/* Tab 4: Nhập câu hỏi từ Excel */}
      {activeTab === 'import' && (
        <div className="card admin-panel" style={{ padding: '24px' }}>
          <h2 className="section-title" style={{ marginBottom: '8px' }}>
            Nhập câu hỏi từ file Excel cho "{exam.title}"
          </h2>
          <p className="import-hint" style={{ marginBottom: '16px' }}>
            Tải file mẫu và điền câu hỏi vào các sheet. Môn không có phần nào thì để trống sheet đó (ví dụ Tiếng Anh chỉ có Phần I,
            Sử/Địa/GDCD không có Phần III); xoá dòng mẫu ở sheet không dùng. Tổng điểm đề bằng tổng điểm các câu
            (mỗi câu Phần I 0,25đ, Phần II 1đ, Phần III 0,5đ với môn Toán và 0,25đ với các môn khác). Tải file lên sẽ thay toàn bộ câu hỏi của đề này.
          </p>

          {importError && <div className="alert alert--error">{importError}</div>}
          {importSuccess && (
            <div className="alert alert--success" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <CheckCircle2 size={16} /> {importSuccess}
            </div>
          )}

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
              <button
                type="button"
                className="btn btn--sm"
                onClick={() => downloadTemplate(topics)}
              >
                <Download size={15} />Tải mẫu
              </button>
            </div>

            <div className="form-group" style={{ marginBottom: 0 }}>
              <label htmlFor="importFile">Chọn file Excel đã điền (.xlsx)</label>
              <input
                id="importFile"
                type="file"
                accept=".xlsx,.xls"
                className="input"
                onChange={onExcelFileChange}
              />
              {excelFileName && (
                <span className="import-filename">
                  <FileSpreadsheet size={14} className="ico" /> {excelFileName}
                </span>
              )}
            </div>

            {excelReading && <div className="alert alert--info">Đang đọc file...</div>}

            {excelParseErrors.length > 0 && (
              <div className="alert alert--error">
                <strong>File chưa hợp lệ:</strong>
                <ul className="import-error-list">
                  {excelParseErrors.map((errItem, i) => (
                    <li key={i}>{errItem}</li>
                  ))}
                </ul>
              </div>
            )}

            {excelSource && (
              <div className="alert alert--success">
                File hợp lệ: {excelSource.I.length} câu Phần I, {excelSource.II.length} câu Phần II, {excelSource.III.length} câu Phần III.
              </div>
            )}
          </div>

          <div className="form-actions" style={{ justifyContent: 'flex-start', marginTop: '20px' }}>
            <button
              type="button"
              className="btn btn--primary"
              disabled={!excelSource || importing}
              onClick={onConfirmImport}
            >
              {importing ? 'Đang lưu...' : 'Xác nhận nhập câu hỏi'}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

