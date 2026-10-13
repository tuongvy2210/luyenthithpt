import Modal from './Modal'

/** Hop thoai xac nhan dung chung, thay cho window.confirm()/alert() mac dinh cua trinh duyet */
export default function ConfirmDialog({
  title = 'Xác nhận',
  message,
  confirmLabel = 'Xác nhận',
  cancelLabel = 'Hủy',
  loading = false,
  error = '',
  onConfirm,
  onCancel,
}) {
  return (
    <Modal title={title} onClose={onCancel}>
      {error && <div className="alert alert--error">{error}</div>}
      <p className="confirm-dialog__message">{message}</p>
      <div className="form-actions">
        <button type="button" className="btn btn--ghost" onClick={onCancel} disabled={loading}>
          {cancelLabel}
        </button>
        <button type="button" className="btn btn--primary" onClick={onConfirm} disabled={loading}>
          {loading ? 'Đang xử lý...' : confirmLabel}
        </button>
      </div>
    </Modal>
  )
}
