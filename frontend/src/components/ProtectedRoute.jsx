import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

/** Chi cho vao khi da dang nhap, neu chua thi chuyen sang trang dang nhap */
export default function ProtectedRoute() {
  const { isAuthenticated, initializing } = useAuth()
  const location = useLocation()

  if (initializing) return <div className="page-loading">Đang tải...</div>
  if (!isAuthenticated) {
    return <Navigate to="/dang-nhap" replace state={{ from: location.pathname }} />
  }
  return <Outlet />
}
