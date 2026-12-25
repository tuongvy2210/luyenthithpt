import axios from 'axios'

// Hai phien dang nhap RIENG theo khu vuc, de admin va hoc sinh dung cung 1 trinh duyet khong ghi de len nhau:
//  - khu vuc 'admin' (duong dan bat dau bang /admin): khoa rieng cua quan tri vien
//  - khu vuc 'site'  (cac trang con lai, danh cho hoc sinh): khoa cu cua hoc sinh
export const SITE_KEYS = { access: 'dol_access_token', refresh: 'dol_refresh_token' }
export const ADMIN_KEYS = { access: 'dol_admin_access_token', refresh: 'dol_admin_refresh_token' }
// Giu ten cu de tuong thich (khoa cua hoc sinh)
export const TOKEN_KEY = SITE_KEYS.access
export const REFRESH_TOKEN_KEY = SITE_KEYS.refresh

/** Khu vuc hien tai suy ra tu duong dan trinh duyet: 'admin' hoac 'site' */
export const getArea = () => (window.location.pathname.startsWith('/admin') ? 'admin' : 'site')
export const keysFor = (area) => (area === 'admin' ? ADMIN_KEYS : SITE_KEYS)

const baseURL = import.meta.env.VITE_API_URL || ''

const client = axios.create({ baseURL })

// Gan JWT vao moi request
client.interceptors.request.use((config) => {
  const token = localStorage.getItem(keysFor(getArea()).access)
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
  const keys = keysFor(getArea())
  localStorage.removeItem(keys.access)
  localStorage.removeItem(keys.refresh)
}

// Access token het han sau 15 phut (xem backend/.env.example: JWT_ACCESS_EXPIRES) nen phai
// tu dong lam moi bang refresh token, khong thi nguoi dung se bi van ra lien tuc.
let refreshPromise = null

async function refreshAccessToken() {
  const keys = keysFor(getArea())
  const refreshToken = localStorage.getItem(keys.refresh)
  if (!refreshToken) throw new Error('Không có refresh token')

  // Dung axios goc (khong qua interceptor cua client) de tranh vong lap goi lai chinh no
  const res = await axios.post(`${baseURL}/api/auth/refresh`, { refreshToken })
  const data = res.data?.data ?? res.data
  localStorage.setItem(keys.access, data.accessToken)
  localStorage.setItem(keys.refresh, data.refreshToken)
  return data.accessToken
}

client.interceptors.response.use(undefined, async (error) => {
  const original = error.config
  const status = error.response?.status
  const isAuthEndpoint = original?.url?.includes('/api/auth/login') || original?.url?.includes('/api/auth/admin/login') || original?.url?.includes('/api/auth/refresh')
  const keys = keysFor(getArea())

  if (status === 401 && !original?._retried && !isAuthEndpoint && localStorage.getItem(keys.refresh)) {
    original._retried = true
    try {
      // Nhieu request 401 cung luc thi chi lam moi token 1 lan, cac request con lai cho chung
      refreshPromise = refreshPromise || refreshAccessToken().finally(() => { refreshPromise = null })
      const newToken = await refreshPromise
      original.headers.Authorization = `Bearer ${newToken}`
      return client(original)
    } catch (refreshError) {
      // Chi dang xuat khi may chu tu choi phien; mat mang hay loi tam thoi thi giu phien de thu lai
      // (neu khong, hoc sinh dang thi bi day ra trang dang nhap va mat bai lam)
      const refreshStatus = refreshError.response?.status
      if (![400, 401, 403].includes(refreshStatus)) return Promise.reject(refreshError)
      clearSession()
      window.dispatchEvent(new Event('auth:unauthorized'))
      return Promise.reject(error)
    }
  }

  if (status === 401 && localStorage.getItem(keys.access)) {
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
