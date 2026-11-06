import { useEffect, useState } from 'react'

/** Tra ve gia tri sau khi ngung thay doi `delay` ms (dung cho o tim kiem goi API). */
export function useDebounce(value, delay = 400) {
  const [debounced, setDebounced] = useState(value)
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay)
    return () => clearTimeout(t)
  }, [value, delay])
  return debounced
}

