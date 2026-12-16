import { useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { settingsApi } from '../../api/settingsApi'
import { useSettings } from '../../context/SettingsContext'
import SortTh from '../../components/SortTh'
import TableToolbar from '../../components/TableToolbar'
import { useSort } from '../../utils/useSort'
import {
  Check, Database, Download, Eye, EyeOff, FileCheck2, Globe, Info, Mail,
  RefreshCw, RotateCcw, Send, Server, ShieldCheck, Trash2, Upload,
} from 'lucide-react'

const TABS = [
  { key: 'general', label: 'Chung', Icon: Globe, desc: 'Thông tin nền tảng, thương hiệu và thông báo toàn hệ thống.' },
  { key: 'exam', label: 'Thi & Luyện tập', Icon: FileCheck2, desc: 'Thang điểm chuẩn THPT 2025, quy tắc làm bài và chấm điểm.' },
  { key: 'security', label: 'Bảo mật', Icon: ShieldCheck, desc: 'Đăng ký, xác thực OTP, Google OAuth và chính sách phiên.' },
  { key: 'email', label: 'Email', Icon: Mail, desc: 'Máy chủ SMTP và các thông báo tự động qua email.' },
  { key: 'maintenance', label: 'Hệ thống', Icon: Server, desc: 'Trạng thái máy chủ, chế độ bảo trì và sao lưu dữ liệu.' },
]

const COLOR_PRESETS = [
  { hex: '#1d4ed8', label: 'Xanh dương (mặc định)' },
  { hex: '#0284c7', label: 'Xanh da trời' },
  { hex: '#0f766e', label: 'Xanh ngọc' },
  { hex: '#7c3aed', label: 'Tím' },
  { hex: '#d42b2b', label: 'Đỏ' },
]

const INITIAL_SETTINGS = {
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

  defaultDuration: 50,
  defaultTotalScore: 10,
  autoSubmitOnTimeout: true,
  autoSaveDraftSeconds: 10,
  shuffleQuestions: false,
  showExplanationImmediately: true,
  allowRetakeExam: true,
  masteryThresholdPct: 75,
  weakTopicMinAnswered: 5,
  part1PointPerQuestion: 0.25,
  part2Score1Correct: 0.1,
  part2Score2Correct: 0.25,
  part2Score3Correct: 0.5,
  part2Score4Correct: 1.0,
  part3PointPerQuestion: 0.5,

  allowRegistration: true,
  requireEmailOtp: true,
  allowGoogleLogin: true,
  googleClientId: '684920194821-onthithpt2026oauth.apps.googleusercontent.com',
  minPasswordLength: 8,
  otpExpireMinutes: 10,
  jwtSessionDays: 7,
  maxLoginAttempts: 5,
  lockoutDurationMinutes: 15,

  smtpHost: 'smtp.gmail.com',
  smtpPort: 587,
  smtpEncryption: 'STARTTLS',
  smtpUsername: 'noreply@onthithpt.edu.vn',
  smtpPassword: 'app-password-xxxx-yyyy-zzzz',
  smtpFromName: 'Ôn Thi THPT - Hệ thống luyện thi',
  notifyOtpEmail: true,
  notifyWelcomeEmail: true,
  notifyWeeklyReport: false,
  notifyAdminNewUser: false,

  maintenanceMode: false,
  maintenanceEndTime: '2026-11-10T23:00',
  maintenanceMessage: 'Hệ thống đang nâng cấp ngân hàng câu hỏi và tối ưu hiệu năng chấm bài. Vui lòng quay lại sau ít phút.',
  autoBackupDaily: true,
  backupRetentionDays: 30,
}

const INITIAL_BACKUPS = [
  { id: 'BK-20261105-01', fileName: 'onthithpt_db_2026-11-05_0300.sql.gz', type: 'AUTO', size: '42.8 MB', createdAt: '2026-11-05T03:00:00' },
  { id: 'BK-20261104-02', fileName: 'onthithpt_db_2026-11-04_1830_manual.sql.gz', type: 'MANUAL', size: '42.5 MB', createdAt: '2026-11-04T18:30:00' },
  { id: 'BK-20261104-01', fileName: 'onthithpt_db_2026-11-04_0300.sql.gz', type: 'AUTO', size: '41.9 MB', createdAt: '2026-11-04T03:00:00' },
  { id: 'BK-20261103-01', fileName: 'onthithpt_db_2026-11-03_0300.sql.gz', type: 'AUTO', size: '41.2 MB', createdAt: '2026-11-03T03:00:00' },
  { id: 'BK-20261101-01', fileName: 'onthithpt_db_2026-11-01_before_import.sql.gz', type: 'MANUAL', size: '39.6 MB', createdAt: '2026-11-01T14:15:00' },
]

const BACKUP_TYPE_OPTIONS = [
  { value: '', label: 'Tất cả loại' },
  { value: 'AUTO', label: 'Tự động' },
  { value: 'MANUAL', label: 'Thủ công' },
]

// Muc nao trong tung the da co tac dung that. Khi noi them chuc nang vao may chu thi sua lai ghi chu o day.
const TAB_NOTES = {
  general: 'Đang có tác dụng: tên hệ thống, khẩu hiệu, bản quyền, logo và thanh thông báo. Múi giờ, email hỗ trợ, hotline, địa chỉ và màu chủ đạo được lưu lại nhưng web chưa dùng tới.',
  exam: 'Các mục trong thẻ này được lưu lại nhưng chưa có tác dụng: việc chấm điểm và làm bài vẫn theo quy tắc cố định của hệ thống.',
  security: 'Các mục trong thẻ này được lưu lại nhưng chưa có tác dụng: đăng ký, mật khẩu, OTP và phiên đăng nhập vẫn theo cấu hình trên máy chủ.',
  email: 'Các mục trong thẻ này được lưu lại nhưng chưa có tác dụng: email vẫn gửi theo cấu hình trên máy chủ. Nút "Gửi thử" chỉ là mô phỏng, không gửi email thật.',
  maintenance: 'Trạng thái máy chủ và lịch sử sao lưu là số liệu mẫu, chưa có bản sao lưu thật nào được tạo từ trang này. Chế độ bảo trì và sao lưu tự động cũng chưa có tác dụng.',
}

/* ---------- Thành phần dùng chung (khai báo ngoài để input không mất focus) ---------- */

function Tip({ text }) {
  const [openLeft, setOpenLeft] = useState(false)
  // Khung chu thich rong toi da 260px: khong du cho ben phai thi mo sang trai
  const place = (e) => setOpenLeft(e.currentTarget.getBoundingClientRect().left + 270 > document.documentElement.clientWidth)
  return (
    <button type="button" className={`st-tip ${openLeft ? 'is-end' : ''}`} data-tip={text} aria-label={text} onMouseEnter={place} onFocus={place} onClick={(e) => e.preventDefault()}>
      <Info size={14} />
    </button>
  )
}

function Group({ title, tip, action, children }) {
  return (
    <section className="st-group">
      <header className="st-group__head">
        <h3>{title}{tip && <Tip text={tip} />}</h3>
        {action}
      </header>
      {children}
    </section>
  )
}

function Toggle({ title, tip, checked, onChange }) {
  return (
    <label className="st-toggle">
      <span className="st-toggle__title">{title}{tip && <Tip text={tip} />}</span>
      <span className={`st-switch ${checked ? 'is-on' : ''}`}>
        <input type="checkbox" role="switch" checked={checked} onChange={(e) => onChange(e.target.checked)} />
        <i />
      </span>
    </label>
  )
}

export default function AdminSettingsPage() {
  const [params, setParams] = useSearchParams()
  const activeTab = TABS.some((t) => t.key === params.get('tab')) ? params.get('tab') : 'general'

  const { updateLocalSettings, refreshSettings } = useSettings()
  const [form, setForm] = useState(INITIAL_SETTINGS)
  const [savedSnapshot, setSavedSnapshot] = useState(INITIAL_SETTINGS)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [notice, setNotice] = useState(null)
  const [showSmtpPass, setShowSmtpPass] = useState(false)
  const [testingEmail, setTestingEmail] = useState(false)
  const [clearingCache, setClearingCache] = useState(false)
  const [creatingBackup, setCreatingBackup] = useState(false)

  const [backups, setBackups] = useState(INITIAL_BACKUPS)
  const [backupSearch, setBackupSearch] = useState('')
  const [backupType, setBackupType] = useState('')

  const logoInputRef = useRef(null)
  const [logoFileName, setLogoFileName] = useState('')
  const [logoDragOver, setLogoDragOver] = useState(false)

  const isDirty = useMemo(() => JSON.stringify(form) !== JSON.stringify(savedSnapshot), [form, savedSnapshot])

  // Tải cài đặt từ backend API khi vào trang
  useEffect(() => {
    let cancelled = false
    setLoading(true)
    settingsApi
      .getAdminSettings()
      .then((data) => {
        if (!cancelled && data && typeof data === 'object') {
          const merged = { ...INITIAL_SETTINGS, ...data }
          setForm(merged)
          setSavedSnapshot(merged)
        }
      })
      .catch(() => {
        // Giữ INITIAL_SETTINGS nếu chưa có dữ liệu
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

  // Thông báo tự tắt sau 3,5 giây
  useEffect(() => {
    if (!notice) return undefined
    const t = setTimeout(() => setNotice(null), 3500)
    return () => clearTimeout(t)
  }, [notice])

  const setField = (key, value) => setForm((prev) => ({ ...prev, [key]: value }))
  const showToast = (text, type = 'success') => setNotice({ text, type })

  const handleLogoFile = (file) => {
    if (!file) return
    if (!file.type.startsWith('image/')) {
      showToast('Vui lòng chọn file hình ảnh (PNG, JPG, WebP, SVG)', 'error')
      return
    }
    if (file.size > 5 * 1024 * 1024) {
      showToast('Kích thước ảnh tối đa 5MB', 'error')
      return
    }
    setLogoFileName(file.name)
    const reader = new FileReader()
    reader.onload = (e) => {
      setField('logoUrl', e.target.result)
    }
    reader.readAsDataURL(file)
  }

  const handleResetLogo = () => {
    setField('logoUrl', INITIAL_SETTINGS.logoUrl)
    setLogoFileName('')
    if (logoInputRef.current) logoInputRef.current.value = ''
  }

  const switchTab = (tabKey) => {
    setParams((prev) => {
      const next = new URLSearchParams(prev)
      if (tabKey === 'general') next.delete('tab')
      else next.set('tab', tabKey)
      next.delete('sortBy')
      next.delete('sortOrder')
      return next
    }, { replace: true })
  }

  const handleSave = async (e) => {
    e?.preventDefault()
    if (!isDirty || saving) return
    setSaving(true)
    try {
      const updated = await settingsApi.updateSettings(form)
      const merged = { ...INITIAL_SETTINGS, ...(updated || form) }
      setForm(merged)
      setSavedSnapshot(merged)
      updateLocalSettings(merged)
      await refreshSettings()
      showToast('Đã lưu cấu hình hệ thống thành công')
    } catch (err) {
      showToast('Lỗi lưu cấu hình: ' + (err.response?.data?.message || err.message), 'error')
    } finally {
      setSaving(false)
    }
  }

  const handleReset = () => {
    setForm(savedSnapshot)
    showToast('Đã hoàn tác về cấu hình vừa lưu.', 'info')
  }

  // Chỉ nạp lại giá trị mặc định vào form, người dùng vẫn phải bấm Lưu để áp dụng
  const handleRestoreDefaults = () => {
    if (!window.confirm('Khôi phục toàn bộ cài đặt về mặc định gốc? Bạn vẫn cần bấm Lưu để áp dụng.')) return
    setForm(INITIAL_SETTINGS)
    showToast('Đã nạp cài đặt mặc định. Bấm Lưu để áp dụng.', 'info')
  }

  const handleTestEmail = () => {
    setTestingEmail(true)
    setTimeout(() => {
      setTestingEmail(false)
      showToast('Chỉ là mô phỏng: chưa có email nào được gửi.', 'info')
    }, 600)
  }

  const handleClearCache = async () => {
    setClearingCache(true)
    try {
      await settingsApi.clearCache()
      await refreshSettings()
      showToast('Đã làm mới bộ nhớ đệm máy chủ thành công')
    } catch (err) {
      showToast('Không thể làm mới bộ nhớ đệm: ' + (err.response?.data?.message || err.message), 'error')
    } finally {
      setClearingCache(false)
    }
  }

  const handleCreateBackup = () => {
    setCreatingBackup(true)
    setTimeout(() => {
      const now = new Date()
      const pad = (n) => String(n).padStart(2, '0')
      const stamp = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}_${pad(now.getHours())}${pad(now.getMinutes())}`
      const item = {
        id: `BK-${now.getTime().toString().slice(-6)}`,
        fileName: `onthithpt_db_${stamp}_manual.sql.gz`,
        type: 'MANUAL',
        size: '43.1 MB',
        createdAt: now.toISOString(),
      }
      setBackups((prev) => [item, ...prev])
      setCreatingBackup(false)
      showToast('Chỉ là mô phỏng: chưa có bản sao lưu thật nào được tạo.', 'info')
    }, 550)
  }

  const handleDeleteBackup = (b) => {
    if (!window.confirm(`Xoá bản sao lưu "${b.fileName}"?`)) return
    setBackups((prev) => prev.filter((x) => x.id !== b.id))
    showToast('Đã xoá dòng mẫu khỏi danh sách (mô phỏng).', 'info')
  }

  const filteredBackups = useMemo(() => {
    const q = backupSearch.trim().toLowerCase()
    return backups.filter((b) => {
      if (backupType && b.type !== backupType) return false
      return !q || b.fileName.toLowerCase().includes(q) || b.id.toLowerCase().includes(q)
    })
  }, [backups, backupSearch, backupType])

  const { sorted: backupRows, sort: backupSort, toggle: toggleBackupSort } = useSort(filteredBackups, {
    fileName: (b) => b.fileName,
    type: (b) => b.type,
    size: (b) => parseFloat(b.size),
    createdAt: (b) => new Date(b.createdAt).getTime(),
  })

  const currentTab = TABS.find((t) => t.key === activeTab) || TABS[0]

  /* Trợ giúp dựng nhanh ô nhập / công tắc (hàm trả JSX, không phải component nên không bị remount) */
  const F = (k, label, { tip, type = 'text', num, unit, full, options, ...rest } = {}) => {
    const onChange = (e) => setField(k, num ? Number(e.target.value) : e.target.value)
    let control
    if (options) {
      control = (
        <select className="input" value={form[k]} onChange={onChange}>
          {options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
      )
    } else {
      const input = <input className="input" type={type} value={form[k]} onChange={onChange} {...rest} />
      control = unit ? <span className="st-unit">{input}<em>{unit}</em></span> : input
    }
    return (
      <label className={`st-field ${full ? 'st-field--full' : ''}`}>
        <span className="st-label">{label}{tip && <Tip text={tip} />}</span>
        {control}
      </label>
    )
  }
  const T = (k, title, tip) => <Toggle title={title} tip={tip} checked={form[k]} onChange={(v) => setField(k, v)} />

  return (
    <div className="admin-page st-page">
      <div className="admin-page__head">
        <div className="st-titlebar">
          <h1 className="page-title">Cài đặt hệ thống</h1>
          <span className="tag tag--muted st-sample">
            Chưa hoàn thiện
            <Tip text="Bấm Lưu là lưu thật lên máy chủ, nhưng nhiều mục chưa có tác dụng. Xem ghi chú ở đầu mỗi thẻ." />
          </span>
        </div>
        <button type="button" className="btn btn--ghost btn--sm st-restore" onClick={handleRestoreDefaults}>
          <RotateCcw size={14} className="ico" /> Mặc định gốc
        </button>
      </div>

      <div className="st-layout">
        <nav className="st-nav card" aria-label="Nhóm cài đặt">
          {TABS.map(({ key, label, Icon }) => (
            <button
              key={key}
              type="button"
              className={`st-nav__item ${activeTab === key ? 'is-active' : ''}`}
              aria-current={activeTab === key ? 'page' : undefined}
              onClick={() => switchTab(key)}
            >
              <Icon size={17} />
              <span>{label}</span>
            </button>
          ))}
        </nav>

        <form className="st-content" onSubmit={handleSave}>
          <div className="card st-card">
            <header className="st-card__head">
              <h2>{currentTab.label}<Tip text={currentTab.desc} /></h2>
            </header>
            <p className="st-note"><Info size={15} /><span>{TAB_NOTES[currentTab.key]}</span></p>

            {activeTab === 'general' && (
              <>
                <Group title="Thông tin website">
                  <div className="st-grid">
                    {F('siteName', 'Tên hệ thống')}
                    {F('timezone', 'Múi giờ', {
                      options: [
                        ['Asia/Ho_Chi_Minh', '(GMT+07:00) Hà Nội, TP.HCM'],
                        ['Asia/Bangkok', '(GMT+07:00) Bangkok'],
                        ['UTC', '(GMT+00:00) UTC'],
                      ]
                    })}
                    {F('siteTagline', 'Khẩu hiệu', { full: true, tip: 'Cũng dùng làm mô tả ngắn (meta description) cho công cụ tìm kiếm.' })}
                    {F('supportEmail', 'Email hỗ trợ', { type: 'email' })}
                    {F('supportPhone', 'Hotline')}
                    {F('address', 'Địa chỉ đơn vị vận hành')}
                    {F('copyrightText', 'Bản quyền ở chân trang')}
                  </div>
                </Group>

                <Group title="Thương hiệu">
                  <div className="st-grid">
                    <div className="st-field st-field--full">
                      <span className="st-label">Logo thương hiệu</span>
                      <div
                        className={`st-logo-uploader ${logoDragOver ? 'is-dragover' : ''}`}
                        onDragOver={(e) => { e.preventDefault(); setLogoDragOver(true) }}
                        onDragLeave={() => setLogoDragOver(false)}
                        onDrop={(e) => {
                          e.preventDefault()
                          setLogoDragOver(false)
                          const file = e.dataTransfer.files?.[0]
                          if (file) handleLogoFile(file)
                        }}
                      >
                        <div className="st-logo-uploader__preview">
                          {form.logoUrl ? (
                            <img
                              src={form.logoUrl}
                              alt={form.siteName || 'Logo'}
                              onError={(e) => { e.currentTarget.style.visibility = 'hidden' }}
                              onLoad={(e) => { e.currentTarget.style.visibility = 'visible' }}
                            />
                          ) : (
                            <span className="st-logo-uploader__empty">Chưa có logo</span>
                          )}
                        </div>

                        <div className="st-logo-uploader__content">
                          <input
                            ref={logoInputRef}
                            type="file"
                            accept="image/png,image/jpeg,image/webp,image/svg+xml"
                            style={{ display: 'none' }}
                            onChange={(e) => {
                              const file = e.target.files?.[0]
                              if (file) handleLogoFile(file)
                              e.target.value = ''
                            }}
                          />
                          <div className="st-logo-uploader__actions">
                            <button
                              type="button"
                              className="btn btn--primary btn--sm"
                              onClick={() => logoInputRef.current?.click()}
                            >
                              <Upload size={14} className="ico" /> Chọn file từ máy
                            </button>
                            {form.logoUrl && form.logoUrl !== INITIAL_SETTINGS.logoUrl && (
                              <button
                                type="button"
                                className="btn btn--ghost btn--sm"
                                onClick={handleResetLogo}
                                title="Đặt lại logo mặc định"
                              >
                                <RotateCcw size={14} className="ico" /> Đặt lại mặc định
                              </button>
                            )}
                          </div>
                          <p className="st-logo-uploader__hint">
                            {logoFileName ? (
                              <span className="st-logo-uploader__file">Đã chọn: <strong>{logoFileName}</strong></span>
                            ) : (
                              'Hỗ trợ định dạng PNG, JPG, WebP, SVG (tối đa 5MB). Có thể kéo thả file trực tiếp vào đây.'
                            )}
                          </p>
                        </div>
                      </div>
                    </div>
                    <div className="st-field st-field--full">
                      <span className="st-label">Màu chủ đạo</span>
                      <div className="st-swatches">
                        {COLOR_PRESETS.map((c) => (
                          <button
                            key={c.hex}
                            type="button"
                            className={`st-swatch ${form.primaryColor === c.hex ? 'is-selected' : ''}`}
                            style={{ '--c': c.hex }}
                            title={c.label}
                            aria-label={c.label}
                            aria-pressed={form.primaryColor === c.hex}
                            onClick={() => setField('primaryColor', c.hex)}
                          >
                            {form.primaryColor === c.hex && <Check size={14} />}
                          </button>
                        ))}
                        <label className="st-swatch st-swatch--custom" title="Chọn màu tuỳ ý">
                          <input type="color" value={form.primaryColor} onChange={(e) => setField('primaryColor', e.target.value)} aria-label="Chọn màu tuỳ ý" />
                        </label>
                        <code>{form.primaryColor}</code>
                      </div>
                    </div>
                  </div>
                </Group>

                <Group title="Thanh thông báo đầu trang" tip="Hiển thị ở đầu trang học sinh, dùng cho lịch thi thử, bảo trì hoặc sự kiện quan trọng.">
                  <div className="st-toggles">{T('bannerEnabled', 'Hiển thị thanh thông báo')}</div>
                  {form.bannerEnabled && (
                    <div className="st-grid st-subbox">
                      {F('bannerType', 'Kiểu', { options: [['info', 'Thông tin'], ['warning', 'Quan trọng'], ['urgent', 'Khẩn cấp']] })}
                      {F('bannerLink', 'Liên kết khi bấm', { placeholder: '/exams' })}
                      {F('bannerText', 'Nội dung', { full: true })}
                    </div>
                  )}
                </Group>
              </>
            )}

            {activeTab === 'exam' && (
              <>
                <Group title="Đề thi mặc định">
                  <div className="st-grid st-grid--4">
                    {F('defaultDuration', 'Thời lượng', { type: 'number', num: true, unit: 'phút', min: 5, max: 240 })}
                    {F('defaultTotalScore', 'Thang điểm', { type: 'number', num: true, unit: 'điểm', min: 1, max: 100 })}
                    {F('autoSaveDraftSeconds', 'Tự lưu nháp', { type: 'number', num: true, unit: 'giây', min: 5, max: 120, tip: 'Chu kỳ tự động lưu bài làm nháp khi học sinh đang thi.' })}
                    {F('masteryThresholdPct', 'Ngưỡng thành thạo', { type: 'number', num: true, unit: '%', min: 50, max: 100, tip: 'Mức điểm tối thiểu để một chủ đề được xem là "thành thạo" (Topic Mastery).' })}
                    {F('weakTopicMinAnswered', 'Tối thiểu xét chủ đề yếu', { type: 'number', num: true, unit: 'câu', min: 1, max: 50, tip: 'Chủ đề phải có ít nhất số câu đã làm này mới được đánh giá yếu/mạnh.' })}
                  </div>
                </Group>

                <Group title="Thang điểm THPT 2025" tip="Áp dụng cho đề đủ 3 phần: I (trắc nghiệm 4 lựa chọn), II (đúng/sai 4 ý a–d) và III (trả lời ngắn).">
                  <div className="st-grid">
                    {F('part1PointPerQuestion', 'Phần I · Trắc nghiệm', { type: 'number', num: true, unit: 'điểm/câu', step: 0.05, min: 0.05, max: 2 })}
                    {F('part3PointPerQuestion', 'Phần III · Trả lời ngắn', { type: 'number', num: true, unit: 'điểm/câu', step: 0.05, min: 0.05, max: 2 })}
                  </div>
                  <p className="st-subhead">Phần II · Đúng/Sai, điểm theo số ý đúng</p>
                  <div className="st-grid st-grid--4">
                    {F('part2Score1Correct', '1 / 4 ý', { type: 'number', num: true, step: 0.05 })}
                    {F('part2Score2Correct', '2 / 4 ý', { type: 'number', num: true, step: 0.05 })}
                    {F('part2Score3Correct', '3 / 4 ý', { type: 'number', num: true, step: 0.05 })}
                    {F('part2Score4Correct', '4 / 4 ý', { type: 'number', num: true, step: 0.05 })}
                  </div>
                </Group>

                <Group title="Phòng thi & lời giải">
                  <div className="st-toggles">
                    {T('autoSubmitOnTimeout', 'Tự nộp bài khi hết giờ', 'Khi đồng hồ về 00:00, hệ thống tự gửi các câu đã chọn lên máy chủ để chấm.')}
                    {T('showExplanationImmediately', 'Xem đáp án và lời giải ngay sau khi nộp', 'Nếu tắt, học sinh chỉ thấy tổng điểm mà không xem được đáp án từng câu.')}
                    {T('allowRetakeExam', 'Cho phép làm lại đề nhiều lần', 'Phục vụ ôn luyện nhiều lần và theo dõi tiến bộ qua lịch sử làm bài.')}
                    {T('shuffleQuestions', 'Đảo thứ tự câu hỏi trong mỗi phần', 'Giữ nguyên thứ tự Phần I, II, III nhưng xáo trộn các câu bên trong từng phần.')}
                  </div>
                </Group>
              </>
            )}

            {activeTab === 'security' && (
              <>
                <Group title="Đăng ký & xác thực">
                  <div className="st-toggles">
                    {T('allowRegistration', 'Mở đăng ký tài khoản mới', 'Cho phép khách tự tạo tài khoản học sinh.')}
                    {T('requireEmailOtp', 'Bắt buộc xác thực OTP qua email', 'Tài khoản chỉ được kích hoạt sau khi nhập đúng mã OTP 6 chữ số gửi về email.')}
                    {T('allowGoogleLogin', 'Đăng nhập bằng Google', 'Cho phép đăng nhập một chạm bằng tài khoản Gmail (OAuth 2.0).')}
                  </div>
                  {form.allowGoogleLogin && (
                    <div className="st-grid st-subbox">{F('googleClientId', 'Google OAuth Client ID', { full: true })}</div>
                  )}
                </Group>

                <Group title="Mật khẩu & phiên đăng nhập">
                  <div className="st-grid st-grid--3">
                    {F('minPasswordLength', 'Độ dài mật khẩu tối thiểu', { type: 'number', num: true, unit: 'ký tự', min: 6, max: 32 })}
                    {F('otpExpireMinutes', 'Hiệu lực mã OTP', { type: 'number', num: true, unit: 'phút', min: 3, max: 30 })}
                    {F('jwtSessionDays', 'Hiệu lực phiên (JWT)', { type: 'number', num: true, unit: 'ngày', min: 1, max: 30 })}
                    {F('maxLoginAttempts', 'Số lần nhập sai tối đa', { type: 'number', num: true, unit: 'lần', min: 3, max: 20, tip: 'Vượt quá số lần này, tài khoản bị tạm khoá.' })}
                    {F('lockoutDurationMinutes', 'Thời gian tạm khoá', { type: 'number', num: true, unit: 'phút', min: 1, max: 1440 })}
                  </div>
                </Group>
              </>
            )}

            {activeTab === 'email' && (
              <>
                <Group
                  title="Máy chủ SMTP"
                  tip="Dùng để gửi mã OTP, khôi phục mật khẩu và báo cáo học tập."
                  action={(
                    <button type="button" className="btn btn--ghost btn--sm" disabled={testingEmail} onClick={handleTestEmail}>
                      <Send size={14} className="ico" />{testingEmail ? 'Đang gửi...' : 'Gửi thử'}
                    </button>
                  )}
                >
                  <div className="st-grid st-grid--3">
                    {F('smtpHost', 'Máy chủ (Host)')}
                    {F('smtpPort', 'Cổng', { type: 'number', num: true })}
                    {F('smtpEncryption', 'Bảo mật', { options: [['STARTTLS', 'STARTTLS (587)'], ['SSL', 'SSL / TLS (465)'], ['NONE', 'Không mã hoá (25)']] })}
                    {F('smtpUsername', 'Tài khoản gửi')}
                    <label className="st-field">
                      <span className="st-label">Mật khẩu ứng dụng</span>
                      <span className="st-pass">
                        <input className="input" type={showSmtpPass ? 'text' : 'password'} value={form.smtpPassword} autoComplete="new-password" onChange={(e) => setField('smtpPassword', e.target.value)} />
                        <button type="button" className="st-pass__eye" onClick={() => setShowSmtpPass((v) => !v)} aria-label={showSmtpPass ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}>
                          {showSmtpPass ? <EyeOff size={16} /> : <Eye size={16} />}
                        </button>
                      </span>
                    </label>
                    {F('smtpFromName', 'Tên người gửi', { tip: 'Tên hiển thị trong hộp thư đến của người nhận.' })}
                  </div>
                </Group>

                <Group title="Email tự động">
                  <div className="st-toggles">
                    {T('notifyOtpEmail', 'Mã OTP đăng ký và đặt lại mật khẩu', 'Email giao dịch cần thiết để xác minh danh tính người dùng.')}
                    {T('notifyWelcomeEmail', 'Email chào mừng khi kích hoạt tài khoản', 'Kèm hướng dẫn chọn môn mục tiêu và gợi ý đề thi thử đầu tiên.')}
                    {T('notifyWeeklyReport', 'Báo cáo ôn luyện hằng tuần (tối Chủ nhật)', 'Số đề đã làm, điểm trung bình và các chủ đề cần ôn thêm.')}
                    {T('notifyAdminNewUser', 'Báo cho quản trị viên khi có học sinh mới')}
                  </div>
                </Group>
              </>
            )}

            {activeTab === 'maintenance' && (
              <>
                <Group
                  title="Trạng thái máy chủ"
                  tip="Số liệu giám sát nhanh (dữ liệu mô phỏng)."
                  action={(
                    <button type="button" className="btn btn--ghost btn--sm" disabled={clearingCache} onClick={handleClearCache}>
                      <RefreshCw size={14} className="ico" />{clearingCache ? 'Đang làm mới...' : 'Xoá cache'}
                    </button>
                  )}
                >
                  <div className="st-metrics">
                    <div className="st-metric"><span>Phiên bản<Tip text="Cập nhật gần nhất: 05/11/2026" /></span><strong>v2.4.0</strong></div>
                    <div className="st-metric"><span>MySQL<Tip text="Pool kết nối: 4 / 20 đang dùng" /></span><strong className="text-success">Ổn định · 14ms</strong></div>
                    <div className="st-metric"><span>Ảnh đề thi<Tip text="Đã dùng 2,5% dung lượng lưu trữ." /></span><strong>128,4 MB / 5 GB</strong></div>
                  </div>
                </Group>

                <Group title="Chế độ bảo trì" tip="Khi bật, chỉ quản trị viên (ADMIN) truy cập được; học sinh thấy màn hình thông báo bảo trì.">
                  <div className="st-toggles">{T('maintenanceMode', 'Tạm dừng phục vụ học sinh')}</div>
                  {form.maintenanceMode && (
                    <div className="st-grid st-subbox">
                      {F('maintenanceEndTime', 'Dự kiến mở lại', { type: 'datetime-local', full: true })}
                      <label className="st-field st-field--full">
                        <span className="st-label">Thông điệp trên màn hình bảo trì</span>
                        <textarea className="input" rows={3} value={form.maintenanceMessage} onChange={(e) => setField('maintenanceMessage', e.target.value)} />
                      </label>
                    </div>
                  )}
                </Group>

                <Group title="Sao lưu tự động">
                  <div className="st-toggles">{T('autoBackupDaily', 'Sao lưu mỗi ngày lúc 03:00')}</div>
                  <div className="st-grid st-grid--3">
                    {F('backupRetentionDays', 'Giữ bản sao lưu', { type: 'number', num: true, unit: 'ngày', min: 1, max: 365 })}
                  </div>
                </Group>
              </>
            )}
          </div>

          {activeTab === 'maintenance' && (
            <div className="card admin-panel st-backups">
              <div className="admin-panel__head">
                <h2 className="section-title">Lịch sử sao lưu (dữ liệu mẫu)</h2>
                <button type="button" className="btn btn--primary btn--sm" disabled={creatingBackup} onClick={handleCreateBackup}>
                  <Database size={14} className="ico" />{creatingBackup ? 'Đang tạo...' : 'Tạo bản sao lưu'}
                </button>
              </div>

              <TableToolbar
                searchValue={backupSearch}
                onSearchChange={setBackupSearch}
                searchPlaceholder="Tìm theo mã hoặc tên file..."
                filters={[{ key: 'backupType', label: 'Loại', value: backupType, options: BACKUP_TYPE_OPTIONS, onChange: setBackupType }]}
                onReset={() => { setBackupSearch(''); setBackupType('') }}
                meta={`${backupRows.length} / ${backups.length} bản`}
              />

              <div className="st-tablewrap">
                <table className="table">
                  <thead>
                    <tr>
                      <SortTh label="Tên file" sortKey="fileName" sort={backupSort} onSort={toggleBackupSort} />
                      <SortTh label="Loại" sortKey="type" sort={backupSort} onSort={toggleBackupSort} />
                      <SortTh label="Dung lượng" sortKey="size" sort={backupSort} onSort={toggleBackupSort} />
                      <SortTh label="Thời gian" sortKey="createdAt" sort={backupSort} onSort={toggleBackupSort} />
                      <th className="table__actions"><span className="sr-only">Thao tác</span></th>
                    </tr>
                  </thead>
                  <tbody>
                    {backupRows.length === 0 ? (
                      <tr><td colSpan={5} className="table__empty">Không có bản sao lưu phù hợp</td></tr>
                    ) : backupRows.map((b) => (
                      <tr key={b.id}>
                        <td className="table__title-cell">
                          <div>{b.fileName}</div>
                          <small className="text-muted">{b.id}</small>
                        </td>
                        <td>
                          <span className={`tag ${b.type === 'MANUAL' ? 'tag--primary' : 'tag--info'}`}>
                            {b.type === 'MANUAL' ? 'Thủ công' : 'Tự động'}
                          </span>
                        </td>
                        <td>{b.size}</td>
                        <td>{new Date(b.createdAt).toLocaleString('vi-VN')}</td>
                        <td className="table__actions">
                          <button type="button" className="icon-btn" title="Tải xuống" aria-label="Tải xuống" onClick={() => showToast(`Đang tải ${b.fileName} (mô phỏng).`, 'info')}>
                            <Download size={15} />
                          </button>
                          <button type="button" className="icon-btn icon-btn--danger" title="Xoá" aria-label="Xoá" onClick={() => handleDeleteBackup(b)}>
                            <Trash2 size={15} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Thanh lưu nổi: chỉ hiện khi có thay đổi */}
          <div className={`st-savebar ${isDirty ? 'is-visible' : ''}`} role="status" aria-live="polite" aria-hidden={!isDirty}>
            <span className="st-savebar__text"><i />Có thay đổi chưa lưu</span>
            <div className="st-savebar__actions">
              <button type="button" className="btn btn--ghost btn--sm" onClick={handleReset} tabIndex={isDirty ? 0 : -1}>Huỷ</button>
              <button type="submit" className="btn btn--primary btn--sm" disabled={saving} tabIndex={isDirty ? 0 : -1}>
                {saving ? 'Đang lưu...' : 'Lưu thay đổi'}
              </button>
            </div>
          </div>
        </form>
      </div>

      {notice && (
        <div className={`st-toast st-toast--${notice.type}`} role="status">
          <span>{notice.text}</span>
          <button type="button" onClick={() => setNotice(null)} aria-label="Đóng thông báo">×</button>
        </div>
      )}
    </div>
  )
}