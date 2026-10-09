import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { examApi } from '../api/examApi'
import { getErrorMessage } from '../api/client'

function formatTime(totalSeconds) {
  const s = Math.max(0, totalSeconds)
  const m = Math.floor(s / 60)
  const sec = s % 60
  return `${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`
}

export default function ExamTakingPage() {
  const { id } = useParams()
  const navigate = useNavigate()

  const [exam, setExam] = useState(null)
  const [questions, setQuestions] = useState(null)
  const [error, setError] = useState('')
  const [answers, setAnswers] = useState({})
  const [flagged, setFlagged] = useState(() => new Set())
  const [current, setCurrent] = useState(0)
  const [secondsLeft, setSecondsLeft] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const [navOpen, setNavOpen] = useState(false)

  const startedAtRef = useRef(null)
  const submittedRef = useRef(false)

  useEffect(() => {
    let cancelled = false
    Promise.all([examApi.exam(id), examApi.questions(id)])
      .then(([examRes, questionsRes]) => {
        if (cancelled) return
        setExam(examRes)
        setQuestions(questionsRes)
        setSecondsLeft(examRes.durationMinutes * 60)
        startedAtRef.current = Date.now()
      })
      .catch((err) => !cancelled && setError(getErrorMessage(err)))
    return () => { cancelled = true }
  }, [id])

  const doSubmit = useCallback(async () => {
    if (submittedRef.current) return
    submittedRef.current = true
    setSubmitting(true)
    const durationSeconds = Math.round((Date.now() - startedAtRef.current) / 1000)
    try {
      const result = await examApi.submit(id, answers, durationSeconds)
      navigate(`/de-thi/${id}/ket-qua/${result.attemptId}`, { replace: true })
    } catch (err) {
      submittedRef.current = false
      setSubmitting(false)
      setError(getErrorMessage(err))
    }
  }, [id, answers, navigate])

  // Dem nguoc thoi gian, tu dong nop khi het gio
  useEffect(() => {
    if (secondsLeft === null) return
    if (secondsLeft <= 0) { doSubmit(); return }
    const timer = setTimeout(() => setSecondsLeft((s) => s - 1), 1000)
    return () => clearTimeout(timer)
  }, [secondsLeft, doSubmit])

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

  const answeredCount = Object.keys(answers).length
  const total = questions?.length ?? 0

  const selectAnswer = (questionId, key) => {
    setAnswers((prev) => ({ ...prev, [questionId]: key }))
  }

  const toggleFlag = (questionId) => {
    setFlagged((prev) => {
      const next = new Set(prev)
      next.has(questionId) ? next.delete(questionId) : next.add(questionId)
      return next
    })
  }

  const onSubmitClick = () => {
    const remaining = total - answeredCount
    const msg = remaining > 0
      ? `Bạn còn ${remaining} câu chưa trả lời. Vẫn nộp bài?`
      : 'Nộp bài làm của bạn?'
    if (window.confirm(msg)) doSubmit()
  }

  const statusOf = useMemo(() => (q) => {
    if (answers[q.id]) return 'answered'
    if (flagged.has(q.id)) return 'flagged'
    return 'empty'
  }, [answers, flagged])

  if (error) {
    return <div className="container exam-taking__error"><div className="alert alert--error">{error}</div></div>
  }
  if (!exam || !questions) {
    return <div className="page-loading">Đang tải đề thi...</div>
  }

  const q = questions[current]
  const low = secondsLeft <= 300

  return (
    <div className="exam-taking">
      <header className="exam-taking__header">
        <div className="exam-taking__title">
          <strong>{exam.title}</strong>
          <span>{answeredCount}/{total} câu đã trả lời</span>
        </div>
        <div className={`exam-taking__timer ${low ? 'is-low' : ''}`}>⏱ {formatTime(secondsLeft)}</div>
        <button className="btn btn--ghost exam-taking__nav-toggle" onClick={() => setNavOpen((o) => !o)}>
          Danh sách câu
        </button>
        <button className="btn btn--primary" onClick={onSubmitClick} disabled={submitting}>
          {submitting ? 'Đang nộp...' : 'Nộp bài'}
        </button>
      </header>

      <div className="exam-taking__body">
        <main className="exam-taking__question card">
          <div className="exam-taking__question-head">
            <span>Câu {q.order}/{total}</span>
            <button
              className={`flag-btn ${flagged.has(q.id) ? 'is-active' : ''}`}
              onClick={() => toggleFlag(q.id)}
            >
              {flagged.has(q.id) ? '★ Bỏ đánh dấu' : '☆ Đánh dấu xem lại'}
            </button>
          </div>
          <p className="exam-taking__content">{q.content}</p>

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
                  onChange={() => selectAnswer(q.id, opt.key)}
                  hidden
                />
                <span className="option-card__key">{opt.key}</span>
                <span>{opt.text}</span>
              </label>
            ))}
          </div>

          <div className="exam-taking__footer-nav">
            <button className="btn btn--ghost" disabled={current === 0}
              onClick={() => setCurrent((c) => c - 1)}>
              ← Câu trước
            </button>
            <button className="btn btn--ghost" disabled={current === total - 1}
              onClick={() => setCurrent((c) => c + 1)}>
              Câu sau →
            </button>
          </div>
        </main>

        <aside className={`exam-taking__sidebar card ${navOpen ? 'is-open' : ''}`}>
          <div className="exam-taking__legend">
            <span><i className="dot dot--answered" /> Đã làm</span>
            <span><i className="dot dot--flagged" /> Đánh dấu</span>
            <span><i className="dot dot--empty" /> Chưa làm</span>
          </div>
          <div className="question-grid">
            {questions.map((item, idx) => (
              <button
                key={item.id}
                className={`question-grid__item status-${statusOf(item)} ${idx === current ? 'is-current' : ''}`}
                onClick={() => { setCurrent(idx); setNavOpen(false) }}
              >
                {item.order}
              </button>
            ))}
          </div>
        </aside>
      </div>
    </div>
  )
}
