import { useState } from 'react'
import { authApi } from '../api/authApi'
import { getErrorMessage } from '../api/client'

export default function GoogleButton({ label = 'Tiếp tục với Google', onError }) {
  const [loading, setLoading] = useState(false)

  const onClick = async () => {
    setLoading(true)
    onError?.('')
    try {
      const url = await authApi.googleAuthUrl()
      window.location.href = url
    } catch (err) {
      setLoading(false)
      onError?.(getErrorMessage(err))
    }
  }

  return (
    <button type="button" className="btn btn--google btn--block btn--lg" onClick={onClick} disabled={loading}>
      <GoogleIcon />
      <span>{loading ? 'Đang chuyển hướng...' : label}</span>
    </button>
  )
}

function GoogleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3c-1.6 4.6-6 8-11.3 8-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.1 8 3l5.7-5.7C34.5 6 29.5 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.7-.4-3.5z" />
      <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.6 16 19 13 24 13c3.1 0 5.8 1.1 8 3l5.7-5.7C34.5 6 29.5 4 24 4 16.3 4 9.6 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.4 0 10.3-2.1 14-5.5l-6.5-5.5c-2.2 1.6-5 2.6-7.5 2.6-5.3 0-9.7-3.4-11.3-8.1l-6.6 5.1C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.3-2.2 4.2-4 5.6l6.5 5.5C41 35.8 44 30.4 44 24c0-1.3-.1-2.7-.4-3.5z" />
    </svg>
  )
}
