import { Link } from 'react-router-dom'
import { useSettings } from '../context/SettingsContext'
import { ArrowRight } from 'lucide-react'

export default function AnnouncementBanner() {
  const { settings } = useSettings()

  if (!settings.bannerEnabled || !settings.bannerText) return null

  const type = settings.bannerType || 'info'

  return (
    <div className={`site-banner site-banner--${type}`}>
      <div className="container site-banner__inner">
        <span>{settings.bannerText}</span>
        {settings.bannerLink && (
          <Link to={settings.bannerLink} className="site-banner__link">
            Xem ngay <ArrowRight size={13} className="ico" />
          </Link>
        )}
      </div>
    </div>
  )
}

