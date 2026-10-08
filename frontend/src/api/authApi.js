import client from './client'

export const authApi = {
  register: (data) => client.post('/api/auth/register', data).then((r) => r.data),
  login: (data) => client.post('/api/auth/login', data).then((r) => r.data),
  logout: () => client.post('/api/auth/logout').then((r) => r.data),
  me: () => client.get('/api/auth/me').then((r) => r.data),
}

export const userApi = {
  updateProfile: (data) => client.put('/api/users/me', data).then((r) => r.data),
  changePassword: (data) => client.put('/api/users/me/password', data).then((r) => r.data),
  uploadAvatar: (file) => {
    const form = new FormData()
    form.append('file', file)
    return client.post('/api/users/me/avatar', form).then((r) => r.data)
  },
}
