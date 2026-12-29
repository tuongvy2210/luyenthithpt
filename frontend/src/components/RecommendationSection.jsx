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
// YYYY-MM-DD -> dd/mm/yyyy
const formatYmd = (ymd) => (ymd ? ymd.split('-').reverse().join('/') : '')
const todayYmd = () => new Date().toLocaleDateString('en-CA')

// So ngay tu hom nay den ngay thi (hom nay = 0)
function daysUntil(ymd) {
  if (!ymd) return null
  const now = new Date()
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  return Math.floor((new Date(`${ymd}T00:00:00`) - start) / 86_400_000)
}

function toOptions(form, refresh, nextPhase = false) {
  const opts = { days: Number(form.days), refresh }
  if (nextPhase) opts.nextPhase = true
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
  const [elapsedSec, setElapsedSec] = useState(0)
  const [planChecked, setPlanChecked] = useState(false) // da tai xong lo trinh da luu (neu co)
  const [form, setForm] = useState(EMPTY_FORM)
  const [error, setError] = useState('')
  const [planError, setPlanError] = useState(null) // { at: 'form' | 'next' | 'days', message }: hien loi ngay canh cho vua bam

  useEffect(() => {
    let cancelled = false
    setRecs(null)
    setPlan(null)
    setDone([])
    setForm(EMPTY_FORM)
    setPlanChecked(false)
    setError('')
    setPlanError(null)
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

  useEffect(() => {
    if (!planLoading) {
      setElapsedSec(0)
      return undefined
    }
    setElapsedSec(0)
    const id = setInterval(() => setElapsedSec((s) => s + 1), 1000)
    return () => clearInterval(id)
  }, [planLoading])

  // nextPhase: tao chang tiep theo (may chu dung lai ngay thi cua chang truoc)
  const createPlan = async (refresh = false, nextPhase = false) => {
    setPlanLoading(true)
    setPlanError(null)
    try {
      const next = await analyticsApi.generatePlan(subject, toOptions(form, refresh, nextPhase))
      setPlan(next)
      setDone(next.doneDays || [])
      setForm(formFromPlan(next))
    } catch (err) {
      setPlanError({ at: nextPhase ? 'next' : 'form', message: getErrorMessage(err) })
    } finally {
      setPlanLoading(false)
    }
  }

  const setField = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }))
  const today = new Date()
  const minExamDate = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1).toLocaleDateString('en-CA')
  const examLeft = daysUntil(form.examDate)
  const willSplit = examLeft !== null && examLeft > Number(form.days)

  // Chang tiep theo: chi tao duoc khi da xong het cac ngay hoac da qua ngay cuoi cua chang
  const phase = plan?.phase || null
  const hasNextPhase = Boolean(phase && !phase.isFinal)
  const phaseEnded = Boolean(phase && todayYmd() > phase.endDate)
  // Chang tiep theo dung lai ngay thi cua lo trinh da luu: da toi ngay thi thi khong con ngay nao de xep
  const examLeftOfPlan = daysUntil(plan?.options?.examDate)
  const examReached = examLeftOfPlan !== null && examLeftOfPlan < 1
  const canNextPhase = hasNextPhase && !examReached && (phaseEnded || (plan && done.length >= plan.days.length))
  const planErrorAt = (at) => planError?.at === at && <div className="alert alert--error plan-error" role="alert">{planError.message}</div>

  // Cap nhat ngay tren giao dien, luu vao CSDL; luu loi thi tra lai trang thai cu
  const toggleDay = async (day) => {
    const prev = done
    const next = done.includes(day) ? done.filter((d) => d !== day) : [...done, day].sort((a, b) => a - b)
    setDone(next)
    setPlanError(null)
    try {
      await analyticsApi.savePlanProgress(plan.id, next)
    } catch (err) {
      setDone(prev)
      setPlanError({ at: 'days', message: getErrorMessage(err) })
    }
  }

  return (
    <>
      <section className="an-section">
        <div className="an-section__head">
          <h2><Lightbulb size={20} className="ico" /> Khuyến nghị ôn tập cho bạn</h2>
          <p>Xếp theo điểm ưu tiên: khả năng đã nắm chủ đề (mô hình BKT kết hợp tỉ lệ đúng), thời gian chưa ôn, xu hướng gần đây và các câu khó.</p>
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
                  <div className="rec-card__mastery" title="Khả năng đã nắm chủ đề, trung bình của mô hình BKT và tỉ lệ đúng">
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
                aria-describedby="plan-minutes-hint"
                value={form.minutesPerDay} onChange={setField('minutesPerDay')} />
              <small id="plan-minutes-hint" className="plan-form__field-hint">Từ 15 đến 300 phút mỗi ngày</small>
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
          {willSplit && (
            <p className="plan-form__hint">
              Còn {examLeft} ngày đến kỳ thi, dài hơn {form.days} ngày của lộ trình. Lộ trình sẽ chia thành nhiều chặng
              (khoảng {Math.ceil(examLeft / Number(form.days))} chặng); học xong chặng này thì tạo chặng tiếp theo.
            </p>
          )}
          <div className="form-group">
            <label htmlFor="plan-note">Mong muốn của bạn (tùy chọn)</label>
            <input id="plan-note" className="input" maxLength={300} placeholder="Ví dụ: tuần này mình bận thứ 4, muốn học nhẹ hơn"
              value={form.note} onChange={setField('note')} />
          </div>
          <button type="submit" className="btn btn--primary" disabled={planLoading || !recs || !planChecked}>
            <Sparkles size={16} className="ico" /> {planLoading ? 'Đang tạo lộ trình...' : plan ? 'Tạo lại lộ trình' : 'Tạo lộ trình cho tôi'}
          </button>
          {planLoading && (
            <div className="plan-loading" role="status" aria-live="polite">
              <div className="plan-loading__head">
                <span>AI đang sắp xếp lộ trình {form.days} ngày theo mức nắm chủ đề của bạn...</span>
                <span className="plan-loading__time">
                  Dự kiến {Number(form.days) >= 21 ? '15–30 giây' : '10–20 giây'} · Đã chờ {elapsedSec}s
                </span>
              </div>
              <div className="plan-loading__track">
                <span className="plan-loading__bar" style={{ width: `${Math.min(92, 12 + elapsedSec * 4)}%` }} />
              </div>
            </div>
          )}
          {planErrorAt('form')}
        </form>
        {plan && (
          <>
            <div className="plan-meta">
              <span className={`plan-source ${plan.source === 'AI' ? 'plan-source--ai' : ''}`}>
                {plan.source === 'AI' ? <><Bot size={14} className="ico" /> AI sắp xếp</> : 'Lộ trình mẫu theo điểm ưu tiên'}
              </span>
              <span>{plan.totalDays} ngày</span>
              {phase && (hasNextPhase || phase.number > 1) && <span>Chặng {phase.number}{hasNextPhase ? `/~${phase.estimatedTotal}` : ' (chặng cuối)'} · {formatYmd(phase.startDate)} – {formatYmd(phase.endDate)}</span>}
              {plan.createdAt && <span>Tạo lúc {formatDateTime(plan.createdAt)}</span>}
            </div>
            {plan.notice && <div className="alert alert--info">{plan.notice}</div>}
            {hasNextPhase && (
              <div className="alert alert--info">
                Còn {phase.daysUntilExam} ngày đến kỳ thi (tính từ {formatYmd(phase.startDate)}). Lộ trình này là chặng {phase.number},
                ước tính khoảng {phase.estimatedTotal} chặng. Học xong chặng này, bạn tạo chặng tiếp theo để AI xếp lịch theo mức nắm chủ đề mới nhất.
              </div>
            )}
            {plan.summary && <p className="plan-summary">{plan.summary}</p>}
            <div className="plan-progress">
              <div className="an-bar"><span style={{ width: `${(done.length / plan.days.length) * 100}%`, background: 'var(--success)' }} /></div>
              <span>{done.length}/{plan.days.length} ngày hoàn thành</span>
            </div>
            {planErrorAt('days')}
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
            {hasNextPhase && (
              <div className="plan-next">
                <button type="button" className="btn btn--ghost btn--sm" disabled={!canNextPhase || planLoading}
                  onClick={() => createPlan(true, true)}>
                  <Sparkles size={14} className="ico" /> {planLoading ? 'Đang tạo lộ trình...' : 'Tạo chặng tiếp theo'}
                </button>
                {examReached && (
                  <span>{examLeftOfPlan === 0 ? 'Hôm nay là ngày thi' : 'Ngày thi đã qua'}, hãy chọn ngày thi mới rồi bấm &quot;Tạo lại lộ trình&quot;.</span>
                )}
                {!canNextPhase && !examReached && <span>Hoàn thành hết các ngày, hoặc sau ngày {formatYmd(phase.endDate)}, để tạo chặng tiếp theo.</span>}
                {planErrorAt('next')}
              </div>
            )}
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
