import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import { ChevronDown, LayoutDashboard, LogOut, User } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useSettings } from '../context/SettingsContext'
import Avatar from './Avatar'

export default function Header() {
  const { user, isAuthenticated, isAdmin, logout } = useAuth()
  const { settings } = useSettings()
  const navigate = useNavigate()
  const location = useLocation()
  const [menuOpen, setMenuOpen] = useState(false)
  const [navOpen, setNavOpen] = useState(false)
  const [isScrolled, setIsScrolled] = useState(false)
  const menuRef = useRef(null)

  useEffect(() => {
    const onScroll = () => {
      setIsScrolled(window.scrollY > 10)
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    onScroll()
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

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
    <header className={`header ${isScrolled ? 'is-scrolled' : ''}`}>
      <div className="container header__inner">
        <Link to="/" className="logo" aria-label={settings.siteName || 'Ôn Thi THPT'}>
          <img
            src={settings.logoUrl || '/logo/f2597866-eb4e-44fa-9b4b-79943d7595a8.png'}
            alt={settings.siteName || 'Ôn Thi THPT'}
            className="logo__img"
          />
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
            <button
              type="button"
              className="user-menu__trigger"
              onClick={() => setMenuOpen((o) => !o)}
              aria-expanded={menuOpen}
              title={user?.fullName || 'Tài khoản cá nhân'}
              aria-label="Tài khoản cá nhân"
            >
              <Avatar user={user} size={34} />
              <span className="user-menu__name">{user?.fullName || 'Học sinh'}</span>
              <ChevronDown size={14} className={`user-menu__caret ${menuOpen ? 'is-open' : ''}`} />
            </button>
            {menuOpen && (
              <div className="user-menu__dropdown">
                <div className="user-menu__info">
                  <strong>{user?.fullName || 'Người dùng'}</strong>
                  <span>{user?.email}</span>
                </div>
                <Link to="/profile" className="user-menu__item" onClick={() => setMenuOpen(false)}>
                  <User size={15} />
                  <span>Hồ sơ cá nhân</span>
                </Link>
                {isAdmin && (
                  <Link to="/admin" className="user-menu__item" onClick={() => setMenuOpen(false)}>
                    <LayoutDashboard size={15} />
                    <span>Trang quản trị</span>
                  </Link>
                )}
                <button
                  type="button"
                  className="user-menu__item user-menu__item--danger"
                  onClick={handleLogout}
                >
                  <LogOut size={15} />
                  <span>Đăng xuất</span>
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
