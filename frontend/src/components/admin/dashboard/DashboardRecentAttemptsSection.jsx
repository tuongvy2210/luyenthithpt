import { Link } from 'react-router-dom'
import CollapseButton from './CollapseButton'
import { formatDuration, formatRelativeTime, scoreBlueBadgeClass } from './dashboardData'

export default function DashboardRecentAttemptsSection({
  recentAttemptsList,
  collapsed,
  onToggle,
}) {
  return (
    <div className={`admin-panel card dash-span-6 ${collapsed ? 'is-collapsed' : ''}`}>
      <div className="admin-panel__head">
        <h2 className="section-title">Lượt nộp bài gần đây</h2>
        <div className="dash-panel-actions">
          <CollapseButton open={!collapsed} onClick={onToggle} />
        </div>
      </div>
      {!collapsed && (
        <div className="table-responsive">
          <table className="table table--fixed table--fit">
            <colgroup>
              <col style={{ width: '25%' }} />
              <col style={{ width: '35%' }} />
              <col style={{ width: '18%' }} />
              <col style={{ width: '22%' }} />
            </colgroup>
            <thead>
              <tr>
                <th>Học sinh</th>
                <th>Đề thi</th>
                <th>Điểm</th>
                <th>Thời gian</th>
              </tr>
            </thead>
            <tbody>
              {recentAttemptsList.map((a) => (
                <tr key={a.id}>
                  <td>
                    <div className="dash-compact-user">
                      <strong className="dash-ellipsis">{a.studentName}</strong>
                      <span title={a.submittedAt ? new Date(a.submittedAt).toLocaleString('vi-VN') : ''}>
                        {formatRelativeTime(a.submittedAt)}
                      </span>
                    </div>
                  </td>
                  <td>
                    <div className="dash-compact-exam">
                      <Link
                        to={`/admin/exams/${a.examId}`}
                        className="dash-ellipsis exam-title-link"
                        title={a.examTitle}
                      >
                        {a.examTitle}
                      </Link>
                      <small className="text-muted">Môn {a.subjectName}</small>
                    </div>
                  </td>
                  <td>
                    <span className={scoreBlueBadgeClass(a.score)}>
                      {a.score.toFixed(2)}/{a.totalScore}
                    </span>
                  </td>
                  <td className="text-muted">{formatDuration(a.durationSeconds)}</td>
                </tr>
              ))}
              {recentAttemptsList.length === 0 && (
                <tr><td colSpan={4} className="table__empty">Chưa có lượt nộp bài</td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

