
import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  CalendarDays,
  Search,
  Filter,
  RefreshCw,
  Eye,
  FileText,
  Image as ImageIcon,
  X,
  ChevronLeft,
  ChevronRight,
  Clock3,
  CheckCircle2,
  XCircle,
  Users,
  AlertCircle,
  Download,
} from 'lucide-react'

import { supabase } from '../../lib/supabase'

const PAGE_SIZE = 10
const STORAGE_BUCKET = 'attendance-proofs'
const REVIEW_FUNCTION = 'review-attendance'

const STATUS_CONFIG = {
  pending: {
    label: 'Pending',
    className: 'bg-amber-50 text-amber-700 border-amber-200',
    icon: Clock3,
  },
  approved: {
    label: 'Approved',
    className: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    icon: CheckCircle2,
  },
  rejected: {
    label: 'Rejected',
    className: 'bg-red-50 text-red-700 border-red-200',
    icon: XCircle,
  },
}

function formatDate(value) {
  if (!value) return '—'

  const date = new Date(`${value}T00:00:00`)

  if (Number.isNaN(date.getTime())) return value

  return date.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

function formatDateTime(value) {
  if (!value) return '—'

  const date = new Date(value)

  if (Number.isNaN(date.getTime())) return '—'

  return date.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function formatFileSize(bytes) {
  if (bytes === null || bytes === undefined) return 'Unknown size'
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`

  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

function getStatusConfig(status) {
  return STATUS_CONFIG[String(status || '').toLowerCase()] || {
    label: status || 'Unknown',
    className: 'bg-gray-100 text-gray-600 border-gray-200',
    icon: AlertCircle,
  }
}

async function getFunctionErrorMessage(error) {
  if (error?.context && typeof error.context.json === 'function') {
    try {
      const responseBody = await error.context.json()

      if (responseBody?.error) return responseBody.error
      if (responseBody?.message) return responseBody.message
    } catch {
      // Fall back to the standard error message.
    }
  }

  return error?.message || 'The attendance review could not be completed.'
}

function StatusBadge({ status }) {
  const config = getStatusConfig(status)
  const Icon = config.icon

  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-1 text-[10px] font-bold ${config.className}`}
    >
      <Icon size={12} />
      {config.label}
    </span>
  )
}

function StatCard({ title, value, icon: Icon, description, iconClass }) {
  return (
    <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-gray-500">{title}</p>
          <p className="mt-3 text-2xl font-extrabold tracking-tight text-[#123D2A]">
            {value}
          </p>
          <p className="mt-1 text-[10px] text-gray-400">{description}</p>
        </div>

        <div className={`flex size-11 shrink-0 items-center justify-center rounded-xl ${iconClass}`}>
          <Icon size={20} />
        </div>
      </div>
    </div>
  )
}

function MemberAvatar({ name }) {
  const initials = (name || 'M')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('')

  return (
    <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#EAF1EC] text-xs font-extrabold text-[#174C35]">
      {initials || 'M'}
    </div>
  )
}

function MemberExplanation({ record, compact = false }) {
  const resubmissionCount = Number(record.resubmission_count || 0)

  if (resubmissionCount <= 0 && !record.member_note) return null

  return (
    <div className={`space-y-2 ${compact ? 'mt-3' : 'mt-2'}`}>
      {resubmissionCount > 0 && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 p-2.5">
          <div className="flex items-center gap-1.5">
            <RefreshCw size={11} className="text-amber-700" />
            <p className="text-[9px] font-extrabold uppercase tracking-wide text-amber-700">
              Resubmission #{resubmissionCount}
            </p>
          </div>

          {record.member_response ? (
            <div className="mt-1.5">
              <p className="text-[9px] font-bold uppercase tracking-wide text-amber-800">
                Member's explanation
              </p>
              <p className="mt-1 whitespace-pre-wrap break-words text-[10px] leading-4 text-gray-700">
                {record.member_response}
              </p>
            </div>
          ) : (
            <p className="mt-1 text-[10px] text-gray-500">
              No explanation provided.
            </p>
          )}
        </div>
      )}

      {record.member_note && (
        <div className="rounded-lg border border-blue-100 bg-blue-50 p-2.5">
          <p className="text-[9px] font-bold uppercase tracking-wide text-blue-700">
            Original submission note
          </p>
          <p className="mt-1 whitespace-pre-wrap break-words text-[10px] leading-4 text-gray-700">
            {record.member_note}
          </p>
        </div>
      )}
    </div>
  )
}

function ProofViewer({ proof, onClose }) {
  if (!proof) return null

  const isImage = proof.mimeType?.startsWith('image/')
  const isPdf = proof.mimeType === 'application/pdf'

  return (
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center bg-black/70 p-3 backdrop-blur-sm sm:p-6"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
        <div className="flex items-center justify-between gap-3 border-b border-gray-100 px-4 py-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-green-50 text-[#174C35]">
              <FileText size={19} />
            </div>

            <div className="min-w-0">
              <h2 className="truncate text-sm font-bold text-[#123D2A]">
                Attendance Proof
              </h2>
              <p className="truncate text-[10px] text-gray-400">
                {proof.filename}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <a
              href={proof.url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex size-9 items-center justify-center rounded-lg border border-gray-200 text-gray-600 transition hover:bg-gray-50"
              title="Open or download proof"
            >
              <Download size={16} />
            </a>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close proof viewer"
              className="flex size-9 items-center justify-center rounded-lg border border-gray-200 text-gray-500 transition hover:bg-red-50 hover:text-red-600"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        <div className="min-h-[300px] flex-1 overflow-auto bg-gray-100 p-3 sm:p-5">
          {isImage ? (
            <img
              src={proof.url}
              alt={proof.filename || 'Attendance proof'}
              className="mx-auto max-h-[70vh] max-w-full rounded-lg object-contain shadow-sm"
            />
          ) : isPdf ? (
            <iframe
              src={proof.url}
              title="Attendance proof PDF"
              className="h-[70vh] w-full rounded-lg border-0 bg-white"
            />
          ) : (
            <div className="flex min-h-[300px] flex-col items-center justify-center text-center">
              <FileText size={42} className="text-gray-400" />
              <p className="mt-4 text-sm font-semibold text-gray-700">
                Preview is not available for this file type.
              </p>
              <p className="mt-1 text-xs text-gray-500">
                Use the download button to open the uploaded file.
              </p>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-gray-100 px-4 py-3 text-[10px] text-gray-400 sm:px-6">
          <span>{proof.mimeType || 'Unknown file type'}</span>
          <span>{formatFileSize(proof.fileSize)}</span>
        </div>
      </div>
    </div>
  )
}

function RejectModal({
  record,
  reason,
  setReason,
  onClose,
  onSubmit,
  submitting,
}) {
  if (!record) return null

  const canSubmit = reason.trim().length > 0 && !submitting

  return (
    <div className="fixed inset-0 z-[130] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md overflow-hidden rounded-2xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4">
          <div className="flex items-center gap-3">
            <div className="flex size-10 items-center justify-center rounded-xl bg-red-50 text-red-600">
              <XCircle size={20} />
            </div>
            <div>
              <h2 className="text-sm font-bold text-gray-900">
                Reject attendance
              </h2>
              <p className="mt-1 text-[10px] text-gray-500">
                This action will be recorded.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            aria-label="Close rejection dialog"
            className="flex size-9 items-center justify-center rounded-lg text-gray-400 hover:bg-gray-100 hover:text-gray-700 disabled:opacity-40"
          >
            <X size={18} />
          </button>
        </div>

        <div className="space-y-4 p-5">
          <div className="rounded-xl bg-gray-50 p-3">
            <p className="text-xs font-bold text-gray-800">
              {record.member?.full_name || 'Unknown member'}
            </p>
            <p className="mt-1 text-[10px] text-gray-500">
              {record.member?.member_code || 'No member code'}
              {' · '}
              {formatDate(record.attendance_date)}
            </p>
          </div>

          <div>
            <label
              htmlFor="rejection-reason"
              className="mb-2 block text-xs font-bold text-gray-700"
            >
              Reason for rejection <span className="text-red-500">*</span>
            </label>

            <textarea
              id="rejection-reason"
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              maxLength={1000}
              rows={4}
              disabled={submitting}
              placeholder="Explain why this attendance submission is being rejected..."
              className="w-full resize-y rounded-xl border border-gray-200 px-3 py-3 text-xs text-gray-700 outline-none transition placeholder:text-gray-400 focus:border-red-400 focus:ring-2 focus:ring-red-100 disabled:bg-gray-50"
            />

            <p className="mt-1 text-right text-[10px] text-gray-400">
              {reason.length}/1000 characters
            </p>
          </div>

          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="rounded-xl border border-gray-200 px-4 py-3 text-xs font-bold text-gray-600 hover:bg-gray-50 disabled:opacity-50"
            >
              Cancel
            </button>

            <button
              type="button"
              onClick={onSubmit}
              disabled={!canSubmit}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-red-600 px-4 py-3 text-xs font-bold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {submitting ? (
                <RefreshCw size={14} className="animate-spin" />
              ) : (
                <XCircle size={14} />
              )}
              Confirm rejection
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

export default function Attendance() {
  const [attendance, setAttendance] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [fromDate, setFromDate] = useState('')
  const [toDate, setToDate] = useState('')
  const [page, setPage] = useState(1)

  const [proofLoadingId, setProofLoadingId] = useState(null)
  const [proofError, setProofError] = useState('')
  const [selectedProof, setSelectedProof] = useState(null)

  const [reviewingId, setReviewingId] = useState(null)
  const [reviewError, setReviewError] = useState('')
  const [rejectRecord, setRejectRecord] = useState(null)
  const [rejectionReason, setRejectionReason] = useState('')

  const fetchAttendance = useCallback(async () => {
    setLoading(true)
    setError('')

    try {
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
          reviewed_at,
          reviewed_by,
          rejection_reason,
          delete_due_at,
          proof_deleted_at,
          created_at,
          member_note,
          member_response,
          resubmission_count
        `)
        .order('attendance_date', { ascending: false })
        .order('submitted_at', { ascending: false })

      if (attendanceError) throw attendanceError

      const memberIds = [
        ...new Set(
          (attendanceRows || [])
            .map((row) => row.member_id)
            .filter(Boolean)
        ),
      ]

      let profilesById = {}

      if (memberIds.length > 0) {
        const { data: profiles, error: profilesError } = await supabase
          .from('profiles')
          .select('user_id, full_name, member_code')
          .in('user_id', memberIds)

        if (profilesError) throw profilesError

        profilesById = Object.fromEntries(
          (profiles || []).map((profile) => [
            profile.user_id,
            profile,
          ])
        )
      }

      const enrichedRows = (attendanceRows || []).map((row) => ({
        ...row,
        member: profilesById[row.member_id] || null,
      }))

      setAttendance(enrichedRows)
    } catch (fetchError) {
      console.error('Attendance fetch error:', fetchError)
      setError(
        fetchError.message ||
          'Unable to load attendance records. Please try again.'
      )
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchAttendance()
    }, 0)

    return () => clearTimeout(timer)
  }, [fetchAttendance])

  const submitReview = async (record, decision, reason = null) => {
    if (!record?.id || reviewingId) return

    setReviewingId(record.id)
    setReviewError('')
    setSuccess('')

    try {
      const { data, error: functionError } = await supabase.functions.invoke(
        REVIEW_FUNCTION,
        {
          body: {
            attendanceId: record.id,
            decision,
            reason: decision === 'rejected' ? reason.trim() : null,
          },
        }
      )

      if (functionError) {
        throw new Error(await getFunctionErrorMessage(functionError))
      }

      if (!data?.success) {
        throw new Error(
          data?.error || 'The attendance review could not be completed.'
        )
      }

      setSuccess(
        decision === 'approved'
          ? 'Attendance approved successfully.'
          : 'Attendance rejected successfully.'
      )

      setRejectRecord(null)
      setRejectionReason('')

      await fetchAttendance()
    } catch (reviewSubmitError) {
      console.error('Attendance review error:', reviewSubmitError)

      setReviewError(
        reviewSubmitError.message ||
          'Unable to review attendance. Please try again.'
      )
    } finally {
      setReviewingId(null)
    }
  }

  const handleApprove = async (record) => {
    await submitReview(record, 'approved')
  }

  const openRejectModal = (record) => {
    setReviewError('')
    setRejectionReason('')
    setRejectRecord(record)
  }

  const handleReject = async () => {
    if (!rejectRecord || !rejectionReason.trim()) return

    await submitReview(
      rejectRecord,
      'rejected',
      rejectionReason.trim()
    )
  }

  const statistics = useMemo(() => ({
    total: attendance.length,
    pending: attendance.filter(
      (item) => item.status?.toLowerCase() === 'pending'
    ).length,
    approved: attendance.filter(
      (item) => item.status?.toLowerCase() === 'approved'
    ).length,
    rejected: attendance.filter(
      (item) => item.status?.toLowerCase() === 'rejected'
    ).length,
  }), [attendance])

  const filteredAttendance = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase()

    return attendance.filter((item) => {
      const memberName = item.member?.full_name || ''
      const memberCode = item.member?.member_code || ''
      const status = item.status?.toLowerCase() || ''

      const matchesSearch =
        !normalizedSearch ||
        memberName.toLowerCase().includes(normalizedSearch) ||
        memberCode.toLowerCase().includes(normalizedSearch) ||
        item.original_filename?.toLowerCase().includes(normalizedSearch) ||
        item.member_response?.toLowerCase().includes(normalizedSearch) ||
        item.member_note?.toLowerCase().includes(normalizedSearch)

      const matchesStatus =
        statusFilter === 'all' || status === statusFilter

      const matchesFromDate =
        !fromDate || item.attendance_date >= fromDate

      const matchesToDate =
        !toDate || item.attendance_date <= toDate

      return (
        matchesSearch &&
        matchesStatus &&
        matchesFromDate &&
        matchesToDate
      )
    })
  }, [attendance, search, statusFilter, fromDate, toDate])

  const totalPages = Math.max(
    1,
    Math.ceil(filteredAttendance.length / PAGE_SIZE)
  )

  const currentPage = Math.min(page, totalPages)

  const paginatedAttendance = useMemo(() => {
    const startIndex = (currentPage - 1) * PAGE_SIZE

    return filteredAttendance.slice(
      startIndex,
      startIndex + PAGE_SIZE
    )
  }, [filteredAttendance, currentPage])

  const handleViewProof = async (record) => {
    setProofError('')

    if (!record.proof_path) {
      setProofError('No proof file is attached to this attendance record.')
      return
    }

    if (record.proof_deleted_at) {
      setProofError('The proof file has already been deleted.')
      return
    }

    setProofLoadingId(record.id)

    try {
      const { data, error: storageError } = await supabase.storage
        .from(STORAGE_BUCKET)
        .createSignedUrl(record.proof_path, 60)

      if (storageError) throw storageError

      if (!data?.signedUrl) {
        throw new Error('Unable to generate a secure proof link.')
      }

      setSelectedProof({
        url: data.signedUrl,
        filename: record.original_filename || 'Attendance proof',
        mimeType: record.mime_type,
        fileSize: record.file_size_bytes,
      })
    } catch (proofFetchError) {
      console.error('Proof viewing error:', proofFetchError)

      setProofError(
        proofFetchError.message ||
          'Unable to open proof. Please check storage permissions.'
      )
    } finally {
      setProofLoadingId(null)
    }
  }

  const clearFilters = () => {
    setSearch('')
    setStatusFilter('all')
    setFromDate('')
    setToDate('')
    setPage(1)
  }

  const hasFilters =
    search.trim() !== '' ||
    statusFilter !== 'all' ||
    fromDate !== '' ||
    toDate !== ''

  const firstRecord =
    filteredAttendance.length === 0
      ? 0
      : (currentPage - 1) * PAGE_SIZE + 1

  const lastRecord = Math.min(
    currentPage * PAGE_SIZE,
    filteredAttendance.length
  )

  return (
    <div className="mx-auto w-full max-w-[1500px] space-y-6">
      {/* Page heading */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.18em] text-[#A17A35]">
            <CalendarDays size={14} />
            Member Management
          </div>

          <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-[#123D2A] sm:text-3xl">
            Attendance Records
          </h1>

          <p className="mt-2 text-xs leading-5 text-gray-500 sm:text-sm">
            Monitor member attendance submissions and securely inspect uploaded proof.
          </p>
        </div>

        <button
          type="button"
          onClick={fetchAttendance}
          disabled={loading || Boolean(reviewingId)}
          className="inline-flex items-center justify-center gap-2 self-start rounded-xl border border-gray-200 bg-white px-4 py-3 text-xs font-bold text-[#174C35] shadow-sm transition hover:border-[#174C35]/30 hover:bg-green-50 disabled:cursor-not-allowed disabled:opacity-50 sm:self-center"
        >
          <RefreshCw
            size={15}
            className={loading ? 'animate-spin' : ''}
          />
          Refresh records
        </button>
      </div>

      {/* Statistics */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Total Submissions"
          value={statistics.total}
          description="All attendance records"
          icon={Users}
          iconClass="bg-green-50 text-[#174C35]"
        />

        <StatCard
          title="Pending Review"
          value={statistics.pending}
          description="Awaiting admin decision"
          icon={Clock3}
          iconClass="bg-amber-50 text-amber-600"
        />

        <StatCard
          title="Approved"
          value={statistics.approved}
          description="Successfully approved"
          icon={CheckCircle2}
          iconClass="bg-emerald-50 text-emerald-600"
        />

        <StatCard
          title="Rejected"
          value={statistics.rejected}
          description="Rejected submissions"
          icon={XCircle}
          iconClass="bg-red-50 text-red-600"
        />
      </div>

      {/* Messages */}
      {error && (
        <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <AlertCircle size={18} className="mt-0.5 shrink-0" />
          <p>{error}</p>
        </div>
      )}

      {reviewError && (
        <div className="flex items-start justify-between gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-xs text-red-700">
          <div className="flex items-start gap-2">
            <AlertCircle size={16} className="mt-0.5 shrink-0" />
            <p>{reviewError}</p>
          </div>
          <button
            type="button"
            onClick={() => setReviewError('')}
            aria-label="Dismiss review error"
          >
            <X size={15} />
          </button>
        </div>
      )}

      {success && (
        <div className="flex items-start justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-xs text-emerald-800">
          <div className="flex items-center gap-2">
            <CheckCircle2 size={16} className="shrink-0" />
            <p>{success}</p>
          </div>
          <button
            type="button"
            onClick={() => setSuccess('')}
            aria-label="Dismiss success message"
          >
            <X size={15} />
          </button>
        </div>
      )}

      {proofError && (
        <div className="flex items-start justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-800">
          <div className="flex items-start gap-2">
            <AlertCircle size={16} className="mt-0.5 shrink-0" />
            <p>{proofError}</p>
          </div>

          <button
            type="button"
            onClick={() => setProofError('')}
            aria-label="Dismiss proof error"
            className="shrink-0"
          >
            <X size={15} />
          </button>
        </div>
      )}

      {/* Filters */}
      <section className="rounded-2xl border border-gray-100 bg-white p-4 shadow-sm sm:p-5">
        <div className="mb-4 flex items-center gap-2">
          <Filter size={16} className="text-[#A17A35]" />
          <h2 className="text-sm font-bold text-[#123D2A]">
            Search and filters
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
          <div className="relative">
            <Search
              size={16}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
            />

            <input
              type="text"
              value={search}
              onChange={(event) => {
                setSearch(event.target.value)
                setPage(1)
              }}
              placeholder="Search member, code or explanation..."
              className="h-11 w-full rounded-xl border border-gray-200 bg-gray-50 pl-10 pr-3 text-xs text-gray-700 outline-none transition placeholder:text-gray-400 focus:border-[#174C35] focus:bg-white focus:ring-2 focus:ring-[#174C35]/10"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(event) => {
              setStatusFilter(event.target.value)
              setPage(1)
            }}
            className="h-11 w-full rounded-xl border border-gray-200 bg-gray-50 px-3 text-xs text-gray-700 outline-none focus:border-[#174C35] focus:bg-white"
          >
            <option value="all">All statuses</option>
            <option value="pending">Pending</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
          </select>

          <div>
            <label className="mb-1 block text-[10px] font-semibold text-gray-500">
              From date
            </label>
            <input
              type="date"
              value={fromDate}
              max={toDate || undefined}
              onChange={(event) => {
                setFromDate(event.target.value)
                setPage(1)
              }}
              className="h-11 w-full rounded-xl border border-gray-200 bg-gray-50 px-3 text-xs text-gray-700 outline-none focus:border-[#174C35] focus:bg-white"
            />
          </div>

          <div>
            <label className="mb-1 block text-[10px] font-semibold text-gray-500">
              To date
            </label>
            <input
              type="date"
              value={toDate}
              min={fromDate || undefined}
              onChange={(event) => {
                setToDate(event.target.value)
                setPage(1)
              }}
              className="h-11 w-full rounded-xl border border-gray-200 bg-gray-50 px-3 text-xs text-gray-700 outline-none focus:border-[#174C35] focus:bg-white"
            />
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <p className="text-[11px] text-gray-400">
            Showing{' '}
            <span className="font-bold text-gray-600">
              {filteredAttendance.length}
            </span>{' '}
            matching records
          </p>

          {hasFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="text-[11px] font-bold text-[#174C35] transition hover:text-[#A17A35]"
            >
              Clear all filters
            </button>
          )}
        </div>
      </section>

      {/* Attendance records */}
      <section className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">
        <div className="flex flex-col gap-2 border-b border-gray-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div>
            <h2 className="text-sm font-bold text-[#123D2A]">
              All attendance submissions
            </h2>
            <p className="mt-1 text-[10px] text-gray-400">
              Inspect evidence, member explanations and review pending submissions.
            </p>
          </div>

          <span className="w-fit rounded-lg bg-green-50 px-3 py-2 text-[10px] font-bold text-[#174C35]">
            {filteredAttendance.length} records
          </span>
        </div>

        {loading ? (
          <div className="flex min-h-[300px] flex-col items-center justify-center px-5">
            <RefreshCw size={25} className="animate-spin text-[#174C35]" />
            <p className="mt-4 text-xs font-medium text-gray-500">
              Loading attendance records...
            </p>
          </div>
        ) : filteredAttendance.length === 0 ? (
          <div className="flex min-h-[300px] flex-col items-center justify-center px-5 text-center">
            <div className="flex size-14 items-center justify-center rounded-2xl bg-gray-50 text-gray-400">
              <CalendarDays size={25} />
            </div>

            <h3 className="mt-4 text-sm font-bold text-gray-700">
              No attendance records found
            </h3>

            <p className="mt-2 max-w-sm text-xs leading-5 text-gray-400">
              {attendance.length === 0
                ? 'Attendance submissions will appear here when members submit their records.'
                : 'Try changing your search or filters to find attendance records.'}
            </p>

            {hasFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="mt-4 rounded-xl bg-[#174C35] px-4 py-2.5 text-xs font-bold text-white transition hover:bg-[#123D2A]"
              >
                Clear filters
              </button>
            )}
          </div>
        ) : (
          <>
            {/* Desktop table */}
            <div className="hidden overflow-x-auto lg:block">
              <table className="w-full min-w-[1150px] text-left">
                <thead className="bg-[#F8FAF8]">
                  <tr className="border-b border-gray-100 text-[10px] font-bold uppercase tracking-wider text-gray-400">
                    <th className="px-6 py-4">Member / Explanation</th>
                    <th className="px-5 py-4">Attendance date</th>
                    <th className="px-5 py-4">Submitted</th>
                    <th className="px-5 py-4">Status</th>
                    <th className="px-5 py-4">Proof</th>
                    <th className="px-5 py-4">Proof action</th>
                    <th className="px-6 py-4 text-right">Review</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-gray-50">
                  {paginatedAttendance.map((record) => {
                    const isPending =
                      record.status?.toLowerCase() === 'pending'
                    const isReviewing = reviewingId === record.id

                    return (
                      <tr
                        key={record.id}
                        className="transition hover:bg-[#FAFCFA]"
                      >
                        <td className="max-w-[280px] px-6 py-4 align-top">
                          <div className="flex items-start gap-3">
                            <MemberAvatar name={record.member?.full_name} />

                            <div className="min-w-0">
                              <p className="max-w-[190px] truncate text-xs font-bold text-gray-800">
                                {record.member?.full_name || 'Unknown member'}
                              </p>
                              <p className="mt-1 text-[10px] text-gray-400">
                                {record.member?.member_code || 'No member code'}
                              </p>

                              <MemberExplanation record={record} />
                            </div>
                          </div>
                        </td>

                        <td className="px-5 py-4 text-xs font-semibold text-gray-700">
                          {formatDate(record.attendance_date)}
                        </td>

                        <td className="px-5 py-4 text-[11px] text-gray-500">
                          {formatDateTime(record.submitted_at)}
                        </td>

                        <td className="px-5 py-4">
                          <StatusBadge status={record.status} />
                        </td>

                        <td className="px-5 py-4">
                          {record.proof_deleted_at ? (
                            <span className="text-[10px] text-gray-400">
                              Deleted
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 text-[10px] text-gray-500">
                              {record.mime_type?.startsWith('image/') ? (
                                <ImageIcon size={14} />
                              ) : (
                                <FileText size={14} />
                              )}
                              {record.original_filename || 'Attached'}
                            </span>
                          )}
                        </td>

                        <td className="px-5 py-4">
                          <button
                            type="button"
                            onClick={() => handleViewProof(record)}
                            disabled={
                              proofLoadingId === record.id ||
                              !record.proof_path ||
                              Boolean(record.proof_deleted_at)
                            }
                            className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 px-3 py-2 text-[10px] font-bold text-[#174C35] transition hover:border-[#174C35]/30 hover:bg-green-50 disabled:cursor-not-allowed disabled:opacity-40"
                          >
                            {proofLoadingId === record.id ? (
                              <RefreshCw size={13} className="animate-spin" />
                            ) : (
                              <Eye size={13} />
                            )}
                            View proof
                          </button>
                        </td>

                        <td className="px-6 py-4">
                          {isPending ? (
                            <div className="flex justify-end gap-2">
                              <button
                                type="button"
                                onClick={() => handleApprove(record)}
                                disabled={Boolean(reviewingId)}
                                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2 text-[10px] font-bold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
                              >
                                {isReviewing ? (
                                  <RefreshCw size={12} className="animate-spin" />
                                ) : (
                                  <CheckCircle2 size={12} />
                                )}
                                Accept
                              </button>

                              <button
                                type="button"
                                onClick={() => openRejectModal(record)}
                                disabled={Boolean(reviewingId)}
                                className="inline-flex items-center gap-1.5 rounded-lg bg-red-50 px-3 py-2 text-[10px] font-bold text-red-700 transition hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-50"
                              >
                                <XCircle size={12} />
                                Reject
                              </button>
                            </div>
                          ) : (
                            <div className="flex justify-end">
                              <span className="text-[10px] text-gray-400">
                                Reviewed
                              </span>
                            </div>
                          )}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile and tablet cards */}
            <div className="grid grid-cols-1 gap-3 p-4 lg:hidden">
              {paginatedAttendance.map((record) => {
                const isPending =
                  record.status?.toLowerCase() === 'pending'
                const isReviewing = reviewingId === record.id

                return (
                  <article
                    key={record.id}
                    className="rounded-xl border border-gray-100 p-4 transition hover:border-[#174C35]/20"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex min-w-0 items-center gap-3">
                        <MemberAvatar name={record.member?.full_name} />

                        <div className="min-w-0">
                          <p className="truncate text-xs font-bold text-gray-800">
                            {record.member?.full_name || 'Unknown member'}
                          </p>
                          <p className="mt-1 text-[10px] text-gray-400">
                            {record.member?.member_code || 'No member code'}
                          </p>
                        </div>
                      </div>

                      <StatusBadge status={record.status} />
                    </div>

                    <MemberExplanation record={record} compact />

                    <div className="mt-4 grid grid-cols-2 gap-3 rounded-xl bg-gray-50 p-3">
                      <div>
                        <p className="text-[9px] font-semibold uppercase text-gray-400">
                          Attendance date
                        </p>
                        <p className="mt-1 text-[11px] font-bold text-gray-700">
                          {formatDate(record.attendance_date)}
                        </p>
                      </div>

                      <div>
                        <p className="text-[9px] font-semibold uppercase text-gray-400">
                          Submitted
                        </p>
                        <p className="mt-1 text-[11px] font-bold text-gray-700">
                          {formatDateTime(record.submitted_at)}
                        </p>
                      </div>
                    </div>

                    <div className="mt-3 flex items-center justify-between gap-3">
                      <div className="flex min-w-0 items-center gap-2 text-[10px] text-gray-500">
                        {record.mime_type?.startsWith('image/') ? (
                          <ImageIcon size={14} />
                        ) : (
                          <FileText size={14} />
                        )}

                        <span className="truncate">
                          {record.proof_deleted_at
                            ? 'Proof deleted'
                            : record.original_filename || 'Attached proof'}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleViewProof(record)}
                        disabled={
                          proofLoadingId === record.id ||
                          !record.proof_path ||
                          Boolean(record.proof_deleted_at)
                        }
                        className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-gray-200 px-3 py-2 text-[10px] font-bold text-[#174C35] transition hover:bg-green-50 disabled:opacity-40"
                      >
                        {proofLoadingId === record.id ? (
                          <RefreshCw size={12} className="animate-spin" />
                        ) : (
                          <Eye size={12} />
                        )}
                        View proof
                      </button>
                    </div>

                    {isPending && (
                      <div className="mt-4 grid grid-cols-2 gap-2 border-t border-gray-100 pt-3">
                        <button
                          type="button"
                          onClick={() => handleApprove(record)}
                          disabled={Boolean(reviewingId)}
                          className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-3 text-[11px] font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
                        >
                          {isReviewing ? (
                            <RefreshCw size={13} className="animate-spin" />
                          ) : (
                            <CheckCircle2 size={13} />
                          )}
                          Accept
                        </button>

                        <button
                          type="button"
                          onClick={() => openRejectModal(record)}
                          disabled={Boolean(reviewingId)}
                          className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-red-50 px-3 py-3 text-[11px] font-bold text-red-700 hover:bg-red-100 disabled:opacity-50"
                        >
                          <XCircle size={13} />
                          Reject
                        </button>
                      </div>
                    )}

                    {!isPending && record.rejection_reason && (
                      <div className="mt-3 rounded-lg bg-red-50 p-3 text-[10px] text-red-700">
                        <p className="font-bold">Rejection reason</p>
                        <p className="mt-1 whitespace-pre-wrap break-words">
                          {record.rejection_reason}
                        </p>
                      </div>
                    )}
                  </article>
                )
              })}
            </div>

            {/* Pagination */}
            <div className="flex flex-col gap-3 border-t border-gray-100 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
              <p className="text-[10px] text-gray-400">
                Showing{' '}
                <span className="font-bold text-gray-700">
                  {firstRecord}-{lastRecord}
                </span>{' '}
                of{' '}
                <span className="font-bold text-gray-700">
                  {filteredAttendance.length}
                </span>{' '}
                records
              </p>

              <div className="flex items-center justify-between gap-2 sm:justify-end">
                <button
                  type="button"
                  onClick={() => setPage((current) => Math.max(1, current - 1))}
                  disabled={currentPage === 1}
                  className="flex size-9 items-center justify-center rounded-lg border border-gray-200 text-gray-600 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-30"
                  aria-label="Previous page"
                >
                  <ChevronLeft size={16} />
                </button>

                <span className="min-w-[90px] text-center text-[10px] font-semibold text-gray-500">
                  Page {currentPage} of {totalPages}
                </span>

                <button
                  type="button"
                  onClick={() =>
                    setPage((current) => Math.min(totalPages, current + 1))
                  }
                  disabled={currentPage === totalPages}
                  className="flex size-9 items-center justify-center rounded-lg border border-gray-200 text-gray-600 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-30"
                  aria-label="Next page"
                >
                  <ChevronRight size={16} />
                </button>
              </div>
            </div>
          </>
        )}
      </section>

      {/* Rejection dialog */}
      <RejectModal
        record={rejectRecord}
        reason={rejectionReason}
        setReason={setRejectionReason}
        onClose={() => {
          if (!reviewingId) {
            setRejectRecord(null)
            setRejectionReason('')
          }
        }}
        onSubmit={handleReject}
        submitting={Boolean(reviewingId)}
      />

      {/* Proof viewer */}
      <ProofViewer
        proof={selectedProof}
        onClose={() => setSelectedProof(null)}
      />
    </div>
  )
}
