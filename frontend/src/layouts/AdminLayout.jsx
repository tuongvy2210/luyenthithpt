import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import Avatar from '../components/Avatar'
import { IconDashboard, IconUsers, IconExam, IconSubject, IconTopic, IconLogout } from '../components/AdminIcons'

export default function AdminLayout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const handleLogout = async () => {
    await logout()
    navigate('/login')
  }

  return (
    <div className="admin-shell">
      <header className="admin-navbar">
        <Link to="/admin" className="logo admin-navbar__logo">
          <span className="logo__mark">BEST</span>
          <span className="logo__text">THPT</span>
        </Link>
        <span className="admin-navbar__title">Trang quản trị</span>
        <div className="admin-navbar__right">
          <div className="admin-navbar__user">
            <Avatar user={user} size={34} />
            <span>{user.fullName}</span>
          </div>
          <button type="button" className="admin-navbar__logout" onClick={handleLogout} aria-label="Đăng xuất">
            <IconLogout />
          </button>
        </div>
      </header>

      <div className="admin-body">
        <aside className="admin-sidebar">
          <span className="admin-nav__label">Quản trị</span>
          <nav className="admin-nav">
            <NavLink to="/admin" end className="admin-nav__link">
              <span className="admin-nav__icon"><IconDashboard /></span> Tổng quan
            </NavLink>
            <NavLink to="/admin/users" className="admin-nav__link">
              <span className="admin-nav__icon"><IconUsers /></span> Người dùng
            </NavLink>
            <NavLink to="/admin/exams" className="admin-nav__link">
              <span className="admin-nav__icon"><IconExam /></span> Đề thi
            </NavLink>
            <NavLink to="/admin/subjects" className="admin-nav__link">
              <span className="admin-nav__icon"><IconSubject /></span> Môn học
            </NavLink>
            <NavLink to="/admin/topics" className="admin-nav__link">
              <span className="admin-nav__icon"><IconTopic /></span> Chủ đề
            </NavLink>
          </nav>
        </aside>

        <main className="admin-content">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
