export default function Footer() {
  return (
    <footer className="footer">
      <div className="container footer__inner">
        <div>
          <div className="logo logo--light">
            <span className="logo__mark">BEST</span>
            <span className="logo__text">THPT</span>
          </div>
          <p className="footer__desc">Nền tảng luyện thi tốt nghiệp THPT và ĐGNL miễn phí.</p>
        </div>
        <ul className="footer__links">
          <li><a href="#">Giới thiệu</a></li>
          <li><a href="#">Chính sách bảo mật</a></li>
          <li><a href="#">Điều khoản sử dụng</a></li>
          <li><a href="#">Liên hệ</a></li>
        </ul>
      </div>
      <div className="footer__copy">© {new Date().getFullYear()} BEST THPT - Tiểu luận chuyên ngành</div>
    </footer>
  )
}
