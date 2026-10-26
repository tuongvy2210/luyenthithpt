// Learning Analytics (FR-06/07/08 trong Dac_ta_yeu_cau_AI...): accuracy, topic mastery, hieu qua
// theo do kho, phat hien chu de yeu. BE da trien khai day du (xem API_CONTRACT.md phan
// "Learning Analytics"), dung thang real, khong qua mock nua.
import client from './client'

export const analyticsApi = {
  overview: (subjectCode) => client.get('/api/learning/analytics', { params: { subject: subjectCode } }).then((r) => r.data),
  weakTopics: (subjectCode) => client.get('/api/learning/weak-topics', { params: { subject: subjectCode } }).then((r) => r.data),
  recommendations: (subjectCode) => client.get('/api/learning/recommendations', { params: { subject: subjectCode } }).then((r) => r.data),
  startPractice: (params) => client.get('/api/learning/practice', { params }).then((r) => r.data),
  checkPractice: (body) => client.post('/api/learning/practice/check', body).then((r) => r.data),
  progress: (subjectCode) => client.get('/api/learning/progress', { params: { subject: subjectCode } }).then((r) => r.data),
  generatePlan: (subjectCode) => client.post('/api/learning/generate-plan', { subject: subjectCode }).then((r) => r.data),
}
