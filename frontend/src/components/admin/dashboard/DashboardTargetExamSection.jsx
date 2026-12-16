import { useState } from 'react'
import { Cell, Pie, PieChart, ResponsiveContainer, Sector } from 'recharts'
import CollapseButton from './CollapseButton'
import { MOCK_TARGET_EXAM_BREAKDOWN } from './dashboardData'

const RADIAN = Math.PI / 180

// Custom Active Shape Pie Chart (Recharts pattern) cho Phân bổ kỳ thi mục tiêu
function renderActiveTargetShape(props) {
  const {
    cx,
    cy,
    midAngle,
    innerRadius,
    outerRadius,
    startAngle,
    endAngle,
    fill,
    payload,
  } = props
  const sin = Math.sin(-RADIAN * midAngle)
  const cos = Math.cos(-RADIAN * midAngle)
  const sx = cx + (outerRadius + 8) * cos
  const sy = cy + (outerRadius + 8) * sin
  const mx = cx + (outerRadius + 22) * cos
  const my = cy + (outerRadius + 22) * sin
  const ex = mx + (cos >= 0 ? 1 : -1) * 16
  const ey = my
  const textAnchor = cos >= 0 ? 'start' : 'end'

  const realStudents = payload.students ?? 0
  const realPct = payload.pct ?? 0

  return (
    <g>
      <text
        x={cx}
        y={cy}
        dy={5}
        textAnchor="middle"
        fill={fill}
        fontSize={12.5}
        fontWeight={700}
      >
        {payload.shortLabel || payload.label}
      </text>
      <Sector
        cx={cx}
        cy={cy}
        innerRadius={innerRadius}
        outerRadius={outerRadius}
        startAngle={startAngle}
        endAngle={endAngle}
        fill={fill}
      />
      <Sector
        cx={cx}
        cy={cy}
        startAngle={startAngle}
        endAngle={endAngle}
        innerRadius={outerRadius + 5}
        outerRadius={outerRadius + 9}
        fill={fill}
      />
      <path d={`M${sx},${sy}L${mx},${my}L${ex},${ey}`} stroke={fill} fill="none" />
      <circle cx={ex} cy={ey} r={2} fill={fill} stroke="none" />
      <text
        x={ex + (cos >= 0 ? 1 : -1) * 8}
        y={ey}
        textAnchor={textAnchor}
        fill="#1e3a8a"
        fontSize={12.5}
        fontWeight={700}
      >
        {`${realStudents} HS`}
      </text>
      <text
        x={ex + (cos >= 0 ? 1 : -1) * 8}
        y={ey}
        dy={16}
        textAnchor={textAnchor}
        fill="#64748b"
        fontSize={11.5}
      >
        {`(Rate ${Number(realPct).toFixed(1)}%)`}
      </text>
    </g>
  )
}

export default function DashboardTargetExamSection({
  targetExamBreakdown,
  collapsed,
  onToggle,
}) {
  const [activeTargetIdx, setActiveTargetIdx] = useState(0)

  const items = targetExamBreakdown?.length
    ? targetExamBreakdown
    : MOCK_TARGET_EXAM_BREAKDOWN

  const totalStudents = items.reduce((sum, item) => sum + (Number(item.students) || 0), 0)
  const chartData = items.map((item) => ({
    ...item,
    // Nếu tổng học sinh = 0 thì chia đều vòng tròn để vẫn hiển thị khung biểu đồ
    chartValue: totalStudents > 0 ? Math.max(Number(item.students) || 0, 0) : 1,
  }))

  return (
    <div className={`admin-panel card dash-span-5 ${collapsed ? 'is-collapsed' : ''}`}>
      <div className="admin-panel__head">
        <h2 className="section-title">Phân bổ kỳ thi mục tiêu</h2>
        <div className="dash-panel-actions">
          <CollapseButton open={!collapsed} onClick={onToggle} />
        </div>
      </div>

      {!collapsed && (
        <div className="dash-fill">
          <div className="dash-chart-area" style={{ minHeight: 230 }}>
            <div className="dash-chart-area__in">
              <ResponsiveContainer width="100%" height="100%" debounce={180}>
                <PieChart>
                  <Pie
                    activeIndex={activeTargetIdx}
                    activeShape={renderActiveTargetShape}
                    data={chartData}
                    cx="50%"
                    cy="50%"
                    innerRadius={52}
                    outerRadius={76}
                    dataKey="chartValue"
                    nameKey="label"
                    onMouseEnter={(_, idx) => setActiveTargetIdx(idx)}
                    isAnimationActive={false}
                  >
                    {chartData.map((t) => (
                      <Cell key={t.code} fill={t.color} />
                    ))}
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>

          <ul className="dash-legend dash-legend--compact">
            {items.map((t, idx) => (
              <li
                key={t.code}
                className={activeTargetIdx === idx ? 'is-active' : ''}
                onMouseEnter={() => setActiveTargetIdx(idx)}
              >
                <i style={{ background: t.color }} />
                <span className="dash-legend__name" title={t.label}>{t.shortLabel || t.label}</span>
                <b>{t.students}</b>
                <span className="dash-legend__pct">{t.pct}%</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}
