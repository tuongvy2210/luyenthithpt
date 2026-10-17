import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { examApi } from '../api/examApi'
import { analyticsApi } from '../api/analyticsApi'
import { getErrorMessage } from '../api/client'

const LEVEL_COLOR = { WEAK: 'var(--primary)', DEVELOPING: '#f59e0b', STRONG: 'var(--success)' }
const LEVEL_TAG = { WEAK: 'tag--danger', DEVELOPING: 'tag--warning', STRONG: 'tag--success' }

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

  return (
    <div className="container practice-page">
      <h1 className="page-title">Phân tích học tập</h1>
      <p className="page-subtitle">Mức độ thành thạo theo từng chủ đề, dựa trên lịch sử làm bài để gợi ý nên ôn tập phần nào trước.</p>

      <div className="alert alert--info">
        Backend hiện chưa có API tính Topic Mastery (cần có chủ đề/độ khó gắn vào câu hỏi trước), nên số liệu
        trên trang này đang là <strong>dữ liệu mẫu minh hoạ giao diện</strong>, chưa phải năng lực thật của bạn.
      </div>

      <div className="chip-group" style={{ margin: '16px 0' }}>
        {subjects.map((s) => (
          <button key={s.code} className={`chip ${selectedSubject === s.code ? 'is-active' : ''}`}
            onClick={() => setParams({ subject: s.code })}>
            {s.name}
          </button>
        ))}
      </div>

      {error && <div className="alert alert--error">{error}</div>}

      {loading && !data ? (
        <div className="practice-list">
          {Array.from({ length: 3 }, (_, i) => <div key={i} className="practice-row practice-row--skeleton" />)}
        </div>
      ) : data && (
        <>
          <div className="practice-stats">
            <div className="practice-stat-card">
              <strong>{data.avgAccuracy}%</strong>
              <span>Mức thành thạo trung bình</span>
            </div>
            <div className="practice-stat-card">
              <strong className="text-danger">{data.weakTopics.length}</strong>
              <span>Chủ đề cần ưu tiên ôn tập</span>
            </div>
            <div className="practice-stat-card">
              <strong className="text-success">{data.topicMastery.filter((t) => t.level === 'STRONG').length}</strong>
              <span>Chủ đề đã thành thạo</span>
            </div>
          </div>

          {data.weakTopics.length > 0 && (
            <div className="admin-panel card">
              <h2 className="section-title">Chủ đề cần ưu tiên ôn tập</h2>
              <p className="import-hint">Mastery dưới 50% — theo quy tắc rule-based tầng 1 (xem đặc tả AI mục 8).</p>
              <div className="bar-chart bar-chart--wide">
                {data.weakTopics.map((t) => (
                  <div key={t.topicId} className="bar-chart__row">
                    <span className="bar-chart__label">{t.topicName}</span>
                    <div className="bar-chart__track">
                      <div className="bar-chart__fill" style={{ width: `${t.accuracy}%`, background: LEVEL_COLOR.WEAK }} />
                    </div>
                    <span className="bar-chart__value">{t.accuracy}%</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="admin-panel card">
            <h2 className="section-title">Mức độ thành thạo theo chủ đề</h2>
            <div className="bar-chart bar-chart--wide">
              {data.topicMastery.map((t) => (
                <div key={t.topicId} className="bar-chart__row">
                  <span className="bar-chart__label">{t.topicName}</span>
                  <div className="bar-chart__track">
                    <div className="bar-chart__fill" style={{ width: `${t.accuracy}%`, background: LEVEL_COLOR[t.level] }} />
                  </div>
                  <span className="bar-chart__value bar-chart__value--stacked">
                    <strong>{t.accuracy}%</strong>
                    <span className={`tag ${LEVEL_TAG[t.level]}`}>{t.levelLabel}</span>
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="admin-panel card">
            <h2 className="section-title">Hiệu quả theo độ khó</h2>
            <div className="bar-chart">
              {data.difficultyPerformance.map((d) => (
                <div key={d.difficulty} className="bar-chart__row">
                  <span className="bar-chart__label">{d.label}</span>
                  <div className="bar-chart__track">
                    <div className="bar-chart__fill" style={{ width: `${d.accuracy}%` }} />
                  </div>
                  <span className="bar-chart__value">{d.accuracy}%</span>
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  )
}
