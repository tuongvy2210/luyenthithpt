import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { examApi, EXAM_TYPE_LABELS } from '../api/examApi'
import { getErrorMessage } from '../api/client'
import { useAuth } from '../context/AuthContext'
import ConfirmDialog from '../components/ConfirmDialog'
import SubjectIcon from '../components/SubjectIcon'
import { subjectGradient, subjectImage } from '../utils/subjectVisuals'
import { ArrowLeft, FileText, Clock, Trophy, Users } from 'lucide-react'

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
      navigate('/login', { state: { from: `/exams/${id}` } })
      return
    }
    setShowStartConfirm(true)
  }

  if (loading) return <div className="page-loading">Đang tải...</div>

  if (error) {
    return (
      <div className="container exam-detail">
        <div className="alert alert--error">{error}</div>
        <Link to="/exams" className="btn btn--ghost"><ArrowLeft size={16} className="ico" /> Về kho đề thi</Link>
      </div>
    )
  }

  const imgSrc = subjectImage(exam.subjectCode, exam.subjectName)

  return (
    <div className="container exam-detail">
      <Link to="/exams" className="back-link"><ArrowLeft size={16} className="ico" /> Kho đề thi</Link>

      <div className="card exam-detail__card">
        <div
          className="exam-detail__cover"
          style={!imgSrc ? { background: subjectGradient(exam.subjectCode) } : undefined}
        >
          {imgSrc ? (
            <>
              {/* Lớp nền mờ lấp hai bên để ảnh chính hiện trọn, không bị cắt chữ */}
              <img src={imgSrc} alt="" aria-hidden="true" className="exam-detail__cover-bg" />
              <img
                src={imgSrc}
                alt={exam.subjectName || exam.title}
                className="exam-detail__cover-img"
              />
            </>
          ) : (
            <SubjectIcon code={exam.subjectCode} className="subject-art--cover" />
          )}
        </div>
        <div className="exam-card__tags exam-detail__tags">
          <span className="tag tag--primary">{exam.subjectName}</span>
          <span className="tag">{EXAM_TYPE_LABELS[exam.examType]}</span>
        </div>
        <h1 className="exam-detail__title">{exam.title}</h1>
        {exam.description && <p className="exam-detail__desc">{exam.description}</p>}

        <div className="exam-detail__stats">
          <div><em><FileText size={20} /></em><strong>{exam.questionCount}</strong><span>Câu hỏi</span></div>
          <div><em><Clock size={20} /></em><strong>{exam.durationMinutes}</strong><span>Phút</span></div>
          <div><em><Trophy size={20} /></em><strong>{exam.totalScore}</strong><span>Điểm tối đa</span></div>
          <div><em><Users size={20} /></em><strong>{exam.attemptCount.toLocaleString('vi-VN')}</strong><span>Lượt làm</span></div>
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
          onConfirm={() => navigate(`/exams/${id}/take`)}
          onCancel={() => setShowStartConfirm(false)}
        />
      )}
    </div>
  )
}
