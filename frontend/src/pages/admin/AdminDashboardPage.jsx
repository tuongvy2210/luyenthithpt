import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { userApi } from '../../api/authApi'
import { examApi } from '../../api/examApi'
import { getErrorMessage } from '../../api/client'

const ROLE_LABELS = { STUDENT: 'Học sinh', ADMIN: 'Quản trị' }

export default function AdminDashboardPage() {
  const [totalUsers, setTotalUsers] = useState(null)
  const [recentUsers, setRecentUsers] = useState([])
  const [examStats, setExamStats] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    userApi.list({ page: 1, limit: 5 })
      .then((res) => {
        if (cancelled) return
        setTotalUsers(res.pagination.total)
        setRecentUsers(res.items)
      })
      .catch((err) => !cancelled && setError(getErrorMessage(err)))
    examApi.adminStats().then((res) => !cancelled && setExamStats(res)).catch(() => {})
    return () => { cancelled = true }
  }, [])

  return (
    <div className="admin-page">
      <h1 className="page-title">Tổng quan</h1>

      {error && <div className="alert alert--error">{error}</div>}

      <div className="admin-stats">
        <div className="admin-stat-card">
          <strong>{totalUsers ?? '—'}</strong>
          <span>Tổng người dùng</span>
        </div>
        <div className="admin-stat-card">
          <strong>{examStats ? examStats.totalExams : '—'}</strong>
          <span>Tổng đề thi</span>
        </div>
        <div className="admin-stat-card">
          <strong>{examStats ? examStats.totalAttempts.toLocaleString('vi-VN') : '—'}</strong>
          <span>Tổng lượt làm bài</span>
        </div>
      </div>

      <div className="admin-panel card">
        <div className="admin-panel__head">
          <h2 className="section-title">Người dùng mới nhất</h2>
          <Link to="/quan-tri/nguoi-dung" className="link-btn">Xem tất cả →</Link>
        </div>
        <table className="table">
          <thead>
            <tr>
              <th>Họ tên</th>
              <th>Email</th>
              <th>Vai trò</th>
              <th>Ngày tham gia</th>
            </tr>
          </thead>
          <tbody>
            {recentUsers.map((u) => (
              <tr key={u.id}>
                <td>{u.fullName}</td>
                <td>{u.email}</td>
                <td><span className={`tag ${u.role === 'ADMIN' ? 'tag--primary' : ''}`}>{ROLE_LABELS[u.role] || u.role}</span></td>
                <td>{new Date(u.createdAt).toLocaleDateString('vi-VN')}</td>
              </tr>
            ))}
            {recentUsers.length === 0 && (
              <tr><td colSpan={4} className="table__empty">Chưa có dữ liệu</td></tr>
            )}
          </tbody>
        </table>
      </div>

      {examStats && (
        <div className="admin-panel card">
          <h2 className="section-title">Đề thi theo môn</h2>
          <table className="table">
            <thead>
              <tr><th>Môn học</th><th>Số đề thi</th></tr>
            </thead>
            <tbody>
              {examStats.bySubject.map((s) => (
                <tr key={s.code}>
                  <td>{s.name}</td>
                  <td>{s.count}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
