import { useCallback, useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'

/**
 * Dong bo trang thai sap xep (sortBy, sortOrder) len URL va sap xep danh sach (neu truyen accessors).
 * Bam tieu de cot de doi vong: khong sap -> tang (asc) -> giam (desc) -> khong sap.
 */
export function useSort(items, accessors = {}, options = {}) {
  const { serverSide = false } = options
  const [params, setParams] = useSearchParams()

  const sortKey = params.get('sortBy') || null
  const rawOrder = (params.get('sortOrder') || 'asc').toLowerCase()
  const sortDir = rawOrder === 'desc' ? 'desc' : 'asc'

  const sort = useMemo(() => ({ key: sortKey, dir: sortDir }), [sortKey, sortDir])

  const toggle = useCallback((key) => {
    setParams((prev) => {
      const next = new URLSearchParams(prev)
      const curKey = next.get('sortBy') || null
      const curDir = (next.get('sortOrder') || 'asc').toLowerCase() === 'desc' ? 'desc' : 'asc'

      if (curKey !== key) {
        next.set('sortBy', key)
        next.set('sortOrder', 'asc')
      } else if (curDir === 'asc') {
        next.set('sortBy', key)
        next.set('sortOrder', 'desc')
      } else {
        next.delete('sortBy')
        next.delete('sortOrder')
      }
      next.delete('page')
      return next
    }, { replace: true })
  }, [setParams])

  const sorted = useMemo(() => {
    if (serverSide) return items
    const get = sort.key && accessors?.[sort.key]
    if (!get || !items) return items
    const sign = sort.dir === 'asc' ? 1 : -1
    return [...items].sort((a, b) => {
      const x = get(a)
      const y = get(b)
      if (x == null && y == null) return 0
      if (x == null) return 1
      if (y == null) return -1
      if (typeof x === 'string' || typeof y === 'string') {
        return sign * String(x).localeCompare(String(y), 'vi', { numeric: true })
      }
      return sign * (x - y)
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items, sort, serverSide])

  return { sorted, sort, toggle }
}
