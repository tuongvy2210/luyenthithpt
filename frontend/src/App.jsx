import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import Header from './components/Header'
import Footer from './components/Footer'
import AnnouncementBanner from './components/AnnouncementBanner'
import ScrollToTopButton from './components/ScrollToTopButton'
import ErrorBoundary from './components/ErrorBoundary'
import SessionLoading from './components/SessionLoading'
import ProtectedRoute from './components/ProtectedRoute'
import GuestRoute from './components/GuestRoute'
import AdminRoute from './components/AdminRoute'
import AuthModalLayout from './components/AuthModalLayout'
import HomePage from './pages/HomePage'
import LoginPage from './pages/LoginPage'
import RegisterPage from './pages/RegisterPage'
import VerifyOtpPage from './pages/VerifyOtpPage'
import ForgotPasswordPage from './pages/ForgotPasswordPage'
import ResetPasswordPage from './pages/ResetPasswordPage'

// Cac trang ngoai trang chu duoc tai khi mo toi (tach goi JS), trang chu va cac modal dang nhap tai ngay
const AdminLayout = lazy(() => import('./layouts/AdminLayout'))
const ProfilePage = lazy(() => import('./pages/ProfilePage'))
const PracticePage = lazy(() => import('./pages/PracticePage'))
const TopicPracticePage = lazy(() => import('./pages/TopicPracticePage'))
const ExamListPage = lazy(() => import('./pages/ExamListPage'))
const ExamDetailPage = lazy(() => import('./pages/ExamDetailPage'))
const ExamTakingPage = lazy(() => import('./pages/ExamTakingPage'))
const ExamResultPage = lazy(() => import('./pages/ExamResultPage'))
const LearningAnalyticsPage = lazy(() => import('./pages/LearningAnalyticsPage'))
const AdminDashboardPage = lazy(() => import('./pages/admin/AdminDashboardPage'))
const AdminUsersPage = lazy(() => import('./pages/admin/AdminUsersPage'))
const AdminExamsPage = lazy(() => import('./pages/admin/AdminExamsPage'))
const AdminExamDetailPage = lazy(() => import('./pages/admin/AdminExamDetailPage'))
const AdminExamEditPage = lazy(() => import('./pages/admin/AdminExamEditPage'))
const AdminSubjectsPage = lazy(() => import('./pages/admin/AdminSubjectsPage'))
const AdminTopicsPage = lazy(() => import('./pages/admin/AdminTopicsPage'))
const AdminSettingsPage = lazy(() => import('./pages/admin/AdminSettingsPage'))
const AdminLoginPage = lazy(() => import('./pages/admin/AdminLoginPage'))
const GoogleCallbackPage = lazy(() => import('./pages/GoogleCallbackPage'))
const AboutPage = lazy(() => import('./pages/InfoPages').then((m) => ({ default: m.AboutPage })))
const PrivacyPage = lazy(() => import('./pages/InfoPages').then((m) => ({ default: m.PrivacyPage })))
const TermsPage = lazy(() => import('./pages/InfoPages').then((m) => ({ default: m.TermsPage })))
const ContactPage = lazy(() => import('./pages/InfoPages').then((m) => ({ default: m.ContactPage })))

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
          <Suspense fallback={<SessionLoading />}>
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
          </Suspense>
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
