import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

/** Chi cho vao khi da dang nhap VA la ADMIN, nguoc lai dieu huong ve noi hop ly */
export default function AdminRoute() {
  const { isAuthenticated, isAdmin, initializing } = useAuth()

  if (initializing) return <div className="page-loading">Đang tải...</div>
  if (!isAuthenticated) return <Navigate to="/dang-nhap" replace state={{ from: '/quan-tri' }} />
  if (!isAdmin) return <Navigate to="/" replace />
  return <Outlet />
}
