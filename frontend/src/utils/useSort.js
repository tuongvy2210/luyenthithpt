import { useMemo, useState } from 'react'

/** Sap xep bang phia client: bam tieu de cot de doi vong khong sap -> tang -> giam. accessors: { key: (row) => gia tri } */
export function useSort(items, accessors) {
  const [sort, setSort] = useState({ key: null, dir: 'asc' })

  const toggle = (key) => setSort((s) => {
    if (s.key !== key) return { key, dir: 'asc' }
    if (s.dir === 'asc') return { key, dir: 'desc' }
    return { key: null, dir: 'asc' }
  })

  const sorted = useMemo(() => {
    const get = sort.key && accessors[sort.key]
    if (!get || !items) return items
    const sign = sort.dir === 'asc' ? 1 : -1
    return [...items].sort((a, b) => {
      const x = get(a)
      const y = get(b)
      if (x == null && y == null) return 0
      if (x == null) return 1
      if (y == null) return -1
      if (typeof x === 'string' || typeof y === 'string') return sign * String(x).localeCompare(String(y), 'vi', { numeric: true })
      return sign * (x - y)
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items, sort])

  return { sorted, sort, toggle }
}
