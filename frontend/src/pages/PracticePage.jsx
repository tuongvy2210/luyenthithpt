import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { examApi } from '../api/examApi'
import { getErrorMessage } from '../api/client'
import Pagination from '../components/Pagination'
import SubjectIcon from '../components/SubjectIcon'
import { ArrowRight, FileText, ChartColumn, Trophy, Flame, ClipboardList, Search } from 'lucide-react'

const PAGE_SIZE = 10

export default function PracticePage() {
  const [params, setParams] = useSearchParams()
  const subject = params.get('subject') || ''
  const page = Math.max(0, Number(params.get('page')) || 0)

  const [subjects, setSubjects] = useState([])
  const [stats, setStats] = useState(null)
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    examApi.subjects().then(setSubjects).catch(() => {})
    examApi.practiceStats().then(setStats).catch(() => {})
  }, [])

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError('')
    examApi
      .myAttempts({ subject, page, size: PAGE_SIZE })
      .then((res) => !cancelled && setData(res))
      .catch((err) => !cancelled && setError(getErrorMessage(err)))
      .finally(() => !cancelled && setLoading(false))
    return () => { cancelled = true }
  }, [subject, page])

  const update = (changes) => {
    const next = new URLSearchParams(params)
    Object.entries(changes).forEach(([k, v]) => (v === '' || v == null ? next.delete(k) : next.set(k, v)))
    if (!('page' in changes)) next.delete('page')
    setParams(next)
  }

  const hasHistory = stats && stats.totalAttempts > 0

  return (
    <div className="container practice-page">
      <div className="page-banner">
        <h1 className="page-banner__title">Quản lý luyện tập</h1>
        <p className="page-banner__desc">Theo dõi lịch sử làm bài và tiến bộ của bạn qua từng lần luyện.</p>
        <Link to="/exams" className="btn btn--primary page-banner__btn">Làm thêm đề <ArrowRight size={16} className="ico" /></Link>
      </div>

      {stats && (
        <div className="practice-stats">
          <div className="practice-stat-card practice-stat-card--blue">
            <em><FileText size={22} /></em>
            <strong>{stats.totalAttempts}</strong>
            <span>Lần làm bài</span>
          </div>
          <div className="practice-stat-card practice-stat-card--amber">
            <em><ChartColumn size={22} /></em>
            <strong>{stats.totalAttempts ? `${stats.avgPercent}%` : '—'}</strong>
            <span>Điểm trung bình</span>
          </div>
          <div className="practice-stat-card practice-stat-card--green">
            <em><Trophy size={22} /></em>
            <strong>{stats.totalAttempts ? `${stats.bestPercent}%` : '—'}</strong>
            <span>Điểm cao nhất</span>
          </div>
          <div className="practice-stat-card practice-stat-card--red">
            <em><Flame size={22} /></em>
            <strong>{stats.bySubject[0]?.subjectName || '—'}</strong>
            <span>Môn luyện nhiều nhất</span>
          </div>
        </div>
      )}

      {error && <div className="alert alert--error">{error}</div>}

      {!loading && !hasHistory ? (
        <div className="empty-state">
          <div className="empty-state__icon"><ClipboardList size={40} /></div>
          <p>Bạn chưa làm bài nào. Vào kho đề thi để bắt đầu luyện tập nhé.</p>
          <Link to="/exams" className="btn btn--primary">Đến kho đề thi</Link>
        </div>
      ) : (
        <>
          <div className="filters">
            <div className="filters__group">
              <span className="filters__label">Môn học</span>
              <div className="chip-group">
                <button className={`chip ${!subject ? 'is-active' : ''}`} onClick={() => update({ subject: '' })}>Tất cả</button>
                {subjects.map((s) => (
                  <button key={s.code} className={`chip ${subject === s.code ? 'is-active' : ''}`}
                    onClick={() => update({ subject: s.code })}>
                    {s.name}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {loading && !data ? (
            <div className="practice-list">
              {Array.from({ length: 4 }, (_, i) => <div key={i} className="practice-row practice-row--skeleton" />)}
            </div>
          ) : data?.items.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state__icon"><Search size={40} /></div>
              <p>Chưa có lần làm bài nào ở môn này.</p>
              <button className="btn btn--ghost" onClick={() => update({ subject: '' })}>Xoá bộ lọc</button>
            </div>
          ) : (
            <div className="practice-list">
              {data?.items.map((a) => <AttemptRow key={a.attemptId} attempt={a} />)}
            </div>
          )}

          {data && (
            <Pagination page={data.page} totalPages={data.totalPages}
              onChange={(p) => { update({ page: p }); window.scrollTo({ top: 0, behavior: 'smooth' }) }} />
          )}
        </>
      )}
    </div>
  )
}

function AttemptRow({ attempt: a }) {
  const percent = Math.round((a.score / a.totalScore) * 100)
  const minutes = Math.floor(a.durationSeconds / 60)
  const seconds = a.durationSeconds % 60
  const submittedAt = new Date(a.submittedAt)

  return (
    <div className="practice-row">
      <SubjectIcon code={a.subjectCode} className="subject-art--tile" />
      <div className="practice-row__main">
        <span className="tag tag--muted">{a.subjectName}</span>
        <Link to={`/exams/${a.examId}`} className="practice-row__title">{a.examTitle}</Link>
        <span className="practice-row__date">
          {submittedAt.toLocaleDateString('vi-VN')} · {submittedAt.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}
        </span>
      </div>
      <div className="practice-row__stats">
        <div className="practice-row__score">
          <div>
            <strong className={percent >= 50 ? 'text-success' : 'text-danger'}>{a.score}</strong>
            <span className="text-muted">/{a.totalScore}đ</span>
          </div>
          <div className="practice-row__bar">
            <span className={percent >= 50 ? 'is-pass' : 'is-fail'} style={{ width: `${percent}%` }} />
          </div>
        </div>
        <div className="practice-row__meta">
          <span>{a.correctCount}/{a.totalQuestions} câu đúng</span>
          <span>{minutes}p{String(seconds).padStart(2, '0')}s</span>
        </div>
      </div>
      <Link to={`/exams/${a.examId}/results/${a.attemptId}`} className="btn btn--ghost btn--sm practice-row__btn">
        Xem lại
      </Link>
    </div>
  )
}
