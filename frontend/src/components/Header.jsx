import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import Avatar from './Avatar'

export default function Header() {
  const { user, isAuthenticated, logout } = useAuth()
  const navigate = useNavigate()
  const [menuOpen, setMenuOpen] = useState(false)
  const menuRef = useRef(null)

  useEffect(() => {
    const onClickOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) setMenuOpen(false)
    }
    document.addEventListener('mousedown', onClickOutside)
    return () => document.removeEventListener('mousedown', onClickOutside)
  }, [])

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

        <nav className="nav">
          <NavLink to="/kho-de-thi" className="nav__link">Kho đề thi</NavLink>
          <NavLink to="/luyen-tap" className="nav__link">Quản lý luyện tập</NavLink>
        </nav>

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
                <Link to="/ho-so" className="user-menu__item" onClick={() => setMenuOpen(false)}>
                  Hồ sơ cá nhân
                </Link>
                <button className="user-menu__item user-menu__item--danger" onClick={handleLogout}>
                  Đăng xuất
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="header__actions">
            <Link to="/dang-ky" className="btn btn--ghost">Đăng ký</Link>
            <Link to="/dang-nhap" className="btn btn--primary">Đăng nhập</Link>
          </div>
        )}
      </div>
    </header>
  )
}
