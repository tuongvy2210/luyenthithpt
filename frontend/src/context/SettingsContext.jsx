import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { settingsApi } from '../api/settingsApi'

const DEFAULT_PUBLIC_SETTINGS = {
  siteName: 'Ôn Thi THPT',
  siteTagline: 'Học thông minh • Thi vững vàng — Nền tảng luyện thi THPT & ĐGNL chuẩn cấu trúc mới',
  supportEmail: 'hotro@onthithpt.edu.vn',
  supportPhone: '1900 636 899',
  address: 'Khu Công nghệ cao, TP. Thủ Đức, TP. Hồ Chí Minh',
  copyrightText: '© 2026 Ôn Thi THPT. Bảo lưu mọi quyền.',
  logoUrl: '/logo/f2597866-eb4e-44fa-9b4b-79943d7595a8.png',
  primaryColor: '#1d4ed8',
  timezone: 'Asia/Ho_Chi_Minh',
  bannerEnabled: true,
  bannerType: 'info',
  bannerText: 'Kỳ thi thử Tốt nghiệp THPT Quốc gia đợt 2 năm 2026 đã mở! Tham gia luyện đề ngay.',
  bannerLink: '/exams',
  autoSaveDraftSeconds: 10,
  allowRegistration: true,
  allowGoogleLogin: true,
  minPasswordLength: 8,
  maintenanceMode: false,
  maintenanceMessage: '',
  maintenanceEndTime: '',
}

const SettingsContext = createContext({
  settings: DEFAULT_PUBLIC_SETTINGS,
  loading: true,
  refreshSettings: async () => {},
  updateLocalSettings: () => {},
})

export function SettingsProvider({ children }) {
  const [settings, setSettings] = useState(DEFAULT_PUBLIC_SETTINGS)
  const [loading, setLoading] = useState(true)

  const fetchSettings = useCallback(async () => {
    try {
      const data = await settingsApi.getPublicSettings()
      if (data && typeof data === 'object') {
        setSettings((prev) => ({ ...prev, ...data }))
      }
    } catch {
      // Giữ nguyên DEFAULT_PUBLIC_SETTINGS nếu mất kết nối
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchSettings()
  }, [fetchSettings])

  const updateLocalSettings = useCallback((newSettings) => {
    setSettings((prev) => ({ ...prev, ...newSettings }))
  }, [])

  return (
    <SettingsContext.Provider
      value={{
        settings,
        loading,
        refreshSettings: fetchSettings,
        updateLocalSettings,
      }}
    >
      {children}
    </SettingsContext.Provider>
  )
}

export function useSettings() {
  return useContext(SettingsContext)
}

