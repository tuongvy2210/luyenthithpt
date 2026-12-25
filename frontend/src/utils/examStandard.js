// Thoi gian lam bai mac dinh theo chuan thi tot nghiep THPT tu 2025: Toan 90 phut, cac mon trac nghiem khac 50 phut.
// De DGNL/DGTD giu 90 phut. Phai khop voi backend/src/constants/exam.constants.ts.
export function defaultDurationMinutes(subjectCode, examType = 'THPT') {
  return examType !== 'THPT' || !subjectCode || subjectCode === 'TOAN' ? 90 : 50
}
