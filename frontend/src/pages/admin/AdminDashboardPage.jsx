import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { userApi } from '../../api/authApi'
import { examApi } from '../../api/examApi'
import { getErrorMessage } from '../../api/client'
import Avatar from '../../components/Avatar'
import { Sparkline } from '../../components/AdminIcons'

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
    // Khong co san API tong hop rieng, nen tu tinh tu du lieu that: subjects() da co examCount san,
    // exams({size:100}) du lay het toan bo de thi hien co de cong don attemptCount.
    Promise.all([examApi.subjects(), examApi.exams({ size: 100 })])
      .then(([subjects, examsRes]) => {
        if (cancelled) return
        setExamStats({
          totalExams: examsRes.totalItems,
          totalAttempts: examsRes.items.reduce((sum, e) => sum + e.attemptCount, 0),
          bySubject: subjects.map((s) => ({ code: s.code, name: s.name, count: s.examCount })),
        })
      })
      .catch(() => {})
    return () => { cancelled = true }
  }, [])

  return (
    <div className="admin-page">
      <h1 className="page-title">Tổng quan</h1>
      <p className="page-subtitle">Số liệu nhanh về người dùng và đề thi trong hệ thống.</p>

      {error && <div className="alert alert--error">{error}</div>}

      <div className="admin-stats">
        <div className="admin-stat-card">
          <Sparkline shape="rising" color="var(--info)" />
          <div className="admin-stat-card__body">
            <strong>{totalUsers ?? '—'}</strong>
            <span>Tổng người dùng</span>
          </div>
        </div>
        <div className="admin-stat-card">
          <Sparkline shape="steady" color="var(--primary)" />
          <div className="admin-stat-card__body">
            <strong>{examStats ? examStats.totalExams : '—'}</strong>
            <span>Tổng đề thi</span>
          </div>
        </div>
        <div className="admin-stat-card">
          <Sparkline shape="wave" color="var(--success)" />
          <div className="admin-stat-card__body">
            <strong>{examStats ? examStats.totalAttempts.toLocaleString('vi-VN') : '—'}</strong>
            <span>Tổng lượt làm bài</span>
          </div>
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
                <td>
                  <div className="table-user-cell">
                    <Avatar user={u} size={32} />
                    <span>{u.fullName}</span>
                  </div>
                </td>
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

      {examStats && examStats.bySubject.length > 0 && (
        <div className="admin-panel card">
          <h2 className="section-title">Đề thi theo môn</h2>
          <div className="bar-chart">
            {examStats.bySubject.map((s) => {
              const max = Math.max(...examStats.bySubject.map((x) => x.count), 1)
              return (
                <div key={s.code} className="bar-chart__row">
                  <span className="bar-chart__label">{s.name}</span>
                  <div className="bar-chart__track">
                    <div className="bar-chart__fill" style={{ width: `${(s.count / max) * 100}%` }} />
                  </div>
                  <span className="bar-chart__value">{s.count}</span>
                </div>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
