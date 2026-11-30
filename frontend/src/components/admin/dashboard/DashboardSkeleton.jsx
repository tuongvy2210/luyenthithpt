const KPI_COUNT = 5
const SCORE_BARS = [42, 65, 88, 72, 54]
const SUBJECT_BARS = [76, 62, 84, 50, 68, 44, 58, 40]
const TABLE_ROWS = [1, 2, 3, 4, 5]

function SkelBar({ width = '100%', height = 14, radius = 6, className = '' }) {
  return (
    <span
      className={`dash-skel ${className}`}
      style={{ width, height, borderRadius: radius }}
      aria-hidden="true"
    />
  )
}

export default function DashboardSkeleton() {
  return (
    <div className="dash-skeleton" role="status" aria-live="polite" aria-label="Đang tải dữ liệu thống kê">
      {/* Hàng 1: 5 thẻ KPI */}
      <div className="dash-kpi-grid">
        {Array.from({ length: KPI_COUNT }).map((_, idx) => (
          <div key={idx} className="admin-stat-card dash-kpi-card">
            <SkelBar width="48%" height={13} />
            <div className="dash-kpi-card__main" style={{ marginTop: 4, marginBottom: 4 }}>
              <SkelBar width="62%" height={28} radius={8} />
            </div>
            <SkelBar width="78%" height={12} />
          </div>
        ))}
      </div>

      {/* Hàng 2: Xu hướng (8) + Phổ điểm (4) */}
      <div className="dash-grid-2">
        <div className="admin-panel card dash-span-8">
          <div className="admin-panel__head">
            <SkelBar width={210} height={18} />
            <div className="dash-skel-row">
              <SkelBar width={96} height={14} />
              <SkelBar width={96} height={14} />
            </div>
          </div>
          <div className="dash-skel-chart">
            <div className="dash-skel-bars">
              {[38, 52, 46, 68, 60, 82, 74, 64, 88, 70, 56, 78].map((h, i) => (
                <span key={i} className="dash-skel dash-skel-bar" style={{ height: `${h}%` }} />
              ))}
            </div>
          </div>
        </div>

        <div className="admin-panel card dash-span-4">
          <div className="admin-panel__head">
            <SkelBar width={140} height={18} />
            <SkelBar width={64} height={14} />
          </div>
          <div className="dash-skel-body">
            {SCORE_BARS.map((w, i) => (
              <div key={i} className="dash-skel-hrow">
                <SkelBar width={86} height={13} />
                <div className="dash-skel-htrack">
                  <SkelBar width={`${w}%`} height={10} radius={999} />
                </div>
                <SkelBar width={36} height={13} />
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Hàng 3: Thống kê môn học (7) + Kỳ thi mục tiêu (5) */}
      <div className="dash-grid-2">
        <div className="admin-panel card dash-span-7">
          <div className="admin-panel__head">
            <SkelBar width={170} height={18} />
            <SkelBar width={180} height={28} radius={8} />
          </div>
          <div className="dash-skel-chart">
            <div className="dash-skel-bars">
              {SUBJECT_BARS.map((h, i) => (
                <span key={i} className="dash-skel dash-skel-bar" style={{ height: `${h}%` }} />
              ))}
            </div>
          </div>
        </div>

        <div className="admin-panel card dash-span-5">
          <div className="admin-panel__head">
            <SkelBar width={180} height={18} />
          </div>
          <div className="dash-skel-donut-wrap">
            <span className="dash-skel dash-skel-donut" />
            <div className="dash-skel-legend">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="dash-skel-row">
                  <SkelBar width={12} height={12} radius={999} />
                  <SkelBar width="65%" height={13} />
                  <SkelBar width={36} height={13} />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Hàng 4: Lượt nộp bài gần đây (6) + Top đề thi (6) */}
      <div className="dash-grid-2">
        {[0, 1].map((panelIdx) => (
          <div key={panelIdx} className="admin-panel card dash-span-6">
            <div className="admin-panel__head">
              <SkelBar width={185} height={18} />
            </div>
            <div className="dash-skel-table">
              {TABLE_ROWS.map((row) => (
                <div key={row} className="dash-skel-trow">
                  <SkelBar width="42%" height={14} />
                  <SkelBar width="22%" height={14} />
                  <SkelBar width="16%" height={14} />
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
