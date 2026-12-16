import { useAuth } from '../context/AuthContext'

/** Hien trong luc kiem tra phien dang nhap; neu dang mat ket noi thi bao cho nguoi dung biet web dang tu thu lai */
export default function SessionLoading() {
  const { reconnecting } = useAuth()
  return (
    <div className="page-loading" role="status">
      {reconnecting ? 'Chưa kết nối được máy chủ, đang tự thử lại...' : 'Đang tải...'}
    </div>
  )
}
