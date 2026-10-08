import axios from 'axios'

export const TOKEN_KEY = 'dol_access_token'

const client = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '',
})

// Gan JWT vao moi request
client.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY)
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

// Token het han / bi thu hoi -> phat su kien de AuthContext dang xuat
client.interceptors.response.use(
  (res) => res,
  (error) => {
    if (error.response?.status === 401 && localStorage.getItem(TOKEN_KEY)) {
      localStorage.removeItem(TOKEN_KEY)
      window.dispatchEvent(new Event('auth:unauthorized'))
    }
    return Promise.reject(error)
  },
)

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
