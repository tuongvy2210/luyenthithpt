import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { examApi, examAdminApi, EXAM_TYPE_LABELS, STATEMENT_LETTERS } from '../../api/examApi'
import { getErrorMessage } from '../../api/client'
import MathText from '../../components/MathText'
import { ArrowLeft, ArrowRight, Flag, Pencil } from 'lucide-react'

/** Đã trả lời hay chưa, tuỳ theo loại câu (MCQ / TRUE_FALSE / SHORT_ANSWER) */
function answerStatus(question, value) {
  if (question.type === 'MCQ') return value ? 'answered' : 'empty'
  if (question.type === 'TRUE_FALSE') {
    const count = value ? STATEMENT_LETTERS.filter((k) => typeof value[k] === 'boolean').length : 0
    if (count === 4) return 'answered'
    if (count > 0) return 'partial'
    return 'empty'
  }
  return typeof value === 'string' && value.trim() !== '' ? 'answered' : 'empty'
}

export default function AdminExamDetailPage() {
  const { id } = useParams()

  const [exam, setExam] = useState(null)
  const [parts, setParts] = useState(null)
  const [error, setError] = useState('')
  const [answers, setAnswers] = useState({})
  const [flagged, setFlagged] = useState(() => new Set())
  const [current, setCurrent] = useState(0)
  const [navOpen, setNavOpen] = useState(false)

  useEffect(() => {
    let cancelled = false
    setError('')
    Promise.all([examAdminApi.exam(id), examApi.questions(id)])
      .then(([examRes, partsRes]) => {
        if (cancelled) return
        setExam(examRes)
        setParts(partsRes.filter((p) => p.questions.length > 0))
        setCurrent(0)
      })
      .catch((err) => !cancelled && setError(getErrorMessage(err)))
    return () => {
      cancelled = true
    }
  }, [id])

  // Danh sách câu hỏi phẳng để điều hướng từng câu, vẫn giữ nhãn "Phần - số thứ tự" riêng
  const flatQuestions = useMemo(() => {
    if (!parts) return []
    return parts.flatMap((part) => part.questions.map((q) => ({ ...q, partLabel: part.label })))
  }, [parts])

  const total = flatQuestions.length
  const answeredCount = flatQuestions.filter((q) => answerStatus(q, answers[q.id]) === 'answered').length

  const selectMcq = (qid, key) => setAnswers((prev) => ({ ...prev, [qid]: key }))
  const selectStatement = (qid, key, value) =>
    setAnswers((prev) => ({ ...prev, [qid]: { ...(prev[qid] || {}), [key]: value } }))
  const setShortAnswer = (qid, value) => setAnswers((prev) => ({ ...prev, [qid]: value }))

  const toggleFlag = (qid) => {
    setFlagged((prev) => {
      const next = new Set(prev)
      next.has(qid) ? next.delete(qid) : next.add(qid)
      return next
    })
  }

  const statusOf = useCallback((q) => answerStatus(q, answers[q.id]), [answers])

  if (error) {
    return (
      <div className="admin-page">
        <div className="alert alert--error">{error}</div>
        <Link to="/admin/exams" className="btn btn--ghost">
          <ArrowLeft size={15} className="ico" /> Danh sách đề thi
        </Link>
      </div>
    )
  }

  if (!exam || !parts) {
    return <div className="page-loading">Đang tải đề thi...</div>
  }

  if (total === 0) {
    return (
      <div className="admin-page">
        <div className="exam-taking exam-taking--admin">
          <header className="exam-taking__header">
            <Link to="/admin/exams" className="btn btn--ghost">
              <ArrowLeft size={15} className="ico" /> Danh sách đề thi
            </Link>
            <div className="exam-taking__title">
              <strong>{exam.title}{exam.isPublished === false && <span className="tag tag--muted" style={{ marginLeft: 8 }}>Đang ẩn</span>}</strong>
              <span>Môn {exam.subjectName} · {EXAM_TYPE_LABELS[exam.examType] || exam.examType}</span>
            </div>
            <Link to={`/admin/exams/${exam.id}/edit`} className="btn btn--primary">
              <Pencil size={15} className="ico" /> Chỉnh sửa đề thi
            </Link>
          </header>
          <div className="card" style={{ padding: '48px 24px', textAlign: 'center' }}>
            <p className="text-muted" style={{ marginBottom: '16px' }}>
              Đề thi này hiện chưa có câu hỏi nào.
            </p>
            <Link to={`/admin/exams/${exam.id}/edit?tab=import`} className="btn btn--primary">
              Nhập câu hỏi cho đề thi
            </Link>
          </div>
        </div>
      </div>
    )
  }

  const q = flatQuestions[current] || flatQuestions[0]

  return (
    <div className="admin-page">
      <div className="exam-taking exam-taking--admin">
        <header className="exam-taking__header">
          <Link to="/admin/exams" className="btn btn--ghost">
            <ArrowLeft size={15} className="ico" /> Danh sách đề thi
          </Link>
          <div className="exam-taking__title">
            <strong>{exam.title}{exam.isPublished === false && <span className="tag tag--muted" style={{ marginLeft: 8 }}>Đang ẩn</span>}</strong>
            <span>
              Môn {exam.subjectName} · {EXAM_TYPE_LABELS[exam.examType] || exam.examType} · {answeredCount}/{total} câu đã trả lời
            </span>
          </div>
          <button
            type="button"
            className="btn btn--ghost exam-taking__nav-toggle"
            onClick={() => setNavOpen((o) => !o)}
          >
            Danh sách câu
          </button>
          <Link to={`/admin/exams/${exam.id}/edit`} className="btn btn--primary">
            <Pencil size={15} className="ico" /> Chỉnh sửa đề thi
          </Link>
        </header>

        <div className="exam-taking__body">
          <main className="exam-taking__question card">
            <div className="exam-taking__question-head">
              <div>
                <span className="exam-taking__part-label">{q.partLabel}</span>
                <span className="exam-taking__order">
                  Câu {q.order} <span className="text-muted">({current + 1}/{total})</span>
                </span>
              </div>
              <button
                type="button"
                className={`flag-btn ${flagged.has(q.id) ? 'is-active' : ''}`}
                onClick={() => toggleFlag(q.id)}
              >
                <Flag size={14} fill={flagged.has(q.id) ? 'currentColor' : 'none'} className="ico" />{' '}
                {flagged.has(q.id) ? 'Bỏ đánh dấu' : 'Đánh dấu xem lại'}
              </button>
            </div>

            <MathText text={q.content} as="p" className="exam-taking__content" />

            {q.imageUrl && (
              <div className="exam-taking__image-wrap">
                <img
                  src={q.imageUrl}
                  alt={`Hình minh họa câu ${q.order}`}
                  className="exam-taking__image"
                  loading="lazy"
                />
              </div>
            )}

            {q.type === 'MCQ' && (
              <div className="exam-taking__options">
                {q.options.map((opt) => (
                  <label
                    key={opt.key}
                    className={`option-card ${answers[q.id] === opt.key ? 'is-selected' : ''}`}
                  >
                    <input
                      type="radio"
                      name={`q-${q.id}`}
                      checked={answers[q.id] === opt.key}
                      onChange={() => selectMcq(q.id, opt.key)}
                      hidden
                    />
                    <span className="option-card__key">{opt.key}</span>
                    <span>
                      <MathText text={opt.text} />
                    </span>
                  </label>
                ))}
              </div>
            )}

            {q.type === 'TRUE_FALSE' && (
              <div className="statement-list">
                {q.statements.map((st) => {
                  const value = answers[q.id]?.[st.key]
                  return (
                    <div key={st.key} className="statement-row">
                      <span className="statement-row__key">{st.key})</span>
                      <span className="statement-row__text">
                        <MathText text={st.text} />
                      </span>
                      <div className="statement-row__choice">
                        <button
                          type="button"
                          className={`tf-btn ${value === true ? 'is-selected is-true' : ''}`}
                          onClick={() => selectStatement(q.id, st.key, true)}
                        >
                          Đúng
                        </button>
                        <button
                          type="button"
                          className={`tf-btn ${value === false ? 'is-selected is-false' : ''}`}
                          onClick={() => selectStatement(q.id, st.key, false)}
                        >
                          Sai
                        </button>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}

            {q.type === 'SHORT_ANSWER' && (
              <div className="short-answer">
                <label htmlFor={`sa-${q.id}`}>Đáp án của bạn</label>
                <input
                  id={`sa-${q.id}`}
                  className="input short-answer__input"
                  inputMode="decimal"
                  placeholder="Nhập đáp án (dạng số)"
                  value={answers[q.id] ?? ''}
                  onChange={(e) => setShortAnswer(q.id, e.target.value)}
                />
              </div>
            )}

            <div className="exam-taking__footer-nav">
              <button
                type="button"
                className="btn btn--ghost"
                disabled={current === 0}
                onClick={() => setCurrent((c) => c - 1)}
              >
                <ArrowLeft size={16} className="ico" /> Câu trước
              </button>
              <button
                type="button"
                className="btn btn--ghost"
                disabled={current === total - 1}
                onClick={() => setCurrent((c) => c + 1)}
              >
                Câu sau <ArrowRight size={16} className="ico" />
              </button>
            </div>
          </main>

          <aside className={`exam-taking__sidebar card ${navOpen ? 'is-open' : ''}`}>
            <div className="exam-taking__legend">
              <span>
                <i className="dot dot--answered" /> Đã làm
              </span>
              <span>
                <i className="dot dot--partial" /> Làm dở
              </span>
              <span>
                <i className="dot dot--flagged" /> Đánh dấu
              </span>
              <span>
                <i className="dot dot--empty" /> Chưa làm
              </span>
            </div>
            {parts.map((part) => (
              <div key={part.key} className="question-grid__part">
                <span className="question-grid__part-label">{part.key}</span>
                <div className="question-grid">
                  {part.questions.map((item) => {
                    const idx = flatQuestions.findIndex((f) => f.id === item.id)
                    const st = flagged.has(item.id) ? 'flagged' : statusOf(item)
                    return (
                      <button
                        type="button"
                        key={item.id}
                        className={`question-grid__item status-${st} ${idx === current ? 'is-current' : ''}`}
                        onClick={() => {
                          setCurrent(idx)
                          setNavOpen(false)
                        }}
                      >
                        {item.order}
                      </button>
                    )
                  })}
                </div>
              </div>
            ))}
          </aside>
        </div>
      </div>
    </div>
  )
}
