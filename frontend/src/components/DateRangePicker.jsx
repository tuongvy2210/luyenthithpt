import { useEffect, useMemo, useRef, useState } from 'react'
import { Calendar, ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react'

/* ------------------------------ Helpers ------------------------------ */
const WEEKDAYS = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN']
const pad = (n) => String(n).padStart(2, '0')

export const toISO = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
export const fromISO = (s) => {
    if (!s) return null
    const [y, m, d] = s.split('-').map(Number)
    return new Date(y, m - 1, d)
}
const fmt = (iso) => (iso ? iso.split('-').reverse().join('/') : '')
const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n)
const addMonths = (d, n) => new Date(d.getFullYear(), d.getMonth() + n, 1)
const startOfMonth = (d) => new Date(d.getFullYear(), d.getMonth(), 1)
const daysInclusive = (a, b) => Math.round((fromISO(b) - fromISO(a)) / 86400000) + 1

// "dd/mm/yyyy" -> "yyyy-mm-dd" (null nếu sai định dạng hoặc ngày không tồn tại)
function parseVN(text) {
    const m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(text.trim())
    if (!m) return null
    const [, dd, mm, yyyy] = m.map(Number)
    const d = new Date(yyyy, mm - 1, dd)
    if (d.getFullYear() !== yyyy || d.getMonth() !== mm - 1 || d.getDate() !== dd) return null
    return toISO(d)
}

function buildPresets(max, min) {
    const end = fromISO(max)
    const clamp = (iso) => (min && iso < min ? min : iso)
    const make = (key, label, from, to) => ({ key, label, from: clamp(toISO(from)), to: toISO(to) })
    return [
        make('today', 'Hôm nay', end, end),
        make('7d', '7 ngày qua', addDays(end, -6), end),
        make('14d', '14 ngày qua', addDays(end, -13), end),
        make('30d', '30 ngày qua', addDays(end, -29), end),
        make('thisMonth', 'Tháng này', startOfMonth(end), end),
        make(
            'lastMonth',
            'Tháng trước',
            addMonths(end, -1),
            new Date(end.getFullYear(), end.getMonth(), 0)
        ),
    ]
}

const QUICK_KEYS = ['7d', '14d', '30d']
const QUICK_LABELS = { '7d': '7 ngày', '14d': '14 ngày', '30d': '30 ngày' }

/* ------------------------------ Component ------------------------------ */
/**
 * value:    { from: 'YYYY-MM-DD', to: 'YYYY-MM-DD' }
 * onChange: ({ from, to }) => void
 * minDate / maxDate: 'YYYY-MM-DD' (maxDate mặc định là hôm nay)
 */
export default function DateRangePicker({ value, onChange, minDate, maxDate }) {
    const max = maxDate || toISO(new Date())
    const min = minDate || null
    const presets = useMemo(() => buildPresets(max, min), [max, min])
    const activePreset = presets.find((p) => p.from === value.from && p.to === value.to)?.key || null

    const [open, setOpen] = useState(false)
    const [draft, setDraft] = useState({ from: value.from, to: value.to })
    const [picking, setPicking] = useState(false) // đã chọn ngày bắt đầu, chờ ngày kết thúc
    const [hover, setHover] = useState(null)
    const [view, setView] = useState(() => startOfMonth(fromISO(value.from)))
    const [texts, setTexts] = useState({ from: '', to: '' })
    const [textErr, setTextErr] = useState({ from: false, to: false })
    const wrapRef = useRef(null)

    const computeView = (from, to) => {
        const f = startOfMonth(fromISO(from))
        const t = startOfMonth(fromISO(to || from))
        // Hiển thị 2 tháng; nếu khoảng dài hơn thì ưu tiên thấy ngày kết thúc
        return t > addMonths(f, 1) ? addMonths(t, -1) : f
    }

    const syncTexts = (from, to) => {
        setTexts({ from: fmt(from), to: fmt(to) })
        setTextErr({ from: false, to: false })
    }

    const openPopover = () => {
        setDraft({ from: value.from, to: value.to })
        setPicking(false)
        setHover(null)
        setView(computeView(value.from, value.to))
        syncTexts(value.from, value.to)
        setOpen(true)
    }
    const closePopover = () => {
        setOpen(false)
        setPicking(false)
        setHover(null)
    }

    // Đóng khi click ra ngoài hoặc nhấn Esc
    useEffect(() => {
        if (!open) return undefined
        const onDown = (e) => {
            if (wrapRef.current && !wrapRef.current.contains(e.target)) closePopover()
        }
        const onKey = (e) => {
            if (e.key === 'Escape') closePopover()
        }
        document.addEventListener('mousedown', onDown)
        document.addEventListener('keydown', onKey)
        return () => {
            document.removeEventListener('mousedown', onDown)
            document.removeEventListener('keydown', onKey)
        }
    }, [open])

    const isDisabled = (iso) => iso > max || (min && iso < min)

    const applyRange = (from, to) => {
        onChange({ from, to })
        closePopover()
    }

    const pickDay = (iso) => {
        if (isDisabled(iso)) return
        if (!picking) {
            setDraft({ from: iso, to: null })
            setPicking(true)
            setTexts({ from: fmt(iso), to: '' })
            setTextErr({ from: false, to: false })
        } else {
            const [from, to] = iso < draft.from ? [iso, draft.from] : [draft.from, iso]
            setDraft({ from, to })
            setPicking(false)
            setHover(null)
            syncTexts(from, to)
        }
    }

    const onTextChange = (field, text) => {
        setTexts((t) => ({ ...t, [field]: text }))
        const iso = parseVN(text)
        const ok = iso && !isDisabled(iso)
        setTextErr((e) => ({ ...e, [field]: text !== '' && !ok }))
        if (!ok) return
        setPicking(false)
        setDraft((d) => {
            let from = field === 'from' ? iso : d.from
            let to = field === 'to' ? iso : d.to
            if (from && to && from > to) [from, to] = [to, from]
            if (from && to) setView(computeView(from, to))
            return { from, to }
        })
    }

    const canApply = !!(draft.from && draft.to) && !picking

    // Khoảng hiển thị (có xem trước khi đang chọn ngày kết thúc)
    const rangeA = draft.from
    const rangeB = picking ? (hover && hover !== draft.from ? hover : null) : draft.to
    let lo = rangeA
    let hi = rangeB
    if (lo && hi && lo > hi) [lo, hi] = [hi, lo]

    const months = [view, addMonths(view, 1)]
    const prevDisabled = !!min && toISO(view) <= toISO(startOfMonth(fromISO(min)))
    const nextDisabled = toISO(addMonths(view, 2)) > max

    const renderMonth = (first) => {
        const y = first.getFullYear()
        const m = first.getMonth()
        const lead = (first.getDay() + 6) % 7
        const count = new Date(y, m + 1, 0).getDate()
        const cells = []
        for (let i = 0; i < lead; i += 1) cells.push(<span key={`b${i}`} className="drp-cell drp-cell--blank" />)
        for (let d = 1; d <= count; d += 1) {
            const iso = toISO(new Date(y, m, d))
            const disabled = isDisabled(iso)
            const isEdge = iso === draft.from || iso === draft.to
            const inRange = lo && hi && iso > lo && iso < hi
            const isStart = lo && hi && lo !== hi && iso === lo
            const isEnd = lo && hi && lo !== hi && iso === hi
            const cls = [
                'drp-cell',
                inRange && 'is-in-range',
                isStart && 'is-band-start',
                isEnd && 'is-band-end',
                picking && 'is-preview',
            ].filter(Boolean).join(' ')
            const dayCls = [
                'drp-day',
                isEdge && 'is-edge',
                iso === max && 'is-today',
                disabled && 'is-disabled',
            ].filter(Boolean).join(' ')
            cells.push(
                <div key={iso} className={cls}>
                    <button
                        type="button"
                        className={dayCls}
                        disabled={disabled}
                        aria-pressed={isEdge}
                        aria-label={fmt(iso)}
                        onClick={() => pickDay(iso)}
                        onMouseEnter={() => picking && setHover(iso)}
                        onFocus={() => picking && setHover(iso)}
                    >
                        {d}
                    </button>
                </div>
            )
        }
        return (
            <div className="drp-month" key={toISO(first)}>
                <div className="drp-month__title">Tháng {m + 1}, {y}</div>
                <div className="drp-grid drp-grid--weekdays">
                    {WEEKDAYS.map((w) => <span key={w}>{w}</span>)}
                </div>
                <div className="drp-grid" onMouseLeave={() => setHover(null)}>{cells}</div>
            </div>
        )
    }

    const total = draft.from && draft.to ? daysInclusive(draft.from, draft.to) : 0
    const triggerText =
        value.from === value.to ? fmt(value.from) : `${fmt(value.from)} – ${fmt(value.to)}`

    return (
        <div className="drp" ref={wrapRef}>
            <div className="drp-seg" role="group" aria-label="Khoảng thời gian nhanh">
                {QUICK_KEYS.map((k) => {
                    const p = presets.find((x) => x.key === k)
                    return (
                        <button
                            key={k}
                            type="button"
                            className={`drp-seg__btn ${activePreset === k ? 'is-active' : ''}`}
                            onClick={() => applyRange(p.from, p.to)}
                        >
                            {QUICK_LABELS[k]}
                        </button>
                    )
                })}
            </div>

            <button
                type="button"
                className={`drp-trigger ${open ? 'is-open' : ''} ${!activePreset ? 'is-custom' : ''}`}
                onClick={() => (open ? closePopover() : openPopover())}
                aria-haspopup="dialog"
                aria-expanded={open}
            >
                <Calendar size={15} className="drp-trigger__ico" />
                <span className="drp-trigger__text">{triggerText}</span>
                <span className="drp-trigger__chip">{daysInclusive(value.from, value.to)} ngày</span>
                <ChevronDown size={14} className={`drp-trigger__caret ${open ? 'is-open' : ''}`} />
            </button>

            {open && (
                <>
                    <div className="drp-backdrop" onClick={closePopover} />
                    <div className="drp-pop" role="dialog" aria-label="Chọn khoảng ngày">
                        <div className="drp-pop__body">
                            <ul className="drp-presets">
                                {presets.map((p) => (
                                    <li key={p.key}>
                                        <button
                                            type="button"
                                            className={`drp-presets__btn ${activePreset === p.key ? 'is-active' : ''}`}
                                            onClick={() => applyRange(p.from, p.to)}
                                        >
                                            {p.label}
                                        </button>
                                    </li>
                                ))}
                            </ul>

                            <div className="drp-main">
                                <div className="drp-inputs">
                                    <label className="drp-field">
                                        <span>Từ ngày</span>
                                        <input
                                            className={textErr.from ? 'is-error' : ''}
                                            value={texts.from}
                                            placeholder="dd/mm/yyyy"
                                            inputMode="numeric"
                                            onChange={(e) => onTextChange('from', e.target.value)}
                                        />
                                    </label>
                                    <span className="drp-inputs__sep">→</span>
                                    <label className="drp-field">
                                        <span>Đến ngày</span>
                                        <input
                                            className={textErr.to ? 'is-error' : ''}
                                            value={texts.to}
                                            placeholder="dd/mm/yyyy"
                                            inputMode="numeric"
                                            onChange={(e) => onTextChange('to', e.target.value)}
                                            onKeyDown={(e) => e.key === 'Enter' && canApply && applyRange(draft.from, draft.to)}
                                        />
                                    </label>
                                </div>

                                <div className="drp-cal">
                                    <button
                                        type="button"
                                        className="drp-nav drp-nav--prev"
                                        onClick={() => setView(addMonths(view, -1))}
                                        disabled={prevDisabled}
                                        aria-label="Tháng trước"
                                    >
                                        <ChevronLeft size={16} />
                                    </button>
                                    <button
                                        type="button"
                                        className="drp-nav drp-nav--next"
                                        onClick={() => setView(addMonths(view, 1))}
                                        disabled={nextDisabled}
                                        aria-label="Tháng sau"
                                    >
                                        <ChevronRight size={16} />
                                    </button>
                                    <div className="drp-months">{months.map(renderMonth)}</div>
                                </div>
                            </div>
                        </div>

                        <div className="drp-foot">
                            <span className="drp-foot__info">
                                {picking
                                    ? 'Chọn ngày kết thúc…'
                                    : canApply
                                        ? <><b>{fmt(draft.from)}{draft.from !== draft.to && ` – ${fmt(draft.to)}`}</b> · {total} ngày</>
                                        : 'Chọn ngày bắt đầu'}
                            </span>
                            <div className="drp-foot__actions">
                                <button type="button" className="btn btn--ghost btn--sm" onClick={closePopover}>Hủy</button>
                                <button
                                    type="button"
                                    className="btn btn--primary btn--sm"
                                    disabled={!canApply}
                                    onClick={() => applyRange(draft.from, draft.to)}
                                >
                                    Áp dụng
                                </button>
                            </div>
                        </div>
                    </div>
                </>
            )}
        </div>
    )
}