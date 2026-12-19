import { useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { settingsApi } from '../../api/settingsApi'
import { useSettings } from '../../context/SettingsContext'
import { ChartColumn, Globe, Info, RotateCcw, Upload } from 'lucide-react'

// Chỉ đưa lên trang những cài đặt đang có tác dụng thật. Các khóa khác vẫn nằm trong bảng system_settings;
// khi nối thêm khóa nào vào hệ thống thì thêm ô của khóa đó vào đây.
const TABS = [
  { key: 'general', label: 'Chung', Icon: Globe, desc: 'Thông tin nền tảng, thương hiệu và thông báo toàn hệ thống.' },
  { key: 'analysis', label: 'Phân tích học tập', Icon: ChartColumn, desc: 'Ngưỡng dùng để xếp loại chủ đề và đưa ra khuyến nghị ôn tập.' },
]

const INITIAL_SETTINGS = {
  siteName: 'Ôn Thi THPT',
  siteTagline: 'Học thông minh • Thi vững vàng — Nền tảng luyện thi THPT & ĐGNL chuẩn cấu trúc mới',
  copyrightText: '© 2026 Ôn Thi THPT. Bảo lưu mọi quyền.',
  logoUrl: '/logo/f2597866-eb4e-44fa-9b4b-79943d7595a8.png',
  bannerEnabled: true,
  bannerType: 'info',
  bannerText: 'Kỳ thi thử Tốt nghiệp THPT Quốc gia đợt 2 năm 2026 đã mở! Tham gia luyện đề ngay.',
  bannerLink: '/exams',

  masteryThresholdPct: 70,
  weakTopicMinAnswered: 5,
}

// Chỉ giữ các khóa có trên trang, để lúc lưu không ghi đè những cài đặt không hiển thị
const pickVisible = (data) => Object.fromEntries(
  Object.keys(INITIAL_SETTINGS).map((k) => [k, data?.[k] ?? INITIAL_SETTINGS[k]])
)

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
          const merged = pickVisible(data)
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
      const merged = pickVisible(updated || form)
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
    if (!window.confirm('Khôi phục các cài đặt trên trang này về mặc định gốc? Bạn vẫn cần bấm Lưu để áp dụng.')) return
    setForm(INITIAL_SETTINGS)
    showToast('Đã nạp cài đặt mặc định. Bấm Lưu để áp dụng.', 'info')
  }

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
        <h1 className="page-title">Cài đặt hệ thống</h1>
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
            {activeTab === 'general' && (
              <>
                <Group title="Thông tin website">
                  <div className="st-grid">
                    {F('siteName', 'Tên hệ thống')}
                    {F('siteTagline', 'Khẩu hiệu', { full: true, tip: 'Cũng dùng làm mô tả ngắn (meta description) cho công cụ tìm kiếm.' })}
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

            {activeTab === 'analysis' && (
              <Group title="Ngưỡng xếp loại chủ đề" tip="Áp dụng cho trang Phân tích học tập, khuyến nghị ôn tập và lộ trình tạo mới của mọi học sinh.">
                <div className="st-grid">
                  {F('masteryThresholdPct', 'Ngưỡng thành thạo', { type: 'number', num: true, unit: '%', min: 50, max: 100, required: true, tip: 'Từ mức này trở lên, chủ đề được xem là làm tốt và được gợi ý câu khó. Dưới 50% luôn là chủ đề cần ưu tiên.' })}
                  {F('weakTopicMinAnswered', 'Số câu tối thiểu để xếp loại', { type: 'number', num: true, unit: 'câu', min: 1, max: 50, required: true, tip: 'Chủ đề làm ít hơn số câu này được ghi "Chưa đủ dữ liệu", không bị xếp yếu hay tốt.' })}
                </div>
              </Group>
            )}
          </div>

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