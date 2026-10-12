import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

/**
 * Trang dang nhap / dang ky: da dang nhap thi chuyen ve trang truoc do (state.from)
 * hoac trang chu. Nho vay sau khi login/register thanh cong se tu dong dieu huong.
 */
export default function GuestRoute() {
  const { isAuthenticated, isAdmin, initializing } = useAuth()
  const location = useLocation()

  if (initializing) return <div className="page-loading">Đang tải...</div>
  // Admin dang nhap xong vao thang trang quan tri, bo qua "from" (khong can thay giao dien nguoi dung)
  if (isAuthenticated) return <Navigate to={isAdmin ? '/quan-tri' : (location.state?.from || '/')} replace />
  return <Outlet />
}
