import { useEffect, useState } from 'react'
import { TrendingUp, TrendingDown, Minus } from 'lucide-react'
import {
  ResponsiveContainer,
  LineChart as RechartsLineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts'
import { analyticsApi } from '../api/analyticsApi'

const formatDay = (iso) => {
  if (!iso) return ''
  const parts = iso.split('-')
  if (parts.length === 3) return `${parts[2]}/${parts[1]}`
  return iso
}

function ChartTooltip({ active, payload }) {
  if (!active || !payload || !payload.length) return null
  const data = payload[0]?.payload
  if (!data) return null

  return (
    <div className="prog-tooltip is-recharts">
      <div className="prog-tooltip__date">{formatDay(data.date)}</div>
      <div className="prog-tooltip__item prog-tooltip__item--primary">
        <span className="prog-tooltip__dot" />
        <span>Mức tích lũy:</span>
        <b>{data.cumulativeAccuracy}%</b>
      </div>
      <div className="prog-tooltip__item prog-tooltip__item--muted">
        <span className="prog-tooltip__dot" />
        <span>Trong ngày:</span>
        <b>{data.accuracy}%</b>
        {data.answered > 0 && (
          <small>({data.correct}/{data.answered} câu)</small>
        )}
      </div>
    </div>
  )
}

function LineChart({ daily }) {
  return (
    <div className="prog-chart">
      <div className="prog-legend">
        <span><i className="prog-legend__line prog-legend__line--primary" />Mức thành thạo tích lũy</span>
        <span><i className="prog-legend__line prog-legend__line--muted" />Kết quả trong ngày</span>
      </div>

      <div className="prog-chart__canvas">
        <ResponsiveContainer width="100%" height={260}>
          <RechartsLineChart
            data={daily}
            margin={{ top: 16, right: 16, bottom: 8, left: -10 }}
          >
            <CartesianGrid
              strokeDasharray="4 4"
              stroke="#e2e8f0"
              vertical={false}
            />
            <XAxis
              dataKey="date"
              tickFormatter={formatDay}
              tick={{ fill: '#64748b', fontSize: 12, fontWeight: 500 }}
              axisLine={{ stroke: '#cbd5e1' }}
              tickLine={false}
              dy={6}
            />
            <YAxis
              domain={[0, 100]}
              ticks={[0, 25, 50, 75, 100]}
              tickFormatter={(v) => `${v}%`}
              tick={{ fill: '#64748b', fontSize: 12, fontWeight: 500 }}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip
              content={<ChartTooltip />}
              cursor={{ stroke: '#94a3b8', strokeWidth: 1, strokeDasharray: '3 3' }}
            />
            <Line
              type="monotone"
              dataKey="accuracy"
              name="Kết quả trong ngày"
              stroke="#94a3b8"
              strokeWidth={2}
              strokeDasharray="5 5"
              dot={{ r: 4, fill: '#94a3b8', stroke: '#ffffff', strokeWidth: 2 }}
              activeDot={{ r: 6, fill: '#64748b', stroke: '#ffffff', strokeWidth: 2 }}
              isAnimationActive={true}
              animationDuration={600}
            />
            <Line
              type="monotone"
              dataKey="cumulativeAccuracy"
              name="Mức thành thạo tích lũy"
              stroke="var(--primary, #1d4ed8)"
              strokeWidth={2.8}
              dot={{ r: 4.5, fill: 'var(--primary, #1d4ed8)', stroke: '#ffffff', strokeWidth: 2 }}
              activeDot={{ r: 6.5, fill: 'var(--primary, #1d4ed8)', stroke: '#ffffff', strokeWidth: 2 }}
              isAnimationActive={true}
              animationDuration={800}
            />
          </RechartsLineChart>
        </ResponsiveContainer>
      </div>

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
