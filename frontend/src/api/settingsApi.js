import client from './client'

export const settingsApi = {
  /** Lấy cài đặt công khai cho toàn bộ người dùng và khách (logo, tên web, banner, ...) */
  getPublicSettings: () => client.get('/api/settings/public').then((r) => r.data),

  /** Lấy toàn bộ cài đặt hệ thống (Admin) */
  getAdminSettings: () => client.get('/api/admin/settings').then((r) => r.data),

  /** Cập nhật cài đặt hệ thống (Admin) */
  updateSettings: (data) => client.put('/api/admin/settings', data).then((r) => r.data),

  /** Làm mới bộ nhớ đệm cấu hình trên máy chủ (Admin) */
  clearCache: () => client.post('/api/admin/settings/clear-cache').then((r) => r.data),
}

