import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import Header from './components/Header'
import Footer from './components/Footer'
import ProtectedRoute from './components/ProtectedRoute'
import GuestRoute from './components/GuestRoute'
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

export default function App() {
  const location = useLocation()
  // Man hinh lam bai an header/footer cua site de tap trung, giong cac nen tang thi thu that
  const isTakingExam = location.pathname.endsWith('/lam-bai')

  return (
    <div className="app">
      {!isTakingExam && <Header />}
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
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      {!isTakingExam && <Footer />}
    </div>
  )
}
