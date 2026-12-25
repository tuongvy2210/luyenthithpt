import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import Header from './components/Header'
import Footer from './components/Footer'
import AnnouncementBanner from './components/AnnouncementBanner'
import ScrollToTopButton from './components/ScrollToTopButton'
import ErrorBoundary from './components/ErrorBoundary'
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

  // Phien dang nhap cua quan tri vien va hoc sinh duoc luu RIENG theo khu vuc (/admin... va cac trang con lai),
  // nen cung 1 trinh duyet co the dung dong thoi ca hai (xem context/AuthContext.jsx va api/client.js).

  return (
    <div className={`app ${isHomePage ? 'app--home' : ''}`}>
      {!hideSiteChrome && <AnnouncementBanner />}
      {!hideSiteChrome && <Header />}
      <main className="main">
        <ErrorBoundary resetKey={location.pathname}>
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
        </ErrorBoundary>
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
