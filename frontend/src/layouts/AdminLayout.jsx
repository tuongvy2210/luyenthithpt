import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { userApi } from '../api/authApi'
import { examApi } from '../api/examApi'
import { topicApi } from '../api/topicApi'
import {
  IconDashboard, IconUsers, IconExam, IconSubject, IconTopic, IconLogout, AdminSidebarArt,
} from '../components/AdminIcons'
import { ChevronLeft, ChevronRight } from 'lucide-react'

const NAV = [
  { to: '/admin', end: true, label: 'Tổng quan', Icon: IconDashboard },
  { to: '/admin/users', label: 'Người dùng', Icon: IconUsers, countKey: 'users' },
  { to: '/admin/exams', label: 'Đề thi', Icon: IconExam, countKey: 'exams' },
  { to: '/admin/subjects', label: 'Môn học', Icon: IconSubject, countKey: 'subjects' },
  { to: '/admin/topics', label: 'Chủ đề', Icon: IconTopic, countKey: 'topics' },
]

export default function AdminLayout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [collapsed, setCollapsed] = useState(false)
  const [counts, setCounts] = useState({})

  // So luong that hien tren huy hieu menu; lay lai moi lan doi trang de bot cu sau khi them/xoa o trang khac
  useEffect(() => {
    let cancelled = false
    Promise.allSettled([
      userApi.list({ page: 1, limit: 1 }).then((r) => r.pagination.total),
      examApi.exams({ size: 1 }).then((r) => r.totalItems),
      examApi.subjects().then((r) => r.length),
      topicApi.list().then((r) => r.length),
    ]).then(([users, exams, subjects, topics]) => {
      if (cancelled) return
      const val = (r) => (r.status === 'fulfilled' ? r.value : undefined)
      setCounts({ users: val(users), exams: val(exams), subjects: val(subjects), topics: val(topics) })
    })
    return () => { cancelled = true }
  }, [location.pathname])

  const handleLogout = async () => {
    await logout()
    navigate('/login')
  }

  return (
    <div className="admin-shell">
      <div className="admin-mobilebar">
        <Link to="/admin" className="logo">
          <span className="logo__mark">BEST</span>
          <span className="logo__text">THPT</span>
        </Link>
        <button type="button" className="admin-mobilebar__logout" onClick={handleLogout} aria-label="Đăng xuất">
          <IconLogout />
        </button>
      </div>

      <aside className={`admin-sidebar ${collapsed ? 'is-collapsed' : ''}`}>
        <div className="admin-side__brand">
          <Link to="/admin" className="logo">
            <span className="logo__mark">BEST</span>
            <span className="logo__text">THPT</span>
          </Link>
          <button
            type="button"
            className="admin-side__toggle"
            onClick={() => setCollapsed((c) => !c)}
            aria-label={collapsed ? 'Mở rộng menu' : 'Thu gọn menu'}
          >
            {collapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
          </button>
        </div>

        <nav className="admin-nav">
          {NAV.map(({ to, end, label, Icon, countKey }) => (
            <NavLink key={to} to={to} end={end} className="admin-nav__link" title={label}>
              <span className="admin-nav__icon"><Icon /></span>
              <span className="admin-nav__text">{label}</span>
              {countKey && counts[countKey] !== undefined && (
                <span className="admin-nav__badge">{counts[countKey]}</span>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="admin-side__spacer" />

        <div className="admin-side__art"><AdminSidebarArt /></div>

        <div className="admin-side__user">
          <span className="admin-side__email" title={user.email}>{user.email}</span>
          <button type="button" className="admin-side__logout" onClick={handleLogout}>
            <IconLogout />
            <span className="admin-side__logout-text">Đăng xuất</span>
          </button>
        </div>
      </aside>

      <main className="admin-content">
        <Outlet />
      </main>
    </div>
  )
}
