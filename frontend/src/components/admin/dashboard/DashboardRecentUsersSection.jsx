import { Link } from 'react-router-dom'
import { ArrowRight, Eye } from 'lucide-react'
import Avatar from '../../Avatar'
import SortTh from '../../SortTh'
import CollapseButton from './CollapseButton'
import { ROLE_LABELS } from './dashboardData'

export default function DashboardRecentUsersSection({
  userRows,
  sort,
  onSort,
  collapsed,
  onToggle,
}) {
  return (
    <div className={`admin-panel card ${collapsed ? 'is-collapsed' : ''}`}>
      <div className="admin-panel__head">
        <h2 className="section-title">Người dùng mới nhất</h2>
        <div className="dash-panel-actions">
          <Link to="/admin/users" className="link-btn">Xem tất cả <ArrowRight size={14} className="ico" /></Link>
          <CollapseButton open={!collapsed} onClick={onToggle} />
        </div>
      </div>
      {!collapsed && (
        <div className="table-responsive">
          <table className="table">
            <thead>
              <tr>
                <SortTh label="Họ tên" sortKey="fullName" sort={sort} onSort={onSort} />
                <SortTh label="Email" sortKey="email" sort={sort} onSort={onSort} />
                <SortTh label="Vai trò" sortKey="role" sort={sort} onSort={onSort} />
                <SortTh label="Ngày tham gia" sortKey="createdAt" sort={sort} onSort={onSort} />
                <th className="table__actions">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {userRows.map((u) => (
                <tr key={u.id}>
                  <td>
                    <div className="table-user-cell">
                      <Avatar user={u} size={32} />
                      <span>{u.fullName}</span>
                    </div>
                  </td>
                  <td>{u.email}</td>
                  <td>
                    <span className={`tag ${u.role === 'ADMIN' ? 'tag--primary' : ''}`}>
                      {ROLE_LABELS[u.role] || u.role}
                    </span>
                  </td>
                  <td>{new Date(u.createdAt).toLocaleDateString('vi-VN')}</td>
                  <td className="table__actions">
                    <Link
                      to={`/admin/users?keyword=${encodeURIComponent(u.email)}`}
                      className="icon-btn"
                      title="Xem trong Quản lý người dùng"
                      aria-label="Xem trong Quản lý người dùng"
                    >
                      <Eye size={15} />
                    </Link>
                  </td>
                </tr>
              ))}
              {userRows.length === 0 && (
                <tr><td colSpan={5} className="table__empty">Chưa có dữ liệu</td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

