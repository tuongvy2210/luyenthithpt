import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { examApi, STATEMENT_LETTERS } from '../api/examApi'
import { getErrorMessage } from '../api/client'
import ConfirmDialog from '../components/ConfirmDialog'
import MathText from '../components/MathText'
import { Timer, Flag, ArrowLeft, ArrowRight } from 'lucide-react'

function formatTime(totalSeconds) {
  const s = Math.max(0, totalSeconds)
  const m = Math.floor(s / 60)
  const sec = s % 60
  return `${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`
}

/** Da tra loi hay chua, tuy theo loai cau (MCQ / TRUE_FALSE / SHORT_ANSWER) */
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

// Doi sang de khac thi lam moi toan bo man hinh: khong giu lai vi tri cau, cau tra loi, dong ho cua de truoc
export default function ExamTakingPage() {
  const { id } = useParams()
  return <ExamTaking key={id} id={id} />
}

function ExamTaking({ id }) {
  const navigate = useNavigate()

  const [exam, setExam] = useState(null)
  const [parts, setParts] = useState(null)
  const [error, setError] = useState('') // loi tai de: khong co gi de hien thi
  const [submitError, setSubmitError] = useState('') // loi nop bai: van giu man hinh va cau tra loi de nop lai
  const [answers, setAnswers] = useState({})
  const [flagged, setFlagged] = useState(() => new Set())
  const [current, setCurrent] = useState(0)
  const [secondsLeft, setSecondsLeft] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const [navOpen, setNavOpen] = useState(false)
  const [showSubmitConfirm, setShowSubmitConfirm] = useState(false)

  const startedAtRef = useRef(null)
  const submittedRef = useRef(false)

  useEffect(() => {
    let cancelled = false
    Promise.all([examApi.exam(id), examApi.questions(id)])
      .then(([examRes, partsRes]) => {
        if (cancelled) return
        setExam(examRes)
        setParts(partsRes.filter((p) => p.questions.length > 0))
        setSecondsLeft(examRes.durationMinutes * 60)
        startedAtRef.current = Date.now()
      })
      .catch((err) => !cancelled && setError(getErrorMessage(err)))
    return () => { cancelled = true }
  }, [id])

  // Danh sach cau hoi phang de dieu huong tung cau, van giu nhan "Phan - so thu tu" rieng
  const flatQuestions = useMemo(() => {
    if (!parts) return []
    return parts.flatMap((part) => part.questions.map((q) => ({ ...q, partLabel: part.label })))
  }, [parts])

  const doSubmit = useCallback(async () => {
    if (submittedRef.current) return
    submittedRef.current = true
    setSubmitting(true)
    setSubmitError('')
    // Nop lai sau khi het gio (do mat mang) thi thoi gian lam van chi tinh den luc het gio
    const durationSeconds = Math.min(Math.round((Date.now() - startedAtRef.current) / 1000), exam.durationMinutes * 60)
    try {
      const result = await examApi.submit(id, answers, durationSeconds)
      navigate(`/exams/${id}/results/${result.attemptId}`, { replace: true })
    } catch (err) {
      submittedRef.current = false
      setSubmitting(false)
      setShowSubmitConfirm(false)
      setSubmitError(getErrorMessage(err))
    }
  }, [id, answers, exam, navigate])

  // Dem nguoc thoi gian, tu dong nop khi het gio
  useEffect(() => {
    if (secondsLeft === null || flatQuestions.length === 0) return
    if (secondsLeft <= 0) { doSubmit(); return }
    const timer = setTimeout(() => setSecondsLeft((s) => s - 1), 1000)
    return () => clearTimeout(timer)
  }, [secondsLeft, doSubmit, flatQuestions.length])

  // Canh bao neu roi trang khi dang lam dang do
  useEffect(() => {
    const onBeforeUnload = (e) => {
      if (submittedRef.current) return
      e.preventDefault()
      e.returnValue = ''
    }
    window.addEventListener('beforeunload', onBeforeUnload)
    return () => window.removeEventListener('beforeunload', onBeforeUnload)
  }, [])

  const total = flatQuestions.length
  const answeredCount = flatQuestions.filter((q) => answerStatus(q, answers[q.id]) === 'answered').length

  // Het gio thi khoa bai: nop loi van nop lai duoc nhung khong sua cau tra loi nua
  const timeUp = secondsLeft !== null && secondsLeft <= 0
  const updateAnswers = (updater) => { if (!timeUp) setAnswers(updater) }
  const selectMcq = (qid, key) => updateAnswers((prev) => ({ ...prev, [qid]: key }))
  const selectStatement = (qid, key, value) =>
    updateAnswers((prev) => ({ ...prev, [qid]: { ...(prev[qid] || {}), [key]: value } }))
  const setShortAnswer = (qid, value) => updateAnswers((prev) => ({ ...prev, [qid]: value }))

  const toggleFlag = (qid) => {
    setFlagged((prev) => {
      const next = new Set(prev)
      next.has(qid) ? next.delete(qid) : next.add(qid)
      return next
    })
  }

  const onSubmitClick = () => setShowSubmitConfirm(true)

  const statusOf = useCallback((q) => answerStatus(q, answers[q.id]), [answers])

  if (error) {
    return <div className="container exam-taking__error"><div className="alert alert--error">{error}</div></div>
  }
  if (!exam || !parts) {
    return <div className="page-loading">Đang tải đề thi...</div>
  }

  if (total === 0) {
    return (
      <div className="container exam-taking__error">
        <div className="alert alert--error">Đề thi này chưa có câu hỏi.</div>
        <Link to={`/exams/${id}`} className="btn btn--primary">Quay lại đề thi</Link>
      </div>
    )
  }

  const q = flatQuestions[current]
  const low = secondsLeft <= 300

  return (
    <div className="exam-taking">
      <header className="exam-taking__header">
        <div className="exam-taking__title">
          <strong>{exam.title}</strong>
          <span>{answeredCount}/{total} câu đã trả lời</span>
        </div>
        <div className={`exam-taking__timer ${low ? 'is-low' : ''}`}><Timer size={18} className="ico" /> {formatTime(secondsLeft)}</div>
        <button className="btn btn--ghost exam-taking__nav-toggle" onClick={() => setNavOpen((o) => !o)}>
          Danh sách câu
        </button>
        <button className="btn btn--primary" onClick={onSubmitClick} disabled={submitting}>
          {submitting ? 'Đang nộp...' : 'Nộp bài'}
        </button>
      </header>

      {submitError && (
        <div className="alert alert--error exam-taking__submit-error" role="alert">
          <span>
            <strong>Chưa nộp được bài: {submitError}.</strong>{' '}
            {timeUp ? 'Đã hết giờ làm bài, câu trả lời của bạn vẫn còn.' : 'Câu trả lời của bạn vẫn còn, bạn có thể làm tiếp.'}{' '}
            Đừng tải lại hoặc đóng trang, hãy kiểm tra mạng rồi nộp lại.
          </span>
          <button type="button" className="btn btn--primary btn--sm" onClick={doSubmit} disabled={submitting}>Nộp lại</button>
        </div>
      )}

      <div className="exam-taking__body">
        <main className="exam-taking__question card">
          <div className="exam-taking__question-head">
            <div>
              <span className="exam-taking__part-label">{q.partLabel}</span>
              <span className="exam-taking__order">Câu {q.order} <span className="text-muted">({current + 1}/{total})</span></span>
            </div>
            <button
              className={`flag-btn ${flagged.has(q.id) ? 'is-active' : ''}`}
              onClick={() => toggleFlag(q.id)}
            >
              <Flag size={14} fill={flagged.has(q.id) ? 'currentColor' : 'none'} className="ico" /> {flagged.has(q.id) ? 'Bỏ đánh dấu' : 'Đánh dấu xem lại'}
            </button>
          </div>
          <MathText text={q.content} as="p" className="exam-taking__content" />

          {q.imageUrl && (
            <div className="exam-taking__image-wrap">
              <img src={q.imageUrl} alt={`Hình minh họa câu ${q.order}`} className="exam-taking__image" loading="lazy" />
            </div>
          )}

          {q.type === 'MCQ' && (
            <div className="exam-taking__options">
              {q.options.map((opt) => (
                <label key={opt.key} className={`option-card ${answers[q.id] === opt.key ? 'is-selected' : ''}`}>
                  <input type="radio" name={`q-${q.id}`} checked={answers[q.id] === opt.key}
                    onChange={() => selectMcq(q.id, opt.key)} hidden />
                  <span className="option-card__key">{opt.key}</span>
                  <span><MathText text={opt.text} /></span>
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
                    <span className="statement-row__text"><MathText text={st.text} /></span>
                    <div className="statement-row__choice">
                      <button
                        className={`tf-btn ${value === true ? 'is-selected is-true' : ''}`}
                        onClick={() => selectStatement(q.id, st.key, true)}
                      >
                        Đúng
                      </button>
                      <button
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
            <button className="btn btn--ghost" disabled={current === 0}
              onClick={() => setCurrent((c) => c - 1)}>
              <ArrowLeft size={16} className="ico" /> Câu trước
            </button>
            <button className="btn btn--ghost" disabled={current === total - 1}
              onClick={() => setCurrent((c) => c + 1)}>
              Câu sau <ArrowRight size={16} className="ico" />
            </button>
          </div>
        </main>

        <aside className={`exam-taking__sidebar card ${navOpen ? 'is-open' : ''}`}>
          <div className="exam-taking__legend">
            <span><i className="dot dot--answered" /> Đã làm</span>
            <span><i className="dot dot--partial" /> Làm dở</span>
            <span><i className="dot dot--flagged" /> Đánh dấu</span>
            <span><i className="dot dot--empty" /> Chưa làm</span>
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
                      key={item.id}
                      className={`question-grid__item status-${st} ${idx === current ? 'is-current' : ''}`}
                      onClick={() => { setCurrent(idx); setNavOpen(false) }}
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

      {showSubmitConfirm && (
        <ConfirmDialog
          title="Nộp bài"
          message={total - answeredCount > 0
            ? `Bạn còn ${total - answeredCount} câu chưa trả lời đầy đủ. Vẫn nộp bài?`
            : 'Nộp bài làm của bạn?'}
          confirmLabel="Nộp bài"
          loading={submitting}
          onConfirm={doSubmit}
          onCancel={() => setShowSubmitConfirm(false)}
        />
      )}
    </div>
  )
}
