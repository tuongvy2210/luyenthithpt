import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { examApi } from '../api/examApi'

const ICONS = {
  TOAN: '📐', ANH: '🇬🇧', LY: '⚛️', HOA: '🧪',
  SINH: '🧬', VAN: '📖', SU: '🏛️', DIA: '🌏',
}

export default function HomePage() {
  const { user, isAuthenticated } = useAuth()
  const [subjects, setSubjects] = useState([])

  useEffect(() => {
    examApi.subjects().then(setSubjects).catch(() => {})
  }, [])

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
            <div className="hero__actions">
              <Link to="/kho-de-thi" className="btn btn--primary btn--lg">Vào kho đề thi</Link>
              {!isAuthenticated && (
                <Link to="/dang-ky" className="btn btn--ghost btn--lg">Đăng ký miễn phí</Link>
              )}
            </div>
          </div>
          <div className="hero__stats">
            <div><strong>2.000+</strong><span>Đề thi</span></div>
            <div><strong>4.9★</strong><span>Đánh giá</span></div>
            <div><strong>100%</strong><span>Miễn phí</span></div>
          </div>
        </div>
      </section>

      <section className="container section">
        <div className="section-head">
          <h2 className="section-title">Kho đề thi THPT</h2>
          <Link to="/kho-de-thi" className="link-btn">Xem tất cả →</Link>
        </div>
        <div className="subject-grid">
          {subjects.map((s) => (
            <Link key={s.code} to={`/kho-de-thi?subject=${s.code}`} className="subject-card">
              {s.hot && <span className="subject-card__hot">HOT</span>}
              <span className="subject-card__icon">{ICONS[s.code] || '📚'}</span>
              <strong>{s.name}</strong>
              <span className="subject-card__count">{s.examCount} đề thi</span>
            </Link>
          ))}
        </div>
      </section>
    </>
  )
}
