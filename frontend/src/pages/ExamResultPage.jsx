import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { examApi } from '../api/examApi'
import { getErrorMessage } from '../api/client'
import { ArrowLeft, PartyPopper, ThumbsUp, Dumbbell } from 'lucide-react'
import MathText from '../components/MathText'

export default function ExamResultPage() {
  const { id, attemptId } = useParams()
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')
  const [showReview, setShowReview] = useState(false)

  useEffect(() => {
    let cancelled = false
    examApi.attempt(attemptId)
      .then((res) => !cancelled && setResult(res))
      .catch((err) => !cancelled && setError(getErrorMessage(err)))
    return () => { cancelled = true }
  }, [attemptId])

  if (error) {
    return (
      <div className="container exam-detail">
        <div className="alert alert--error">{error}</div>
        <Link to={`/exams/${id}`} className="btn btn--ghost"><ArrowLeft size={16} className="ico" /> Về trang đề thi</Link>
      </div>
    )
  }
  if (!result) return <div className="page-loading">Đang tải kết quả...</div>

  const percent = Math.round((result.score / result.totalScore) * 100)
  const minutes = Math.floor(result.durationSeconds / 60)
  const seconds = result.durationSeconds % 60

  return (
    <div className="container exam-result">
      <div className="card exam-result__summary">
        <span className="exam-result__label">Kết quả bài làm</span>
        <span className="exam-result__verdict">
          {percent >= 80 ? <PartyPopper size={22} /> : percent >= 50 ? <ThumbsUp size={22} /> : <Dumbbell size={22} />}
          {percent >= 80 ? 'Xuất sắc!' : percent >= 50 ? 'Làm tốt lắm!' : 'Cố gắng thêm nhé!'}
        </span>
        <h1 className="exam-result__exam-title">{result.examTitle}</h1>

        <div className={`score-circle ${percent >= 50 ? 'is-pass' : 'is-fail'}`} style={{ '--pct': `${percent}%` }}>
          <strong>{result.score}</strong>
          <span>/ {result.totalScore} điểm</span>
        </div>

        <div className="exam-result__parts" style={{ gridTemplateColumns: `repeat(${result.partScores.filter((p) => p.max > 0).length || 1}, 1fr)` }}>
          {result.partScores.filter((p) => p.max > 0).map((p) => (
            <div key={p.key}>
              <strong>{p.earned}<span className="text-muted">/{p.max}</span></strong>
              <span>{p.label}</span>
            </div>
          ))}
        </div>

        <div className="exam-result__stats">
          <div><strong className="text-success">{result.correctCount}</strong><span>Câu đúng hoàn toàn</span></div>
          <div><strong>{result.totalQuestions}</strong><span>Tổng số câu</span></div>
          <div><strong>{minutes}p{String(seconds).padStart(2, '0')}s</strong><span>Thời gian làm</span></div>
          <div><strong>{percent}%</strong><span>Tỉ lệ điểm</span></div>
        </div>

        <div className="exam-result__actions">
          <Link to={`/exams/${id}`} className="btn btn--ghost">Làm lại đề này</Link>
          <Link to="/exams" className="btn btn--ghost">Về kho đề thi</Link>
          <button className="btn btn--primary" onClick={() => setShowReview((s) => !s)}>
            {showReview ? 'Ẩn toàn bộ đáp án' : 'Xem toàn bộ đáp án'}
          </button>
        </div>
      </div>

      {showReview && (
        <div className="exam-review">
          {result.parts.filter((part) => part.questions.length > 0).map((part) => (
            <div key={part.key}>
              <h2 className="exam-review__part-title">{part.label}</h2>
              {part.questions.map((q) => (
                <ReviewQuestion
                  key={q.id}
                  q={q}
                  type={q.type || part.type}
                />
              ))}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

function ExplanationBox({ q }) {
  return q.explanation ? (
    <div className="exam-review__explanation">
      <strong>Lời giải:</strong> <MathText text={q.explanation} />
    </div>
  ) : null
}

export function ReviewQuestion({ q, type }) {
  const imageElement = q.imageUrl && (
    <div className="exam-review__image-wrap">
      <img src={q.imageUrl} alt={`Hình minh họa câu ${q.order}`} className="exam-review__image" loading="lazy" />
    </div>
  )

  if (type === 'MCQ') {
    return (
      <div className={`card exam-review__item ${q.isCorrect ? 'is-correct' : 'is-wrong'}`}>
        <ReviewHead order={q.order} ok={q.isCorrect} points={`${q.earnedPoints}/${q.maxPoints}đ`} />
        <MathText text={q.content} as="p" className="exam-review__content" />
        {imageElement}
        <div className="exam-review__options">
          {q.options.map((opt) => {
            const isCorrectOpt = opt.key === q.correctKey
            const isSelectedOpt = opt.key === q.selected
            return (
              <div key={opt.key} className={`option-card option-card--static ${isCorrectOpt ? 'is-correct' : ''} ${isSelectedOpt && !isCorrectOpt ? 'is-wrong' : ''}`}>
                <span className="option-card__key">{opt.key}</span>
                <span><MathText text={opt.text} /></span>
                {isSelectedOpt && <span className={`option-card__badge ${isCorrectOpt ? 'option-card__badge--correct' : ''}`.trim()}>Bạn chọn</span>}
                {isCorrectOpt && <span className="option-card__badge option-card__badge--correct">Đáp án đúng</span>}
              </div>
            )
          })}
        </div>
        <ExplanationBox q={q} />
      </div>
    )
  }

  if (type === 'TRUE_FALSE') {
    const fullyCorrect = q.correctCount === 4
    return (
      <div className={`card exam-review__item ${fullyCorrect ? 'is-correct' : q.correctCount > 0 ? 'is-partial' : 'is-wrong'}`}>
        <ReviewHead order={q.order} ok={fullyCorrect} partial={!fullyCorrect && q.correctCount > 0}
          points={`${q.earnedPoints}/${q.maxPoints}đ`} />
        <p className="exam-review__content"><MathText text={q.content} /></p>
        {imageElement}
        <div className="statement-list">
          {q.statements.map((st) => {
            const userValue = q.selected?.[st.key]
            const isRight = userValue === q.correct[st.key]
            return (
              <div key={st.key} className={`statement-row statement-row--static ${isRight ? 'is-right' : 'is-wrong'}`}>
                <span className="statement-row__key">{st.key})</span>
                <span className="statement-row__text"><MathText text={st.text} /></span>
                <span className="statement-row__result">
                  Bạn chọn: <strong>{userValue === undefined ? '—' : userValue ? 'Đúng' : 'Sai'}</strong>
                  {!isRight && <> · Đáp án: <strong>{q.correct[st.key] ? 'Đúng' : 'Sai'}</strong></>}
                </span>
              </div>
            )
          })}
        </div>
        <ExplanationBox q={q} />
      </div>
    )
  }

  // SHORT_ANSWER
  return (
    <div className={`card exam-review__item ${q.isCorrect ? 'is-correct' : 'is-wrong'}`}>
      <ReviewHead order={q.order} ok={q.isCorrect} points={`${q.earnedPoints}/${q.maxPoints}đ`} />
      <MathText text={q.content} as="p" className="exam-review__content" />
      {imageElement}
      <div className="short-answer-review">
        <span>Bạn trả lời: <strong>{q.selected || '—'}</strong></span>
        {!q.isCorrect && <span>Đáp án đúng: <strong>{q.correctAnswer}</strong></span>}
      </div>
      <ExplanationBox q={q} />
    </div>
  )
}

function ReviewHead({ order, ok, partial, points }) {
  return (
    <div className="exam-review__head">
      <span>Câu {order}</span>
      <span className="exam-review__head-right">
        <span className={`tag ${ok ? 'tag--success' : partial ? 'tag--warning' : 'tag--danger'}`}>
          {ok ? 'Đúng' : partial ? 'Đúng một phần' : 'Sai'}
        </span>
        <span className="exam-review__points">{points}</span>
      </span>
    </div>
  )
}
