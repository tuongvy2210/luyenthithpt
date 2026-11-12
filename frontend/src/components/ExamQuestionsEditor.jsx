import { useEffect, useState, useRef } from 'react'
import MathText from './MathText'
import { examAdminApi } from '../api/examApi'
import { getErrorMessage } from '../api/client'
import {
  Pencil,
  Save,
  X,
  Sigma,
  Loader2,
  RefreshCw,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react'

const LATEX_SNIPPETS = [
  { label: 'Phân số', code: '$\\frac{a}{b}$', desc: 'Phân số a/b' },
  { label: 'Căn bậc 2', code: '$\\sqrt{x}$', desc: 'Căn bậc 2 của x' },
  { label: 'Mũ (x²)', code: '$x^2$', desc: 'Lũy thừa bậc 2' },
  { label: 'Chỉ số (x₁)', code: '$x_1$', desc: 'Chỉ số dưới' },
  { label: 'Tích phân', code: '$\\int_{a}^{b} f(x)dx$', desc: 'Tích phân từ a đến b' },
  { label: 'Vectơ', code: '$\\vec{u}$', desc: 'Vectơ u' },
  { label: '≤', code: '$\\le$', desc: 'Nhỏ hơn hoặc bằng' },
  { label: '≥', code: '$\\ge$', desc: 'Lớn hơn hoặc bằng' },
  { label: '≠', code: '$\\ne$', desc: 'Khác' },
  { label: '∈', code: '$\\in$', desc: 'Thuộc' },
  { label: 'π', code: '$\\pi$', desc: 'Số Pi' },
  { label: 'α', code: '$\\alpha$', desc: 'Alpha' },
  { label: 'Δ', code: '$\\Delta$', desc: 'Delta' },
  { label: 'Khối $$', code: '$$y = f(x)$$', desc: 'Công thức toán căn giữa dòng' },
]

const PART_LABELS = {
  I: 'Phần I. Trắc nghiệm nhiều phương án',
  II: 'Phần II. Trắc nghiệm đúng sai',
  III: 'Phần III. Trắc nghiệm trả lời ngắn',
}

export default function ExamQuestionsEditor({ examId, fullPage = false }) {
  const [questions, setQuestions] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [activeTab, setActiveTab] = useState('ALL') // ALL, I, II, III
  const [editingId, setEditingId] = useState(null)
  const [savingId, setSavingId] = useState(null)
  const [actionError, setActionError] = useState({})
  const [successMsg, setSuccessMsg] = useState('')

  const loadQuestions = async () => {
    setLoading(true)
    setError('')
    try {
      let list = []
      try {
        list = await examAdminApi.adminQuestions(examId)
      } catch (e) {
        const sections = await examAdminApi.examQuestions(examId)
        list = (sections || []).flatMap((sec) =>
          (sec.questions || []).map((q) => ({
            ...q,
            part: sec.key,
          }))
        )
      }

      setQuestions(
        list.map((q) => ({
          ...q,
          partKey: q.part,
          partLabel: PART_LABELS[q.part] || `Phần ${q.part}`,
          partType: q.type,
        }))
      )
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (examId) loadQuestions()
  }, [examId])

  const countTotal = questions.length

  const filteredQuestions = questions.filter((q) => {
    if (activeTab === 'I' || activeTab === 'II' || activeTab === 'III') return q.partKey === activeTab
    return true
  })

  const updateQuestionState = (questionId, updatedData) => {
    setQuestions((prev) =>
      prev.map((q) => (q.id === questionId ? { ...q, ...updatedData } : q))
    )
  }

  const handleSaveQuestionContent = async (questionId, editData) => {
    setSavingId(questionId)
    setActionError((prev) => ({ ...prev, [questionId]: undefined }))
    try {
      const updated = await examAdminApi.updateQuestion(questionId, editData)
      updateQuestionState(questionId, {
        content: updated.content,
        options: updated.options,
        statements: updated.statements,
        explanation: updated.explanation,
        correctAnswer: updated.correctAnswer,
      })
      setEditingId(null)
      setSuccessMsg(`Đã lưu thành công nội dung Câu ${updated.order || ''}!`)
      setTimeout(() => setSuccessMsg(''), 3500)
    } catch (err) {
      setActionError((prev) => ({ ...prev, [questionId]: getErrorMessage(err) }))
    } finally {
      setSavingId(null)
    }
  }

  return (
    <div className="exam-questions-editor">
      <div className="qimg-header-stats" style={{ marginBottom: '12px' }}>
        <span style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
          Tổng số: <strong>{countTotal}</strong> câu hỏi. Chọn câu cần chỉnh sửa nội dung hoặc công thức toán LaTeX.
        </span>
        <button
          type="button"
          className="btn btn--ghost btn--sm"
          onClick={loadQuestions}
          disabled={loading}
          title="Tải lại danh sách"
        >
          <RefreshCw size={14} className={loading ? 'spin' : ''} /> Tải lại
        </button>
      </div>

      {successMsg && (
        <div className="alert alert--success" style={{ margin: '8px 0', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <CheckCircle2 size={16} /> {successMsg}
        </div>
      )}

      <div className="qimg-tabs" style={{ marginBottom: '12px' }}>
        <button
          type="button"
          className={`qimg-tab ${activeTab === 'ALL' ? 'is-active' : ''}`}
          onClick={() => setActiveTab('ALL')}
        >
          Tất cả ({countTotal})
        </button>
        <button
          type="button"
          className={`qimg-tab ${activeTab === 'I' ? 'is-active' : ''}`}
          onClick={() => setActiveTab('I')}
        >
          Phần I
        </button>
        <button
          type="button"
          className={`qimg-tab ${activeTab === 'II' ? 'is-active' : ''}`}
          onClick={() => setActiveTab('II')}
        >
          Phần II
        </button>
        <button
          type="button"
          className={`qimg-tab ${activeTab === 'III' ? 'is-active' : ''}`}
          onClick={() => setActiveTab('III')}
        >
          Phần III
        </button>
      </div>

      {error && <div className="alert alert--error">{error}</div>}

      {loading ? (
        <div className="qimg-loading">
          <Loader2 size={24} className="spin" /> Đang tải danh sách câu hỏi...
        </div>
      ) : filteredQuestions.length === 0 ? (
        <div className="qimg-empty">
          <AlertCircle size={28} className="text-muted" />
          <p>Chưa có câu hỏi nào trong đề thi này.</p>
        </div>
      ) : (
        <div
          className="qimg-list"
          style={fullPage ? undefined : { maxHeight: '55vh', overflowY: 'auto', paddingRight: '4px' }}
        >
          {filteredQuestions.map((q) => (
            <div key={q.id} className={`qimg-item card ${editingId === q.id ? 'is-editing' : ''}`} style={{ marginBottom: '12px' }}>
              <div className="qimg-item__header">
                <div className="qimg-item__meta">
                  <span className="qimg-part-tag">{q.partKey}</span>
                  <strong className="qimg-order">Câu {q.order}</strong>
                  <span className="text-muted">({q.partType})</span>
                </div>
                {editingId !== q.id && (
                  <button
                    type="button"
                    className="btn btn--outline btn--sm"
                    onClick={() => setEditingId(q.id)}
                    title="Chỉnh sửa nội dung đề bài và công thức toán"
                  >
                    <Pencil size={13} className="ico" /> Sửa câu này
                  </button>
                )}
              </div>

              {actionError[q.id] && (
                <div className="alert alert--error alert--sm" style={{ margin: '8px 0 0' }}>
                  {actionError[q.id]}
                </div>
              )}

              {editingId === q.id ? (
                <QuestionEditorForm
                  question={q}
                  isSaving={savingId === q.id}
                  onSave={(editData) => handleSaveQuestionContent(q.id, editData)}
                  onCancel={() => setEditingId(null)}
                />
              ) : (
                <div className="qimg-item__content" style={{ marginTop: '8px' }}>
                  <div className="qimg-text-rendered">
                    <MathText text={q.content} as="p" className="qimg-text" />
                  </div>

                  {q.imageUrl && (
                    <div className="exam-taking__image-wrap" style={{ margin: '8px 0' }}>
                      <img src={q.imageUrl} alt={`Hình minh họa câu ${q.order}`} className="exam-taking__image" style={{ maxHeight: '180px' }} loading="lazy" />
                    </div>
                  )}

                  {q.type === 'MCQ' && q.options?.length > 0 && (
                    <div className="qimg-options-preview">
                      {q.options.map((opt) => (
                        <span key={opt.key} className="qimg-opt-badge">
                          <strong>{opt.key}.</strong> <MathText text={opt.text} />
                        </span>
                      ))}
                    </div>
                  )}

                  {q.type === 'TRUE_FALSE' && q.statements?.length > 0 && (
                    <div className="qimg-options-preview">
                      {q.statements.map((st) => (
                        <span key={st.key} className="qimg-opt-badge">
                          <strong>{st.key})</strong> <MathText text={st.text} />
                        </span>
                      ))}
                    </div>
                  )}

                  {q.explanation && (
                    <div className="qimg-explanation-preview" style={{ marginTop: '8px' }}>
                      <small className="text-muted">Lời giải:</small> <MathText text={q.explanation} />
                    </div>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

function QuestionEditorForm({ question, isSaving, onSave, onCancel }) {
  const contentInputRef = useRef(null)
  const [content, setContent] = useState(question.content || '')
  const [options, setOptions] = useState(
    question.options || [
      { key: 'A', text: '' },
      { key: 'B', text: '' },
      { key: 'C', text: '' },
      { key: 'D', text: '' },
    ]
  )
  const [statements, setStatements] = useState(
    question.statements || [
      { key: 'a', text: '' },
      { key: 'b', text: '' },
      { key: 'c', text: '' },
      { key: 'd', text: '' },
    ]
  )
  const [explanation, setExplanation] = useState(question.explanation || '')

  const handleInsertLatex = (code) => {
    if (contentInputRef.current) {
      const el = contentInputRef.current
      const start = el.selectionStart || 0
      const end = el.selectionEnd || 0
      const val = content
      const updated = val.substring(0, start) + code + val.substring(end)
      setContent(updated)
      setTimeout(() => {
        el.focus()
        const newPos = start + code.length
        el.setSelectionRange(newPos, newPos)
      }, 0)
    } else {
      setContent((c) => c + ' ' + code)
    }
  }

  const handleOptionChange = (idx, text) => {
    setOptions((prev) => {
      const next = [...prev]
      next[idx] = { ...next[idx], text }
      return next
    })
  }

  const handleStatementChange = (idx, text) => {
    setStatements((prev) => {
      const next = [...prev]
      next[idx] = { ...next[idx], text }
      return next
    })
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    const payload = {
      content: content.trim(),
      explanation: explanation.trim() || null,
    }
    if (question.type === 'MCQ') {
      payload.options = options
    } else if (question.type === 'TRUE_FALSE') {
      payload.statements = statements
    }
    onSave(payload)
  }

  return (
    <form className="qimg-edit-card" onSubmit={handleSubmit}>
      <div className="qimg-edit-head">
        <strong>Chỉnh sửa nội dung Câu {question.order}</strong>
        <span className="text-muted" style={{ fontSize: '13px' }}>
          Hỗ trợ mã LaTeX bọc trong <code>$ ... $</code> hoặc <code>$$ ... $$</code>
        </span>
      </div>

      <div className="latex-toolbar">
        <span className="latex-toolbar__label"><Sigma size={13} className="ico" /> Chèn nhanh LaTeX:</span>
        {LATEX_SNIPPETS.map((item, idx) => (
          <button
            key={idx}
            type="button"
            className="latex-btn"
            title={item.desc}
            onClick={() => handleInsertLatex(item.code)}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div className="form-group" style={{ marginBottom: '12px' }}>
        <label className="form-label" style={{ fontWeight: 600 }}>
          Nội dung câu hỏi:
        </label>
        <textarea
          ref={contentInputRef}
          className="input"
          rows={3}
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder="Nhập nội dung đề bài... (Ví dụ: Cho hàm số $y = \frac{2x+1}{x-1}$...)"
          required
        />
        <div className="math-preview-box">
          <span className="math-preview-label">Xem trước đề bài (KaTeX Live Preview):</span>
          <MathText text={content || '(Chưa có nội dung đề)'} />
        </div>
      </div>

      {question.type === 'MCQ' && (
        <div className="form-group" style={{ marginBottom: '12px' }}>
          <label className="form-label" style={{ fontWeight: 600 }}>
            Các phương án lựa chọn (A, B, C, D):
          </label>
          <div className="qimg-edit-options">
            {options.map((opt, idx) => (
              <div key={opt.key} className="qimg-edit-opt-row">
                <div className="qimg-edit-opt-head">
                  <span className="qimg-edit-opt-key">{opt.key}</span>
                  <input
                    type="text"
                    className="input input--sm"
                    value={opt.text}
                    onChange={(e) => handleOptionChange(idx, e.target.value)}
                    placeholder={`Nội dung phương án ${opt.key}...`}
                    required
                  />
                </div>
                {opt.text && (opt.text.includes('$') || opt.text.includes('\\')) && (
                  <div className="math-preview-box" style={{ margin: '4px 0 6px 34px', padding: '6px 10px', fontSize: '13px' }}>
                    <span className="math-preview-label" style={{ fontSize: '10px' }}>Preview {opt.key}:</span>
                    <MathText text={opt.text} />
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {question.type === 'TRUE_FALSE' && (
        <div className="form-group" style={{ marginBottom: '12px' }}>
          <label className="form-label" style={{ fontWeight: 600 }}>
            Các mệnh đề đánh giá đúng/sai (a, b, c, d):
          </label>
          <div className="qimg-edit-options">
            {statements.map((st, idx) => (
              <div key={st.key} className="qimg-edit-opt-row">
                <div className="qimg-edit-opt-head">
                  <span className="qimg-edit-opt-key">{st.key}</span>
                  <input
                    type="text"
                    className="input input--sm"
                    value={st.text}
                    onChange={(e) => handleStatementChange(idx, e.target.value)}
                    placeholder={`Nội dung mệnh đề ${st.key}...`}
                    required
                  />
                </div>
                {st.text && (st.text.includes('$') || st.text.includes('\\')) && (
                  <div className="math-preview-box" style={{ margin: '4px 0 6px 34px', padding: '6px 10px', fontSize: '13px' }}>
                    <span className="math-preview-label" style={{ fontSize: '10px' }}>Preview {st.key}:</span>
                    <MathText text={st.text} />
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="form-group" style={{ marginBottom: '16px' }}>
        <label className="form-label" style={{ fontWeight: 600 }}>
          Lời giải chi tiết (hiển thị khi học sinh xem lại bài):
        </label>
        <textarea
          className="input"
          rows={2}
          value={explanation}
          onChange={(e) => setExplanation(e.target.value)}
          placeholder="Nhập lời giải hoặc hướng dẫn giải chi tiết (có thể dùng LaTeX)..."
        />
        {explanation && (
          <div className="math-preview-box">
            <span className="math-preview-label">Xem trước lời giải (KaTeX Preview):</span>
            <MathText text={explanation} />
          </div>
        )}
      </div>

      <div className="qimg-edit-actions" style={{ display: 'flex', gap: '8px' }}>
        <button type="submit" className="btn btn--primary" disabled={isSaving}>
          {isSaving ? <Loader2 size={15} className="spin" /> : <Save size={15} />} Lưu thay đổi
        </button>
        <button type="button" className="btn btn--ghost" onClick={onCancel} disabled={isSaving}>
          <X size={15} /> Hủy
        </button>
      </div>
    </form>
  )
}
