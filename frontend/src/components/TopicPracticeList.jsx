import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Library } from 'lucide-react'
import { analyticsApi } from '../api/analyticsApi'
import { getErrorMessage } from '../api/client'

/** Mon chua co du lieu lam bai: danh sach chu de co cau hoi de hoc sinh tu chon luyen thu (khong phai goi y ca nhan hoa) */
export default function TopicPracticeList({ subject }) {
  const [topics, setTopics] = useState([])
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    analyticsApi.recommendations(subject)
      .then((res) => !cancelled && setTopics([...res].sort((a, b) => a.topicName.localeCompare(b.topicName, 'vi'))))
      .catch((err) => !cancelled && setError(getErrorMessage(err)))
    return () => { cancelled = true }
  }, [subject])

  if (error) return <div className="alert alert--error">{error}</div>
  if (topics.length === 0) return null

  return (
    <section className="an-section">
      <div className="an-section__head">
        <h2><Library size={20} className="ico" /> Hoặc luyện thử theo chủ đề</h2>
        <p>Chọn chủ đề bạn muốn luyện. Kết quả sẽ được tính vào phân tích học tập.</p>
      </div>
      <div className="an-topic-grid">
        {topics.map((t) => (
          <div key={t.topicId} className="an-topic an-topic--pick">
            <strong>{t.topicName}</strong>
            <Link to={`/practice/topic/${t.topicId}?difficulty=${t.suggestedDifficulty}&count=${t.suggestedQuestions}&subject=${subject}`}
              className="an-topic__go" aria-label={`Luyện ngay: ${t.topicName}`}>
              Luyện ngay <ArrowRight size={14} className="ico" />
            </Link>
          </div>
        ))}
      </div>
    </section>
  )
}
