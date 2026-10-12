import { Link } from 'react-router-dom'
import { EXAM_TYPE_LABELS } from '../api/examApi'

export default function ExamCard({ exam }) {
  return (
    <Link to={`/de-thi/${exam.id}`} className="exam-card">
      <div className="exam-card__tags">
        <span className="tag tag--primary">{exam.subjectName}</span>
        <span className="tag">Lớp {exam.grade}</span>
        {exam.examType !== 'THPT' && <span className="tag">{EXAM_TYPE_LABELS[exam.examType]}</span>}
      </div>
      <h3 className="exam-card__title">{exam.title}</h3>
      <div className="exam-card__meta">
        <span>📝 {exam.questionCount} câu</span>
        <span>⏱ {exam.durationMinutes} phút</span>
        <span>👥 {exam.attemptCount.toLocaleString('vi-VN')} lượt</span>
      </div>
    </Link>
  )
}
