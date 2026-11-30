import { useEffect, useMemo, useState } from 'react'
import { userApi } from '../../api/authApi'
import { examAdminApi } from '../../api/examApi'
import { getErrorMessage } from '../../api/client'
import { useSort } from '../../utils/useSort'
import DateRangePicker, { toISO } from '../../components/DateRangePicker'
import {
  MOCK_HOT_EXAMS,
  MOCK_RECENT_ATTEMPTS,
  MOCK_SUBJECT_PERFORMANCE,
} from '../../components/admin/dashboard/dashboardData'
import DashboardKpiSection from '../../components/admin/dashboard/DashboardKpiSection'
import DashboardTrendSection from '../../components/admin/dashboard/DashboardTrendSection'
import DashboardScoreDistSection from '../../components/admin/dashboard/DashboardScoreDistSection'
import DashboardSubjectStatsSection from '../../components/admin/dashboard/DashboardSubjectStatsSection'
import DashboardTargetExamSection from '../../components/admin/dashboard/DashboardTargetExamSection'
import DashboardRecentAttemptsSection from '../../components/admin/dashboard/DashboardRecentAttemptsSection'
import DashboardHotExamsSection from '../../components/admin/dashboard/DashboardHotExamsSection'
import DashboardRecentUsersSection from '../../components/admin/dashboard/DashboardRecentUsersSection'
import DashboardSkeleton from '../../components/admin/dashboard/DashboardSkeleton'

function getDefaultDateRange() {
  const today = new Date()
  const start = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 13)
  return { from: toISO(start), to: toISO(today) }
}

export default function AdminDashboardPage() {
  const [range, setRange] = useState(getDefaultDateRange)
  const [collapsed, setCollapsed] = useState({})
  const [totalUsers, setTotalUsers] = useState(null)
  const [recentUsers, setRecentUsers] = useState([])
  const [examStats, setExamStats] = useState(null)
  const [loadingStats, setLoadingStats] = useState(true)
  const [error, setError] = useState('')

  const toggleSection = (key) => {
    setCollapsed((prev) => ({ ...prev, [key]: !prev[key] }))
  }

  const { sorted: userRows, sort, toggle } = useSort(recentUsers, {
    fullName: (u) => u.fullName,
    email: (u) => u.email,
    role: (u) => u.role,
    createdAt: (u) => new Date(u.createdAt).getTime(),
  })

  useEffect(() => {
    let cancelled = false
    let timerId = null
    const startedAt = Date.now()
    setLoadingStats(true)

    examAdminApi.adminStats({ from: range.from, to: range.to })
      .then((res) => !cancelled && setExamStats(res))
      .catch(() => {})
      .finally(() => {
        if (cancelled) return
        const remaining = Math.max(0, 180 - (Date.now() - startedAt))
        timerId = setTimeout(() => {
          if (!cancelled) setLoadingStats(false)
        }, remaining)
      })

    return () => {
      cancelled = true
      if (timerId) clearTimeout(timerId)
    }
  }, [range.from, range.to])

  useEffect(() => {
    let cancelled = false
    userApi.list({
      page: 1,
      limit: 5,
      sortBy: sort.key || undefined,
      sortOrder: sort.key ? sort.dir : undefined,
    })
      .then((res) => {
        if (cancelled) return
        setTotalUsers(res.pagination.total)
        setRecentUsers(res.items)
      })
      .catch((err) => !cancelled && setError(getErrorMessage(err)))
    return () => { cancelled = true }
  }, [sort.key, sort.dir])

  const trendData = examStats?.trend || []

  const trendSummary = useMemo(() => {
    return trendData.reduce(
      (acc, d) => ({
        attempts: acc.attempts + (Number(d.attempts) || 0),
        practice: acc.practice + (Number(d.practice) || 0),
      }),
      { attempts: 0, practice: 0 }
    )
  }, [trendData])

  const subjectPerformance = useMemo(() => {
    if (!examStats?.bySubject?.length) return MOCK_SUBJECT_PERFORMANCE
    return examStats.bySubject.map((s) => ({
      code: s.code,
      name: s.name,
      exams: Number(s.exams ?? s.count) || 0,
      attempts: Number(s.attempts) || 0,
      avgScore: Number(s.avgScore) || 0,
    }))
  }, [examStats])

  const hotExamsList = examStats?.hotExams ?? MOCK_HOT_EXAMS
  const recentAttemptsList = examStats?.recentAttempts ?? MOCK_RECENT_ATTEMPTS

  const totalUsersCount = examStats?.totalUsers ?? totalUsers ?? 0
  const totalExamsCount = examStats?.totalExams ?? 0
  const totalSubjectsCount = examStats?.totalSubjects ?? (examStats?.bySubject?.length || 0)
  const totalQuestionsCount = examStats?.totalQuestions ?? 0
  const totalAttemptsCount = examStats?.totalAttempts ?? 0
  const avgScoreValue = examStats?.avgScore ?? 0

  return (
    <div className="admin-page">
      {/* Header + Bộ lọc khoảng ngày */}
      <div className="admin-page__head">
        <div>
          <h1 className="page-title">Tổng quan hệ thống</h1>
        </div>

        <DateRangePicker
          value={range}
          onChange={setRange}
        />
      </div>

      {error && <div className="alert alert--error">{error}</div>}

      {loadingStats ? (
        <DashboardSkeleton />
      ) : (
        <>
          {/* Hàng 1: 5 thẻ KPI */}
          <DashboardKpiSection
            totalUsers={totalUsersCount}
            totalExamsCount={totalExamsCount}
            totalSubjectsCount={totalSubjectsCount}
            totalQuestionsCount={totalQuestionsCount}
            totalAttemptsCount={totalAttemptsCount}
            avgScore={avgScoreValue}
          />

          {/* Hàng 2: Xu hướng (8) + Phổ điểm (4) */}
          <div className="dash-grid-2">
            <DashboardTrendSection
              trendData={trendData}
              trendSummary={trendSummary}
              collapsed={Boolean(collapsed.trend)}
              onToggle={() => toggleSection('trend')}
            />
            <DashboardScoreDistSection
              scoreDistribution={examStats?.scoreDistribution}
              collapsed={Boolean(collapsed.scoreDist)}
              onToggle={() => toggleSection('scoreDist')}
            />
          </div>

          {/* Hàng 3: Thống kê môn học (7) + Kỳ thi mục tiêu (5) */}
          <div className="dash-grid-2">
            <DashboardSubjectStatsSection
              subjectPerformance={subjectPerformance}
              collapsed={Boolean(collapsed.subjectStats)}
              onToggle={() => toggleSection('subjectStats')}
            />
            <DashboardTargetExamSection
              targetExamBreakdown={examStats?.targetExamBreakdown}
              collapsed={Boolean(collapsed.targetExam)}
              onToggle={() => toggleSection('targetExam')}
            />
          </div>

          {/* Hàng 4: Lượt nộp bài gần đây (6) + Top đề thi (6) */}
          <div className="dash-grid-2">
            <DashboardRecentAttemptsSection
              recentAttemptsList={recentAttemptsList}
              collapsed={Boolean(collapsed.recentAttempts)}
              onToggle={() => toggleSection('recentAttempts')}
            />
            <DashboardHotExamsSection
              hotExamsList={hotExamsList}
              collapsed={Boolean(collapsed.hotExams)}
              onToggle={() => toggleSection('hotExams')}
            />
          </div>
        </>
      )}

      {/* Hàng 5: Người dùng mới nhất */}
      <DashboardRecentUsersSection
        userRows={userRows}
        sort={sort}
        onSort={toggle}
        collapsed={Boolean(collapsed.recentUsers)}
        onToggle={() => toggleSection('recentUsers')}
      />
    </div>
  )
}
