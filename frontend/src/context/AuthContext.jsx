import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { authApi } from '../api/authApi'
import { TOKEN_KEY } from '../api/client'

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
      .catch(() => localStorage.removeItem(TOKEN_KEY))
      .finally(() => setInitializing(false))
  }, [])

  useEffect(() => {
    const onUnauthorized = () => setUser(null)
    window.addEventListener('auth:unauthorized', onUnauthorized)
    return () => window.removeEventListener('auth:unauthorized', onUnauthorized)
  }, [])

  const saveSession = useCallback((res) => {
    localStorage.setItem(TOKEN_KEY, res.accessToken)
    setUser(res.user)
    return res.user
  }, [])

  const login = useCallback((identifier, password) =>
    authApi.login({ identifier, password }).then(saveSession), [saveSession])

  const register = useCallback((data) =>
    authApi.register(data).then(saveSession), [saveSession])

  const logout = useCallback(async () => {
    try {
      await authApi.logout()
    } catch {
      // Token da het han thi van xoa phia client
    } finally {
      localStorage.removeItem(TOKEN_KEY)
      setUser(null)
    }
  }, [])

  const value = useMemo(
    () => ({ user, setUser, initializing, isAuthenticated: !!user, login, register, logout }),
    [user, initializing, login, register, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
