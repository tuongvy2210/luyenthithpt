/** Tieu de cot bam duoc de sap xep; hien mui ten tang/giam theo trang thai */
export default function SortTh({ label, sortKey, sort, onSort }) {
  const active = sort.key === sortKey
  return (
    <th className={`th-sort ${active ? 'is-active' : ''}`} onClick={() => onSort(sortKey)}
      aria-sort={active ? (sort.dir === 'asc' ? 'ascending' : 'descending') : 'none'}>
      <span>{label}<i className="th-sort__arrows" data-dir={active ? sort.dir : ''} /></span>
    </th>
  )
}
