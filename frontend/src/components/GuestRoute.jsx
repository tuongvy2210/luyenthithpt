import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

/**
 * Trang dang nhap / dang ky: da dang nhap thi chuyen ve trang truoc do (state.from)
 * hoac trang chu. Nho vay sau khi login/register thanh cong se tu dong dieu huong.
 */
export default function GuestRoute() {
  const { isAuthenticated, initializing } = useAuth()
  const location = useLocation()

  if (initializing) return <div className="page-loading">Đang tải...</div>
  if (isAuthenticated) return <Navigate to={location.state?.from || '/'} replace />
  return <Outlet />
}
