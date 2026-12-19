import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import CollapseButton from './CollapseButton'

export default function DashboardTrendSection({
  trendData,
  trendSummary,
  collapsed,
  onToggle,
}) {
  return (
    <div className={`admin-panel card dash-span-8 ${collapsed ? 'is-collapsed' : ''}`}>
      <div className="admin-panel__head admin-panel__head--stack">
        <h2 className="section-title">Xu hướng luyện đề &amp; chủ đề</h2>
        <div className="dash-panel-actions">
          <div className="dash-inline-legend">
            <span><i style={{ background: '#1d4ed8' }} /> Làm đề thi ({trendSummary.attempts.toLocaleString('vi-VN')})</span>
            <span><i style={{ background: '#60a5fa' }} /> Luyện chủ đề ({trendSummary.practice.toLocaleString('vi-VN')})</span>
          </div>
          <CollapseButton open={!collapsed} onClick={onToggle} />
        </div>
      </div>
      {!collapsed && (
        <div className="dash-fill">
          <div className="dash-chart-area" style={{ minHeight: 280 }}>
            <div className="dash-chart-area__in">
              <ResponsiveContainer width="100%" height="100%" debounce={180}>
                <AreaChart data={trendData} margin={{ top: 12, right: 16, left: -12, bottom: 4 }}>
                  <defs>
                    <linearGradient id="gradAttemptsBlue" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#1d4ed8" stopOpacity={0.28} />
                      <stop offset="95%" stopColor="#1d4ed8" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="gradPracticeBlue" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#60a5fa" stopOpacity={0.24} />
                      <stop offset="95%" stopColor="#60a5fa" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis
                    dataKey="date"
                    angle={-35}
                    textAnchor="end"
                    height={44}
                    tickMargin={6}
                    tick={{ fontSize: 11, fill: '#64748b' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} allowDecimals={false} />
                  <Tooltip
                    contentStyle={{ borderRadius: '10px', border: '1px solid #dbeafe', boxShadow: '0 8px 24px rgba(30,58,138,.08)' }}
                    formatter={(value, name) => [
                      `${value} lượt`,
                      name === 'attempts' ? 'Nộp đề thi' : 'Luyện theo chủ đề',
                    ]}
                  />
                  <Area
                    type="monotone"
                    dataKey="attempts"
                    stroke="#1d4ed8"
                    strokeWidth={0.5}
                    fillOpacity={1}
                    fill="url(#gradAttemptsBlue)"
                    isAnimationActive={false}
                  />
                  <Area
                    type="monotone"
                    dataKey="practice"
                    stroke="#60a5fa"
                    strokeWidth={0.5}
                    fillOpacity={1}
                    fill="url(#gradPracticeBlue)"
                    isAnimationActive={false}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

