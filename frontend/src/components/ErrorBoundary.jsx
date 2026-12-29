import { Component } from 'react'
import { TriangleAlert } from 'lucide-react'

/**
 * Man hinh bao loi chung: trang nao gap loi khi hien thi thi hien thong bao thay vi trang trang.
 * resetKey doi (nguoi dung sang trang khac) thi tu xoa loi de trang moi hien binh thuong.
 */
export default class ErrorBoundary extends Component {
  state = { hasError: false }

  static getDerivedStateFromError() {
    return { hasError: true }
  }

  componentDidCatch(error, info) {
    console.error('Loi hien thi trang:', error, info?.componentStack)
  }

  componentDidUpdate(prevProps, prevState) {
    if (this.state.hasError && prevState.hasError && prevProps.resetKey !== this.props.resetKey) {
      this.setState({ hasError: false })
    }
  }

  render() {
    if (!this.state.hasError) return this.props.children
    const homePath = window.location.pathname.startsWith('/admin') ? '/admin' : '/'
    return (
      <div className="container error-screen" role="alert">
        <div className="empty-state">
          <span className="empty-state__icon"><TriangleAlert size={40} /></span>
          <h1 className="error-screen__title">Trang gặp sự cố</h1>
          <p>Đã có lỗi khi hiển thị trang này. Bạn thử tải lại trang, nếu vẫn lỗi hãy quay về trang chủ.</p>
          <div className="error-screen__actions">
            <button type="button" className="btn btn--primary" onClick={() => window.location.reload()}>Tải lại trang</button>
            <a href={homePath} className="btn btn--ghost">Về trang chủ</a>
          </div>
        </div>
      </div>
    )
  }
}
