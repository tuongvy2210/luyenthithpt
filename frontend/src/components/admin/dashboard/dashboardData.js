import { EXAM_TYPE_LABELS } from '../../../api/examApi'

// Bảng màu đồng nhất 1 tông xanh dương (từ đậm đến nhạt dần)
export const BLUE_SHADES = [
  '#1e3a8a', // blue-900
  '#1e40af', // blue-800
  '#1d4ed8', // blue-700
  '#2563eb', // blue-600
  '#3b82f6', // blue-500
  '#60a5fa', // blue-400
  '#93c5fd', // blue-300
  '#bfdbfe', // blue-200
]

export const ROLE_LABELS = { STUDENT: 'Học sinh', ADMIN: 'Quản trị' }

export const MOCK_TREND_30_DAYS = [
  { iso: '2026-10-12', date: '12/10', attempts: 112, practice: 68, newUsers: 7 },
  { iso: '2026-10-13', date: '13/10', attempts: 128, practice: 74, newUsers: 9 },
  { iso: '2026-10-14', date: '14/10', attempts: 119, practice: 70, newUsers: 6 },
  { iso: '2026-10-15', date: '15/10', attempts: 135, practice: 82, newUsers: 11 },
  { iso: '2026-10-16', date: '16/10', attempts: 148, practice: 89, newUsers: 10 },
  { iso: '2026-10-17', date: '17/10', attempts: 162, practice: 96, newUsers: 13 },
  { iso: '2026-10-18', date: '18/10', attempts: 190, practice: 115, newUsers: 16 },
  { iso: '2026-10-19', date: '19/10', attempts: 175, practice: 108, newUsers: 14 },
  { iso: '2026-10-20', date: '20/10', attempts: 140, practice: 84, newUsers: 8 },
  { iso: '2026-10-21', date: '21/10', attempts: 152, practice: 91, newUsers: 10 },
  { iso: '2026-10-22', date: '22/10', attempts: 160, practice: 95, newUsers: 12 },
  { iso: '2026-10-23', date: '23/10', attempts: 149, practice: 88, newUsers: 9 },
  { iso: '2026-10-24', date: '24/10', attempts: 178, practice: 104, newUsers: 14 },
  { iso: '2026-10-25', date: '25/10', attempts: 205, practice: 126, newUsers: 18 },
  { iso: '2026-10-26', date: '26/10', attempts: 198, practice: 120, newUsers: 15 },
  { iso: '2026-10-27', date: '27/10', attempts: 156, practice: 92, newUsers: 10 },
  { iso: '2026-10-28', date: '28/10', attempts: 142, practice: 85, newUsers: 9 },
  { iso: '2026-10-29', date: '29/10', attempts: 168, practice: 94, newUsers: 12 },
  { iso: '2026-10-30', date: '30/10', attempts: 155, practice: 102, newUsers: 8 },
  { iso: '2026-10-31', date: '31/10', attempts: 189, practice: 118, newUsers: 15 },
  { iso: '2026-11-01', date: '01/11', attempts: 214, practice: 136, newUsers: 19 },
  { iso: '2026-11-02', date: '02/11', attempts: 265, practice: 174, newUsers: 24 },
  { iso: '2026-11-03', date: '03/11', attempts: 248, practice: 160, newUsers: 21 },
  { iso: '2026-11-04', date: '04/11', attempts: 192, practice: 122, newUsers: 11 },
  { iso: '2026-11-05', date: '05/11', attempts: 210, practice: 131, newUsers: 14 },
  { iso: '2026-11-06', date: '06/11', attempts: 228, practice: 149, newUsers: 16 },
  { iso: '2026-11-07', date: '07/11', attempts: 245, practice: 158, newUsers: 18 },
  { iso: '2026-11-08', date: '08/11', attempts: 296, practice: 192, newUsers: 27 },
  { iso: '2026-11-09', date: '09/11', attempts: 318, practice: 215, newUsers: 31 },
  { iso: '2026-11-10', date: '10/11', attempts: 284, practice: 188, newUsers: 22 },
]

export const MOCK_SCORE_DISTRIBUTION = [
  { range: '< 4.0', label: 'Yếu (< 4đ)', count: 68, pct: 5.4, color: '#bfdbfe' },
  { range: '4.0 - 5.0', label: 'TB yếu (4 - 5đ)', count: 114, pct: 9.1, color: '#93c5fd' },
  { range: '5.0 - 6.5', label: 'Trung bình (5 - 6.5đ)', count: 312, pct: 24.8, color: '#60a5fa' },
  { range: '6.5 - 8.0', label: 'Khá (6.5 - 8đ)', count: 486, pct: 38.6, color: '#2563eb' },
  { range: '8.0 - 10', label: 'Giỏi (8 - 10đ)', count: 278, pct: 22.1, color: '#1e3a8a' },
]

export const MOCK_SUBJECT_PERFORMANCE = [
  { code: 'TOAN', name: 'Toán', exams: 6, attempts: 4280, avgScore: 7.45 },
  { code: 'ANH', name: 'Anh văn', exams: 4, attempts: 3510, avgScore: 7.82 },
  { code: 'LY', name: 'Vật lý', exams: 3, attempts: 2190, avgScore: 7.12 },
  { code: 'HOA', name: 'Hoá học', exams: 2, attempts: 1840, avgScore: 6.95 },
  { code: 'SINH', name: 'Sinh học', exams: 1, attempts: 1120, avgScore: 7.34 },
  { code: 'VAN', name: 'Ngữ văn', exams: 1, attempts: 980, avgScore: 7.08 },
  { code: 'SU', name: 'Lịch sử', exams: 1, attempts: 760, avgScore: 7.64 },
  { code: 'DIA', name: 'Địa lý', exams: 1, attempts: 690, avgScore: 7.91 },
]

export const MOCK_TARGET_EXAM_BREAKDOWN = [
  { code: 'THPT', shortLabel: 'THPT QG', label: EXAM_TYPE_LABELS.THPT, students: 684, pct: 64, color: '#1e3a8a' },
  { code: 'DGNL_HCM', shortLabel: 'ĐGNL HCM', label: EXAM_TYPE_LABELS.DGNL_HCM, students: 214, pct: 20, color: '#1d4ed8' },
  { code: 'DGNL_HN', shortLabel: 'ĐGNL HN', label: EXAM_TYPE_LABELS.DGNL_HN, students: 107, pct: 10, color: '#3b82f6' },
  { code: 'DGTD_BK', shortLabel: 'ĐGTD BK', label: EXAM_TYPE_LABELS.DGTD_BK, students: 64, pct: 6, color: '#93c5fd' },
]

export const MOCK_RECENT_ATTEMPTS = [
  {
    id: 501,
    examId: 1,
    studentName: 'Nguyễn Minh Khôi',
    examTitle: 'Đề thi thử tốt nghiệp THPT 2026 môn Toán - Đề số 01',
    subjectName: 'Toán',
    score: 8.75,
    totalScore: 10,
    durationSeconds: 4120,
    submittedAt: '4 phút trước',
  },
  {
    id: 502,
    examId: 2,
    studentName: 'Trần Ngọc Bảo Trâm',
    examTitle: 'Đề ĐGNL ĐHQG TP.HCM - Môn Anh văn - Đề số 02',
    subjectName: 'Anh văn',
    score: 9.25,
    totalScore: 10,
    durationSeconds: 3240,
    submittedAt: '12 phút trước',
  },
  {
    id: 503,
    examId: 3,
    studentName: 'Lê Hoàng Nam',
    examTitle: 'Đề thi thử tốt nghiệp THPT 2026 môn Vật lý - Đề số 01',
    subjectName: 'Vật lý',
    score: 6.5,
    totalScore: 10,
    durationSeconds: 2890,
    submittedAt: '27 phút trước',
  },
  {
    id: 504,
    examId: 4,
    studentName: 'Phạm Thuỳ Dương',
    examTitle: 'Đề thi thử tốt nghiệp THPT 2026 môn Hoá học - Đề số 01',
    subjectName: 'Hoá học',
    score: 7.75,
    totalScore: 10,
    durationSeconds: 2650,
    submittedAt: '43 phút trước',
  },
  {
    id: 505,
    examId: 5,
    studentName: 'Võ Quốc Huy',
    examTitle: 'Đề thi thử tốt nghiệp THPT 2026 môn Toán - Đề số 03',
    subjectName: 'Toán',
    score: 4.5,
    totalScore: 10,
    durationSeconds: 4980,
    submittedAt: '1 giờ trước',
  },
]

export const MOCK_HOT_EXAMS = [
  { id: 1, title: 'Đề thi thử tốt nghiệp THPT 2026 môn Toán - Đề số 01', subject: 'Toán', examType: 'THPT', attempts: 1842, avgScore: 7.6 },
  { id: 2, title: 'Đề ĐGNL ĐHQG TP.HCM - Môn Anh văn - Đề số 01', subject: 'Anh văn', examType: 'DGNL_HCM', attempts: 1520, avgScore: 8.1 },
  { id: 3, title: 'Đề thi thử tốt nghiệp THPT 2026 môn Vật lý - Đề số 02', subject: 'Vật lý', examType: 'THPT', attempts: 1295, avgScore: 7.2 },
  { id: 4, title: 'Đề thi thử tốt nghiệp THPT 2026 môn Toán - Đề số 02', subject: 'Toán', examType: 'THPT', attempts: 1140, avgScore: 7.0 },
  { id: 5, title: 'Đề thi thử tốt nghiệp THPT 2026 môn Hoá học - Đề số 01', subject: 'Hoá học', examType: 'THPT', attempts: 985, avgScore: 6.9 },
]

export const SUBJECT_TABS = [
  { key: 'attempts', label: 'Lượt làm' },
  { key: 'score', label: 'Điểm TB' },
  { key: 'pie', label: 'Tỷ trọng' },
]

export function formatDuration(seconds) {
  const mins = Math.floor(seconds / 60)
  const secs = seconds % 60
  return `${mins}p ${String(secs).padStart(2, '0')}s`
}

// ISO string -> "x phút trước" (giữ nguyên nếu không phải ngày hợp lệ, vd. mock data)
export function formatRelativeTime(value) {
  if (!value) return ''
  const t = new Date(value).getTime()
  if (Number.isNaN(t)) return value
  const diff = Math.max(0, Math.floor((Date.now() - t) / 1000))
  if (diff < 60) return 'Vừa xong'
  if (diff < 3600) return `${Math.floor(diff / 60)} phút trước`
  if (diff < 86400) return `${Math.floor(diff / 3600)} giờ trước`
  if (diff < 7 * 86400) return `${Math.floor(diff / 86400)} ngày trước`
  return new Date(t).toLocaleDateString('vi-VN')
}

export function scoreBlueBadgeClass(score) {
  if (score >= 8) return 'dash-blue-tag dash-blue-tag--dark'
  if (score >= 6.5) return 'dash-blue-tag dash-blue-tag--mid'
  return 'dash-blue-tag dash-blue-tag--soft'
}

