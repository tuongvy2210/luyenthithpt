import client from './client'

export const authApi = {
  // Dang ky: chua tra token ngay, phai xac thuc OTP gui qua email moi tao xong tai khoan
  register: (data) => client.post('/api/auth/register', data).then((r) => r.data),
  verifyRegister: (email, code) => client.post('/api/auth/verify', { email, code }).then((r) => r.data),
  resendCode: (email) => client.post('/api/auth/resend-code', { email }).then((r) => r.data),

  login: (data) => client.post('/api/auth/login', data).then((r) => r.data),
  // Cong dang nhap rieng cho quan tri vien (BE tu choi tai khoan khong phai ADMIN)
  adminLogin: (data) => client.post('/api/auth/admin/login', data).then((r) => r.data),
  logout: () => client.post('/api/auth/logout').then((r) => r.data),
  me: () => client.get('/api/auth/me').then((r) => r.data.user),

  forgotPassword: (email) => client.post('/api/auth/forgot-password', { email }).then((r) => r.data),
  resetPassword: (email, code, newPassword) =>
    client.post('/api/auth/reset-password', { email, code, newPassword }).then((r) => r.data),

  // Doi mat khau nam o /api/auth/change-password (khac /api/users/me/password nhu truoc)
  changePassword: (data) => client.put('/api/auth/change-password', data).then((r) => r.data),

  // Dang nhap Google: BE tra ve URL dua nguoi dung sang trang dong y cua Google,
  // sau do Google redirect ve BE -> BE redirect ve FE kem one-time code tren URL
  // (xem GoogleCallbackPage.jsx + route /auth/google/callback trong App.jsx).
  googleAuthUrl: () => client.get('/api/auth/google').then((r) => r.data.url),
  exchangeGoogleCode: (code) => client.post('/api/auth/google/exchange', { code }).then((r) => r.data),
}

export const userApi = {
  updateProfile: (data) => client.put('/api/users/me', data).then((r) => r.data.user),
  uploadAvatar: (file) => {
    const form = new FormData()
    form.append('file', file)
    return client.post('/api/users/me/avatar', form).then((r) => r.data.user)
  },
  // Bi danh: doi mat khau that ra nam o /api/auth/change-password (xem authApi.changePassword)
  changePassword: (data) => authApi.changePassword(data),

  // --- Quan tri (chi role ADMIN duoc BE cho phep goi, da co san o BE that) ---
  list: (params) => client.get('/api/users', { params }).then((r) => r.data),
  create: (data) => client.post('/api/users', data).then((r) => r.data),
  adminUpdate: (id, data) => client.put(`/api/users/${id}`, data).then((r) => r.data.user),
  updateStatus: (id, isActive) => client.patch(`/api/users/${id}/status`, { isActive }).then((r) => r.data),
  remove: (id) => client.delete(`/api/users/${id}`).then((r) => r.data),
}
