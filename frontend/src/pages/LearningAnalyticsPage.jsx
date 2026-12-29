import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { examApi } from '../api/examApi'
import { analyticsApi } from '../api/analyticsApi'
import { getErrorMessage } from '../api/client'
import SubjectIcon from '../components/SubjectIcon'
import RecommendationSection from '../components/RecommendationSection'
import TopicPracticeList from '../components/TopicPracticeList'
import ProgressSection from '../components/ProgressSection'
import { ChartColumn, TriangleAlert, CircleCheck, Target, ArrowRight, Library, Zap } from 'lucide-react'

const LEVEL_COLOR = { WEAK: 'var(--danger)', DEVELOPING: '#f59e0b', STRONG: 'var(--success)' }
const LEVEL_TAG = { WEAK: 'tag--danger', DEVELOPING: 'tag--warning', STRONG: 'tag--success' }
// Luyện riêng một chủ đề: mức độ khó và số câu đề xuất theo mức thành thạo
const PRACTICE_PRESET = { WEAK: ['EASY', 20], DEVELOPING: ['MEDIUM', 15], STRONG: ['HARD', 10] }
const practiceLink = (topicId, level, subject) => {
  const [difficulty, count] = PRACTICE_PRESET[level] || PRACTICE_PRESET.DEVELOPING
  return `/practice/topic/${topicId}?difficulty=${difficulty}&count=${count}&subject=${subject}`
}
const DIFF_COLOR = { EASY: '#22c55e', MEDIUM: '#f59e0b', HARD: '#d42b2b' }

export default function LearningAnalyticsPage() {
  const [params, setParams] = useSearchParams()
  const selectedSubject = params.get('subject') || ''

  const [subjects, setSubjects] = useState([])
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    examApi.subjects()
      .then((res) => {
        setSubjects(res)
        if (!selectedSubject && res.length > 0) {
          const next = new URLSearchParams(params)
          next.set('subject', res[0].code)
          setParams(next, { replace: true })
        }
      })
      .catch(() => {})
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (!selectedSubject) return
    let cancelled = false
    setLoading(true)
    setError('')
    analyticsApi.overview(selectedSubject)
      .then((res) => !cancelled && setData(res))
      .catch((err) => !cancelled && setError(getErrorMessage(err)))
      .finally(() => !cancelled && setLoading(false))
    return () => { cancelled = true }
  }, [selectedSubject])

  const avg = data ? Math.round(data.avgAccuracy) : 0
  const { weakPct, strongPct, minAnswered } = data?.thresholds || { weakPct: 50, strongPct: 70, minAnswered: 5 }
  const strongCount = data ? data.topicMastery.filter((t) => t.level === 'STRONG').length : 0
  const currentName = subjects.find((s) => s.code === selectedSubject)?.name

  return (
    <div className="container analytics-page">
      <div className="page-banner">
        <h1 className="page-banner__title">Phân tích học tập</h1>
        <p className="page-banner__desc">
          Tỉ lệ làm đúng theo từng chủ đề, tính từ lịch sử làm bài và luyện tập của bạn để biết nên ôn phần nào trước.
        </p>
        <div className="an-subjects">
          {subjects.map((s) => (
            <button key={s.code} className={`an-subject ${selectedSubject === s.code ? 'is-active' : ''}`}
              onClick={() => setParams({ subject: s.code })}>
              <SubjectIcon code={s.code} className="subject-art--mini" />
              {s.name}
            </button>
          ))}
        </div>
      </div>

      {error && <div className="alert alert--error">{error}</div>}

      {loading && !data ? (
        <div className="practice-list">
          {Array.from({ length: 3 }, (_, i) => <div key={i} className="practice-row practice-row--skeleton" />)}
        </div>
      ) : data && data.topicMastery.length === 0 ? (
        <>
          <div className="empty-state">
            <div className="empty-state__icon"><ChartColumn size={40} /></div>
            <p>Chưa có dữ liệu để phân tích môn {currentName || 'này'} — nên làm một đề thi trước để biết mình yếu phần nào.</p>
            <Link to={`/exams?subject=${selectedSubject}`} className="btn btn--primary">Đến kho đề thi</Link>
          </div>
          <TopicPracticeList key={selectedSubject} subject={selectedSubject} />
        </>
      ) : data && (
        <>
          <div className="an-summary">
            <div className="an-gauge card">
              <div className="an-gauge__ring" style={{ '--pct': `${avg}%` }}>
                <strong>{avg}%</strong>
              </div>
              <div>
                <h2>Tỉ lệ làm đúng trung bình</h2>
                <p>
                  {avg >= strongPct ? 'Nền tảng rất tốt, hãy giữ phong độ!'
                    : avg >= weakPct ? 'Đang tiến bộ, cần củng cố thêm vài chủ đề.'
                    : 'Cần ôn tập thêm để nắm chắc kiến thức.'}
                </p>
                <p style={{ fontSize: '12.5px', color: 'var(--text-muted)', marginTop: '4px' }}>
                  Trung bình của các chủ đề đã làm; chủ đề chưa làm không được tính.
                </p>
              </div>
            </div>
            <div className="an-mini card an-mini--red">
              <em><TriangleAlert size={24} /></em>
              <strong>{data.weakTopics.length}</strong>
              <span>Chủ đề cần ưu tiên</span>
            </div>
            <div className="an-mini card an-mini--green">
              <em><CircleCheck size={24} /></em>
              <strong>{strongCount}</strong>
              <span>Chủ đề làm tốt (từ {strongPct}%)</span>
            </div>
          </div>

          {data.weakTopics.length > 0 && (
            <section className="an-section">
              <div className="an-section__head">
                <h2><Target size={20} className="ico" /> Nên ôn tập trước</h2>
                <p>Những chủ đề đã làm ít nhất {minAnswered} câu và có tỉ lệ đúng dưới {weakPct}%.</p>
              </div>
              <div className="an-weak-grid">
                {data.weakTopics.map((t, i) => (
                  <Link key={t.topicId} to={practiceLink(t.topicId, t.level, selectedSubject)} className="an-weak an-weak--link">
                    <span className="an-weak__rank">{i + 1}</span>
                    <div className="an-weak__main">
                      <strong>{t.topicName}</strong>
                      <div className="an-bar"><span style={{ width: `${t.accuracy}%`, background: LEVEL_COLOR.WEAK }} /></div>
                    </div>
                    <span className="an-weak__pct">{t.accuracy}%</span>
                    <span className="an-weak__go">Luyện <ArrowRight size={14} className="ico" /></span>
                  </Link>
                ))}
              </div>
              <Link to={`/exams?subject=${selectedSubject}`} className="btn btn--primary an-cta">Luyện đề môn này <ArrowRight size={16} className="ico" /></Link>
            </section>
          )}

          <ProgressSection subject={selectedSubject} />

          <RecommendationSection subject={selectedSubject} />

          <section className="an-section">
            <div className="an-section__head">
              <h2><Library size={20} className="ico" /> Tỉ lệ đúng theo chủ đề</h2>
              <div className="an-legend">
                <span><i style={{ background: LEVEL_COLOR.WEAK }} />Ưu tiên cao</span>
                <span><i style={{ background: LEVEL_COLOR.DEVELOPING }} />Cần củng cố</span>
                <span><i style={{ background: LEVEL_COLOR.STRONG }} />Duy trì</span>
              </div>
            </div>
            <div className="an-topic-grid">
              {data.topicMastery.map((t) => (
                <div key={t.topicId} className="an-topic">
                  <div className="an-topic__top">
                    <strong>{t.topicName}</strong>
                    <span className={`tag ${LEVEL_TAG[t.level]}`}>{t.levelLabel}</span>
                  </div>
                  <div className="an-bar"><span style={{ width: `${t.accuracy}%`, background: LEVEL_COLOR[t.level] }} /></div>
                  <div className="an-topic__foot">
                    <span className="an-topic__pct" style={{ color: LEVEL_COLOR[t.level] }}>{t.accuracy}%</span>
                    <Link to={practiceLink(t.topicId, t.level, selectedSubject)} className="an-topic__go">
                      Luyện chủ đề <ArrowRight size={14} className="ico" />
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="an-section">
            <div className="an-section__head">
              <h2><Zap size={20} className="ico" /> Hiệu quả theo độ khó</h2>
              <p>Tỉ lệ trả lời đúng ở từng mức độ câu hỏi.</p>
            </div>
            <div className="an-diff">
              {data.difficultyPerformance.map((d) => (
                <div key={d.difficulty} className="an-diff__item">
                  <div className="an-diff__ring" style={{ '--pct': `${d.accuracy}%`, '--ring': DIFF_COLOR[d.difficulty] || 'var(--primary)' }}>
                    <strong>{d.accuracy}%</strong>
                  </div>
                  <span>{d.label}</span>
                </div>
              ))}
            </div>
          </section>
        </>
      )}
    </div>
  )
}
