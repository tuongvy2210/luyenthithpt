import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import CollapseButton from './CollapseButton'
import { MOCK_SCORE_DISTRIBUTION } from './dashboardData'

export default function DashboardScoreDistSection({
  scoreDistribution,
  collapsed,
  onToggle,
}) {
  const buckets = scoreDistribution?.buckets || MOCK_SCORE_DISTRIBUTION
  const total = scoreDistribution?.total ?? buckets.reduce((sum, b) => sum + b.count, 0)

  const b1 = buckets[0]?.count || 0
  const b2 = buckets[1]?.count || 0
  const b3 = buckets[2]?.count || 0
  const b4 = buckets[3]?.count || 0
  const b5 = buckets[4]?.count || 0
  const belowAvgCount = b1 + b2

  const fmtPct = (count) => (total > 0 ? ((count / total) * 100).toFixed(1) : '0.0')

  return (
    <div className={`admin-panel card dash-span-4 ${collapsed ? 'is-collapsed' : ''}`}>
      <div className="admin-panel__head">
        <h2 className="section-title">Phổ điểm bài thi</h2>
        <div className="dash-panel-actions">
          <span className="dash-blue-tag dash-blue-tag--soft">
            {total.toLocaleString('vi-VN')} bài đã nộp
          </span>
          <CollapseButton open={!collapsed} onClick={onToggle} />
        </div>
      </div>
      {!collapsed && (
        <div className="dash-fill">
          <div className="dash-chart-area" style={{ minHeight: 200 }}>
            <div className="dash-chart-area__in">
              <ResponsiveContainer width="100%" height="100%" debounce={180}>
                <BarChart data={buckets} margin={{ top: 12, right: 12, left: -18, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis dataKey="range" interval={0} tickFormatter={(v) => v.replace(' - ', '–').replace(/\.0/g, '')} tick={{ fontSize: 10.5, fill: '#64748b' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} allowDecimals={false} />
                  <Tooltip
                    cursor={{ fill: '#eff6ff' }}
                    contentStyle={{ borderRadius: '10px', border: '1px solid #dbeafe' }}
                    formatter={(value, _name, props) => [`${value} bài (${props.payload.pct}%)`, props.payload.label]}
                  />
                  <Bar dataKey="count" radius={[6, 6, 0, 0]} maxBarSize={44} isAnimationActive={false}>
                    {buckets.map((entry) => (
                      <Cell key={entry.range} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
          <div className="dash-score-summary">
            <div>
              <span>Giỏi (8.0 – 10)</span>
              <strong style={{ color: '#1e3a8a' }}>{fmtPct(b5)}% ({b5.toLocaleString('vi-VN')} bài)</strong>
            </div>
            <div>
              <span>Khá (6.5 – 8.0)</span>
              <strong style={{ color: '#1d4ed8' }}>{fmtPct(b4)}% ({b4.toLocaleString('vi-VN')} bài)</strong>
            </div>
            <div>
              <span>Trung bình (5.0 – 6.5)</span>
              <strong style={{ color: '#2563eb' }}>{fmtPct(b3)}% ({b3.toLocaleString('vi-VN')} bài)</strong>
            </div>
            <div>
              <span>Dưới TB (&lt; 5.0)</span>
              <strong style={{ color: '#3b82f6' }}>{fmtPct(belowAvgCount)}% ({belowAvgCount.toLocaleString('vi-VN')} bài)</strong>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
