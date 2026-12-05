import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Bot, CalendarDays, Check, Lightbulb, Sparkles } from 'lucide-react'
import { analyticsApi } from '../api/analyticsApi'
import { getErrorMessage } from '../api/client'

const DIFFICULTY_LABELS = { EASY: 'Dễ', MEDIUM: 'Trung bình', HARD: 'Khó' }
const TYPE_CLASS = {
  REVIEW_THEORY: 'rec-type--red', PRACTICE: 'rec-type--amber', CHALLENGE: 'rec-type--green', EXPLORE: 'rec-type--blue',
}
const TOP_COUNT = 4

const DAY_OPTIONS = [3, 5, 7, 10, 14, 21, 30]
const EMPTY_FORM = { days: 7, minutesPerDay: '', examDate: '', targetScore: '', note: '' }

// Dien lai form theo rang buoc da chon khi tao lo trinh da luu
function formFromPlan(plan) {
  const o = plan?.options || {}
  return {
    days: DAY_OPTIONS.includes(o.days) ? o.days : EMPTY_FORM.days,
    minutesPerDay: o.minutesPerDay ?? '',
    examDate: o.examDate ?? '',
    targetScore: o.targetScore ?? '',
    note: o.note ?? '',
  }
}

const formatDateTime = (iso) => new Date(iso).toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit', year: 'numeric' })

function toOptions(form, refresh) {
  const opts = { days: Number(form.days), refresh }
  if (form.minutesPerDay) opts.minutesPerDay = Number(form.minutesPerDay)
  if (form.examDate) opts.examDate = form.examDate
  if (form.targetScore !== '') opts.targetScore = Number(form.targetScore)
  if (form.note.trim()) opts.note = form.note.trim()
  return opts
}

/** Khuyen nghi on tap (BKT + diem uu tien) + lo trinh ca nhan hoa (LLM sap xep, du phong rule-based) cho mot mon */
export default function RecommendationSection({ subject }) {
  const [recs, setRecs] = useState(null)
  const [plan, setPlan] = useState(null)
  const [done, setDone] = useState([])
  const [planLoading, setPlanLoading] = useState(false)
  const [planChecked, setPlanChecked] = useState(false) // da tai xong lo trinh da luu (neu co)
  const [form, setForm] = useState(EMPTY_FORM)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    setRecs(null)
    setPlan(null)
    setDone([])
    setForm(EMPTY_FORM)
    setPlanChecked(false)
    setError('')
    // Ban cu luu dau tick trong trinh duyet; nay da luu trong CSDL nen don di
    try { localStorage.removeItem(`plan-done:${subject}`) } catch { /* bo qua */ }
    analyticsApi.recommendations(subject)
      .then((res) => !cancelled && setRecs(res))
      .catch((err) => !cancelled && setError(getErrorMessage(err)))
    analyticsApi.latestPlan(subject)
      .then((saved) => {
        if (cancelled || !saved) return
        setPlan(saved)
        setDone(saved.doneDays || [])
        setForm(formFromPlan(saved))
      })
      .catch((err) => !cancelled && setError(getErrorMessage(err)))
      .finally(() => !cancelled && setPlanChecked(true))
    return () => { cancelled = true }
  }, [subject])

  const createPlan = async (refresh = false) => {
    setPlanLoading(true)
    setError('')
    try {
      const next = await analyticsApi.generatePlan(subject, toOptions(form, refresh))
      setPlan(next)
      setDone(next.doneDays || [])
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setPlanLoading(false)
    }
  }

  const setField = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }))
  const today = new Date()
  const minExamDate = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1).toLocaleDateString('en-CA')

  // Cap nhat ngay tren giao dien, luu vao CSDL; luu loi thi tra lai trang thai cu
  const toggleDay = async (day) => {
    const prev = done
    const next = done.includes(day) ? done.filter((d) => d !== day) : [...done, day].sort((a, b) => a - b)
    setDone(next)
    try {
      await analyticsApi.savePlanProgress(plan.id, next)
    } catch (err) {
      setDone(prev)
      setError(getErrorMessage(err))
    }
  }

  return (
    <>
      <section className="an-section">
        <div className="an-section__head">
          <h2><Lightbulb size={20} className="ico" /> Khuyến nghị ôn tập cho bạn</h2>
          <p>Xếp theo điểm ưu tiên: khả năng đã nắm chủ đề (mô hình BKT), thời gian chưa ôn, xu hướng gần đây và các câu khó.</p>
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
                {r.mastery !== null && r.mastery !== undefined && (
                  <div className="rec-card__mastery" title="Khả năng đã nắm chủ đề, ước lượng bằng mô hình BKT">
                    <span>Đã nắm chủ đề</span>
                    <div className="an-bar"><span style={{ width: `${r.mastery}%`, background: 'var(--primary)' }} /></div>
                    <strong>{r.mastery}%</strong>
                  </div>
                )}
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
          <h2><CalendarDays size={20} className="ico" /> Lộ trình ôn tập cá nhân hóa</h2>
          <p>AI sắp xếp lộ trình từ điểm ưu tiên và mức nắm chủ đề ở trên, theo thời gian và mong muốn của bạn.</p>
        </div>
        <form className="plan-form" onSubmit={(e) => { e.preventDefault(); createPlan(Boolean(plan)) }}>
          <div className="form-row">
            <div className="form-group">
              <label htmlFor="plan-days">Số ngày</label>
              <select id="plan-days" className="input" value={form.days} onChange={setField('days')}>
                {DAY_OPTIONS.map((d) => <option key={d} value={d}>{d} ngày</option>)}
              </select>
            </div>
            <div className="form-group">
              <label htmlFor="plan-minutes">Phút học mỗi ngày</label>
              <input id="plan-minutes" className="input" type="number" min="15" max="300" step="5" placeholder="Ví dụ: 60"
                value={form.minutesPerDay} onChange={setField('minutesPerDay')} />
            </div>
            <div className="form-group">
              <label htmlFor="plan-exam">Ngày thi</label>
              <input id="plan-exam" className="input" type="date" min={minExamDate} value={form.examDate} onChange={setField('examDate')} />
            </div>
            <div className="form-group">
              <label htmlFor="plan-target">Điểm mục tiêu</label>
              <input id="plan-target" className="input" type="number" min="0" max="10" step="0.25" placeholder="Ví dụ: 8"
                value={form.targetScore} onChange={setField('targetScore')} />
            </div>
          </div>
          <div className="form-group">
            <label htmlFor="plan-note">Mong muốn của bạn (tùy chọn)</label>
            <input id="plan-note" className="input" maxLength={300} placeholder="Ví dụ: tuần này mình bận thứ 4, muốn học nhẹ hơn"
              value={form.note} onChange={setField('note')} />
          </div>
          <button type="submit" className="btn btn--primary" disabled={planLoading || !recs || !planChecked}>
            <Sparkles size={16} className="ico" /> {planLoading ? 'Đang tạo lộ trình...' : plan ? 'Tạo lại lộ trình' : 'Tạo lộ trình cho tôi'}
          </button>
        </form>
        {plan && (
          <>
            <div className="plan-meta">
              <span className={`plan-source ${plan.source === 'AI' ? 'plan-source--ai' : ''}`}>
                {plan.source === 'AI' ? <><Bot size={14} className="ico" /> AI sắp xếp</> : 'Lộ trình mẫu theo điểm ưu tiên'}
              </span>
              <span>{plan.totalDays} ngày</span>
              {plan.createdAt && <span>Tạo lúc {formatDateTime(plan.createdAt)}</span>}
            </div>
            {plan.notice && <div className="alert alert--info">{plan.notice}</div>}
            {plan.summary && <p className="plan-summary">{plan.summary}</p>}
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
                      {d.reason && <span className="plan-day__reason">{d.reason}</span>}
                    </div>
                    {d.topicId && (
                      <Link className="plan-day__go" to={`/practice/topic/${d.topicId}?difficulty=${d.difficulty || 'MEDIUM'}&count=${Math.min(30, d.questionCount || 10)}&subject=${subject}`}>
                        Luyện <ArrowRight size={14} className="ico" />
                      </Link>
                    )}
                  </li>
                )
              })}
            </ol>
            {plan.tips?.length > 0 && (
              <div className="plan-tips">
                <strong><Lightbulb size={16} className="ico" /> Lời khuyên</strong>
                <ul>{plan.tips.map((t) => <li key={t}>{t}</li>)}</ul>
              </div>
            )}
          </>
        )}
      </section>
    </>
  )
}
