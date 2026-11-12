import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { authApi } from '../api/authApi'
import { TOKEN_KEY, REFRESH_TOKEN_KEY } from '../api/client'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  // Dang kiem tra token luc mo trang -> chua render route bao ve
  const [initializing, setInitializing] = useState(() => !!localStorage.getItem(TOKEN_KEY))

  useEffect(() => {
    if (!localStorage.getItem(TOKEN_KEY)) return
    authApi
      .me()
      .then(setUser)
      .catch(() => {
        localStorage.removeItem(TOKEN_KEY)
        localStorage.removeItem(REFRESH_TOKEN_KEY)
      })
      .finally(() => setInitializing(false))
  }, [])

  useEffect(() => {
    const onUnauthorized = () => setUser(null)
    window.addEventListener('auth:unauthorized', onUnauthorized)
    return () => window.removeEventListener('auth:unauthorized', onUnauthorized)
  }, [])

  const saveSession = useCallback((res) => {
    localStorage.setItem(TOKEN_KEY, res.accessToken)
    localStorage.setItem(REFRESH_TOKEN_KEY, res.refreshToken)
    setUser(res.user)
    return res.user
  }, [])

  // Chi gui thong tin dang ky + OTP ve email, CHUA dang nhap ngay (khong co token tra ve).
  // Trang dang ky phai dieu huong sang man hinh nhap OTP sau khi goi ham nay.
  const register = useCallback((data) => authApi.register(data), [])

  const resendCode = useCallback((email) => authApi.resendCode(email), [])

  // Nhap dung ma OTP moi thuc su tao xong tai khoan va duoc dang nhap
  const verifyRegister = useCallback((email, code) =>
    authApi.verifyRegister(email, code).then(saveSession), [saveSession])

  const login = useCallback((identifier, password) =>
    authApi.login({ identifier, password }).then(saveSession), [saveSession])

  const adminLogin = useCallback((identifier, password) =>
    authApi.adminLogin({ identifier, password }).then(saveSession), [saveSession])

  // Dang nhap qua Google: GoogleCallbackPage nhan one-time exchange code tu URL,
  // gui len BE de doi lay tokens va thong tin user.
  const loginWithGoogleCode = useCallback(async (code) => {
    const res = await authApi.exchangeGoogleCode(code)
    return saveSession(res)
  }, [saveSession])

  // Fallback neu token duoc truyen truc tiep
  const loginWithTokens = useCallback(async (accessToken, refreshToken) => {
    localStorage.setItem(TOKEN_KEY, accessToken)
    localStorage.setItem(REFRESH_TOKEN_KEY, refreshToken)
    const me = await authApi.me()
    setUser(me)
    return me
  }, [])

  const forgotPassword = useCallback((email) => authApi.forgotPassword(email), [])
  const resetPassword = useCallback((email, code, newPassword) =>
    authApi.resetPassword(email, code, newPassword), [])

  const logout = useCallback(async () => {
    try {
      await authApi.logout()
    } catch {
      // Token da het han thi van xoa phia client
    } finally {
      localStorage.removeItem(TOKEN_KEY)
      localStorage.removeItem(REFRESH_TOKEN_KEY)
      setUser(null)
    }
  }, [])

  const value = useMemo(
    () => ({
      user, setUser, initializing, isAuthenticated: !!user, isAdmin: user?.role === 'ADMIN',
      register, verifyRegister, resendCode, login, adminLogin, loginWithGoogleCode, loginWithTokens, logout, forgotPassword, resetPassword,
    }),
    [user, initializing, register, verifyRegister, resendCode, login, adminLogin, loginWithGoogleCode, loginWithTokens, logout, forgotPassword, resetPassword],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
