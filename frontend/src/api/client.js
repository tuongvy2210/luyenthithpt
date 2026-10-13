import axios from 'axios'

export const TOKEN_KEY = 'dol_access_token'
export const REFRESH_TOKEN_KEY = 'dol_refresh_token'

const baseURL = import.meta.env.VITE_API_URL || ''

const client = axios.create({ baseURL })

// Gan JWT vao moi request
client.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY)
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

// Backend tra ve { success, message, data } khi thanh cong -> bo lop boc ngoai,
// de cac noi goi API chi can doc thang r.data nhu truoc (khong phai sua tung cho goi API).
// Giu lai ca "message" (vd "Đổi mật khẩu thành công") gop chung voi "data" (vd { user }),
// vi nhieu API data la null nhung van can hien thi message cho nguoi dung.
client.interceptors.response.use((res) => {
  if (res.data && typeof res.data === 'object' && 'success' in res.data) {
    const inner = res.data.data
    // Neu data la mang (vd GET /api/subjects) thi giu nguyen mang, khong spread vao {}
    // (spread mang vao object se bien no thanh { 0: ..., 1: ... } lam .map() loi).
    res.data = Array.isArray(inner) ? inner : { ...(inner || {}), message: res.data.message }
  }
  return res
})

function clearSession() {
  localStorage.removeItem(TOKEN_KEY)
  localStorage.removeItem(REFRESH_TOKEN_KEY)
}

// Access token het han sau 15 phut (xem backend/.env.example: JWT_ACCESS_EXPIRES) nen phai
// tu dong lam moi bang refresh token, khong thi nguoi dung se bi van ra lien tuc.
let refreshPromise = null

async function refreshAccessToken() {
  const refreshToken = localStorage.getItem(REFRESH_TOKEN_KEY)
  if (!refreshToken) throw new Error('Không có refresh token')

  // Dung axios goc (khong qua interceptor cua client) de tranh vong lap goi lai chinh no
  const res = await axios.post(`${baseURL}/api/auth/refresh`, { refreshToken })
  const data = res.data?.data ?? res.data
  localStorage.setItem(TOKEN_KEY, data.accessToken)
  localStorage.setItem(REFRESH_TOKEN_KEY, data.refreshToken)
  return data.accessToken
}

client.interceptors.response.use(undefined, async (error) => {
  const original = error.config
  const status = error.response?.status
  const isAuthEndpoint = original?.url?.includes('/api/auth/login') || original?.url?.includes('/api/auth/refresh')

  if (status === 401 && !original?._retried && !isAuthEndpoint && localStorage.getItem(REFRESH_TOKEN_KEY)) {
    original._retried = true
    try {
      // Nhieu request 401 cung luc thi chi lam moi token 1 lan, cac request con lai cho chung
      refreshPromise = refreshPromise || refreshAccessToken().finally(() => { refreshPromise = null })
      const newToken = await refreshPromise
      original.headers.Authorization = `Bearer ${newToken}`
      return client(original)
    } catch {
      clearSession()
      window.dispatchEvent(new Event('auth:unauthorized'))
      return Promise.reject(error)
    }
  }

  if (status === 401 && localStorage.getItem(TOKEN_KEY)) {
    clearSession()
    window.dispatchEvent(new Event('auth:unauthorized'))
  }
  return Promise.reject(error)
})

/** Lay message loi than thien tu response cua backend */
export function getErrorMessage(error, fallback = 'Đã có lỗi xảy ra, vui lòng thử lại') {
  return error.response?.data?.message || (error.request && !error.response
    ? 'Không thể kết nối tới máy chủ'
    : fallback)
}

/** Loi theo tung field (validation 400) */
export function getFieldErrors(error) {
  return error.response?.data?.errors || {}
}

export default client
