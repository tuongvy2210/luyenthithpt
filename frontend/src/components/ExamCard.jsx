import { Link } from 'react-router-dom'
import { EXAM_TYPE_LABELS } from '../api/examApi'
import SubjectIcon from './SubjectIcon'
import { subjectGradient } from '../utils/subjectVisuals'

export default function ExamCard({ exam }) {
  const year = new Date(exam.createdAt).getFullYear()

  return (
    <Link to={`/exams/${exam.id}`} className="exam-card">
      <div className="exam-card__cover" style={{ background: subjectGradient(exam.subjectCode) }}>
        <SubjectIcon code={exam.subjectCode} className="subject-art--cover" />
        <span className="exam-card__cover-grade">Lớp {exam.grade}</span>
      </div>

      <div className="exam-card__body">
        <div className="exam-card__tags">
          <span className="tag tag--primary">{exam.subjectName}</span>
          <span className="exam-card__year">{EXAM_TYPE_LABELS[exam.examType]} · {year}</span>
        </div>
        <h3 className="exam-card__title">{exam.title}</h3>
        <div className="exam-card__meta">
          <span>📝 {exam.questionCount} câu</span>
          <span>⏱ {exam.durationMinutes} phút</span>
          <span>👥 {exam.attemptCount.toLocaleString('vi-VN')} lượt làm</span>
        </div>
        <span className="exam-card__cta">▶ Làm bài</span>
      </div>
    </Link>
  )
}
