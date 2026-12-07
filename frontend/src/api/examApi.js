import client from './client'

export const EXAM_TYPE_LABELS = {
  THPT: 'Thi tốt nghiệp THPT',
  DGNL_HCM: 'ĐGNL ĐHQG TP.HCM',
  DGNL_HN: 'ĐGNL ĐHQG Hà Nội',
  DGTD_BK: 'ĐGTD ĐH Bách khoa Hà Nội',
}

export const OPTION_LETTERS = ['A', 'B', 'C', 'D']
export const STATEMENT_LETTERS = ['a', 'b', 'c', 'd']

// Dung cho giao dien hoc sinh (Kho de thi, Lam bai, Ket qua, Quan ly luyen tap)
export const examApi = {
  subjects: () => client.get('/api/subjects').then((r) => r.data),
  exams: (params) => client.get('/api/exams', { params }).then((r) => r.data),
  exam: (id) => client.get(`/api/exams/${id}`).then((r) => r.data),
  questions: (examId) => client.get(`/api/exams/${examId}/questions`).then((r) => r.data),
  submit: (examId, answers, durationSeconds) =>
    client.post(`/api/exams/${examId}/submit`, { answers, durationSeconds }).then((r) => r.data),
  attempt: (attemptId) => client.get(`/api/attempts/${attemptId}`).then((r) => r.data),
  myAttempts: (params) => client.get('/api/attempts/me', { params }).then((r) => r.data),
  practiceStats: () => client.get('/api/attempts/me/stats').then((r) => r.data),
}

// Dung cho khu vuc quan tri (Quan ly de thi / Quan ly mon hoc): BE da co day du API
// tao/sua/xoa mon hoc va de thi + nhap cau hoi tu Excel (nguoi dung role ADMIN).
export const examAdminApi = {
  subjects: (params) => client.get('/api/subjects', { params }).then((r) => r.data),
  /** Danh sach de cho admin: gom ca de dang an; params.status = 'published' | 'hidden' de loc */
  exams: (params) => client.get('/api/exams/admin', { params }).then((r) => r.data),
  /** Chi tiet de cho admin: lay duoc ca de dang an */
  exam: (id) => client.get(`/api/exams/${id}/admin`).then((r) => r.data),
  /** An (false) / cong khai (true) de thi */
  setExamVisibility: (id, isPublished) =>
    client.patch(`/api/exams/${id}/visibility`, { isPublished }).then((r) => r.data),
  adminStats: (params) => client.get('/api/admin/stats', { params }).then((r) => r.data),

  createSubject: (data) => client.post('/api/subjects', data).then((r) => r.data),
  updateSubject: (code, data) => client.put(`/api/subjects/${code}`, data).then((r) => r.data),
  deleteSubject: (code) => client.delete(`/api/subjects/${code}`).then((r) => r.data),

  createExam: (data) => client.post('/api/exams', data).then((r) => r.data),
  updateExam: (id, data) => client.put(`/api/exams/${id}`, data).then((r) => r.data),
  deleteExam: (id) => client.delete(`/api/exams/${id}`).then((r) => r.data),

  /** source: { I, II, III } da duoc parse san tu file Excel o phia FE (xem utils/examExcel.js) */
  importQuestions: (examId, source) =>
    client.post(`/api/exams/${examId}/questions/import`, source).then((r) => r.data),

  /** Lay danh sach cau hoi kem hinh anh de quan ly (admin) */
  examQuestions: (examId) => client.get(`/api/exams/${examId}/questions`).then((r) => r.data),

  /** Upload anh truc tiep cho mot cau hoi cu the */
  setQuestionImage: (questionId, fileOrUrl) => {
    if (fileOrUrl instanceof File) {
      const formData = new FormData()
      formData.append('file', fileOrUrl)
      return client.post(`/api/exams/questions/${questionId}/image`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      }).then((r) => r.data)
    }
    return client.put(`/api/exams/questions/${questionId}/image`, { imageUrl: fileOrUrl }).then((r) => r.data)
  },

  /** Xoa anh cua mot cau hoi */
  removeQuestionImage: (questionId) =>
    client.delete(`/api/exams/questions/${questionId}/image`).then((r) => r.data),

  /** Lay day du danh sach cau hoi kem dap an & loi giai de quan ly (admin) */
  adminQuestions: (examId) => client.get(`/api/exams/${examId}/admin-questions`).then((r) => r.data),

  /** Cap nhat noi dung, phuong an, loi giai cau hoi thu cong (admin) */
  updateQuestion: (questionId, data) =>
    client.put(`/api/exams/questions/${questionId}`, data).then((r) => r.data),
}

