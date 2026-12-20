import { useState } from 'react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import CollapseButton from './CollapseButton'
import { BLUE_SHADES, SUBJECT_TABS } from './dashboardData'

export default function DashboardSubjectStatsSection({
  subjectPerformance,
  collapsed,
  onToggle,
}) {
  const [subjectTab, setSubjectTab] = useState('attempts') // 'attempts' | 'score' | 'pie'

  const pieData = subjectPerformance.map((s) => ({ name: s.name, value: s.exams }))
  const pieTotal = pieData.reduce((sum, d) => sum + d.value, 0)

  const subjectMetric = subjectTab === 'score'
    ? { key: 'avgScore', unit: 'đ', domain: [0, 10], fmt: (v) => Number(v).toFixed(2) }
    : { key: 'attempts', unit: ' lượt', domain: [0, 'auto'], fmt: (v) => Number(v).toLocaleString('vi-VN') }

  return (
    <div className={`admin-panel card dash-span-12 ${collapsed ? 'is-collapsed' : ''}`}>
      <div className="admin-panel__head admin-panel__head--stack">
        <h2 className="section-title">Thống kê theo môn học</h2>
        <div className="dash-panel-actions">
          <div className="dash-subject-tabs">
            {SUBJECT_TABS.map((t) => (
              <button
                key={t.key}
                type="button"
                className={`dash-subject-tabs__btn ${subjectTab === t.key ? 'is-active' : ''}`}
                onClick={() => setSubjectTab(t.key)}
              >
                {t.label}
              </button>
            ))}
          </div>
          <CollapseButton open={!collapsed} onClick={onToggle} />
        </div>
      </div>

      {!collapsed && (
        <div className="dash-fill">
          {subjectTab === 'pie' ? (
            <div className="dash-split">
              <div className="dash-chart-area" style={{ minHeight: 240 }}>
                <div className="dash-chart-area__in">
                  <ResponsiveContainer width="100%" height="100%" debounce={180}>
                    <PieChart>
                      <Pie
                        data={pieData}
                        dataKey="value"
                        nameKey="name"
                        innerRadius="60%"
                        outerRadius="90%"
                        paddingAngle={2}
                        stroke="#fff"
                        strokeWidth={2}
                        isAnimationActive={false}
                      >
                        {pieData.map((d, i) => (
                          <Cell key={d.name} fill={BLUE_SHADES[i % BLUE_SHADES.length]} />
                        ))}
                      </Pie>
                      <Tooltip formatter={(value, name) => [`${value} đề`, name]} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="dash-donut-center">
                  <strong>{pieTotal}</strong>
                  <span>đề thi</span>
                </div>
              </div>

              <ul className="dash-legend">
                {pieData.map((d, i) => (
                  <li key={d.name}>
                    <i style={{ background: BLUE_SHADES[i % BLUE_SHADES.length] }} />
                    <span className="dash-legend__name">{d.name}</span>
                    <b>{d.value} đề</b>
                    <span className="dash-legend__pct">
                      {pieTotal ? Math.round((d.value / pieTotal) * 100) : 0}%
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <div className="dash-chart-area" style={{ minHeight: 300 }}>
              <div className="dash-chart-area__in">
                <ResponsiveContainer width="100%" height="100%" debounce={180}>
                  <BarChart
                    data={subjectPerformance}
                    layout="vertical"
                    margin={{ top: 4, right: 48, left: 4, bottom: 4 }}
                    barCategoryGap="24%"
                  >
                    <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#f1f5f9" />
                    <XAxis
                      type="number"
                      domain={subjectMetric.domain}
                      tick={{ fontSize: 11, fill: '#64748b' }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      type="category"
                      dataKey="name"
                      width={72}
                      tick={{ fontSize: 12, fill: '#334155', fontWeight: 600 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      cursor={{ fill: '#eff6ff' }}
                      contentStyle={{ borderRadius: '10px', border: '1px solid #dbeafe' }}
                      formatter={(value, _n, props) => [
                        `${subjectMetric.fmt(value)}${subjectMetric.unit}`,
                        `${props.payload.name} · ${props.payload.exams} đề`,
                      ]}
                    />
                    <Bar
                      dataKey={subjectMetric.key}
                      radius={[0, 6, 6, 0]}
                      maxBarSize={22}
                      isAnimationActive={false}
                      label={{
                        position: 'right',
                        fontSize: 11,
                        fill: '#475569',
                        formatter: (v) => subjectMetric.fmt(v),
                      }}
                    >
                      {subjectPerformance.map((s, i) => (
                        <Cell key={s.code} fill={BLUE_SHADES[i % BLUE_SHADES.length]} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

