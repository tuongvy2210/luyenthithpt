import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import SessionLoading from './SessionLoading'

/**
 * Trang dang nhap / dang ky: da dang nhap thi chuyen ve trang truoc do (state.from)
 * hoac trang chu. Nho vay sau khi login/register thanh cong se tu dong dieu huong.
 */
export default function GuestRoute() {
  const { isAuthenticated, isAdmin, initializing } = useAuth()
  const location = useLocation()

  if (initializing) return <SessionLoading />
  // Form nay chi danh cho hoc sinh; admin da dang nhap thi quay ve trang chu (co the vao trang quan tri tu menu)
  if (isAuthenticated) return <Navigate to={isAdmin ? '/' : (location.state?.from || '/')} replace />
  return <Outlet />
}
