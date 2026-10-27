import { useEffect, useState, useRef } from 'react'
import Modal from './Modal'
import MathText from './MathText'
import { examAdminApi } from '../api/examApi'
import { getErrorMessage } from '../api/client'
import {
  Upload,
  Trash2,
  Link as LinkIcon,
  Check,
  AlertCircle,
  Loader2,
  RefreshCw,
} from 'lucide-react'

const PART_LABELS = {
  I: 'Phần I. Trắc nghiệm nhiều phương án',
  II: 'Phần II. Trắc nghiệm đúng sai',
  III: 'Phần III. Trắc nghiệm trả lời ngắn',
}

export default function QuestionImageManagerModal({ exam, onClose }) {
  const [sections, setSections] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [activeTab, setActiveTab] = useState('ALL') // ALL, HAS_IMAGE, NO_IMAGE, I, II, III
  const [uploadingId, setUploadingId] = useState(null)
  const [actionError, setActionError] = useState({})
  const [urlInputId, setUrlInputId] = useState(null)
  const [urlInputValue, setUrlInputValue] = useState('')

  // Load danh sach cau hoi
  const loadQuestions = async () => {
    setLoading(true)
    setError('')
    try {
      const data = await examAdminApi.examQuestions(exam.id)
      setSections(Array.isArray(data) ? data : [])
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadQuestions()
  }, [exam.id])

  // Flatten tat ca cau hoi
  const allQuestions = sections.flatMap((sec) =>
    (sec.questions || []).map((q) => ({
      ...q,
      partKey: sec.key,
      partLabel: PART_LABELS[sec.key] || sec.label,
      partType: sec.type,
    }))
  )

  const countTotal = allQuestions.length
  const countWithImage = allQuestions.filter((q) => q.imageUrl).length

  // Loc cau hoi theo tab
  const filteredQuestions = allQuestions.filter((q) => {
    if (activeTab === 'HAS_IMAGE') return Boolean(q.imageUrl)
    if (activeTab === 'NO_IMAGE') return !q.imageUrl
    if (activeTab === 'I' || activeTab === 'II' || activeTab === 'III') return q.partKey === activeTab
    return true
  })

  // Cap nhat local state khi upload xong
  const updateQuestionImageState = (questionId, newImageUrl) => {
    setSections((prev) =>
      prev.map((sec) => ({
        ...sec,
        questions: (sec.questions || []).map((q) =>
          q.id === questionId ? { ...q, imageUrl: newImageUrl || undefined } : q
        ),
      }))
    )
  }

  // Xu ly upload file anh
  const handleFileUpload = async (questionId, file) => {
    if (!file) return
    setUploadingId(questionId)
    setActionError((prev) => ({ ...prev, [questionId]: undefined }))
    try {
      const res = await examAdminApi.setQuestionImage(questionId, file)
      updateQuestionImageState(questionId, res.imageUrl)
    } catch (err) {
      setActionError((prev) => ({ ...prev, [questionId]: getErrorMessage(err) }))
    } finally {
      setUploadingId(null)
    }
  }

  // Xu ly gan link URL anh truc tiep
  const handleUrlSubmit = async (questionId) => {
    const val = urlInputValue.trim()
    if (!val) return
    setUploadingId(questionId)
    setActionError((prev) => ({ ...prev, [questionId]: undefined }))
    try {
      const res = await examAdminApi.setQuestionImage(questionId, val)
      updateQuestionImageState(questionId, res.imageUrl)
      setUrlInputId(null)
      setUrlInputValue('')
    } catch (err) {
      setActionError((prev) => ({ ...prev, [questionId]: getErrorMessage(err) }))
    } finally {
      setUploadingId(null)
    }
  }

  // Xu ly xoa anh
  const handleRemoveImage = async (questionId) => {
    if (!window.confirm('Bạn có chắc chắn muốn xóa hình ảnh của câu hỏi này?')) return
    setUploadingId(questionId)
    setActionError((prev) => ({ ...prev, [questionId]: undefined }))
    try {
      await examAdminApi.removeQuestionImage(questionId)
      updateQuestionImageState(questionId, null)
    } catch (err) {
      setActionError((prev) => ({ ...prev, [questionId]: getErrorMessage(err) }))
    } finally {
      setUploadingId(null)
    }
  }

  return (
    <Modal title={`Quản lý hình ảnh câu hỏi - ${exam.title}`} onClose={onClose} size="lg">
      <div className="qimg-manager">
        <div className="qimg-header-stats">
          <div className="qimg-stats-info">
            <span>Đề thi môn: <strong>{exam.subjectName}</strong> (Lớp {exam.grade})</span>
            <span className="qimg-badge-count">
              🖼 Đã có ảnh: <strong>{countWithImage}</strong> / {countTotal} câu
            </span>
          </div>
          <button
            type="button"
            className="btn btn--ghost btn--sm"
            onClick={loadQuestions}
            disabled={loading}
            title="Làm mới danh sách"
          >
            <RefreshCw size={14} className={loading ? 'spin' : ''} /> Tải lại
          </button>
        </div>

        <div className="qimg-tabs">
          <button
            type="button"
            className={`qimg-tab ${activeTab === 'ALL' ? 'is-active' : ''}`}
            onClick={() => setActiveTab('ALL')}
          >
            Tất cả ({countTotal})
          </button>
          <button
            type="button"
            className={`qimg-tab ${activeTab === 'HAS_IMAGE' ? 'is-active' : ''}`}
            onClick={() => setActiveTab('HAS_IMAGE')}
          >
            Có ảnh ({countWithImage})
          </button>
          <button
            type="button"
            className={`qimg-tab ${activeTab === 'NO_IMAGE' ? 'is-active' : ''}`}
            onClick={() => setActiveTab('NO_IMAGE')}
          >
            Chưa có ảnh ({countTotal - countWithImage})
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
            {countTotal === 0 ? (
              <>
                <AlertCircle size={28} className="text-muted" />
                <p>Đề thi này chưa có câu hỏi nào. Vui lòng bấm <strong>"Nhập câu hỏi"</strong> từ file Excel trước.</p>
              </>
            ) : (
              <p>Không có câu hỏi nào khớp với bộ lọc hiện tại.</p>
            )}
          </div>
        ) : (
          <div className="qimg-list">
            {filteredQuestions.map((q) => (
              <div key={q.id} className={`qimg-item card ${q.imageUrl ? 'has-image' : ''}`}>
                <div className="qimg-item__header">
                  <div className="qimg-item__meta">
                    <span className="qimg-part-tag">{q.partKey}</span>
                    <strong className="qimg-order">Câu {q.order}</strong>
                    <span className="text-muted">({q.partType})</span>
                  </div>
                  {q.imageUrl && (
                    <span className="tag tag--success">
                      <Check size={12} className="ico" /> Đã có hình ảnh
                    </span>
                  )}
                </div>

                <div className="qimg-item__content">
                  <MathText text={q.content} as="p" className="qimg-text" />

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
                </div>

                {actionError[q.id] && (
                  <div className="alert alert--error alert--sm" style={{ margin: '8px 0 0' }}>
                    {actionError[q.id]}
                  </div>
                )}

                {/* Khu vuc hinh anh */}
                <div className="qimg-media-area">
                  {q.imageUrl ? (
                    <div className="qimg-preview-box">
                      <div className="qimg-thumb-wrap">
                        <img src={q.imageUrl} alt={`Ảnh câu ${q.order}`} className="qimg-thumb" />
                      </div>

                      <div className="qimg-preview-actions">
                        <input
                          type="file"
                          id={`file-input-${q.id}`}
                          accept="image/*"
                          style={{ display: 'none' }}
                          onChange={(e) => {
                            const file = e.target.files[0]
                            e.target.value = ''
                            if (file) handleFileUpload(q.id, file)
                          }}
                        />
                        <button
                          type="button"
                          className="btn btn--outline btn--sm"
                          onClick={() => document.getElementById(`file-input-${q.id}`)?.click()}
                          disabled={uploadingId === q.id}
                        >
                          {uploadingId === q.id ? <Loader2 size={14} className="spin" /> : <Upload size={14} />} Đổi ảnh
                        </button>
                        <button
                          type="button"
                          className="btn btn--ghost btn--sm"
                          onClick={() => {
                            setUrlInputId(q.id)
                            setUrlInputValue(q.imageUrl || '')
                          }}
                          disabled={uploadingId === q.id}
                        >
                          <LinkIcon size={14} /> Sửa link
                        </button>
                        <button
                          type="button"
                          className="btn btn--danger-ghost btn--sm"
                          onClick={() => handleRemoveImage(q.id)}
                          disabled={uploadingId === q.id}
                          title="Xóa ảnh này"
                        >
                          <Trash2 size={14} /> Xóa
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="qimg-upload-box">
                      <input
                        type="file"
                        id={`file-input-${q.id}`}
                        accept="image/*"
                        style={{ display: 'none' }}
                        onChange={(e) => {
                          const file = e.target.files[0]
                          e.target.value = ''
                          if (file) handleFileUpload(q.id, file)
                        }}
                      />
                      <div className="qimg-upload-prompt">
                        <button
                          type="button"
                          className="btn btn--primary btn--sm"
                          onClick={() => document.getElementById(`file-input-${q.id}`)?.click()}
                          disabled={uploadingId === q.id}
                        >
                          {uploadingId === q.id ? <Loader2 size={14} className="spin" /> : <Upload size={14} />} Tải ảnh lên
                        </button>
                        <span className="text-muted" style={{ fontSize: '13px' }}>hoặc</span>
                        <button
                          type="button"
                          className="btn btn--ghost btn--sm"
                          onClick={() => {
                            setUrlInputId(q.id)
                            setUrlInputValue(q.imageUrl || '')
                          }}
                          disabled={uploadingId === q.id}
                        >
                          <LinkIcon size={14} /> Dán link URL ảnh
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Form nhap URL anh truc tiep */}
                  {urlInputId === q.id && (
                    <div className="qimg-url-form">
                      <input
                        type="url"
                        className="input input--sm"
                        placeholder="Nhập đường dẫn URL ảnh (https://...)"
                        value={urlInputValue}
                        onChange={(e) => setUrlInputValue(e.target.value)}
                        autoFocus
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault()
                            handleUrlSubmit(q.id)
                          } else if (e.key === 'Escape') {
                            setUrlInputId(null)
                          }
                        }}
                      />
                      <div className="qimg-url-actions">
                        <button
                          type="button"
                          className="btn btn--primary btn--sm"
                          onClick={() => handleUrlSubmit(q.id)}
                          disabled={uploadingId === q.id || !urlInputValue.trim()}
                        >
                          {uploadingId === q.id ? <Loader2 size={14} className="spin" /> : 'Lưu URL'}
                        </button>
                        <button
                          type="button"
                          className="btn btn--ghost btn--sm"
                          onClick={() => setUrlInputId(null)}
                        >
                          Hủy
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="form-actions" style={{ marginTop: '16px' }}>
          <button type="button" className="btn btn--primary" onClick={onClose}>
            Đóng
          </button>
        </div>
      </div>
    </Modal>
  )
}
