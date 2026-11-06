// Quan ly Chu de (topic/chuong kien thuc ben trong 1 mon hoc).
// BE da trien khai day du API that (xem API_CONTRACT.md phan "Quan ly chu de"), dung thang
// real, khong qua mock nua.
import client from './client'

export const topicApi = {
  list: (subjectOrParams, extraParams) => {
    const params = typeof subjectOrParams === 'object' && subjectOrParams !== null
      ? subjectOrParams
      : { subject: subjectOrParams, ...extraParams }
    return client.get('/api/topics', { params }).then((r) => r.data)
  },
  create: (data) => client.post('/api/topics', data).then((r) => r.data),
  update: (id, data) => client.put(`/api/topics/${id}`, data).then((r) => r.data),
  delete: (id) => client.delete(`/api/topics/${id}`).then((r) => r.data),
}
