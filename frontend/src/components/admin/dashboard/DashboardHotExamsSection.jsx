import { Link } from 'react-router-dom'
import { EXAM_TYPE_LABELS } from '../../../api/examApi'
import CollapseButton from './CollapseButton'
import { scoreBlueBadgeClass } from './dashboardData'

export default function DashboardHotExamsSection({
  hotExamsList,
  collapsed,
  onToggle,
}) {
  return (
    <div className={`admin-panel card dash-span-6 ${collapsed ? 'is-collapsed' : ''}`}>
      <div className="admin-panel__head">
        <h2 className="section-title">Đề thi luyện nhiều nhất</h2>
        <div className="dash-panel-actions">
          <CollapseButton open={!collapsed} onClick={onToggle} />
        </div>
      </div>
      {!collapsed && (
        <div className="table-responsive">
          <table className="table table--fixed table--fit">
            <colgroup>
              <col style={{ width: '12%' }} />
              <col style={{ width: '52%' }} />
              <col style={{ width: '18%' }} />
              <col style={{ width: '18%' }} />
            </colgroup>
            <thead>
              <tr>
                <th>Hạng</th>
                <th>Đề thi</th>
                <th>Lượt làm</th>
                <th>Điểm TB</th>
              </tr>
            </thead>
            <tbody>
              {hotExamsList.map((e, idx) => (
                <tr key={e.id}>
                  <td>
                    <span className={`dash-rank-badge ${idx < 3 ? `dash-rank-badge--top${idx + 1}` : ''}`}>
                      #{idx + 1}
                    </span>
                  </td>
                  <td>
                    <div className="dash-compact-exam">
                      <Link
                        to={`/admin/exams/${e.id}`}
                        className="dash-ellipsis exam-title-link"
                        title={e.title}
                      >
                        {e.title}
                      </Link>
                      <small className="text-muted">{e.subject} · {EXAM_TYPE_LABELS[e.examType]}</small>
                    </div>
                  </td>
                  <td><strong>{e.attempts.toLocaleString('vi-VN')}</strong></td>
                  <td>
                    <span className={scoreBlueBadgeClass(e.avgScore)}>{e.avgScore.toFixed(1)}đ</span>
                  </td>
                </tr>
              ))}
              {hotExamsList.length === 0 && (
                <tr><td colSpan={4} className="table__empty">Chưa có đề thi</td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

