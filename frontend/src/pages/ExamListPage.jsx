import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { examApi, EXAM_TYPE_LABELS } from '../api/examApi'
import { getErrorMessage } from '../api/client'
import ExamCard from '../components/ExamCard'
import Pagination from '../components/Pagination'
import { Search } from 'lucide-react'

const PAGE_SIZE = 12

/** Bo loc nam tren URL (?subject=TOAN&grade=12&page=1) de chia se link va bam Back duoc */
export default function ExamListPage() {
  const [params, setParams] = useSearchParams()
  const subject = params.get('subject') || ''
  const grade = params.get('grade') || ''
  const examType = params.get('examType') || ''
  const keyword = params.get('keyword') || ''
  const page = Math.max(0, Number(params.get('page')) || 0)

  const [subjects, setSubjects] = useState([])
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [search, setSearch] = useState(keyword)

  useEffect(() => {
    examApi.subjects().then(setSubjects).catch(() => {})
  }, [])

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError('')
    examApi
      .exams({ subject, grade, examType, keyword, page, size: PAGE_SIZE })
      .then((res) => !cancelled && setData(res))
      .catch((err) => !cancelled && setError(getErrorMessage(err)))
      .finally(() => !cancelled && setLoading(false))
    return () => { cancelled = true }
  }, [subject, grade, examType, keyword, page])

  const update = (changes) => {
    const next = new URLSearchParams(params)
    Object.entries(changes).forEach(([k, v]) => (v === '' || v == null ? next.delete(k) : next.set(k, v)))
    if (!('page' in changes)) next.delete('page') // doi bo loc thi ve trang dau
    setParams(next)
  }

  const onSearch = (e) => {
    e.preventDefault()
    update({ keyword: search.trim() })
  }

  const hasFilter = subject || grade || examType || keyword
  const clearAll = () => { setSearch(''); setParams({}) }

  return (
    <div className="container exam-page">
      <div className="page-banner">
        <h1 className="page-banner__title">Kho đề thi</h1>
        <p className="page-banner__desc">Chọn đề theo môn, lớp và loại kỳ thi để luyện đúng trọng tâm.</p>
        <form className="search-bar" onSubmit={onSearch}>
          <input className="input" placeholder="Tìm đề thi theo tên..." value={search}
            onChange={(e) => setSearch(e.target.value)} />
          <button type="submit" className="btn btn--primary">Tìm kiếm</button>
        </form>
      </div>

      <div className="filters">
        <div className="filters__group">
          <span className="filters__label">Môn học</span>
          <div className="chip-group">
            <button className={`chip ${!subject ? 'is-active' : ''}`} onClick={() => update({ subject: '' })}>Tất cả</button>
            {subjects.map((s) => (
              <button key={s.code} className={`chip ${subject === s.code ? 'is-active' : ''}`}
                onClick={() => update({ subject: s.code })}>
                {s.name}
              </button>
            ))}
          </div>
        </div>

        <div className="filters__row">
          <div className="filters__group">
            <span className="filters__label">Lớp</span>
            <div className="chip-group">
              <button className={`chip ${!grade ? 'is-active' : ''}`} onClick={() => update({ grade: '' })}>Tất cả</button>
              {[10, 11, 12].map((g) => (
                <button key={g} className={`chip ${grade === String(g) ? 'is-active' : ''}`}
                  onClick={() => update({ grade: g })}>
                  Lớp {g}
                </button>
              ))}
            </div>
          </div>

          <div className="filters__group">
            <span className="filters__label">Loại đề</span>
            <select className="input" value={examType} onChange={(e) => update({ examType: e.target.value })}>
              <option value="">Tất cả</option>
              {Object.entries(EXAM_TYPE_LABELS).map(([value, label]) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <div className="result-bar">
        <span>{data && !loading ? `${data.totalItems} đề thi` : 'Đang tải...'}</span>
        {hasFilter && <button className="link-btn" onClick={clearAll}>Xoá bộ lọc</button>}
      </div>

      {error && <div className="alert alert--error">{error}</div>}

      {loading && !data ? (
        <div className="exam-grid">
          {Array.from({ length: 6 }, (_, i) => <div key={i} className="exam-card exam-card--skeleton" />)}
        </div>
      ) : data?.items.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state__icon"><Search size={40} /></div>
          <p>Không tìm thấy đề thi phù hợp.</p>
          {hasFilter && <button className="btn btn--ghost" onClick={clearAll}>Xoá bộ lọc</button>}
        </div>
      ) : (
        <div className={`exam-grid ${loading ? 'is-loading' : ''}`}>
          {data?.items.map((e) => <ExamCard key={e.id} exam={e} />)}
        </div>
      )}

      {data && (
        <Pagination page={data.page} totalPages={data.totalPages}
          onChange={(p) => { update({ page: p }); window.scrollTo({ top: 0, behavior: 'smooth' }) }} />
      )}
    </div>
  )
}
