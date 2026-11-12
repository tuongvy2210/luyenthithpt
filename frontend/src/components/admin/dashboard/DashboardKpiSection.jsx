export default function DashboardKpiSection({
  totalUsers = 0,
  totalExamsCount = 0,
  totalSubjectsCount = 0,
  totalQuestionsCount = 0,
  totalAttemptsCount = 0,
  avgScore = 0,
}) {
  return (
    <div className="dash-kpi-grid">
      <div className="admin-stat-card dash-kpi-card">
        <span className="admin-stat-card__title">Người dùng</span>
        <div className="dash-kpi-card__main">
          <strong className="admin-stat-card__value">{Number(totalUsers).toLocaleString('vi-VN')}</strong>
        </div>
        <span className="admin-stat-card__desc">Tài khoản trên hệ thống</span>
      </div>

      <div className="admin-stat-card dash-kpi-card">
        <span className="admin-stat-card__title">Kho đề thi</span>
        <div className="dash-kpi-card__main">
          <strong className="admin-stat-card__value">{Number(totalExamsCount).toLocaleString('vi-VN')}</strong>
        </div>
        <span className="admin-stat-card__desc">Đề thi thuộc {totalSubjectsCount} môn học</span>
      </div>

      <div className="admin-stat-card dash-kpi-card">
        <span className="admin-stat-card__title">Ngân hàng câu hỏi</span>
        <div className="dash-kpi-card__main">
          <strong className="admin-stat-card__value">{Number(totalQuestionsCount).toLocaleString('vi-VN')}</strong>
        </div>
        <span className="admin-stat-card__desc">Câu hỏi trong kho đề</span>
      </div>

      <div className="admin-stat-card dash-kpi-card">
        <span className="admin-stat-card__title">Lượt làm bài</span>
        <div className="dash-kpi-card__main">
          <strong className="admin-stat-card__value">{Number(totalAttemptsCount).toLocaleString('vi-VN')}</strong>
        </div>
        <span className="admin-stat-card__desc">Lượt nộp bài đã ghi nhận</span>
      </div>

      <div className="admin-stat-card dash-kpi-card">
        <span className="admin-stat-card__title">Điểm trung bình</span>
        <div className="dash-kpi-card__main">
          <strong className="admin-stat-card__value">
            {Number(avgScore).toFixed(2)} <small>/ 10</small>
          </strong>
        </div>
        <span className="admin-stat-card__desc">Điểm TB các bài đã nộp</span>
      </div>
    </div>
  )
}
