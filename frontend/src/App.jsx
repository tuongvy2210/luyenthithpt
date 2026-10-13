import { useEffect } from 'react'
import { Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import Header from './components/Header'
import Footer from './components/Footer'
import ProtectedRoute from './components/ProtectedRoute'
import GuestRoute from './components/GuestRoute'
import AdminRoute from './components/AdminRoute'
import AdminLayout from './layouts/AdminLayout'
import { useAuth } from './context/AuthContext'
import HomePage from './pages/HomePage'
import LoginPage from './pages/LoginPage'
import RegisterPage from './pages/RegisterPage'
import VerifyOtpPage from './pages/VerifyOtpPage'
import ForgotPasswordPage from './pages/ForgotPasswordPage'
import ResetPasswordPage from './pages/ResetPasswordPage'
import ProfilePage from './pages/ProfilePage'
import PracticePage from './pages/PracticePage'
import ExamListPage from './pages/ExamListPage'
import ExamDetailPage from './pages/ExamDetailPage'
import ExamTakingPage from './pages/ExamTakingPage'
import ExamResultPage from './pages/ExamResultPage'
import AdminDashboardPage from './pages/admin/AdminDashboardPage'
import AdminUsersPage from './pages/admin/AdminUsersPage'
import AdminExamsPage from './pages/admin/AdminExamsPage'
import AdminSubjectsPage from './pages/admin/AdminSubjectsPage'

export default function App() {
  const location = useLocation()
  const navigate = useNavigate()
  const { isAdmin } = useAuth()
  // Man hinh lam bai va khu vuc quan tri an header/footer cua site cong khai
  const isTakingExam = location.pathname.endsWith('/lam-bai')
  const isAdminArea = location.pathname.startsWith('/quan-tri')
  const hideSiteChrome = isTakingExam || isAdminArea

  // Admin chi dung khu vuc quan tri, khong can thay giao dien danh cho hoc sinh.
  // Dieu huong bang effect (khong return som o day) de khong lam mat trang (header/nen) khi chuyen huong,
  // tranh hien tuong "chop trang" luc tai lai trang hoac dang nhap xong.
  useEffect(() => {
    if (isAdmin && !isAdminArea) navigate('/quan-tri', { replace: true })
  }, [isAdmin, isAdminArea, navigate])

  return (
    <div className="app">
      {!hideSiteChrome && <Header />}
      <main className="main">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/kho-de-thi" element={<ExamListPage />} />
          <Route path="/de-thi/:id" element={<ExamDetailPage />} />
          <Route element={<GuestRoute />}>
            <Route path="/dang-nhap" element={<LoginPage />} />
            <Route path="/dang-ky" element={<RegisterPage />} />
            <Route path="/xac-thuc-otp" element={<VerifyOtpPage />} />
            <Route path="/quen-mat-khau" element={<ForgotPasswordPage />} />
            <Route path="/dat-lai-mat-khau" element={<ResetPasswordPage />} />
          </Route>
          <Route element={<ProtectedRoute />}>
            <Route path="/ho-so" element={<ProfilePage />} />
            <Route path="/luyen-tap" element={<PracticePage />} />
            <Route path="/de-thi/:id/lam-bai" element={<ExamTakingPage />} />
            <Route path="/de-thi/:id/ket-qua/:attemptId" element={<ExamResultPage />} />
          </Route>
          <Route element={<AdminRoute />}>
            <Route path="/quan-tri" element={<AdminLayout />}>
              <Route index element={<AdminDashboardPage />} />
              <Route path="nguoi-dung" element={<AdminUsersPage />} />
              <Route path="de-thi" element={<AdminExamsPage />} />
              <Route path="mon-hoc" element={<AdminSubjectsPage />} />
            </Route>
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      {!hideSiteChrome && <Footer />}
    </div>
  )
}
