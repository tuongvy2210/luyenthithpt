import { useCallback, useEffect, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { ArrowLeft, RotateCcw, Send } from 'lucide-react'
import { analyticsApi } from '../api/analyticsApi'
import { getErrorMessage } from '../api/client'
import { ReviewQuestion } from './ExamResultPage'
import MathText from '../components/MathText'

const DIFFICULTY_LABELS = { EASY: 'Dễ', MEDIUM: 'Trung bình', HARD: 'Khó' }

/** Luyen tap nhanh theo chu de: boc ngau nhien cau hoi cua chu de, cham ngay va xem loi giai (khong luu lich su) */
export default function TopicPracticePage() {
  const { topicId } = useParams()
  const [params] = useSearchParams()
  const difficulty = params.get('difficulty') || ''
  const count = params.get('count') || ''
  const subject = params.get('subject') || ''

  const [session, setSession] = useState(null)
  const [answers, setAnswers] = useState({})
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  const load = useCallback(() => {
    let cancelled = false
    setLoading(true)
    setError('')
    setSession(null)
    setResult(null)
    setAnswers({})
    analyticsApi.startPractice({ topic: topicId, difficulty, count })
      .then((res) => !cancelled && setSession(res))
      .catch((err) => !cancelled && setError(getErrorMessage(err)))
      .finally(() => !cancelled && setLoading(false))
    window.scrollTo(0, 0)
    return () => { cancelled = true }
  }, [topicId, difficulty, count])

  useEffect(() => load(), [load])

  const setAnswer = (id, value) => setAnswers((a) => ({ ...a, [id]: value }))
  const setStatement = (id, key, value) => setAnswers((a) => ({ ...a, [id]: { ...(a[id] || {}), [key]: value } }))

  const isAnswered = (q) => {
    const a = answers[q.id]
    if (q.type === 'MCQ') return !!a
    if (q.type === 'TRUE_FALSE') return !!a && Object.keys(a).length > 0
    return a !== undefined && String(a).trim() !== ''
  }
  const answeredCount = session ? session.questions.filter(isAnswered).length : 0

  const submit = async () => {
    setSubmitting(true)
    setError('')
    try {
      const res = await analyticsApi.checkPractice({ topicId: Number(topicId), questionIds: session.questions.map((q) => q.id), answers })
      setResult(res)
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setSubmitting(false)
    }
  }

  const backLink = (
    <Link to={subject ? `/analytics?subject=${subject}` : '/analytics'} className="back-link">
      <ArrowLeft size={16} className="ico" /> Phân tích học tập
    </Link>
  )

  if (loading) return <div className="page-loading">Đang chuẩn bị bài luyện tập...</div>
  if (error && !session) {
    return (
      <div className="container exam-detail">
        <div className="alert alert--error">{error}</div>
        {backLink}
      </div>
    )
  }

  const total = session.questions.length
  const percent = result ? Math.round((result.correctCount / result.totalQuestions) * 100) : 0

  return (
    <div className="container topic-practice">
      {backLink}
      <div className="page-banner">
        <h1 className="page-banner__title">Luyện tập: {session.topic.name}</h1>
        <p className="page-banner__desc">
          {total} câu ngẫu nhiên{session.difficulty ? ` · ưu tiên mức ${DIFFICULTY_LABELS[session.difficulty]}` : ''}.
          Kết quả sẽ được tính vào phân tích học tập của bạn.
        </p>
      </div>

      {error && <div className="alert alert--error">{error}</div>}

      {result ? (
        <>
          <div className="card exam-result__summary">
            <span className="exam-result__label">Kết quả luyện tập</span>
            <div className={`score-circle ${percent >= 50 ? 'is-pass' : 'is-fail'}`} style={{ '--pct': `${percent}%` }}>
              <strong>{result.correctCount}</strong>
              <span>/ {result.totalQuestions} câu đúng</span>
            </div>
            <div className="exam-result__actions">
              <button className="btn btn--primary" onClick={load}><RotateCcw size={16} className="ico" /> Luyện bộ câu khác</button>
              <Link to={subject ? `/analytics?subject=${subject}` : '/analytics'} className="btn btn--ghost">Về phân tích học tập</Link>
            </div>
          </div>
          <div className="exam-review">
            {result.questions.map((q) => (
              <ReviewQuestion
                key={q.id}
                q={q}
                type={q.type}
              />
            ))}
          </div>
        </>
      ) : (
        <>
          <div className="topic-practice__list">
            {session.questions.map((q) => (
              <div key={q.id} className="card topic-practice__q">
                <span className="topic-practice__no">Câu {q.order}</span>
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
                          onChange={() => setAnswer(q.id, opt.key)} hidden />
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
                            <button type="button" className={`tf-btn ${value === true ? 'is-selected is-true' : ''}`}
                              onClick={() => setStatement(q.id, st.key, true)}>Đúng</button>
                            <button type="button" className={`tf-btn ${value === false ? 'is-selected is-false' : ''}`}
                              onClick={() => setStatement(q.id, st.key, false)}>Sai</button>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                )}

                {q.type === 'SHORT_ANSWER' && (
                  <div className="short-answer">
                    <input className="input short-answer__input" inputMode="decimal" placeholder="Nhập đáp án (dạng số)"
                      value={answers[q.id] ?? ''} onChange={(e) => setAnswer(q.id, e.target.value)} />
                  </div>
                )}
              </div>
            ))}
          </div>

          <div className="topic-practice__bar">
            <span>Đã trả lời {answeredCount}/{total} câu</span>
            <button className="btn btn--primary btn--lg" onClick={submit} disabled={submitting || answeredCount === 0}>
              <Send size={16} className="ico" /> {submitting ? 'Đang chấm...' : 'Nộp bài & xem đáp án'}
            </button>
          </div>
        </>
      )}

    </div>
  )
}
