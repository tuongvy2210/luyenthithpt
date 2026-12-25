import { Link } from 'react-router-dom'
import { EXAM_TYPE_LABELS } from '../api/examApi'
import SubjectIcon from './SubjectIcon'
import { subjectGradient, subjectImage } from '../utils/subjectVisuals'
import { FileText, Clock, Users, Play } from 'lucide-react'

export default function ExamCard({ exam }) {
  // Nam cua de ghi trong ten de; ten khong co nam thi moi lay nam nhap de
  const year = exam.title?.match(/\b20\d{2}\b/)?.[0] ?? new Date(exam.createdAt).getFullYear()
  const imgSrc = subjectImage(exam.subjectCode, exam.subjectName)

  return (
    <Link to={`/exams/${exam.id}`} className="exam-card">
      <div
        className="exam-card__cover"
        style={!imgSrc ? { background: subjectGradient(exam.subjectCode) } : undefined}
      >
        {imgSrc ? (
          <img
            src={imgSrc}
            alt={exam.subjectName || exam.title}
            className="exam-card__cover-img"
            loading="lazy"
          />
        ) : (
          <SubjectIcon code={exam.subjectCode} className="subject-art--cover" />
        )}
      </div>

      <div className="exam-card__body">
        <div className="exam-card__tags">
          <span className="tag tag--primary">{exam.subjectName}</span>
          <span className="exam-card__year">{EXAM_TYPE_LABELS[exam.examType]} · {year}</span>
        </div>
        <h3 className="exam-card__title">{exam.title}</h3>
        <div className="exam-card__meta">
          <span><FileText size={13} className="ico" /> {exam.questionCount} câu</span>
          <span><Clock size={13} className="ico" /> {exam.durationMinutes} phút</span>
          <span><Users size={13} className="ico" /> {exam.attemptCount.toLocaleString('vi-VN')} lượt làm</span>
        </div>
        <span className="exam-card__cta"><Play size={13} fill="currentColor" className="ico" /> Làm bài</span>
      </div>
    </Link>
  )
}
