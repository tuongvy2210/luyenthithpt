import { useEffect, useState } from 'react'
import { ArrowUp } from 'lucide-react'

/** Nut cuon nhanh len dau trang khi nguoi dung luot xuong duoi */
export default function ScrollToTopButton() {
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const handleScroll = () => {
      // Hien nut khi cuon xuong qua 320px
      setVisible(window.scrollY > 320)
    }
    window.addEventListener('scroll', handleScroll, { passive: true })
    handleScroll()
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  const scrollToTop = () => {
    window.scrollTo({
      top: 0,
      behavior: 'smooth',
    })
  }

  if (!visible) return null

  return (
    <button
      type="button"
      className="scroll-to-top"
      onClick={scrollToTop}
      title="Cuộn lên đầu trang"
      aria-label="Cuộn lên đầu trang"
    >
      <ArrowUp size={20} strokeWidth={2.5} />
    </button>
  )
}

