import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { examApi, EXAM_TYPE_LABELS } from '../api/examApi'
import { getErrorMessage } from '../api/client'
import { useAuth } from '../context/AuthContext'
import ConfirmDialog from '../components/ConfirmDialog'

export default function ExamDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { isAuthenticated } = useAuth()
  const [exam, setExam] = useState(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [showStartConfirm, setShowStartConfirm] = useState(false)

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError('')
    examApi
      .exam(id)
      .then((res) => !cancelled && setExam(res))
      .catch((err) => !cancelled && setError(getErrorMessage(err)))
      .finally(() => !cancelled && setLoading(false))
    return () => { cancelled = true }
  }, [id])

  const onStart = () => {
    if (!isAuthenticated) {
      // Dang nhap xong se quay lai dung de nay
      navigate('/dang-nhap', { state: { from: `/de-thi/${id}` } })
      return
    }
    setShowStartConfirm(true)
  }

  if (loading) return <div className="page-loading">Đang tải...</div>

  if (error) {
    return (
      <div className="container exam-detail">
        <div className="alert alert--error">{error}</div>
        <Link to="/kho-de-thi" className="btn btn--ghost">← Về kho đề thi</Link>
      </div>
    )
  }

  return (
    <div className="container exam-detail">
      <Link to="/kho-de-thi" className="back-link">← Kho đề thi</Link>

      <div className="card exam-detail__card">
        <div className="exam-card__tags">
          <span className="tag tag--primary">{exam.subjectName}</span>
          <span className="tag">Lớp {exam.grade}</span>
          <span className="tag">{EXAM_TYPE_LABELS[exam.examType]}</span>
        </div>
        <h1 className="exam-detail__title">{exam.title}</h1>
        <p className="exam-detail__desc">{exam.description}</p>

        <div className="exam-detail__stats">
          <div><strong>{exam.questionCount}</strong><span>Câu hỏi</span></div>
          <div><strong>{exam.durationMinutes}</strong><span>Phút</span></div>
          <div><strong>{exam.totalScore}</strong><span>Điểm tối đa</span></div>
          <div><strong>{exam.attemptCount.toLocaleString('vi-VN')}</strong><span>Lượt làm</span></div>
        </div>

        <button className="btn btn--primary btn--lg" onClick={onStart}>
          {isAuthenticated ? 'Bắt đầu làm bài' : 'Đăng nhập để làm bài'}
        </button>
      </div>

      {showStartConfirm && (
        <ConfirmDialog
          title="Bắt đầu làm bài"
          message={`Bạn sẽ có ${exam.durationMinutes} phút để hoàn thành ${exam.questionCount} câu. Bắt đầu làm bài?`}
          confirmLabel="Bắt đầu"
          onConfirm={() => navigate(`/de-thi/${id}/lam-bai`)}
          onCancel={() => setShowStartConfirm(false)}
        />
      )}
    </div>
  )
}
