import { useState, useEffect } from 'react'

const API_URL = import.meta.env.VITE_API_URL || ''

export function avatarSrc(url) {
  if (!url) return null
  return url.startsWith('http') ? url : `${API_URL}${url}`
}

/** Hien anh dai dien, neu chua co hoac loi tai anh thi hien chu cai dau cua ten */
export default function Avatar({ user, size = 36 }) {
  const src = avatarSrc(user?.avatarUrl)
  const initial = (user?.fullName || '?').trim().split(/\s+/).pop().charAt(0).toUpperCase()
  const [hasError, setHasError] = useState(false)

  // Reset trang thai loi khi user hoac avatarUrl thay doi
  useEffect(() => {
    setHasError(false)
  }, [src])

  return (
    <span className="avatar" style={{ width: size, height: size, fontSize: size * 0.42 }}>
      {src && !hasError ? (
        <img
          src={src}
          alt={user?.fullName || ''}
          referrerPolicy="no-referrer"
          onError={() => setHasError(true)}
        />
      ) : (
        initial
      )}
    </span>
  )
}
