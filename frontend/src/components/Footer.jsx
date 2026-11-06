import { Link } from 'react-router-dom'

export default function Footer() {
  return (
    <footer className="footer">
      <div className="container footer__inner">
        <div>
          <Link to="/" className="logo logo--light" aria-label="ÔnThi THPT">
            <img
              src="/logo/f2597866-eb4e-44fa-9b4b-79943d7595a8.png"
              alt="ÔnThi THPT"
              className="logo__img"
            />
          </Link>
          <p className="footer__desc">Nền tảng luyện thi tốt nghiệp THPT và ĐGNL miễn phí.</p>
        </div>
        <ul className="footer__links">
          <li><Link to="/about">Giới thiệu</Link></li>
          <li><Link to="/privacy">Chính sách bảo mật</Link></li>
          <li><Link to="/terms">Điều khoản sử dụng</Link></li>
          <li><Link to="/contact">Liên hệ</Link></li>
        </ul>
      </div>
      <div className="footer__copy">© {new Date().getFullYear()} BEST THPT - Tiểu luận chuyên ngành</div>
    </footer>
  )
}
