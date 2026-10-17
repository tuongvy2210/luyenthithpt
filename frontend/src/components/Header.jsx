import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import Avatar from './Avatar'

export default function Header() {
  const { user, isAuthenticated, isAdmin, logout } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [menuOpen, setMenuOpen] = useState(false)
  const [navOpen, setNavOpen] = useState(false)
  const menuRef = useRef(null)

  useEffect(() => {
    const onClickOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) setMenuOpen(false)
    }
    document.addEventListener('mousedown', onClickOutside)
    return () => document.removeEventListener('mousedown', onClickOutside)
  }, [])

  // Dong menu mobile moi khi chuyen trang
  useEffect(() => {
    setNavOpen(false)
  }, [location.pathname])

  const handleLogout = async () => {
    setMenuOpen(false)
    await logout()
    navigate('/')
  }

  return (
    <header className="header">
      <div className="container header__inner">
        <Link to="/" className="logo">
          <span className="logo__mark">BEST</span>
          <span className="logo__text">THPT</span>
        </Link>

        <nav className={`nav ${navOpen ? 'is-open' : ''}`}>
          <NavLink to="/exams" className="nav__link">Kho đề thi</NavLink>
          <NavLink to="/practice" className="nav__link">Quản lý luyện tập</NavLink>
          {isAuthenticated && <NavLink to="/analytics" className="nav__link">Phân tích học tập</NavLink>}
        </nav>

        <button
          type="button"
          className={`nav-toggle ${navOpen ? 'is-open' : ''}`}
          aria-label="Mở menu"
          aria-expanded={navOpen}
          onClick={() => setNavOpen((o) => !o)}
        >
          <span />
          <span />
          <span />
        </button>

        {isAuthenticated ? (
          <div className="user-menu" ref={menuRef}>
            <button className="user-menu__trigger" onClick={() => setMenuOpen((o) => !o)}>
              <Avatar user={user} size={36} />
              <span className="user-menu__name">{user.fullName}</span>
              <span className="user-menu__caret">▾</span>
            </button>
            {menuOpen && (
              <div className="user-menu__dropdown">
                <div className="user-menu__info">
                  <strong>{user.fullName}</strong>
                  <span>{user.email}</span>
                </div>
                <Link to="/profile" className="user-menu__item" onClick={() => setMenuOpen(false)}>
                  Hồ sơ cá nhân
                </Link>
                {isAdmin && (
                  <Link to="/admin" className="user-menu__item" onClick={() => setMenuOpen(false)}>
                    Trang quản trị
                  </Link>
                )}
                <button className="user-menu__item user-menu__item--danger" onClick={handleLogout}>
                  Đăng xuất
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="header__actions">
            <Link to="/register" className="btn btn--ghost">Đăng ký</Link>
            <Link to="/login" className="btn btn--primary">Đăng nhập</Link>
          </div>
        )}
      </div>
    </header>
  )
}
