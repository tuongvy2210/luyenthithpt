import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { examApi } from '../api/examApi'
import SubjectIcon from '../components/SubjectIcon'
import { subjectImage } from '../utils/subjectVisuals'
import { Zap, ListChecks, Target, ArrowRight, ChartColumn, Compass } from 'lucide-react'

const STEPS = [
  { no: '01', title: 'Chọn môn & đề thi', desc: 'Lọc theo môn học, khối lớp hoặc loại kỳ thi, chọn đề phù hợp với mục tiêu ôn tập.' },
  { no: '02', title: 'Làm bài & nộp bài', desc: 'Giao diện thi thử đúng cấu trúc đề minh hoạ của Bộ GD&ĐT, hệ thống tự động chấm điểm ngay khi nộp.' },
  { no: '03', title: 'Xem kết quả chi tiết', desc: 'Biết đúng/sai từng câu, điểm từng phần, không phải đoán mò xem mình sai ở đâu.' },
  { no: '04', title: 'AI phân tích & gợi ý ôn tập', desc: 'Hệ thống chỉ ra chủ đề nào đang yếu để ôn tập đúng trọng tâm, thay vì học lan man.' },
]

export default function HomePage() {
  const { user, isAuthenticated } = useAuth()
  const [subjects, setSubjects] = useState([])
  const [stats, setStats] = useState(null)
  const heroRef = useRef(null)

  useEffect(() => {
    examApi.subjects().then(setSubjects).catch(() => { })
    // Khong co san API tong hop, nen tu tinh tu danh sach de that (toi da 200 de, du dung thuc te)
    examApi.exams({ size: 200 }).then((res) => {
      setStats({
        totalExams: res.totalItems,
        totalQuestions: res.items.reduce((sum, e) => sum + e.questionCount, 0),
      })
    }).catch(() => { })
  }, [])

  // Hieu ung "den pin" o nen hoa tiet cham: cham gan con tro sang len (kieu fervid.vn)
  const onHeroMouseMove = (e) => {
    const el = heroRef.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    el.style.setProperty('--spot-x', `${((e.clientX - rect.left) / rect.width) * 100}%`)
    el.style.setProperty('--spot-y', `${((e.clientY - rect.top) / rect.height) * 100}%`)
  }

  return (
    <div className="home-page">
      <section className="hero" ref={heroRef} onMouseMove={onHeroMouseMove}>
        <div className="container hero__inner">
          {isAuthenticated && <p className="hero__greeting">Xin chào, {user.fullName}!</p>}
          <h1 className="hero__title">
            Luyện thi tốt nghiệp <span>THPT</span> và <span>ĐGNL</span> miễn phí
          </h1>
          <p className="hero__desc">
            Kho đề thi phong phú, thi thử đúng format, chấm điểm tức thì và lộ trình học cá nhân hóa.
          </p>
          <div className="hero__chips">
            <span><Zap size={14} className="ico" /> Chấm điểm tức thì</span>
            <span><ListChecks size={14} className="ico" /> Đúng cấu trúc đề thi</span>
            <span><Target size={14} className="ico" /> Gợi ý ôn tập theo chủ đề</span>
          </div>
          <div className="hero__actions">
            <Link to="/exams" className="btn btn--primary btn--lg">Vào kho đề thi</Link>
            {!isAuthenticated && (
              <Link to="/register" className="btn btn--ghost btn--lg">Đăng ký miễn phí</Link>
            )}
          </div>
          <div className="hero__stats">
            <div><strong>{stats ? stats.totalExams : '—'}</strong><span>Đề thi</span></div>
            <div><strong>{stats ? stats.totalQuestions.toLocaleString('vi-VN') : '—'}</strong><span>Câu hỏi</span></div>
            <div><strong>100%</strong><span>Miễn phí</span></div>
          </div>
        </div>
      </section>

      <section className="container section">
        <div className="section-heading">
          <span className="section-heading__eyebrow">Bắt đầu thật dễ</span>
          <h2 className="section-title">Cách hoạt động</h2>
          <p>Bốn bước từ chọn đề đến biết chính xác mình cần ôn gì.</p>
        </div>
        <div className="steps-grid">
          {STEPS.map((s) => (
            <div key={s.no} className="step-card">
              <span className="step-card__no">{s.no}</span>
              <strong>{s.title}</strong>
              <p>{s.desc}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="container section">
        <div className="section-heading">
          <span className="section-heading__eyebrow">Theo môn học</span>
          <h2 className="section-title">Kho đề thi THPT</h2>
          <p>Chọn môn bạn muốn luyện, đề được cập nhật liên tục.</p>
        </div>
        <div className="subject-grid">
          {subjects.map((s) => {
            const imgSrc = subjectImage(s.code, s.name)
            return (
              <Link key={s.code} to={`/exams?subject=${s.code}`} className="subject-card">
                {s.hot && <span className="subject-card__hot">HOT</span>}
                <div className="subject-card__media">
                  {imgSrc ? (
                    <img
                      src={imgSrc}
                      alt={s.name}
                      className="subject-card__img"
                      loading="lazy"
                    />
                  ) : (
                    <SubjectIcon code={s.code} className="subject-art--tile" />
                  )}
                </div>
                <div className="subject-card__body">
                  <strong className="subject-card__name">{s.name}</strong>
                  <span className="subject-card__count">{s.examCount} đề thi</span>
                </div>
              </Link>
            )
          })}
        </div>
        <div className="section-more">
          <Link to="/exams" className="btn btn--ghost btn--lg">Xem tất cả đề thi <ArrowRight size={16} className="ico" /></Link>
        </div>
      </section>

      <section className="container section">
        <div className="ai-promo">
          <div className="ai-promo__text">
            <h2 className="section-title">Phân tích học tập bằng AI</h2>
            <p>
              Không chỉ chấm điểm — hệ thống theo dõi kết quả từng chủ đề bạn đã làm, tính mức độ thành thạo
              và chỉ ra chủ đề nào cần ưu tiên ôn tập trước, dựa trên lịch sử làm bài thật của bạn.
            </p>
            <Link to="/analytics" className="btn btn--primary">Xem phân tích học tập <ArrowRight size={16} className="ico" /></Link>
          </div>
          <div className="ai-promo__cards">
            <div className="ai-promo__card">
              <span className="ai-promo__card-icon"><Target size={22} /></span>
              <div>
                <strong>Chấm điểm tự động</strong>
                <span className="text-muted">Có kết quả ngay khi nộp bài</span>
              </div>
            </div>
            <div className="ai-promo__card">
              <span className="ai-promo__card-icon"><ChartColumn size={22} /></span>
              <div>
                <strong>Mastery theo chủ đề</strong>
                <span className="text-muted">Biết rõ mình yếu chỗ nào</span>
              </div>
            </div>
            <div className="ai-promo__card">
              <span className="ai-promo__card-icon"><Compass size={22} /></span>
              <div>
                <strong>Gợi ý ôn tập</strong>
                <span className="text-muted">Ưu tiên đúng trọng tâm</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {!isAuthenticated && (
        <section className="container section section--last">
          <div className="cta-banner">
            <h2>Sẵn sàng chinh phục kỳ thi?</h2>
            <p>Tạo tài khoản miễn phí để lưu lịch sử làm bài và nhận phân tích học tập cá nhân.</p>
            <Link to="/register" className="btn btn--primary btn--lg">Đăng ký miễn phí</Link>
          </div>
        </section>
      )}
    </div>
  )
}
