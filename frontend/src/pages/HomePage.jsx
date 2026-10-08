import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

const SUBJECTS = [
  { name: 'Toán', icon: '📐', tests: 320, hot: true },
  { name: 'Anh văn', icon: '🇬🇧', tests: 410, hot: true },
  { name: 'Vật lý', icon: '⚛️', tests: 210 },
  { name: 'Hoá học', icon: '🧪', tests: 195 },
  { name: 'Sinh học', icon: '🧬', tests: 160 },
  { name: 'Ngữ văn', icon: '📖', tests: 140, hot: true },
  { name: 'Lịch sử', icon: '🏛️', tests: 120 },
  { name: 'Địa lý', icon: '🌏', tests: 115 },
]

export default function HomePage() {
  const { user, isAuthenticated } = useAuth()

  return (
    <>
      <section className="hero">
        <div className="container hero__inner">
          <div>
            {isAuthenticated && <p className="hero__greeting">Xin chào, {user.fullName}!</p>}
            <h1 className="hero__title">
              Luyện thi tốt nghiệp <span>THPT</span> và <span>ĐGNL</span> miễn phí
            </h1>
            <p className="hero__desc">
              Kho đề thi phong phú, thi thử đúng format, chấm điểm tức thì và lộ trình học cá nhân hóa.
            </p>
            {!isAuthenticated && (
              <div className="hero__actions">
                <Link to="/dang-ky" className="btn btn--primary btn--lg">Đăng ký miễn phí</Link>
                <Link to="/dang-nhap" className="btn btn--ghost btn--lg">Đăng nhập</Link>
              </div>
            )}
          </div>
          <div className="hero__stats">
            <div><strong>2.000+</strong><span>Đề thi</span></div>
            <div><strong>4.9★</strong><span>Đánh giá</span></div>
            <div><strong>100%</strong><span>Miễn phí</span></div>
          </div>
        </div>
      </section>

      <section className="container section">
        <h2 className="section-title">Kho đề thi THPT</h2>
        <div className="subject-grid">
          {SUBJECTS.map((s) => (
            <div key={s.name} className="subject-card">
              {s.hot && <span className="subject-card__hot">HOT</span>}
              <span className="subject-card__icon">{s.icon}</span>
              <strong>{s.name}</strong>
              <span className="subject-card__count">{s.tests} đề thi</span>
            </div>
          ))}
        </div>
      </section>
    </>
  )
}
