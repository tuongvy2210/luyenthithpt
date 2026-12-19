import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { authApi } from '../api/authApi'
import { keysFor } from '../api/client'

const AuthContext = createContext(null)

// Hai phien dang nhap rieng theo khu vuc ('admin' = duong dan /admin..., 'site' = trang hoc sinh) de admin va
// hoc sinh dung chung 1 trinh duyet khong ghi de len nhau (moi khu vuc luu token o khoa rieng, xem api/client.js).
const areaOf = (pathname) => (pathname.startsWith('/admin') ? 'admin' : 'site')
const hasToken = (area) => !!localStorage.getItem(keysFor(area).access)
// Loi tam thoi (mat mang, 429, may chu dang loi): phien van con dung nen giu lai va thu lai sau, khong dang xuat
const isTemporary = (err) => {
  const status = err?.response?.status
  return !status || status === 429 || status >= 500
}
const RETRY_MS = 5000
const clearTokens = (area) => {
  const keys = keysFor(area)
  localStorage.removeItem(keys.access)
  localStorage.removeItem(keys.refresh)
}

export function AuthProvider({ children }) {
  const { pathname } = useLocation()
  const area = areaOf(pathname)

  // state.area = khu vuc ma phien dang luu o day da duoc tai xong. Chuyen khu vuc (vd tu /admin ra trang chu)
  // thi state.area khac area hien tai -> coi nhu chua dang nhap cho den khi tai xong phien cua khu vuc moi,
  // nen khong bao gio hien tai khoan cua khu vuc nay o khu vuc kia (khong "chop" giao dien).
  const [state, setState] = useState({ area: null, user: null })
  const loaded = state.area === area
  const user = loaded ? state.user : null
  // Dang kiem tra token luc mo trang / doi khu vuc -> chua render route bao ve
  const initializing = !loaded && hasToken(area)
  // Chua tai duoc phien vi loi tam thoi, dang tu thu lai
  const [reconnecting, setReconnecting] = useState(false)

  useEffect(() => {
    setReconnecting(false)
    let cancelled = false
    let timer
    const load = () => {
      if (!hasToken(area)) {
        setReconnecting(false)
        setState({ area, user: null })
        return
      }
      authApi
        .me()
        .then((me) => {
          if (cancelled) return
          setReconnecting(false)
          // Phong ngua token cu (tu truoc khi tach phien): khu vuc hoc sinh khong duoc mang tai khoan ADMIN,
          // khu vuc quan tri khong duoc mang tai khoan khac ADMIN.
          const wrongArea = (area === 'site' && me.role === 'ADMIN') || (area === 'admin' && me.role !== 'ADMIN')
          if (wrongArea) {
            clearTokens(area)
            setState({ area, user: null })
          } else {
            setState({ area, user: me })
          }
        })
        .catch((err) => {
          if (cancelled) return
          if (isTemporary(err) && hasToken(area)) {
            setReconnecting(true)
            timer = setTimeout(load, RETRY_MS)
            return
          }
          setReconnecting(false)
          clearTokens(area)
          setState({ area, user: null })
        })
    }
    load()
    return () => { cancelled = true; clearTimeout(timer) }
  }, [area])

  useEffect(() => {
    const onUnauthorized = () => setState((s) => ({ ...s, user: null }))
    window.addEventListener('auth:unauthorized', onUnauthorized)
    return () => window.removeEventListener('auth:unauthorized', onUnauthorized)
  }, [])

  // Cho phep truyen gia tri hoac ham (giong setState) vi cac trang cap nhat ho so goi setUser(user moi)
  const setUser = useCallback((next) => {
    setState((s) => ({ ...s, user: typeof next === 'function' ? next(s.user) : next }))
  }, [])

  // Luu phien vao khoa cua khu vuc dang dang nhap: dang nhap quan tri -> 'admin', con lai -> 'site'
  const saveSession = useCallback((res, loginArea = 'site') => {
    const keys = keysFor(loginArea)
    localStorage.setItem(keys.access, res.accessToken)
    localStorage.setItem(keys.refresh, res.refreshToken)
    setState({ area: loginArea, user: res.user })
    return res.user
  }, [])

  // Chi gui thong tin dang ky + OTP ve email, CHUA dang nhap ngay (khong co token tra ve).
  // Trang dang ky phai dieu huong sang man hinh nhap OTP sau khi goi ham nay.
  const register = useCallback((data) => authApi.register(data), [])

  const resendCode = useCallback((email) => authApi.resendCode(email), [])

  // Nhap dung ma OTP moi thuc su tao xong tai khoan va duoc dang nhap
  const verifyRegister = useCallback((email, code) =>
    authApi.verifyRegister(email, code).then((res) => saveSession(res, 'site')), [saveSession])

  const login = useCallback((identifier, password) =>
    authApi.login({ identifier, password }).then((res) => saveSession(res, 'site')), [saveSession])

  const adminLogin = useCallback((identifier, password) =>
    authApi.adminLogin({ identifier, password }).then((res) => saveSession(res, 'admin')), [saveSession])

  // Dang nhap qua Google: GoogleCallbackPage nhan one-time exchange code tu URL,
  // gui len BE de doi lay tokens va thong tin user.
  const loginWithGoogleCode = useCallback(async (code) => {
    const res = await authApi.exchangeGoogleCode(code)
    return saveSession(res, 'site')
  }, [saveSession])

  // Fallback neu token duoc truyen truc tiep (luon la phien hoc sinh)
  const loginWithTokens = useCallback(async (accessToken, refreshToken) => {
    const keys = keysFor('site')
    localStorage.setItem(keys.access, accessToken)
    localStorage.setItem(keys.refresh, refreshToken)
    const me = await authApi.me()
    setState({ area: 'site', user: me })
    return me
  }, [])

  const forgotPassword = useCallback((email) => authApi.forgotPassword(email), [])
  const resetPassword = useCallback((email, code, newPassword) =>
    authApi.resetPassword(email, code, newPassword), [])

  // Chi dang xuat phien cua khu vuc hien tai (admin dang xuat khong lam mat phien hoc sinh o tab khac, va nguoc lai)
  const logout = useCallback(async () => {
    try {
      await authApi.logout()
    } catch {
      // Token da het han thi van xoa phia client
    } finally {
      clearTokens(area)
      setState({ area, user: null })
    }
  }, [area])

  const value = useMemo(
    () => ({
      user, setUser, initializing, reconnecting, isAuthenticated: !!user, isAdmin: user?.role === 'ADMIN',
      register, verifyRegister, resendCode, login, adminLogin, loginWithGoogleCode, loginWithTokens, logout, forgotPassword, resetPassword,
    }),
    [user, setUser, initializing, reconnecting, register, verifyRegister, resendCode, login, adminLogin, loginWithGoogleCode, loginWithTokens, logout, forgotPassword, resetPassword],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
