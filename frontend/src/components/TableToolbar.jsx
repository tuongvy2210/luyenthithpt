import { useEffect, useRef, useState } from 'react'
import { Check, ChevronDown, Search, X } from 'lucide-react'

/**
 * Thanh cong cu dung chung dat tren dau moi bang quan tri: o tim kiem + cac bo loc custom dropdown.
 * - searchValue / onSearchChange: o tim kiem (controlled). Bo trong onSearchChange thi an o tim kiem.
 * - filters: [{ key, label, value, options: [{ value, label }], onChange }]
 * - onReset: hien nut "Xoá bộ lọc" khi dang co tim kiem / loc
 * - meta: noi dung phu ben phai (vd "12 kết quả")
 */
export default function TableToolbar({
  searchValue = '',
  onSearchChange,
  searchPlaceholder = 'Tìm kiếm...',
  filters = [],
  onReset,
  meta,
}) {
  const [openKey, setOpenKey] = useState(null)
  const toolbarRef = useRef(null)

  useEffect(() => {
    const onClickOutside = (e) => {
      if (toolbarRef.current && !toolbarRef.current.contains(e.target)) {
        setOpenKey(null)
      }
    }
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setOpenKey(null)
    }
    document.addEventListener('mousedown', onClickOutside)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('mousedown', onClickOutside)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [])

  const hasActive = Boolean(searchValue) || filters.some((f) => f.value !== '' && f.value != null)

  return (
    <div className="table-toolbar" ref={toolbarRef}>
      {onSearchChange && (
        <div className="table-toolbar__search">
          <Search size={16} aria-hidden="true" />
          <input
            type="search"
            className="input"
            placeholder={searchPlaceholder}
            value={searchValue}
            onChange={(e) => onSearchChange(e.target.value)}
            aria-label={searchPlaceholder}
          />
          {searchValue && (
            <button
              type="button"
              className="table-toolbar__clear"
              onClick={() => onSearchChange('')}
              aria-label="Xoá từ khoá"
              title="Xoá từ khoá"
            >
              <X size={14} />
            </button>
          )}
        </div>
      )}

      {filters.map((f) => {
        const isOpen = openKey === f.key
        const isFiltered = f.value !== '' && f.value != null
        const activeOption = f.options.find((o) => String(o.value) === String(f.value)) || f.options[0]

        return (
          <div key={f.key} className="table-toolbar__dropdown">
            <button
              type="button"
              className={`table-toolbar__dropdown-btn ${isOpen ? 'is-open' : ''} ${isFiltered ? 'is-filtered' : ''}`}
              aria-haspopup="listbox"
              aria-expanded={isOpen}
              aria-label={f.label}
              onClick={() => setOpenKey(isOpen ? null : f.key)}
            >
              <span className="table-toolbar__dropdown-label">{activeOption?.label ?? f.label}</span>
              <ChevronDown size={15} className={`table-toolbar__caret ${isOpen ? 'is-open' : ''}`} />
            </button>

            {isOpen && (
              <div className="table-toolbar__menu" role="listbox" aria-label={f.label}>
                {f.options.map((o) => {
                  const selected = String(o.value) === String(f.value)
                  return (
                    <button
                      key={String(o.value)}
                      type="button"
                      role="option"
                      aria-selected={selected}
                      className={`table-toolbar__option ${selected ? 'is-selected' : ''}`}
                      onClick={() => {
                        f.onChange(o.value)
                        setOpenKey(null)
                      }}
                    >
                      <span>{o.label}</span>
                      {selected && <Check size={14} className="table-toolbar__check" />}
                    </button>
                  )
                })}
              </div>
            )}
          </div>
        )
      })}

      {onReset && hasActive && (
        <button
          type="button"
          className="table-toolbar__reset"
          onClick={() => {
            setOpenKey(null)
            onReset()
          }}
        >
          Xoá bộ lọc
        </button>
      )}

      {meta != null && <span className="table-toolbar__meta">{meta}</span>}
    </div>
  )
}
