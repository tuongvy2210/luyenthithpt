import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { examApi } from '../api/examApi'
import { getErrorMessage } from '../api/client'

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
        <Link to={`/de-thi/${id}`} className="btn btn--ghost">← Về trang đề thi</Link>
      </div>
    )
  }
  if (!result) return <div className="page-loading">Đang tải kết quả...</div>

  const percent = Math.round((result.correctCount / result.totalQuestions) * 100)
  const wrongCount = result.totalQuestions - result.correctCount
  const minutes = Math.floor(result.durationSeconds / 60)
  const seconds = result.durationSeconds % 60

  return (
    <div className="container exam-result">
      <div className="card exam-result__summary">
        <span className="exam-result__label">Kết quả bài làm</span>
        <h1 className="exam-result__exam-title">{result.examTitle}</h1>

        <div className={`score-circle ${percent >= 50 ? 'is-pass' : 'is-fail'}`}>
          <strong>{result.score}</strong>
          <span>/ {result.totalScore} điểm</span>
        </div>

        <div className="exam-result__stats">
          <div><strong className="text-success">{result.correctCount}</strong><span>Câu đúng</span></div>
          <div><strong className="text-danger">{wrongCount}</strong><span>Câu sai</span></div>
          <div><strong>{result.totalQuestions}</strong><span>Tổng số câu</span></div>
          <div><strong>{minutes}p{String(seconds).padStart(2, '0')}s</strong><span>Thời gian làm</span></div>
        </div>

        <div className="exam-result__actions">
          <Link to={`/de-thi/${id}`} className="btn btn--ghost">Làm lại đề này</Link>
          <Link to="/kho-de-thi" className="btn btn--ghost">Về kho đề thi</Link>
          <button className="btn btn--primary" onClick={() => setShowReview((s) => !s)}>
            {showReview ? 'Ẩn lời giải chi tiết' : 'Xem lời giải chi tiết'}
          </button>
        </div>
      </div>

      {showReview && (
        <div className="exam-review">
          {result.questions.map((q) => (
            <div key={q.id} className={`card exam-review__item ${q.isCorrect ? 'is-correct' : 'is-wrong'}`}>
              <div className="exam-review__head">
                <span>Câu {q.order}</span>
                <span className={`tag ${q.isCorrect ? 'tag--success' : 'tag--danger'}`}>
                  {q.isCorrect ? 'Đúng' : q.selectedKey ? 'Sai' : 'Chưa trả lời'}
                </span>
              </div>
              <p className="exam-review__content">{q.content}</p>
              <div className="exam-review__options">
                {q.options.map((opt) => {
                  const isCorrectOpt = opt.key === q.correctKey
                  const isSelectedOpt = opt.key === q.selectedKey
                  return (
                    <div
                      key={opt.key}
                      className={`option-card option-card--static ${isCorrectOpt ? 'is-correct' : ''} ${isSelectedOpt && !isCorrectOpt ? 'is-wrong' : ''}`}
                    >
                      <span className="option-card__key">{opt.key}</span>
                      <span>{opt.text}</span>
                      {isSelectedOpt && <span className="option-card__badge">Bạn chọn</span>}
                      {isCorrectOpt && <span className="option-card__badge option-card__badge--correct">Đáp án đúng</span>}
                    </div>
                  )
                })}
              </div>
              <p className="exam-review__explanation">💡 {q.explanation}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
