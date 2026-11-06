import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { userApi } from '../../api/authApi'
import { examAdminApi } from '../../api/examApi'
import { getErrorMessage } from '../../api/client'
import Avatar from '../../components/Avatar'
import SortTh from '../../components/SortTh'
import TableToolbar from '../../components/TableToolbar'
import { useSort } from '../../utils/useSort'
import { useDebounce } from '../../utils/useDebounce'
import { ArrowRight, Eye, Plus } from 'lucide-react'
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from 'recharts'

const PIE_COLORS = [
  '#1d4ed8', '#0ea5e9', '#f59e0b', '#16a34a', '#8b5cf6',
  '#f97316', '#14b8a6', '#ec4899', '#64748b', '#dc2626',
]

const ROLE_LABELS = { STUDENT: 'Học sinh', ADMIN: 'Quản trị' }

export default function AdminDashboardPage() {
  const [params, setParams] = useSearchParams()
  const userRole = params.get('role') || ''
  const keyword = params.get('keyword') || ''

  const [totalUsers, setTotalUsers] = useState(null)
  const [recentUsers, setRecentUsers] = useState([])
  const [filteredTotal, setFilteredTotal] = useState(0)
  const [examStats, setExamStats] = useState(null)
  const [error, setError] = useState('')
  const [userSearch, setUserSearch] = useState(keyword)
  const debouncedSearch = useDebounce(userSearch)

  const { sorted: userRows, sort, toggle } = useSort(recentUsers, {
    fullName: (u) => u.fullName,
    email: (u) => u.email,
    role: (u) => u.role,
    createdAt: (u) => new Date(u.createdAt).getTime(),
  })

  const update = (changes) => {
    setParams((prev) => {
      const next = new URLSearchParams(prev)
      Object.entries(changes).forEach(([k, v]) => (v === '' || v == null ? next.delete(k) : next.set(k, v)))
      return next
    }, { replace: true })
  }

  useEffect(() => {
    setUserSearch(keyword)
  }, [keyword])

  useEffect(() => {
    const kw = debouncedSearch.trim()
    if (kw !== keyword) update({ keyword: kw })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearch])

  const pieData = examStats
    ? examStats.bySubject.map((s) => ({ name: s.name, value: s.count }))
    : []
  const pieTotal = pieData.reduce((sum, d) => sum + d.value, 0)

  useEffect(() => {
    let cancelled = false
    examAdminApi.adminStats()
      .then((res) => !cancelled && setExamStats(res))
      .catch(() => { })
    return () => { cancelled = true }
  }, [])

  useEffect(() => {
    let cancelled = false
    userApi.list({
      page: 1,
      limit: 5,
      role: userRole || undefined,
      keyword: keyword || undefined,
      sortBy: sort.key || undefined,
      sortOrder: sort.key ? sort.dir : undefined,
    })
      .then((res) => {
        if (cancelled) return
        if (!userRole && !keyword) {
          setTotalUsers(res.pagination.total)
        } else if (totalUsers === null) {
          userApi.list({ page: 1, limit: 1 })
            .then((allRes) => !cancelled && setTotalUsers(allRes.pagination.total))
            .catch(() => { })
        }
        setFilteredTotal(res.pagination.total)
        setRecentUsers(res.items)
      })
      .catch((err) => !cancelled && setError(getErrorMessage(err)))
    return () => { cancelled = true }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userRole, keyword, sort.key, sort.dir])

  return (
    <div className="admin-page">
      <div className="admin-page__head">
        <div>
          <h1 className="page-title">Tổng quan</h1>
          <p className="page-subtitle">Số liệu nhanh về người dùng và đề thi trong hệ thống.</p>
        </div>
        <div className="admin-page__actions">
          <Link to="/admin/users" className="btn btn--ghost">Quản lý người dùng</Link>
          <Link to="/admin/exams" className="btn btn--primary">
            <Plus size={16} className="ico" /> Quản lý đề thi
          </Link>
        </div>
      </div>

      {error && <div className="alert alert--error">{error}</div>}

      <div className="admin-stats">
        <div className="admin-stat-card">
          <span className="admin-stat-card__title">Tổng người dùng</span>
          <strong className="admin-stat-card__value">{totalUsers ?? '—'}</strong>
          <span className="admin-stat-card__desc">Tài khoản học sinh &amp; quản trị</span>
        </div>
        <div className="admin-stat-card">
          <span className="admin-stat-card__title">Tổng đề thi</span>
          <strong className="admin-stat-card__value">{examStats ? examStats.totalExams : '—'}</strong>
          <span className="admin-stat-card__desc">
            {examStats ? `Đề thi trên ${examStats.bySubject.length} môn học` : 'Đề thi trong kho đề'}
          </span>
        </div>
        <div className="admin-stat-card">
          <span className="admin-stat-card__title">Tổng lượt làm bài</span>
          <strong className="admin-stat-card__value">
            {examStats ? examStats.totalAttempts.toLocaleString('vi-VN') : '—'}
          </strong>
          <span className="admin-stat-card__desc">Lượt nộp bài toàn hệ thống</span>
        </div>
      </div>

      <div className="admin-panel card">
        <div className="admin-panel__head">
          <h2 className="section-title">Người dùng mới nhất</h2>
          <Link to="/admin/users" className="link-btn">Xem tất cả <ArrowRight size={14} className="ico" /></Link>
        </div>
        <TableToolbar
          searchValue={userSearch}
          onSearchChange={setUserSearch}
          searchPlaceholder="Tìm theo tên hoặc email..."
          filters={[{
            key: 'role', label: 'Vai trò', value: userRole, onChange: (v) => update({ role: v }),
            options: [{ value: '', label: 'Tất cả vai trò' }, ...Object.entries(ROLE_LABELS).map(([value, label]) => ({ value, label }))],
          }]}
          onReset={() => { setUserSearch(''); setParams(new URLSearchParams(), { replace: true }) }}
          meta={`${userRows.length} / ${filteredTotal} người dùng`}
        />
        <div className="table-responsive">
          <table className="table">
            <thead>
              <tr>
                <SortTh label="Họ tên" sortKey="fullName" sort={sort} onSort={toggle} />
                <SortTh label="Email" sortKey="email" sort={sort} onSort={toggle} />
                <SortTh label="Vai trò" sortKey="role" sort={sort} onSort={toggle} />
                <SortTh label="Ngày tham gia" sortKey="createdAt" sort={sort} onSort={toggle} />
                <th className="table__actions">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {userRows.map((u) => (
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
                  <td className="table__actions">
                    <Link
                      to={`/admin/users?keyword=${encodeURIComponent(u.email)}`}
                      className="icon-btn"
                      title="Xem trong Quản lý người dùng"
                      aria-label="Xem trong Quản lý người dùng"
                    >
                      <Eye size={15} />
                    </Link>
                  </td>
                </tr>
              ))}
              {userRows.length === 0 && (
                <tr><td colSpan={5} className="table__empty">
                  {recentUsers.length === 0 ? 'Chưa có dữ liệu' : 'Không có người dùng phù hợp'}
                </td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {examStats && examStats.bySubject.length > 0 && (
        <div className="admin-panel card">
          <h2 className="section-title">Đề thi theo môn</h2>
          <div className="pie-chart">
            <div className="pie-chart__canvas">
              <ResponsiveContainer width="100%" height="100%">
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
                  >
                    {pieData.map((d, i) => (
                      <Cell key={d.name} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value, name) => [`${value} đề`, name]} />
                </PieChart>
              </ResponsiveContainer>
              <div className="pie-chart__center">
                <strong>{pieTotal}</strong>
                <span>đề thi</span>
              </div>
            </div>

            <ul className="pie-chart__legend">
              {pieData.map((d, i) => (
                <li key={d.name}>
                  <i style={{ background: PIE_COLORS[i % PIE_COLORS.length] }} />
                  <span className="pie-chart__name">{d.name}</span>
                  <b>{d.value}</b>
                  <span className="pie-chart__pct">
                    {pieTotal ? Math.round((d.value / pieTotal) * 100) : 0}%
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </div>
  )
}
