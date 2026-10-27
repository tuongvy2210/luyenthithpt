import { useEffect, useState } from 'react'
import { TrendingUp, TrendingDown, Minus } from 'lucide-react'
import { analyticsApi } from '../api/analyticsApi'

// Khung biểu đồ (viewBox) — SVG co giãn theo chiều rộng khung chứa
const W = 640
const H = 240
const PAD = { top: 16, right: 20, bottom: 32, left: 40 }
const PLOT_W = W - PAD.left - PAD.right
const PLOT_H = H - PAD.top - PAD.bottom

const formatDay = (iso) => {
  const [, m, d] = iso.split('-')
  return `${d}/${m}`
}

function LineChart({ daily }) {
  const [hover, setHover] = useState(null)
  const x = (i) => PAD.left + (daily.length === 1 ? PLOT_W / 2 : (i / (daily.length - 1)) * PLOT_W)
  const y = (v) => PAD.top + PLOT_H - (v / 100) * PLOT_H
  const path = (key) => daily.map((d, i) => `${i === 0 ? 'M' : 'L'}${x(i).toFixed(1)},${y(d[key]).toFixed(1)}`).join(' ')

  const onMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect()
    const px = ((e.clientX - rect.left) / rect.width) * W
    let best = 0
    daily.forEach((_, i) => { if (Math.abs(x(i) - px) < Math.abs(x(best) - px)) best = i })
    setHover(best)
  }

  const active = hover !== null ? daily[hover] : null
  const tickEvery = Math.max(1, Math.ceil(daily.length / 6))

  return (
    <div className="prog-chart">
      <div className="prog-legend">
        <span><i className="prog-legend__line prog-legend__line--primary" />Mức thành thạo tích lũy</span>
        <span><i className="prog-legend__line prog-legend__line--muted" />Kết quả trong ngày</span>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Biểu đồ tiến bộ theo ngày"
        onMouseMove={onMove} onMouseLeave={() => setHover(null)}>
        {[0, 25, 50, 75, 100].map((v) => (
          <g key={v}>
            <line x1={PAD.left} x2={W - PAD.right} y1={y(v)} y2={y(v)} className="prog-grid" />
            <text x={PAD.left - 8} y={y(v) + 4} textAnchor="end" className="prog-axis">{v}%</text>
          </g>
        ))}
        {daily.map((d, i) => (i % tickEvery === 0 || i === daily.length - 1) && (
          <text key={d.date} x={x(i)} y={H - 10} textAnchor="middle" className="prog-axis">{formatDay(d.date)}</text>
        ))}

        <path d={path('accuracy')} className="prog-line prog-line--muted" />
        <path d={path('cumulativeAccuracy')} className="prog-line prog-line--primary" />
        {daily.map((d, i) => (
          <g key={d.date}>
            <circle cx={x(i)} cy={y(d.accuracy)} r="4" className="prog-dot prog-dot--muted" />
            <circle cx={x(i)} cy={y(d.cumulativeAccuracy)} r="5" className="prog-dot prog-dot--primary" />
          </g>
        ))}

        {active && (
          <line x1={x(hover)} x2={x(hover)} y1={PAD.top} y2={PAD.top + PLOT_H} className="prog-cursor" />
        )}
      </svg>

      {active && (
        <div className="prog-tooltip" style={{ left: `${(x(hover) / W) * 100}%` }}>
          <strong>{formatDay(active.date)}</strong>
          <span>Tích lũy: <b>{active.cumulativeAccuracy}%</b></span>
          <span>Trong ngày: <b>{active.accuracy}%</b> ({active.correct}/{active.answered} câu)</span>
        </div>
      )}

      <table className="sr-only">
        <caption>Tiến bộ theo ngày</caption>
        <thead><tr><th>Ngày</th><th>Tích lũy</th><th>Trong ngày</th></tr></thead>
        <tbody>
          {daily.map((d) => <tr key={d.date}><td>{d.date}</td><td>{d.cumulativeAccuracy}%</td><td>{d.accuracy}%</td></tr>)}
        </tbody>
      </table>
    </div>
  )
}

function Improvement({ item }) {
  const { delta } = item
  const Icon = delta === null || delta === 0 ? Minus : delta > 0 ? TrendingUp : TrendingDown
  const tone = delta === null || delta === 0 ? 'flat' : delta > 0 ? 'up' : 'down'
  return (
    <div className="prog-improve">
      <div className="prog-improve__head">
        <strong>{item.topicName}</strong>
        <span className={`prog-improve__delta prog-improve__delta--${tone}`}>
          <Icon size={14} className="ico" />
          {delta === null ? 'Chưa có số liệu trước' : `${delta > 0 ? '+' : ''}${delta} điểm %`}
        </span>
      </div>
      <div className="prog-improve__row">
        <span>Trước khi luyện</span>
        <div className="an-bar"><span style={{ width: `${item.beforeAccuracy ?? 0}%`, background: 'var(--prog-muted)' }} /></div>
        <b>{item.beforeAccuracy === null ? '—' : `${item.beforeAccuracy}%`}</b>
      </div>
      <div className="prog-improve__row">
        <span>Khi luyện chủ đề</span>
        <div className="an-bar"><span style={{ width: `${item.afterAccuracy}%`, background: 'var(--primary)' }} /></div>
        <b>{item.afterAccuracy}%</b>
      </div>
      <span className="prog-improve__note">
        {item.beforeAnswered} câu làm đề trước đó · {item.afterAnswered} câu luyện ({item.sessions} ngày)
      </span>
    </div>
  )
}

/** Tien bo theo thoi gian + so sanh truoc/sau khi luyen tung chu de */
export default function ProgressSection({ subject }) {
  const [data, setData] = useState(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let cancelled = false
    setData(null)
    setFailed(false)
    analyticsApi.progress(subject)
      .then((res) => !cancelled && setData(res))
      .catch(() => !cancelled && setFailed(true))
    return () => { cancelled = true }
  }, [subject])

  if (failed) return null

  return (
    <>
      <section className="an-section">
        <div className="an-section__head">
          <h2><TrendingUp size={20} className="ico" /> Tiến bộ theo thời gian</h2>
          <p>Mức thành thạo tích lũy qua từng ngày bạn làm bài hoặc luyện tập.</p>
        </div>
        {!data ? (
          <div className="practice-row practice-row--skeleton" />
        ) : data.daily.length === 0 ? (
          <p className="text-muted">Chưa có dữ liệu để vẽ biểu đồ.</p>
        ) : (
          <>
            <LineChart daily={data.daily} />
            {data.daily.length < 2 && (
              <p className="text-muted prog-hint">Mới có dữ liệu của một ngày. Làm thêm bài ở những ngày khác để thấy đường tiến bộ.</p>
            )}
          </>
        )}
      </section>

      {data && data.improvements.length > 0 && (
        <section className="an-section">
          <div className="an-section__head">
            <h2><TrendingUp size={20} className="ico" /> Hiệu quả luyện tập theo chủ đề</h2>
            <p>So sánh kết quả làm đề trước đó với kết quả khi luyện riêng từng chủ đề.</p>
          </div>
          <div className="prog-improve-grid">
            {data.improvements.map((it) => <Improvement key={it.topicId} item={it} />)}
          </div>
        </section>
      )}
    </>
  )
}
