import { Link } from 'react-router-dom'
import { useSettings } from '../context/SettingsContext'

export default function Footer() {
  const { settings } = useSettings()

  return (
    <footer className="footer">
      <div className="container footer__inner">
        <div>
          <Link to="/" className="logo logo--light" aria-label={settings.siteName || 'Ôn Thi THPT'}>
            <img
              src={settings.logoUrl || '/logo/f2597866-eb4e-44fa-9b4b-79943d7595a8.png'}
              alt={settings.siteName || 'Ôn Thi THPT'}
              className="logo__img"
            />
          </Link>
          <p className="footer__desc">{settings.siteTagline || 'Nền tảng luyện thi tốt nghiệp THPT và ĐGNL miễn phí.'}</p>
        </div>
        <ul className="footer__links">
          <li><Link to="/about">Giới thiệu</Link></li>
          <li><Link to="/privacy">Chính sách bảo mật</Link></li>
          <li><Link to="/terms">Điều khoản sử dụng</Link></li>
          <li><Link to="/contact">Liên hệ</Link></li>
        </ul>
      </div>
      <div className="footer__copy">{settings.copyrightText || `© ${new Date().getFullYear()} Ôn Thi THPT. Bảo lưu mọi quyền.`}</div>
    </footer>
  )
}
