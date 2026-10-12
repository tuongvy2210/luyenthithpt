import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import Avatar from '../components/Avatar'

export default function AdminLayout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const handleLogout = async () => {
    await logout()
    navigate('/dang-nhap')
  }

  return (
    <div className="admin-shell">
      <aside className="admin-sidebar">
        <Link to="/quan-tri" className="logo logo--light admin-sidebar__logo">
          <span className="logo__mark">BEST</span>
          <span className="logo__text">THPT</span>
        </Link>

        <nav className="admin-nav">
          <NavLink to="/quan-tri" end className="admin-nav__link">
            <span className="admin-nav__icon">📊</span> Tổng quan
          </NavLink>
          <NavLink to="/quan-tri/nguoi-dung" className="admin-nav__link">
            <span className="admin-nav__icon">👥</span> Người dùng
          </NavLink>
          <NavLink to="/quan-tri/de-thi" className="admin-nav__link">
            <span className="admin-nav__icon">📝</span> Đề thi
          </NavLink>
        </nav>

        <button type="button" className="admin-sidebar__back" onClick={handleLogout}>
          Đăng xuất
        </button>
      </aside>

      <div className="admin-main">
        <header className="admin-topbar">
          <span className="admin-topbar__title">Trang quản trị</span>
          <div className="admin-topbar__user">
            <Avatar user={user} size={32} />
            <span>{user.fullName}</span>
          </div>
        </header>
        <main className="admin-content">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
