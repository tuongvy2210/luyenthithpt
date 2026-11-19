import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { useAuth } from './context/AuthContext'
import Header from './components/Header'
import Footer from './components/Footer'
import AnnouncementBanner from './components/AnnouncementBanner'
import ScrollToTopButton from './components/ScrollToTopButton'
import ProtectedRoute from './components/ProtectedRoute'
import GuestRoute from './components/GuestRoute'
import AdminRoute from './components/AdminRoute'
import AuthModalLayout from './components/AuthModalLayout'
import AdminLayout from './layouts/AdminLayout'
import HomePage from './pages/HomePage'
import LoginPage from './pages/LoginPage'
import RegisterPage from './pages/RegisterPage'
import VerifyOtpPage from './pages/VerifyOtpPage'
import ForgotPasswordPage from './pages/ForgotPasswordPage'
import ResetPasswordPage from './pages/ResetPasswordPage'
import ProfilePage from './pages/ProfilePage'
import PracticePage from './pages/PracticePage'
import TopicPracticePage from './pages/TopicPracticePage'
import ExamListPage from './pages/ExamListPage'
import ExamDetailPage from './pages/ExamDetailPage'
import ExamTakingPage from './pages/ExamTakingPage'
import ExamResultPage from './pages/ExamResultPage'
import LearningAnalyticsPage from './pages/LearningAnalyticsPage'
import AdminDashboardPage from './pages/admin/AdminDashboardPage'
import AdminUsersPage from './pages/admin/AdminUsersPage'
import AdminExamsPage from './pages/admin/AdminExamsPage'
import AdminExamDetailPage from './pages/admin/AdminExamDetailPage'
import AdminExamEditPage from './pages/admin/AdminExamEditPage'
import AdminSubjectsPage from './pages/admin/AdminSubjectsPage'
import AdminTopicsPage from './pages/admin/AdminTopicsPage'
import AdminSettingsPage from './pages/admin/AdminSettingsPage'
import AdminLoginPage from './pages/admin/AdminLoginPage'
import GoogleCallbackPage from './pages/GoogleCallbackPage'
import { AboutPage, PrivacyPage, TermsPage, ContactPage } from './pages/InfoPages'

// Cac trang xac thuc hien dang modal noi tren trang chu
const AUTH_PATHS = ['/login', '/register', '/verify-otp', '/forgot-password', '/reset-password']

export default function App() {
  const location = useLocation()
  // Man hinh lam bai va khu vuc quan tri an header/footer cua site cong khai
  const isTakingExam = location.pathname.endsWith('/take')
  const isAdminArea = location.pathname.startsWith('/admin')
  const hideSiteChrome = isTakingExam || isAdminArea
  const isAuthRoute = AUTH_PATHS.includes(location.pathname)
  const isHomePage = location.pathname === '/' || isAuthRoute

  const { isAdmin } = useAuth()

  // Admin chi dung khu vuc quan tri: vao bat ky trang nguoi dung nao (/, /exams, /profile...) deu bi chuyen ve /admin.
  // (Dang nhap admin dung chung localStorage voi hoc sinh nen neu khong chan se thay giao dien nguoi dung bang tai khoan admin.)
  // Dung <Navigate> thay vi hien trang nguoi dung roi moi chuyen de khong bi chop giao dien hoc sinh.
  if (isAdmin && !isAdminArea) return <Navigate to="/admin" replace />

  return (
    <div className={`app ${isHomePage ? 'app--home' : ''}`}>
      {!hideSiteChrome && <AnnouncementBanner />}
      {!hideSiteChrome && <Header />}
      <main className="main">
        <Routes location={isAuthRoute ? { pathname: '/' } : location}>
          <Route path="/" element={<HomePage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/privacy" element={<PrivacyPage />} />
          <Route path="/terms" element={<TermsPage />} />
          <Route path="/contact" element={<ContactPage />} />
          <Route path="/exams" element={<ExamListPage />} />
          <Route path="/exams/:id" element={<ExamDetailPage />} />
          <Route path="/auth/google/callback" element={<GoogleCallbackPage />} />
          <Route element={<ProtectedRoute />}>
            <Route path="/profile" element={<ProfilePage />} />
            <Route path="/practice" element={<PracticePage />} />
            <Route path="/practice/topic/:topicId" element={<TopicPracticePage />} />
            <Route path="/analytics" element={<LearningAnalyticsPage />} />
            <Route path="/exams/:id/take" element={<ExamTakingPage />} />
            <Route path="/exams/:id/results/:attemptId" element={<ExamResultPage />} />
          </Route>
          <Route path="/admin/login" element={<AdminLoginPage />} />
          <Route element={<AdminRoute />}>
            <Route path="/admin" element={<AdminLayout />}>
              <Route index element={<AdminDashboardPage />} />
              <Route path="users" element={<AdminUsersPage />} />
              <Route path="exams" element={<AdminExamsPage />} />
              <Route path="exams/:id" element={<AdminExamDetailPage />} />
              <Route path="exams/:id/edit" element={<AdminExamEditPage />} />
              <Route path="subjects" element={<AdminSubjectsPage />} />
              <Route path="topics" element={<AdminTopicsPage />} />
              <Route path="settings" element={<AdminSettingsPage />} />
            </Route>
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      {isAuthRoute && (
        <Routes>
          <Route element={<AuthModalLayout />}>
            <Route element={<GuestRoute />}>
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
              <Route path="/verify-otp" element={<VerifyOtpPage />} />
              <Route path="/forgot-password" element={<ForgotPasswordPage />} />
              <Route path="/reset-password" element={<ResetPasswordPage />} />
            </Route>
          </Route>
        </Routes>
      )}
      {!hideSiteChrome && <Footer />}
      {!isTakingExam && <ScrollToTopButton />}
    </div>
  )
}
