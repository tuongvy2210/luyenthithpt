import { useEffect, useMemo, useRef, useState } from 'react'
import { Check, ChevronDown, Search, X } from 'lucide-react'

/**
 * CustomSelect - Component dropdown tuỳ biến hoàn toàn, chuẩn giao diện Admin.
 * Không dùng select mặc định của trình duyệt.
 *
 * Props:
 * - id, name: dinh danh input
 * - value: gia tri hien tai (controlled)
 * - options: [{ value, label }] hoac ['option1', 'option2']
 * - onChange: callback({ target: { name, value } })
 * - placeholder: nhan mac dinh khi chua chon
 * - disabled: vo hieu hoa
 * - error: bao loi (boolean hoac string loi)
 * - searchable: ho tro tim kiem nhanh
 * - clearable: cho phep nut xoa chon (default: true neu da chon)
 * - className: custom class
 */
export default function CustomSelect({
  id,
  name,
  value,
  options = [],
  onChange,
  placeholder = '-- Chọn --',
  disabled = false,
  error = false,
  searchable = false,
  clearable = false,
  className = '',
}) {
  const [isOpen, setIsOpen] = useState(false)
  const [query, setQuery] = useState('')
  const containerRef = useRef(null)
  const searchInputRef = useRef(null)

  // Chuan hoa options thanh [{ value: string, label: string }]
  const normalizedOptions = useMemo(() => {
    return options.map((opt) => {
      if (typeof opt === 'object' && opt !== null) {
        return { value: String(opt.value), label: String(opt.label ?? opt.value) }
      }
      return { value: String(opt), label: String(opt) }
    })
  }, [options])

  // Tim option dang duoc chon
  const selectedOption = useMemo(() => {
    if (value === '' || value == null) return null
    return normalizedOptions.find((o) => o.value === String(value)) || null
  }, [normalizedOptions, value])

  // Loc options khi co tim kiem
  const filteredOptions = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return normalizedOptions
    return normalizedOptions.filter((o) => o.label.toLowerCase().includes(q))
  }, [normalizedOptions, query])

  // Dong khi click ra ngoai hoac nhan Escape
  useEffect(() => {
    const onClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setIsOpen(false)
      }
    }
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setIsOpen(false)
    }
    if (isOpen) {
      document.addEventListener('mousedown', onClickOutside)
      document.addEventListener('keydown', onKeyDown)
    }
    return () => {
      document.removeEventListener('mousedown', onClickOutside)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [isOpen])

  // Tu dong focus vao o tim kiem khi dropdown mo ra
  useEffect(() => {
    if (isOpen && (searchable || normalizedOptions.length > 10) && searchInputRef.current) {
      const timer = setTimeout(() => searchInputRef.current?.focus(), 60)
      return () => clearTimeout(timer)
    }
    if (!isOpen) {
      setQuery('')
    }
  }, [isOpen, searchable, normalizedOptions.length])

  const handleSelect = (val) => {
    if (disabled) return
    if (onChange) {
      onChange({
        target: {
          name: name || id,
          value: val,
        },
      })
    }
    setIsOpen(false)
  }

  const handleClear = (e) => {
    e.stopPropagation()
    handleSelect('')
  }

  const isSearchEnabled = searchable || normalizedOptions.length > 10

  return (
    <div
      ref={containerRef}
      className={`custom-select ${isOpen ? 'is-open' : ''} ${disabled ? 'is-disabled' : ''} ${error ? 'is-error' : ''} ${className}`}
    >
      <button
        id={id}
        name={name}
        type="button"
        disabled={disabled}
        className="custom-select__trigger"
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        onClick={() => !disabled && setIsOpen((prev) => !prev)}
      >
        <span className={`custom-select__label ${!selectedOption ? 'is-placeholder' : ''}`}>
          {selectedOption ? selectedOption.label : placeholder}
        </span>
        <div className="custom-select__icons">
          {clearable && selectedOption && !disabled && (
            <span
              role="button"
              tabIndex={-1}
              className="custom-select__clear"
              onClick={handleClear}
              title="Xoá lựa chọn"
              aria-label="Xoá lựa chọn"
            >
              <X size={14} />
            </span>
          )}
          <ChevronDown size={16} className={`custom-select__caret ${isOpen ? 'is-open' : ''}`} />
        </div>
      </button>

      {isOpen && (
        <div className="custom-select__menu" role="listbox" aria-label={placeholder}>
          {isSearchEnabled && (
            <div className="custom-select__search">
              <Search size={14} className="custom-select__search-icon" />
              <input
                ref={searchInputRef}
                type="text"
                className="custom-select__search-input"
                placeholder="Tìm kiếm..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onClick={(e) => e.stopPropagation()}
              />
              {query && (
                <button
                  type="button"
                  className="custom-select__search-clear"
                  onClick={() => setQuery('')}
                  aria-label="Xoá từ khoá"
                >
                  <X size={12} />
                </button>
              )}
            </div>
          )}

          <div className="custom-select__list">
            {filteredOptions.length === 0 ? (
              <div className="custom-select__empty">Không tìm thấy lựa chọn phù hợp</div>
            ) : (
              filteredOptions.map((opt) => {
                const isSelected = selectedOption?.value === opt.value
                return (
                  <button
                    key={opt.value}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    className={`custom-select__option ${isSelected ? 'is-selected' : ''}`}
                    onClick={() => handleSelect(opt.value)}
                  >
                    <span className="custom-select__option-text">{opt.label}</span>
                    {isSelected && <Check size={15} className="custom-select__check" />}
                  </button>
                )
              })
            )}
          </div>
        </div>
      )}
    </div>
  )
}

