
import { useCallback, useEffect, useState } from 'react'
import {
  Users,
  CalendarCheck,
  ClipboardCheck,
  UserCheck,
  Activity,
  ShieldCheck,
  RefreshCw,
  AlertCircle,
  Clock3,
  FileText,
  Image as ImageIcon,
  CheckCircle2,
  XCircle,
  Eye,
  X,
  Loader2,
  ChartNoAxesColumnIncreasing,
  MessageSquareText,
  RotateCcw,
  TrendingUp,
  CalendarDays,
  Check,
} from 'lucide-react'

import { useAuth } from '../../context/useAuth'
import { supabase } from '../../lib/supabase'

const initialStats = {
  totalMembers: 0,
  todayAttendance: 0,
  pendingReviews: 0,
  activeMembers: 0,
}

const statConfig = [
  {
    key: 'totalMembers',
    title: 'Total Members',
    description: 'Registered community members',
    icon: Users,
    accent: 'bg-emerald-50 text-emerald-700',
  },
  {
    key: 'todayAttendance',
    title: "Today's Attendance",
    description: 'Attendance records submitted today',
    icon: CalendarCheck,
    accent: 'bg-amber-50 text-amber-700',
  },
  {
    key: 'pendingReviews',
    title: 'Pending Reviews',
    description: 'Submissions awaiting review',
    icon: ClipboardCheck,
    accent: 'bg-blue-50 text-blue-700',
  },
  {
    key: 'activeMembers',
    title: 'Active Members',
    description: 'Currently active accounts',
    icon: UserCheck,
    accent: 'bg-violet-50 text-violet-700',
  },
]

const emptyAttendanceSummary = {
  present: 0,
  pending: 0,
  rejected: 0,
  absent: 0,
  finalized: 0,
  percentage: 0,
}

const emptyAnalytics = {
  month: { ...emptyAttendanceSummary },
  year: { ...emptyAttendanceSummary },
  daily: [],
  monthStart: '',
  yearStart: '',
}

function getLocalDateString() {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date())

  const values = Object.fromEntries(
    parts.map(({ type, value }) => [type, value]),
  )

  return `${values.year}-${values.month}-${values.day}`
}

function getDateOffset(dateString, offset) {
  const date = new Date(`${dateString}T00:00:00Z`)
  date.setUTCDate(date.getUTCDate() + offset)
  return date.toISOString().slice(0, 10)
}

function formatDate(value) {
  if (!value) return '—'

  return new Date(`${value}T00:00:00`).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

function formatDateTime(value) {
  if (!value) return '—'

  return new Date(value).toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
}

function formatPeriod(value, options = {}) {
  if (!value) return '—'

  const date = new Date(`${value}T00:00:00`)

  return date.toLocaleDateString('en-IN', {
    month: 'long',
    year: 'numeric',
    ...options,
  })
}

function aggregateAttendance(rows = []) {
  const summary = { ...emptyAttendanceSummary }

  rows.forEach((row) => {
    summary.present += Number(row.present_days || 0)
    summary.pending += Number(row.pending_days || 0)
    summary.rejected += Number(row.rejected_days || 0)
    summary.absent += Number(row.absent_days || 0)
    summary.finalized += Number(row.finalized_days || 0)
  })

  summary.percentage =
    summary.finalized > 0
      ? Number(((summary.present / summary.finalized) * 100).toFixed(1))
      : 0

  return summary
}

async function getDashboardStats() {
  const today = getLocalDateString()

  const [
    totalMembersResult,
    todayAttendanceResult,
    pendingReviewsResult,
    activeMembersResult,
  ] = await Promise.all([
    supabase
      .from('profiles')
      .select('user_id', { count: 'exact', head: true })
      .eq('role', 'member'),

    supabase
      .from('attendance')
      .select('id', { count: 'exact', head: true })
      .eq('attendance_date', today),

    supabase
      .from('attendance')
      .select('id', { count: 'exact', head: true })
      .eq('status', 'pending'),

    supabase
      .from('profiles')
      .select('user_id', { count: 'exact', head: true })
      .eq('role', 'member')
      .eq('account_status', 'active'),
  ])

  const results = [
    totalMembersResult,
    todayAttendanceResult,
    pendingReviewsResult,
    activeMembersResult,
  ]

  const failedResult = results.find((result) => result.error)

  if (failedResult) throw failedResult.error

  return {
    totalMembers: totalMembersResult.count ?? 0,
    todayAttendance: todayAttendanceResult.count ?? 0,
    pendingReviews: pendingReviewsResult.count ?? 0,
    activeMembers: activeMembersResult.count ?? 0,
  }
}

async function getAttendanceAnalytics() {
  const today = getLocalDateString()
  const monthStart = `${today.slice(0, 7)}-01`
  const yearStart = `${today.slice(0, 4)}-01-01`

  const yesterday = getDateOffset(today, -1)
  const sevenDaysAgo = getDateOffset(today, -7)

  const [monthlyResult, yearlyResult, dailyResult] = await Promise.all([
    supabase
      .from('member_monthly_attendance_calc_v1')
      .select(`
        member_id,
        present_days,
        pending_days,
        rejected_days,
        absent_days,
        finalized_days,
        attendance_percentage
      `)
      .eq('month_start', monthStart),

    supabase
      .from('member_yearly_attendance_calc_v1')
      .select(`
        member_id,
        present_days,
        pending_days,
        rejected_days,
        absent_days,
        finalized_days,
        attendance_percentage
      `)
      .eq('year_start', yearStart),

    supabase
      .from('member_daily_attendance_calc_v1')
      .select('attendance_date, attendance_status')
      .gte('attendance_date', sevenDaysAgo)
      .lte('attendance_date', yesterday)
      .order('attendance_date', { ascending: true }),
  ])

  const failedResult = [
    monthlyResult,
    yearlyResult,
    dailyResult,
  ].find((result) => result.error)

  if (failedResult) throw failedResult.error

  const dailyMap = new Map()

  for (const row of dailyResult.data || []) {
    if (!dailyMap.has(row.attendance_date)) {
      dailyMap.set(row.attendance_date, {
        date: row.attendance_date,
        present: 0,
        pending: 0,
        rejected: 0,
        absent: 0,
      })
    }

    const day = dailyMap.get(row.attendance_date)

    if (row.attendance_status === 'approved') {
      day.present += 1
    } else if (row.attendance_status === 'pending') {
      day.pending += 1
    } else if (row.attendance_status === 'rejected') {
      day.rejected += 1
    } else if (row.attendance_status === 'absent') {
      day.absent += 1
    }
  }

  return {
    month: aggregateAttendance(monthlyResult.data),
    year: aggregateAttendance(yearlyResult.data),
    daily: [...dailyMap.values()],
    monthStart,
    yearStart,
  }
}

async function getPendingAttendance() {
  const { data: attendanceRows, error: attendanceError } = await supabase
    .from('attendance')
    .select(`
      id,
      member_id,
      attendance_date,
      submitted_at,
      status,
      proof_path,
      original_filename,
      mime_type,
      file_size_bytes,
      rejection_reason,
      member_note,
      member_response,
      resubmission_count
    `)
    .eq('status', 'pending')
    .order('submitted_at', { ascending: true })
    .limit(20)

  if (attendanceError) throw attendanceError

  if (!attendanceRows?.length) return []

  const memberIds = [
    ...new Set(attendanceRows.map((row) => row.member_id).filter(Boolean)),
  ]

  const { data: profiles, error: profilesError } = await supabase
    .from('profiles')
    .select('user_id, full_name, member_code')
    .in('user_id', memberIds)

  if (profilesError) throw profilesError

  const profileMap = new Map(
    (profiles || []).map((profile) => [profile.user_id, profile]),
  )

  return attendanceRows.map((row) => ({
    ...row,
    member: profileMap.get(row.member_id) || null,
  }))
}

async function getFunctionErrorMessage(error) {
  const context = error?.context

  if (context && typeof context.json === 'function') {
    try {
      const payload = await context.json()

      if (payload?.error) return payload.error
      if (payload?.message) return payload.message
    } catch {
      // Use the SDK error message below.
    }
  }

  return error?.message || 'Attendance review failed.'
}

function StatCard({ item, value, loading }) {
  const Icon = item.icon

  return (
    <article className="flex min-w-0 min-h-[160px] flex-col justify-between rounded-2xl border border-gray-200/80 bg-white p-5 shadow-sm transition duration-200 hover:-translate-y-1 hover:shadow-md sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-semibold text-gray-500 sm:text-sm">
            {item.title}
          </p>

          {loading ? (
            <div className="mt-5 h-9 w-20 animate-pulse rounded-lg bg-gray-100" />
          ) : (
            <p className="mt-4 text-3xl font-bold tracking-tight text-[#123D2A] sm:text-4xl">
              {value.toLocaleString('en-IN')}
            </p>
          )}
        </div>

        <div className={`flex size-11 shrink-0 items-center justify-center rounded-xl ${item.accent}`}>
          <Icon size={21} />
        </div>
      </div>

      <p className="mt-5 border-t border-gray-100 pt-4 text-[11px] leading-5 text-gray-400 sm:text-xs">
        {item.description}
      </p>
    </article>
  )
}

function Panel({ title, subtitle, icon: Icon, children }) {
  return (
    <section className="min-w-0 rounded-2xl border border-gray-200/80 bg-white p-5 shadow-sm sm:p-6">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h3 className="text-sm font-bold text-gray-900 sm:text-base">
            {title}
          </h3>

          <p className="mt-1 text-xs leading-5 text-gray-400">
            {subtitle}
          </p>
        </div>

        <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#14532D]/5 text-[#14532D]">
          <Icon size={19} />
        </div>
      </div>

      {children}
    </section>
  )
}

function getMemberName(record) {
  return record.member?.full_name?.trim() || 'Unknown member'
}

function getMemberInitials(name) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('')
}

function getFileIcon(mimeType) {
  return mimeType?.startsWith('image/') ? ImageIcon : FileText
}

function isResubmission(record) {
  return Number(record.resubmission_count || 0) > 0
}

function AttendanceMetric({ label, value, color, icon: Icon }) {
  return (
    <div className="rounded-xl border border-gray-100 bg-white p-4">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-medium text-gray-500">{label}</p>
        <Icon size={16} className={color} />
      </div>

      <p className="mt-3 text-2xl font-bold tracking-tight text-gray-900">
        {Number(value || 0).toLocaleString('en-IN')}
      </p>
    </div>
  )
}

function AttendanceSummary({ title, period, summary }) {
  const metrics = [
    {
      label: 'Present',
      value: summary.present,
      color: 'text-emerald-600',
      icon: CheckCircle2,
    },
    {
      label: 'Pending',
      value: summary.pending,
      color: 'text-amber-600',
      icon: Clock3,
    },
    {
      label: 'Rejected',
      value: summary.rejected,
      color: 'text-red-600',
      icon: XCircle,
    },
    {
      label: 'Absent',
      value: summary.absent,
      color: 'text-gray-500',
      icon: AlertCircle,
    },
  ]

  return (
    <div className="rounded-2xl border border-gray-200 bg-gray-50/70 p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h4 className="text-sm font-bold text-gray-900">{title}</h4>
          <p className="mt-1 text-xs text-gray-400">{period}</p>
        </div>

        <div className="rounded-xl bg-emerald-50 px-4 py-2 text-right">
          <p className="text-[10px] font-semibold uppercase tracking-wide text-emerald-700">
            Attendance rate
          </p>
          <p className="mt-0.5 text-xl font-bold text-emerald-800">
            {summary.percentage.toFixed(1)}%
          </p>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3 xl:grid-cols-4">
        {metrics.map((metric) => (
          <AttendanceMetric key={metric.label} {...metric} />
        ))}
      </div>

      <div className="mt-4">
        <div className="mb-2 flex items-center justify-between text-[11px]">
          <span className="font-semibold text-gray-500">
            Finalized attendance
          </span>
          <span className="font-bold text-gray-700">
            {summary.present.toLocaleString('en-IN')} / {summary.finalized.toLocaleString('en-IN')}
          </span>
        </div>

        <div className="h-2.5 overflow-hidden rounded-full bg-gray-200">
          <div
            className="h-full rounded-full bg-emerald-600 transition-all duration-500"
            style={{
              width: `${Math.min(100, Math.max(0, summary.percentage))}%`,
            }}
          />
        </div>

        <p className="mt-2 text-[10px] leading-5 text-gray-400">
          Pending submissions are excluded from the attendance rate until reviewed.
          Rejected and absent days are included in finalized days.
        </p>
      </div>
    </div>
  )
}

function DailyAttendance({ rows }) {
  if (!rows.length) {
    return (
      <div className="mt-5 flex min-h-[130px] flex-col items-center justify-center rounded-xl border border-dashed border-gray-200 bg-gray-50/70 px-5 py-6 text-center">
        <CalendarDays size={24} className="text-gray-300" />
        <p className="mt-3 text-xs font-semibold text-gray-600">
          No daily attendance data available
        </p>
        <p className="mt-1 text-[11px] text-gray-400">
          Completed days will appear here.
        </p>
      </div>
    )
  }

  return (
    <div className="mt-5 space-y-4">
      {rows.map((day) => {
        const total =
          day.present + day.pending + day.rejected + day.absent

        const segments = [
          { key: 'present', color: 'bg-emerald-500', label: 'Present' },
          { key: 'pending', color: 'bg-amber-400', label: 'Pending' },
          { key: 'rejected', color: 'bg-red-400', label: 'Rejected' },
          { key: 'absent', color: 'bg-gray-300', label: 'Absent' },
        ]

        return (
          <div key={day.date}>
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-semibold text-gray-700">
                {formatDate(day.date)}
              </p>

              <p className="text-[11px] text-gray-400">
                {total.toLocaleString('en-IN')} eligible members
              </p>
            </div>

            <div className="flex h-3 overflow-hidden rounded-full bg-gray-100">
              {segments.map((segment) => {
                const count = day[segment.key]
                const width = total > 0 ? (count / total) * 100 : 0

                return (
                  <div
                    key={segment.key}
                    title={`${segment.label}: ${count}`}
                    className={`${segment.color} transition-all duration-500`}
                    style={{ width: `${width}%` }}
                  />
                )
              })}
            </div>

            <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
              {segments.map((segment) => (
                <span
                  key={segment.key}
                  className="inline-flex items-center gap-1.5 text-[10px] text-gray-500"
                >
                  <span className={`size-2 rounded-full ${segment.color}`} />
                  {segment.label}: {day[segment.key]}
                </span>
              ))}
            </div>
          </div>
        )
      })}
    </div>
  )
}

export default function AdminDashboard() {
  const { profile } = useAuth()

  const [stats, setStats] = useState(initialStats)
  const [pendingRecords, setPendingRecords] = useState([])
  const [attendanceAnalytics, setAttendanceAnalytics] = useState(emptyAnalytics)

  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)

  const [error, setError] = useState('')
  const [actionError, setActionError] = useState('')
  const [actionSuccess, setActionSuccess] = useState('')

  const [reviewingId, setReviewingId] = useState(null)
  const [reviewingDecision, setReviewingDecision] = useState('')

  const [rejectRecord, setRejectRecord] = useState(null)
  const [rejectionReason, setRejectionReason] = useState('')

  const [proofRecord, setProofRecord] = useState(null)
  const [proofUrl, setProofUrl] = useState('')
  const [proofLoadingId, setProofLoadingId] = useState(null)
  const [proofError, setProofError] = useState('')

  const firstName =
    profile?.full_name?.trim().split(/\s+/)[0] || 'Administrator'

  const loadDashboard = useCallback(async () => {
    const [dashboardStats, attendance, analytics] = await Promise.all([
      getDashboardStats(),
      getPendingAttendance(),
      getAttendanceAnalytics(),
    ])

    setStats(dashboardStats)
    setPendingRecords(attendance)
    setAttendanceAnalytics(analytics)
  }, [])

  const refreshDashboard = useCallback(async () => {
    setRefreshing(true)
    setError('')
    setActionError('')
    setActionSuccess('')

    try {
      await loadDashboard()
    } catch (err) {
      console.error('Dashboard refresh error:', err)
      setError(err?.message || 'Unable to refresh dashboard data.')
    } finally {
      setRefreshing(false)
      setLoading(false)
    }
  }, [loadDashboard])

  useEffect(() => {
    let isMounted = true

    const load = async () => {
      try {
        const [dashboardStats, attendance, analytics] = await Promise.all([
          getDashboardStats(),
          getPendingAttendance(),
          getAttendanceAnalytics(),
        ])

        if (isMounted) {
          setStats(dashboardStats)
          setPendingRecords(attendance)
          setAttendanceAnalytics(analytics)
          setError('')
        }
      } catch (err) {
        console.error('Dashboard loading error:', err)

        if (isMounted) {
          setError(err?.message || 'Unable to load dashboard data.')
        }
      } finally {
        if (isMounted) setLoading(false)
      }
    }

    void load()

    return () => {
      isMounted = false
    }
  }, [])

  const handleReview = async (record, decision, reason = '') => {
    if (!record?.id || record.status !== 'pending') return
    if (reviewingId) return

    if (decision === 'rejected' && !reason.trim()) {
      setActionError('Please provide a reason for rejecting this attendance.')
      return
    }

    setReviewingId(record.id)
    setReviewingDecision(decision)
    setActionError('')
    setActionSuccess('')

    try {
      const { data, error: invokeError } =
        await supabase.functions.invoke('review-attendance', {
          body: {
            attendanceId: record.id,
            decision,
            reason: decision === 'rejected' ? reason.trim() : null,
          },
        })

      if (invokeError) {
        throw new Error(await getFunctionErrorMessage(invokeError))
      }

      if (!data?.success) {
        throw new Error(
          data?.error || 'The attendance review could not be completed.',
        )
      }

      setActionSuccess(
        decision === 'approved'
          ? 'Attendance approved successfully.'
          : 'Attendance rejected successfully.',
      )

      setRejectRecord(null)
      setRejectionReason('')

      await loadDashboard()
    } catch (err) {
      console.error('Attendance review error:', err)
      setActionError(err?.message || 'Unable to review this attendance.')
    } finally {
      setReviewingId(null)
      setReviewingDecision('')
    }
  }

  const openProof = async (record) => {
    if (!record?.proof_path) {
      setActionError('No proof document is attached to this submission.')
      return
    }

    setProofLoadingId(record.id)
    setProofError('')
    setProofUrl('')
    setProofRecord(record)

    try {
      const { data, error: storageError } = await supabase.storage
        .from('attendance-proofs')
        .createSignedUrl(record.proof_path, 60 * 5)

      if (storageError) throw storageError

      if (!data?.signedUrl) {
        throw new Error('Unable to create a proof preview link.')
      }

      setProofUrl(data.signedUrl)
    } catch (err) {
      console.error('Proof preview error:', err)
      setProofError(err?.message || 'Unable to open the proof document.')
    } finally {
      setProofLoadingId(null)
    }
  }

  const closeProof = () => {
    setProofRecord(null)
    setProofUrl('')
    setProofError('')
  }

  const closeRejectModal = () => {
    if (reviewingId) return

    setRejectRecord(null)
    setRejectionReason('')
  }

  const monthLabel = attendanceAnalytics.monthStart
    ? formatPeriod(attendanceAnalytics.monthStart)
    : 'Current month'

  const yearLabel = attendanceAnalytics.yearStart
    ? formatPeriod(attendanceAnalytics.yearStart, { month: undefined })
    : 'Current year'

  return (
    <div className="mx-auto w-full max-w-[1500px] space-y-7 sm:space-y-8">

      {/* Welcome banner */}
      <section className="relative isolate overflow-hidden rounded-2xl bg-[#123D2A] p-5 text-white shadow-lg shadow-emerald-950/10 sm:rounded-3xl sm:p-7 lg:p-9">
        <div className="pointer-events-none absolute -right-16 -top-24 size-64 rounded-full border border-[#D6B56D]/20 sm:size-80" />
        <div className="pointer-events-none absolute -right-4 -top-16 size-48 rounded-full border border-[#D6B56D]/15 sm:size-60" />
        <div className="pointer-events-none absolute -bottom-24 left-1/3 size-64 rounded-full bg-[#D6B56D]/10 blur-3xl" />

        <div className="relative flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
          <div className="min-w-0">
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-[#D6B56D]/30 bg-[#D6B56D]/10 px-3 py-1.5 text-[9px] font-bold tracking-[0.17em] text-[#E8CE98] sm:text-[10px]">
              <ShieldCheck size={13} />
              ADMINISTRATOR PORTAL
            </div>

            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl lg:text-4xl">
              Welcome back, {firstName}
            </h1>

            <p className="mt-3 max-w-2xl text-xs leading-6 text-green-50/75 sm:text-sm sm:leading-7">
              Review attendance, manage your community and monitor
              member activity from one central dashboard.
            </p>
          </div>

          <div className="hidden shrink-0 md:flex">
            <div className="flex size-20 items-center justify-center rounded-2xl border border-[#D6B56D]/30 bg-white/5 text-[#D6B56D] lg:size-24">
              <Activity size={42} strokeWidth={1.4} />
            </div>
          </div>
        </div>
      </section>

      {/* Dashboard heading */}
      <section className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[10px] font-bold tracking-[0.2em] text-[#A17A35]">
            OVERVIEW
          </p>

          <h2 className="mt-2 text-xl font-bold tracking-tight text-gray-900 sm:text-2xl">
            Dashboard summary
          </h2>

          <p className="mt-1 text-xs text-gray-500 sm:text-sm">
            A snapshot of your community management system.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void refreshDashboard()}
          disabled={loading || refreshing || Boolean(reviewingId)}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[#14532D]/15 bg-white px-4 py-3 text-xs font-semibold text-[#14532D] shadow-sm transition hover:bg-[#14532D] hover:text-white disabled:opacity-50 sm:w-auto"
        >
          <RefreshCw
            size={15}
            className={refreshing ? 'animate-spin' : ''}
          />
          {refreshing ? 'Refreshing...' : 'Refresh data'}
        </button>
      </section>

      {/* Dashboard error */}
      {error && (
        <div
          role="alert"
          className="flex flex-col gap-3 rounded-xl border border-red-200 bg-red-50 p-4 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex min-w-0 items-start gap-3">
            <AlertCircle size={19} className="mt-0.5 shrink-0 text-red-600" />

            <div className="min-w-0">
              <p className="text-sm font-semibold text-red-800">
                Unable to load dashboard data
              </p>

              <p className="mt-1 break-words text-xs leading-5 text-red-600">
                {error}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => void refreshDashboard()}
            className="w-fit shrink-0 rounded-lg bg-red-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-red-700"
          >
            Try again
          </button>
        </div>
      )}

      {/* Statistics */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4 xl:gap-5">
        {statConfig.map((item) => (
          <StatCard
            key={item.key}
            item={item}
            value={stats[item.key]}
            loading={loading}
          />
        ))}
      </section>

      {/* Attendance review */}
      <Panel
        title="Attendance review"
        subtitle="Review new submissions and member resubmissions"
        icon={ClipboardCheck}
      >
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#14532D]/[0.04] px-4 py-3">
          <div className="flex items-center gap-2">
            <Clock3 size={17} className="text-[#A17A35]" />

            <span className="text-xs font-semibold text-gray-700">
              Awaiting your review
            </span>
          </div>

          <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-800">
            {stats.pendingReviews.toLocaleString('en-IN')} pending
          </span>
        </div>

        {actionError && (
          <div
            role="alert"
            className="mt-4 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs leading-5 text-red-700"
          >
            <AlertCircle size={16} className="mt-0.5 shrink-0" />

            <span className="break-words">{actionError}</span>

            <button
              type="button"
              onClick={() => setActionError('')}
              className="ml-auto shrink-0 text-red-500 hover:text-red-800"
              aria-label="Dismiss error"
            >
              <X size={15} />
            </button>
          </div>
        )}

        {actionSuccess && (
          <div
            role="status"
            className="mt-4 flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs leading-5 text-emerald-700"
          >
            <CheckCircle2 size={16} className="mt-0.5 shrink-0" />

            <span>{actionSuccess}</span>

            <button
              type="button"
              onClick={() => setActionSuccess('')}
              className="ml-auto shrink-0 text-emerald-600 hover:text-emerald-800"
              aria-label="Dismiss message"
            >
              <X size={15} />
            </button>
          </div>
        )}

        {loading ? (
          <div className="mt-6 space-y-3">
            {[1, 2, 3].map((item) => (
              <div
                key={item}
                className="h-28 animate-pulse rounded-xl bg-gray-100"
              />
            ))}
          </div>
        ) : pendingRecords.length === 0 ? (
          <div className="mt-6 flex min-h-[210px] flex-col items-center justify-center rounded-xl border border-dashed border-gray-200 bg-gray-50/70 px-5 py-8 text-center">
            <div className="flex size-14 items-center justify-center rounded-full bg-emerald-50 text-emerald-700">
              <CheckCircle2 size={27} />
            </div>

            <p className="mt-4 text-sm font-semibold text-gray-900">
              All caught up!
            </p>

            <p className="mt-2 max-w-sm text-xs leading-5 text-gray-400">
              There are no pending attendance submissions to review.
              New submissions and resubmissions will appear here.
            </p>
          </div>
        ) : (
          <div className="mt-5 space-y-4">
            {pendingRecords.map((record) => {
              const memberName = getMemberName(record)
              const FileIcon = getFileIcon(record.mime_type)
              const isReviewing = reviewingId === record.id
              const resubmitted = isResubmission(record)

              return (
                <article
                  key={record.id}
                  className="overflow-hidden rounded-xl border border-gray-200 bg-white transition hover:border-[#14532D]/25 hover:shadow-sm"
                >
                  <div className="p-4 sm:p-5">
                    <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                      <div className="flex min-w-0 items-start gap-3">
                        <div className="flex size-11 shrink-0 items-center justify-center rounded-full bg-[#14532D]/10 text-sm font-bold text-[#14532D]">
                          {getMemberInitials(memberName) || <Users size={18} />}
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <h4 className="break-words text-sm font-bold text-gray-900">
                              {memberName}
                            </h4>

                            <span className="rounded-full bg-amber-50 px-2.5 py-1 text-[10px] font-bold text-amber-700">
                              Pending review
                            </span>

                            {resubmitted && (
                              <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2.5 py-1 text-[10px] font-bold text-blue-700">
                                <RotateCcw size={11} />
                                Resubmitted
                              </span>
                            )}
                          </div>

                          <p className="mt-1 text-xs text-gray-500">
                            Member code:{' '}
                            <span className="font-semibold text-gray-700">
                              {record.member?.member_code || 'Not assigned'}
                            </span>
                          </p>

                          <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-gray-400">
                            <span>
                              Attendance: {formatDate(record.attendance_date)}
                            </span>

                            <span>
                              Submitted: {formatDateTime(record.submitted_at)}
                            </span>
                          </div>

                          {resubmitted && (
                            <p className="mt-2 inline-flex items-center gap-1.5 text-[11px] font-semibold text-blue-700">
                              <RotateCcw size={13} />
                              Resubmission attempt #{record.resubmission_count}
                            </p>
                          )}

                          <div className="mt-3 flex min-w-0 items-center gap-2 text-xs text-gray-500">
                            <FileIcon
                              size={15}
                              className="shrink-0 text-[#A17A35]"
                            />

                            <span className="truncate">
                              {record.original_filename || 'Attendance proof'}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-2 lg:flex lg:shrink-0">
                        <button
                          type="button"
                          onClick={() => void openProof(record)}
                          disabled={
                            Boolean(proofLoadingId) || !record.proof_path
                          }
                          className="inline-flex items-center justify-center gap-2 rounded-lg border border-gray-200 px-3 py-2.5 text-xs font-semibold text-gray-700 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          {proofLoadingId === record.id ? (
                            <Loader2 size={15} className="animate-spin" />
                          ) : (
                            <Eye size={15} />
                          )}
                          View proof
                        </button>

                        <button
                          type="button"
                          onClick={() => void handleReview(record, 'approved')}
                          disabled={
                            Boolean(reviewingId) || Boolean(proofLoadingId)
                          }
                          className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-700 px-3 py-2.5 text-xs font-semibold text-white transition hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          {isReviewing && reviewingDecision === 'approved' ? (
                            <Loader2 size={15} className="animate-spin" />
                          ) : (
                            <CheckCircle2 size={15} />
                          )}
                          Approve
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setActionError('')
                            setRejectRecord(record)
                            setRejectionReason('')
                          }}
                          disabled={
                            Boolean(reviewingId) || Boolean(proofLoadingId)
                          }
                          className="col-span-2 inline-flex items-center justify-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-xs font-semibold text-red-700 transition hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-50 lg:col-span-1"
                        >
                          <XCircle size={15} />
                          Reject
                        </button>
                      </div>
                    </div>

                    {resubmitted && (
                      <div className="mt-5 space-y-3 border-t border-blue-100 pt-4">
                        <div className="flex items-center gap-2">
                          <MessageSquareText
                            size={16}
                            className="shrink-0 text-blue-700"
                          />

                          <h5 className="text-xs font-bold text-gray-800">
                            Member's resubmission response
                          </h5>
                        </div>

                        {record.member_response?.trim() ? (
                          <div className="rounded-xl border border-blue-100 bg-blue-50/70 p-4">
                            <p className="whitespace-pre-wrap break-words text-xs leading-6 text-gray-700">
                              {record.member_response}
                            </p>
                          </div>
                        ) : (
                          <div className="rounded-xl border border-gray-200 bg-gray-50 p-3">
                            <p className="text-xs text-gray-500">
                              The member did not provide a response.
                            </p>
                          </div>
                        )}

                        {record.member_note?.trim() && (
                          <div className="rounded-xl border border-gray-100 bg-gray-50 p-4">
                            <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
                              Original submission note
                            </p>

                            <p className="mt-2 whitespace-pre-wrap break-words text-xs leading-5 text-gray-600">
                              {record.member_note}
                            </p>
                          </div>
                        )}
                      </div>
                    )}

                    {!resubmitted && record.member_note?.trim() && (
                      <div className="mt-4 rounded-xl border border-gray-100 bg-gray-50 p-4">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
                          Member note
                        </p>

                        <p className="mt-2 whitespace-pre-wrap break-words text-xs leading-5 text-gray-600">
                          {record.member_note}
                        </p>
                      </div>
                    )}
                  </div>
                </article>
              )
            })}
          </div>
        )}

        {!loading && pendingRecords.length > 0 && (
          <p className="mt-4 text-center text-[11px] text-gray-400">
            Showing up to 20 pending submissions. Refresh to check for new submissions.
          </p>
        )}
      </Panel>

      {/* Attendance analytics */}
      <Panel
        title="Attendance overview"
        subtitle="Community attendance performance calculated from verified attendance records"
        icon={ChartNoAxesColumnIncreasing}
      >
        {loading ? (
          <div className="mt-5 space-y-4">
            <div className="h-36 animate-pulse rounded-xl bg-gray-100" />
            <div className="h-36 animate-pulse rounded-xl bg-gray-100" />
            <div className="h-40 animate-pulse rounded-xl bg-gray-100" />
          </div>
        ) : (
          <div className="mt-5 space-y-5">
            <AttendanceSummary
              title="This month's attendance"
              period={monthLabel}
              summary={attendanceAnalytics.month}
            />

            <AttendanceSummary
              title="This year's attendance"
              period={yearLabel}
              summary={attendanceAnalytics.year}
            />

            <div className="rounded-2xl border border-gray-200 bg-white p-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h4 className="text-sm font-bold text-gray-900">
                    Daily attendance trend
                  </h4>
                  <p className="mt-1 text-xs text-gray-400">
                    Last 7 completed days across eligible active members
                  </p>
                </div>

                <div className="flex size-9 items-center justify-center rounded-xl bg-[#14532D]/5 text-[#14532D]">
                  <TrendingUp size={18} />
                </div>
              </div>

              <DailyAttendance rows={attendanceAnalytics.daily} />
            </div>

            <div className="flex items-start gap-2 rounded-xl border border-blue-100 bg-blue-50/60 p-3">
              <Check size={15} className="mt-0.5 shrink-0 text-blue-700" />
              <p className="text-[11px] leading-5 text-blue-800">
                Attendance is calculated using official membership joining dates.
                Today's date is excluded from finalized attendance. Pending
                submissions remain pending until an administrator reviews them.
              </p>
            </div>
          </div>
        )}
      </Panel>

      {/* Security information */}
      <section className="rounded-2xl border border-[#D6B56D]/30 bg-[#D6B56D]/[0.08] p-5 sm:p-6">
        <div className="flex items-start gap-3 sm:gap-4">
          <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-white text-[#14532D] shadow-sm">
            <ShieldCheck size={21} />
          </div>

          <div className="min-w-0 flex-1">
            <h3 className="text-sm font-bold text-gray-900">
              Secure administration
            </h3>

            <p className="mt-2 max-w-5xl text-xs leading-6 text-gray-600 sm:text-sm">
              Dashboard data is retrieved using your authenticated
              Supabase session and existing Row Level Security policies.
              Attendance reviews are processed through the secure
              review-attendance function.
            </p>
          </div>
        </div>
      </section>

      {/* Reject modal */}
      {rejectRecord && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeRejectModal()
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="reject-title"
            className="w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl sm:p-6"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="flex size-11 items-center justify-center rounded-xl bg-red-50 text-red-600">
                  <XCircle size={22} />
                </div>

                <h3
                  id="reject-title"
                  className="mt-4 text-lg font-bold text-gray-900"
                >
                  Reject attendance
                </h3>

                <p className="mt-1 text-xs leading-5 text-gray-500">
                  You are rejecting the submission from{' '}
                  <span className="font-semibold text-gray-800">
                    {getMemberName(rejectRecord)}
                  </span>.
                </p>
              </div>

              <button
                type="button"
                onClick={closeRejectModal}
                disabled={Boolean(reviewingId)}
                className="rounded-lg p-2 text-gray-400 hover:bg-gray-100 hover:text-gray-700 disabled:opacity-50"
                aria-label="Close rejection dialog"
              >
                <X size={19} />
              </button>
            </div>

            <label
              htmlFor="rejection-reason"
              className="mt-5 block text-xs font-semibold text-gray-700"
            >
              Reason for rejection <span className="text-red-600">*</span>
            </label>

            <textarea
              id="rejection-reason"
              rows={4}
              value={rejectionReason}
              onChange={(event) => setRejectionReason(event.target.value)}
              placeholder="Explain why this attendance submission is being rejected..."
              maxLength={1000}
              disabled={Boolean(reviewingId)}
              className="mt-2 w-full resize-y rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm text-gray-800 outline-none transition placeholder:text-gray-400 focus:border-[#14532D] focus:bg-white focus:ring-2 focus:ring-[#14532D]/10 disabled:opacity-60"
            />

            <p className="mt-1 text-right text-[10px] text-gray-400">
              {rejectionReason.length}/1000
            </p>

            <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={closeRejectModal}
                disabled={Boolean(reviewingId)}
                className="rounded-xl border border-gray-200 px-4 py-3 text-xs font-semibold text-gray-600 transition hover:bg-gray-50 disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={() =>
                  void handleReview(
                    rejectRecord,
                    'rejected',
                    rejectionReason,
                  )
                }
                disabled={!rejectionReason.trim() || Boolean(reviewingId)}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-red-600 px-4 py-3 text-xs font-semibold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {reviewingId === rejectRecord.id ? (
                  <Loader2 size={15} className="animate-spin" />
                ) : (
                  <XCircle size={15} />
                )}
                Confirm rejection
              </button>
            </div>
          </section>
        </div>
      )}

      {/* Proof preview modal */}
      {proofRecord && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-3 backdrop-blur-sm sm:p-5">
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="proof-title"
            className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
          >
            <div className="flex items-center justify-between gap-3 border-b border-gray-100 px-4 py-4 sm:px-6">
              <div className="min-w-0">
                <h3
                  id="proof-title"
                  className="text-sm font-bold text-gray-900"
                >
                  Attendance proof
                </h3>

                <p className="mt-1 truncate text-xs text-gray-400">
                  {proofRecord.original_filename || 'Uploaded document'}
                </p>
              </div>

              <button
                type="button"
                onClick={closeProof}
                className="shrink-0 rounded-lg p-2 text-gray-400 hover:bg-gray-100 hover:text-gray-700"
                aria-label="Close proof preview"
              >
                <X size={20} />
              </button>
            </div>

            <div className="flex min-h-[300px] flex-1 items-center justify-center overflow-auto bg-gray-100 p-3 sm:p-5">
              {proofLoadingId === proofRecord.id ? (
                <div className="flex flex-col items-center gap-3 text-gray-500">
                  <Loader2 size={28} className="animate-spin" />
                  <p className="text-xs">Loading proof...</p>
                </div>
              ) : proofError ? (
                <div className="max-w-sm text-center">
                  <AlertCircle size={28} className="mx-auto text-red-500" />

                  <p className="mt-3 text-sm font-semibold text-gray-800">
                    Unable to preview proof
                  </p>

                  <p className="mt-2 text-xs leading-5 text-red-600">
                    {proofError}
                  </p>
                </div>
              ) : proofUrl && proofRecord.mime_type?.startsWith('image/') ? (
                <img
                  src={proofUrl}
                  alt="Attendance proof"
                  className="max-h-[70vh] max-w-full rounded-lg object-contain shadow-sm"
                />
              ) : proofUrl && proofRecord.mime_type === 'application/pdf' ? (
                <iframe
                  src={proofUrl}
                  title="Attendance proof PDF"
                  className="h-[70vh] w-full rounded-lg bg-white"
                />
              ) : proofUrl ? (
                <a
                  href={proofUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="rounded-xl bg-[#14532D] px-5 py-3 text-xs font-semibold text-white hover:bg-[#0F4225]"
                >
                  Open proof document
                </a>
              ) : null}
            </div>

            <div className="flex justify-end border-t border-gray-100 px-4 py-3 sm:px-6">
              <button
                type="button"
                onClick={closeProof}
                className="rounded-xl border border-gray-200 px-4 py-2.5 text-xs font-semibold text-gray-600 hover:bg-gray-50"
              >
                Close
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  )
}
