import { Suspense, useEffect, useRef, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useSettings } from '../context/SettingsContext'
import { userApi } from '../api/authApi'
import { examApi } from '../api/examApi'
import { topicApi } from '../api/topicApi'
import Avatar from '../components/Avatar'
import ErrorBoundary from '../components/ErrorBoundary'
import SessionLoading from '../components/SessionLoading'
import {
  IconDashboard, IconUsers, IconExam, IconSubject, IconTopic, IconSettings, IconLogout,
} from '../components/AdminIcons'
import { ChevronDown, ChevronLeft, ChevronRight, ExternalLink, MoreHorizontal, User } from 'lucide-react'

const NAV = [
  { to: '/admin', end: true, label: 'Tổng quan', Icon: IconDashboard },
  { to: '/admin/users', label: 'Người dùng', Icon: IconUsers, countKey: 'users' },
  { to: '/admin/exams', label: 'Đề thi', Icon: IconExam, countKey: 'exams' },
  { to: '/admin/subjects', label: 'Môn học', Icon: IconSubject, countKey: 'subjects' },
  { to: '/admin/topics', label: 'Chủ đề', Icon: IconTopic, countKey: 'topics' },
  { to: '/admin/settings', label: 'Cài đặt', Icon: IconSettings },
]

const PRIMARY_COUNT = 3
const MORE_NAV = NAV.slice(PRIMARY_COUNT)

const PAGE_TITLES = {
  '/admin': 'Bảng điều khiển tổng quan',
  '/admin/users': 'Quản lý người dùng',
  '/admin/exams': 'Quản lý đề thi',
  '/admin/subjects': 'Quản lý môn học',
  '/admin/topics': 'Quản lý chủ đề',
  '/admin/settings': 'Cài đặt hệ thống'
}

export default function AdminLayout() {
  const { user, logout } = useAuth()
  const { settings } = useSettings()
  const navigate = useNavigate()
  const location = useLocation()
  const [collapsed, setCollapsed] = useState(false)
  const [counts, setCounts] = useState({})
  const [menuOpen, setMenuOpen] = useState(false)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [moreOpen, setMoreOpen] = useState(false)
  const menuRef = useRef(null)
  const mobileMenuRef = useRef(null)
  const moreRef = useRef(null)

  useEffect(() => {
    const onClickOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(false)
      }
      if (mobileMenuRef.current && !mobileMenuRef.current.contains(e.target)) {
        setMobileMenuOpen(false)
      }
      if (moreRef.current && !moreRef.current.contains(e.target)) {
        setMoreOpen(false)
      }
    }
    document.addEventListener('mousedown', onClickOutside)
    document.addEventListener('touchstart', onClickOutside)
    return () => {
      document.removeEventListener('mousedown', onClickOutside)
      document.removeEventListener('touchstart', onClickOutside)
    }
  }, [])

  useEffect(() => {
    setMenuOpen(false)
    setMobileMenuOpen(false)
    setMoreOpen(false)
  }, [location.pathname])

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
    setMenuOpen(false)
    setMobileMenuOpen(false)
    await logout()
    navigate('/admin/login')
  }

  const isMoreActive = MORE_NAV.some(({ to, end }) =>
    end ? location.pathname === to : location.pathname.startsWith(to)
  )

  const currentTitle =
    PAGE_TITLES[location.pathname] ||
    (location.pathname.endsWith('/edit') && location.pathname.startsWith('/admin/exams/')
      ? 'Chỉnh sửa đề thi'
      : location.pathname.startsWith('/admin/exams/')
        ? 'Chi tiết đề thi'
        : 'Hệ thống quản trị')

  return (
    <div className="admin-shell">
      <div className="admin-mobilebar">
        <Link to="/admin" className="logo" aria-label={settings.siteName || 'Ôn Thi THPT'}>
          <img
            src={settings.logoUrl || '/logo/f2597866-eb4e-44fa-9b4b-79943d7595a8.png'}
            alt={settings.siteName || 'Ôn Thi THPT'}
            className="logo__img"
          />
        </Link>
        <div className="admin-mobilebar__right">
          <Link
            to="/"
            className="admin-header__home-link admin-mobilebar__home-link"
            title="Xem trang chủ học sinh"
            aria-label="Xem trang chủ học sinh"
          >
            <ExternalLink size={15} />
            <span>Trang chủ</span>
          </Link>

          <div className="admin-user-menu admin-user-menu--mobile" ref={mobileMenuRef}>
            <button
              type="button"
              className="admin-user-menu__trigger admin-user-menu__trigger--mobile"
              onClick={() => setMobileMenuOpen((o) => !o)}
              aria-expanded={mobileMenuOpen}
              title={user?.fullName || 'Tài khoản quản trị'}
              aria-label="Tài khoản quản trị"
            >
              <Avatar user={user} size={32} />
              <ChevronDown size={14} className={`admin-user-menu__caret ${mobileMenuOpen ? 'is-open' : ''}`} />
            </button>

            {mobileMenuOpen && (
              <div className="admin-user-menu__dropdown">
                <div className="admin-user-menu__info">
                  <strong>{user?.fullName || 'Quản trị viên'}</strong>
                  <span>{user?.email}</span>
                </div>
                <Link
                  to="/profile"
                  className="admin-user-menu__item"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  <User size={15} />
                  <span>Hồ sơ cá nhân</span>
                </Link>
                <button
                  type="button"
                  className="admin-user-menu__item admin-user-menu__item--danger"
                  onClick={handleLogout}
                >
                  <IconLogout />
                  <span>Đăng xuất</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      <aside className={`admin-sidebar ${collapsed ? 'is-collapsed' : ''}`}>
        <div className="admin-side__brand">
          <Link to="/admin" className="logo" aria-label={settings.siteName || 'Ôn Thi THPT'}>
            <img
              src={
                collapsed
                  ? '/logo/dfe2f346-4ebe-4d58-bb71-335af22dc8bc.png'
                  : settings.logoUrl || '/logo/f2597866-eb4e-44fa-9b4b-79943d7595a8.png'
              }
              alt={settings.siteName || 'Ôn Thi THPT'}
              className={`logo__img ${collapsed ? 'logo__img--compact' : ''}`}
            />
          </Link>
        </div>

        <nav className="admin-nav">
          {NAV.map(({ to, end, label, Icon, countKey }, idx) => {
            const isDesktopOnly = idx >= PRIMARY_COUNT
            return (
              <NavLink
                key={to}
                to={to}
                end={end}
                className={({ isActive }) =>
                  `admin-nav__link ${isDesktopOnly ? 'admin-nav__link--desktop-only' : ''} ${isActive ? 'active' : ''}`
                }
                title={label}
              >
                {({ isActive }) => (
                  <>
                    <span className="admin-nav__icon">
                      <Icon fill={isActive ? 'currentColor' : 'none'} />
                    </span>
                    <span className="admin-nav__text">{label}</span>
                    {countKey && counts[countKey] !== undefined && (
                      <span className="admin-nav__badge">{counts[countKey]}</span>
                    )}
                  </>
                )}
              </NavLink>
            )
          })}

          <div className="admin-nav__more" ref={moreRef}>
            <button
              type="button"
              className={`admin-nav__link admin-nav__more-btn ${isMoreActive ? 'active' : ''} ${moreOpen ? 'is-open' : ''}`}
              onClick={() => setMoreOpen((o) => !o)}
              title="Thêm mục quản trị"
              aria-label="Thêm mục quản trị"
              aria-expanded={moreOpen}
            >
              <span className="admin-nav__icon">
                <MoreHorizontal fill={isMoreActive ? 'currentColor' : 'none'} />
              </span>
              <span className="admin-nav__text">Thêm</span>
            </button>

            {moreOpen && (
              <div className="admin-nav__dropdown">
                <div className="admin-nav__dropdown-title">Mục khác</div>
                {MORE_NAV.map(({ to, end, label, Icon, countKey }) => (
                  <NavLink
                    key={to}
                    to={to}
                    end={end}
                    className={({ isActive }) =>
                      `admin-nav__dropdown-item ${isActive ? 'active' : ''}`
                    }
                    onClick={() => setMoreOpen(false)}
                  >
                    {({ isActive }) => (
                      <>
                        <span className="admin-nav__icon">
                          <Icon fill={isActive ? 'currentColor' : 'none'} size={18} />
                        </span>
                        <span className="admin-nav__dropdown-text">{label}</span>
                        {countKey && counts[countKey] !== undefined && (
                          <span className="admin-nav__badge">{counts[countKey]}</span>
                        )}
                      </>
                    )}
                  </NavLink>
                ))}
              </div>
            )}
          </div>
        </nav>

        <div className="admin-side__spacer" />

        {/* <div className="admin-side__art"><AdminSidebarArt /></div> */}
      </aside>

      <div className="admin-main">
        <header className="admin-header">
          <div className="admin-header__left">
            <button
              type="button"
              className="admin-side__toggle"
              onClick={() => setCollapsed((c) => !c)}
              title={collapsed ? 'Mở rộng menu' : 'Thu gọn menu'}
              aria-label={collapsed ? 'Mở rộng menu' : 'Thu gọn menu'}
            >
              {collapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
            </button>
            <div className="admin-header__divider" />
            <span className="admin-header__crumb">Quản trị</span>
            <span className="admin-header__sep">/</span>
            <strong className="admin-header__title">{currentTitle}</strong>
          </div>

          <div className="admin-header__right">
            <Link to="/" className="admin-header__home-link">
              <ExternalLink size={14} />
              <span>Trang chủ</span>
            </Link>
            <div className="admin-header__divider" />
            <div className="admin-user-menu" ref={menuRef}>
              <button
                type="button"
                className="admin-user-menu__trigger"
                onClick={() => setMenuOpen((o) => !o)}
                aria-expanded={menuOpen}
              >
                <Avatar user={user} size={32} />
                <div className="admin-header__user-info">
                  <strong>{user?.fullName || 'Quản trị viên'}</strong>
                  <span>{user?.email}</span>
                </div>
                <ChevronDown size={15} className={`admin-user-menu__caret ${menuOpen ? 'is-open' : ''}`} />
              </button>

              {menuOpen && (
                <div className="admin-user-menu__dropdown">
                  <div className="admin-user-menu__info">
                    <strong>{user?.fullName || 'Quản trị viên'}</strong>
                    <span>{user?.email}</span>
                  </div>
                  <Link
                    to="/profile"
                    className="admin-user-menu__item"
                    onClick={() => setMenuOpen(false)}
                  >
                    <User size={15} />
                    <span>Hồ sơ cá nhân</span>
                  </Link>
                  <button
                    type="button"
                    className="admin-user-menu__item admin-user-menu__item--danger"
                    onClick={handleLogout}
                  >
                    <IconLogout />
                    <span>Đăng xuất</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="admin-content">
          <ErrorBoundary resetKey={location.pathname}>
            <Suspense fallback={<SessionLoading />}>
              <Outlet />
            </Suspense>
          </ErrorBoundary>
        </main>
      </div>
    </div>
  )
}
