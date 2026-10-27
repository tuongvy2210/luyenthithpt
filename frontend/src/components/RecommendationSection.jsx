import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, CalendarDays, Check, Lightbulb, Sparkles } from 'lucide-react'
import { analyticsApi } from '../api/analyticsApi'
import { getErrorMessage } from '../api/client'

const DIFFICULTY_LABELS = { EASY: 'Dễ', MEDIUM: 'Trung bình', HARD: 'Khó' }
const TYPE_CLASS = {
  REVIEW_THEORY: 'rec-type--red', PRACTICE: 'rec-type--amber', CHALLENGE: 'rec-type--green', EXPLORE: 'rec-type--blue',
}
const TOP_COUNT = 4

function loadDone(subject) {
  try { return JSON.parse(localStorage.getItem(`plan-done:${subject}`)) || [] } catch { return [] }
}

/** Khuyen nghi on tap (Recommendation Engine, rule-based) + lo trinh 7 ngay cho mot mon */
export default function RecommendationSection({ subject }) {
  const [recs, setRecs] = useState(null)
  const [plan, setPlan] = useState(null)
  const [done, setDone] = useState([])
  const [planLoading, setPlanLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    setRecs(null)
    setPlan(null)
    setError('')
    setDone(loadDone(subject))
    analyticsApi.recommendations(subject)
      .then((res) => !cancelled && setRecs(res))
      .catch((err) => !cancelled && setError(getErrorMessage(err)))
    return () => { cancelled = true }
  }, [subject])

  const createPlan = async () => {
    setPlanLoading(true)
    setError('')
    try {
      setPlan(await analyticsApi.generatePlan(subject))
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setPlanLoading(false)
    }
  }

  const toggleDay = (day) => {
    const next = done.includes(day) ? done.filter((d) => d !== day) : [...done, day]
    setDone(next)
    try { localStorage.setItem(`plan-done:${subject}`, JSON.stringify(next)) } catch { /* bo qua */ }
  }

  return (
    <>
      <section className="an-section">
        <div className="an-section__head">
          <h2><Lightbulb size={20} className="ico" /> Khuyến nghị ôn tập cho bạn</h2>
          <p>Xếp theo điểm ưu tiên: mức thành thạo, thời gian chưa ôn, xu hướng gần đây và các câu khó.</p>
        </div>
        {error && <div className="alert alert--error">{error}</div>}
        {!recs ? (
          <div className="practice-row practice-row--skeleton" />
        ) : (
          <div className="rec-grid">
            {recs.slice(0, TOP_COUNT).map((r, i) => (
              <div key={r.topicId} className="rec-card">
                <div className="rec-card__top">
                  <span className="rec-card__rank">{i + 1}</span>
                  <strong>{r.topicName}</strong>
                  <span className="rec-card__score" title="Điểm ưu tiên">{r.priorityScore}</span>
                </div>
                <span className={`rec-type ${TYPE_CLASS[r.recommendationType]}`}>{r.recommendationLabel}</span>
                <ul className="rec-card__reasons">
                  {r.reasons.map((reason) => <li key={reason}>{reason}</li>)}
                </ul>
                <div className="rec-card__foot">
                  <span>{r.suggestedQuestions} câu · mức {DIFFICULTY_LABELS[r.suggestedDifficulty]}</span>
                  <Link to={`/practice/topic/${r.topicId}?difficulty=${r.suggestedDifficulty}&count=${r.suggestedQuestions}&subject=${subject}`} className="rec-card__go">
                    Luyện ngay <ArrowRight size={14} className="ico" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="an-section">
        <div className="an-section__head">
          <h2><CalendarDays size={20} className="ico" /> Lộ trình ôn tập 7 ngày</h2>
          <p>Tự động sắp xếp từ các chủ đề ưu tiên cao nhất.</p>
        </div>
        {!plan ? (
          <button className="btn btn--primary" onClick={createPlan} disabled={planLoading || !recs}>
            <Sparkles size={16} className="ico" /> {planLoading ? 'Đang tạo...' : 'Tạo lộ trình cho tôi'}
          </button>
        ) : (
          <>
            <div className="plan-progress">
              <div className="an-bar"><span style={{ width: `${(done.length / plan.days.length) * 100}%`, background: 'var(--success)' }} /></div>
              <span>{done.length}/{plan.days.length} ngày hoàn thành</span>
            </div>
            <ol className="plan-list">
              {plan.days.map((d) => {
                const finished = done.includes(d.day)
                return (
                  <li key={d.day} className={`plan-day ${finished ? 'is-done' : ''}`}>
                    <button type="button" className="plan-day__check" onClick={() => toggleDay(d.day)}
                      aria-label={finished ? 'Bỏ đánh dấu hoàn thành' : 'Đánh dấu hoàn thành'}>
                      {finished ? <Check size={16} /> : d.day}
                    </button>
                    <div className="plan-day__body">
                      <span className="plan-day__label">Ngày {d.day}</span>
                      <strong>{d.topicName}</strong>
                      <span>{d.activity}{d.difficulty ? ` · mức ${DIFFICULTY_LABELS[d.difficulty]}` : ''}</span>
                    </div>
                  </li>
                )
              })}
            </ol>
            <button className="link-btn" onClick={createPlan} disabled={planLoading}>Tạo lại lộ trình</button>
          </>
        )}
      </section>
    </>
  )
}
