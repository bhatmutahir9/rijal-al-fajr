
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  ShieldCheck,
  CalendarDays,
  Clock3,
  CheckCircle2,
  XCircle,
  LogOut,
  RefreshCw,
  UserRound,
  AlertCircle,
  ChevronRight,
  Upload,
  FileText,
  Check,
  X,
  MessageSquare,
  Send,
} from 'lucide-react'

import { supabase } from '../../lib/supabase'
import { useAuth } from '../../context/useAuth'

const MAX_FILE_SIZE = 2 * 1024 * 1024

const ALLOWED_TYPES = [
  'application/pdf',
  'image/jpeg',
  'image/png',
]

const formatDate = (value) => {
  if (!value) return '—'

  return new Date(value).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

const getLocalDate = () => {
  const date = new Date()
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')

  return `${year}-${month}-${day}`
}

const formatFileSize = (bytes) => {
  if (bytes < 1024) return `${bytes} B`
  return `${(bytes / 1024 / 1024).toFixed(2)} MB`
}

const getSha256 = async (file) => {
  const buffer = await file.arrayBuffer()
  const hashBuffer = await crypto.subtle.digest('SHA-256', buffer)

  return Array.from(new Uint8Array(hashBuffer))
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('')
}

const statusStyles = {
  pending: 'bg-amber-50 text-[#A17A35] ring-amber-200',
  approved: 'bg-green-50 text-[#123D2A] ring-green-200',
  rejected: 'bg-red-50 text-red-700 ring-red-200',
}

function StatCard({ title, value, icon: Icon, description }) {
  return (
    <div className="rounded-2xl border border-gray-200/80 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs font-medium text-gray-500">{title}</p>
          <h3 className="mt-3 text-3xl font-bold tracking-tight text-[#123D2A]">
            {value}
          </h3>
        </div>

        <div className="flex size-12 items-center justify-center rounded-xl border border-[#D6B56D]/30 bg-[#D6B56D]/10 text-[#A17A35]">
          <Icon size={21} />
        </div>
      </div>

      <p className="mt-3 text-xs text-gray-400">{description}</p>
    </div>
  )
}

function validateProofFile(file) {
  if (!file) return 'Please choose an attendance proof file.'

  if (!ALLOWED_TYPES.includes(file.type)) {
    return 'Please select a PDF, JPG, or PNG file.'
  }

  if (file.size === 0 || file.size > MAX_FILE_SIZE) {
    return 'The selected file must be between 1 byte and 2 MB.'
  }

  return ''
}

function createStorageFilename(file, attendanceDate) {
  const safeFilename = file.name
    .replace(/[^a-zA-Z0-9._-]/g, '_')
    .slice(-100)

  return `${attendanceDate}-${crypto.randomUUID()}-${safeFilename}`
}

export default function MemberDashboard() {
  const { user, profile, signOut } = useAuth()
  const navigate = useNavigate()

  const [attendance, setAttendance] = useState([])
  const [loading, setLoading] = useState(true)
  const [refreshKey, setRefreshKey] = useState(0)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [signingOut, setSigningOut] = useState(false)

  // New attendance form.
  const [attendanceDate, setAttendanceDate] = useState(getLocalDate())
  const [selectedFile, setSelectedFile] = useState(null)
  const [memberNote, setMemberNote] = useState('')
  const [fileInputKey, setFileInputKey] = useState(0)
  const [submitting, setSubmitting] = useState(false)

  // Rejected attendance resubmission forms.
  const [resubmissionResponses, setResubmissionResponses] = useState({})
  const [resubmissionFiles, setResubmissionFiles] = useState({})
  const [resubmissionFileKeys, setResubmissionFileKeys] = useState({})
  const [resubmittingId, setResubmittingId] = useState(null)

  const isLoading = Boolean(user?.id) && loading

  // Load attendance records.
  useEffect(() => {
    let active = true

    if (!user?.id) {
      return () => {
        active = false
      }
    }

    const loadAttendance = async () => {
      try {
        const { data, error: fetchError } = await supabase
          .from('attendance')
          .select(`
            id,
            attendance_date,
            submitted_at,
            status,
            rejection_reason,
            member_note,
            member_response,
            resubmission_count
          `)
          .eq('member_id', user.id)
          .order('attendance_date', { ascending: false })

        if (fetchError) throw fetchError

        if (active) {
          setAttendance(data || [])
          setError('')
        }
      } catch (err) {
        console.error('Member dashboard error:', err)

        if (active) {
          setError(err.message || 'Unable to load attendance records.')
        }
      } finally {
        if (active) {
          setLoading(false)
        }
      }
    }

    loadAttendance()

    return () => {
      active = false
    }
  }, [user?.id, refreshKey])

  const handleRefresh = () => {
    if (!user?.id) return

    setLoading(true)
    setRefreshKey((current) => current + 1)
  }

  const handleFileChange = (event) => {
    setError('')
    setSuccess('')

    const file = event.target.files?.[0]

    if (!file) {
      setSelectedFile(null)
      return
    }

    const validationError = validateProofFile(file)

    if (validationError) {
      setSelectedFile(null)
      setFileInputKey((current) => current + 1)
      setError(validationError)
      return
    }

    setSelectedFile(file)
  }

  const handleResubmissionFileChange = (attendanceId, event) => {
    setError('')
    setSuccess('')

    const file = event.target.files?.[0]

    if (!file) {
      setResubmissionFiles((current) => ({
        ...current,
        [attendanceId]: null,
      }))
      return
    }

    const validationError = validateProofFile(file)

    if (validationError) {
      setResubmissionFiles((current) => ({
        ...current,
        [attendanceId]: null,
      }))

      setResubmissionFileKeys((current) => ({
        ...current,
        [attendanceId]: (current[attendanceId] || 0) + 1,
      }))

      setError(validationError)
      return
    }

    setResubmissionFiles((current) => ({
      ...current,
      [attendanceId]: file,
    }))
  }

  // Submit a new attendance record.
  const handleAttendanceSubmit = async (event) => {
    event.preventDefault()

    if (submitting) return

    setError('')
    setSuccess('')

    if (!user?.id) {
      setError('Your session has expired. Please sign in again.')
      return
    }

    if (
      profile?.role !== 'member' ||
      profile?.account_status !== 'active'
    ) {
      setError('Only active members can submit attendance.')
      return
    }

    if (!attendanceDate) {
      setError('Please select an attendance date.')
      return
    }

    if (attendanceDate > getLocalDate()) {
      setError('Future attendance dates are not allowed.')
      return
    }

    const validationError = validateProofFile(selectedFile)

    if (validationError) {
      setError(validationError)
      return
    }

    if (memberNote.trim().length > 2000) {
      setError('Your explanation cannot exceed 2000 characters.')
      return
    }

    setSubmitting(true)

    let uploadedPath = null

    try {
      // Check whether a record already exists for this date.
      const { data: existingRecord, error: checkError } = await supabase
        .from('attendance')
        .select('id')
        .eq('member_id', user.id)
        .eq('attendance_date', attendanceDate)
        .maybeSingle()

      if (checkError) throw checkError

      if (existingRecord) {
        throw new Error(
          'You already have an attendance submission for this date. If it was rejected, use the resubmission section below.'
        )
      }

      const originalFilename = selectedFile.name
      const objectPath = `${user.id}/${createStorageFilename(
        selectedFile,
        attendanceDate
      )}`

      const proofSha256 = await getSha256(selectedFile)

      const { error: uploadError } = await supabase.storage
        .from('attendance-proofs')
        .upload(objectPath, selectedFile, {
          cacheControl: '3600',
          upsert: false,
          contentType: selectedFile.type,
        })

      if (uploadError) throw uploadError

      uploadedPath = objectPath

      const { error: insertError } = await supabase
        .from('attendance')
        .insert({
          member_id: user.id,
          attendance_date: attendanceDate,
          status: 'pending',
          proof_path: uploadedPath,
          original_filename: originalFilename,
          mime_type: selectedFile.type,
          file_size_bytes: selectedFile.size,
          proof_sha256: proofSha256,
          member_note: memberNote.trim() || null,
        })

      if (insertError) {
        if (insertError.code === '23505') {
          throw new Error(
            'Attendance for this date has already been submitted.'
          )
        }

        throw insertError
      }

      setSuccess('Your attendance proof has been submitted successfully.')
      setSelectedFile(null)
      setMemberNote('')
      setFileInputKey((current) => current + 1)
      setAttendanceDate(getLocalDate())

      setLoading(true)
      setRefreshKey((current) => current + 1)
    } catch (err) {
      console.error('Attendance submission error:', err)

      let message = err.message || 'Unable to submit attendance.'

      if (uploadedPath) {
        message +=
          ' The proof file was uploaded, but the attendance record could not be saved. Please contact an administrator so the file can be checked.'
      }

      setError(message)
    } finally {
      setSubmitting(false)
    }
  }

  // Resubmit an attendance record previously rejected by an administrator.
  const handleResubmission = async (event, item) => {
    event.preventDefault()

    if (resubmittingId) return

    setError('')
    setSuccess('')

    if (!user?.id) {
      setError('Your session has expired. Please sign in again.')
      return
    }

    if (
      profile?.role !== 'member' ||
      profile?.account_status !== 'active'
    ) {
      setError('Only active members can resubmit attendance.')
      return
    }

    if (item.status !== 'rejected') {
      setError('Only rejected attendance can be resubmitted.')
      return
    }

    const response = (resubmissionResponses[item.id] || '').trim()
    const replacementFile = resubmissionFiles[item.id]

    if (!response) {
      setError('Please write a response to the administrator.')
      return
    }

    if (response.length > 2000) {
      setError('Your response cannot exceed 2000 characters.')
      return
    }

    const validationError = validateProofFile(replacementFile)

    if (validationError) {
      setError(validationError)
      return
    }

    setResubmittingId(item.id)

    let uploadedPath = null

    try {
      const originalFilename = replacementFile.name

      const objectPath = `${user.id}/${createStorageFilename(
        replacementFile,
        item.attendance_date
      )}`

      const proofSha256 = await getSha256(replacementFile)

      const { error: uploadError } = await supabase.storage
        .from('attendance-proofs')
        .upload(objectPath, replacementFile, {
          cacheControl: '3600',
          upsert: false,
          contentType: replacementFile.type,
        })

      if (uploadError) throw uploadError

      uploadedPath = objectPath

      // The database function checks ownership, active account,
      // rejected status, and all replacement proof metadata.
      const { data, error: rpcError } = await supabase.rpc(
        'resubmit_attendance',
        {
          p_attendance_id: item.id,
          p_member_response: response,
          p_proof_path: objectPath,
          p_original_filename: originalFilename,
          p_mime_type: replacementFile.type,
          p_file_size_bytes: replacementFile.size,
          p_proof_sha256: proofSha256,
        }
      )

      if (rpcError) throw rpcError

      if (!data?.success) {
        throw new Error('The resubmission could not be confirmed.')
      }

      setSuccess(
        'Your response and replacement proof have been submitted. Your attendance is pending administrator review.'
      )

      setResubmissionResponses((current) => ({
        ...current,
        [item.id]: '',
      }))

      setResubmissionFiles((current) => ({
        ...current,
        [item.id]: null,
      }))

      setResubmissionFileKeys((current) => ({
        ...current,
        [item.id]: (current[item.id] || 0) + 1,
      }))

      setLoading(true)
      setRefreshKey((current) => current + 1)
    } catch (err) {
      console.error('Attendance resubmission error:', err)

      let message = err.message || 'Unable to resubmit attendance.'

      if (uploadedPath) {
        message +=
          ' The replacement proof was uploaded, but the resubmission was not saved. Please contact an administrator so the uploaded file can be checked.'
      }

      setError(message)
    } finally {
      setResubmittingId(null)
    }
  }

  const handleSignOut = async () => {
    if (signingOut) return

    setSigningOut(true)

    try {
      const { error: logoutError } = await signOut()

      if (logoutError) throw logoutError

      navigate('/login', { replace: true })
    } catch (err) {
      setError(err.message || 'Unable to sign out.')
      setSigningOut(false)
    }
  }

  const stats = {
    total: attendance.length,
    pending: attendance.filter((item) => item.status === 'pending').length,
    approved: attendance.filter((item) => item.status === 'approved').length,
    rejected: attendance.filter((item) => item.status === 'rejected').length,
  }

  const firstName =
    profile?.full_name?.trim().split(/\s+/)[0] || 'Member'

  const alreadySubmitted = attendance.some(
    (item) => item.attendance_date === attendanceDate
  )

  return (
    <div className="space-y-7">
      {/* Page heading */}
      <section className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs text-gray-400">
            <span>Rijal Al Fajr</span>
            <ChevronRight size={12} />
            <span className="font-semibold text-[#A17A35]">Dashboard</span>
          </div>

          <h1 className="mt-3 text-2xl font-bold tracking-tight text-[#123D2A] sm:text-3xl">
            Member Dashboard
          </h1>

          <p className="mt-2 text-sm text-gray-500">
            Welcome back, {firstName}. Here's your account overview.
          </p>
        </div>

        <button
          type="button"
          onClick={handleRefresh}
          disabled={isLoading || submitting || Boolean(resubmittingId)}
          className="flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-xs font-semibold text-[#123D2A] shadow-sm transition hover:border-[#D6B56D] hover:bg-[#D6B56D]/10 disabled:opacity-50"
        >
          <RefreshCw
            size={15}
            className={isLoading ? 'animate-spin' : ''}
          />
          Refresh
        </button>
      </section>

      {/* Welcome banner */}
      <section className="relative overflow-hidden rounded-2xl bg-[#123D2A] p-6 text-white shadow-sm sm:p-8">
        <div className="relative z-10">
          <div className="flex items-center gap-2 text-xs font-semibold tracking-[0.18em] text-[#E5C77F]">
            <ShieldCheck size={16} />
            MEMBER PORTAL
          </div>

          <h2 className="mt-4 text-2xl font-bold sm:text-3xl">
            Assalamu Alaikum, {firstName}
          </h2>

          <p className="mt-3 max-w-xl text-sm leading-6 text-green-50/70">
            Welcome to your Rijal Al Fajr member workspace.
            Keep track of your attendance and account activity.
          </p>

          <div className="mt-6 inline-flex items-center gap-3 rounded-xl border border-white/15 bg-white/10 px-4 py-3">
            <div className="flex size-9 items-center justify-center rounded-lg bg-[#D6B56D]/15 text-[#E5C77F]">
              <UserRound size={18} />
            </div>

            <div>
              <p className="text-[10px] text-green-50/60">
                YOUR MEMBER CODE
              </p>
              <p className="mt-1 text-sm font-bold tracking-wider text-[#E5C77F]">
                {profile?.member_code || 'Loading...'}
              </p>
            </div>
          </div>
        </div>

        <div className="pointer-events-none absolute -right-16 -top-28 size-80 rounded-full border-[35px] border-white/5" />
        <div className="pointer-events-none absolute -bottom-40 right-32 size-72 rounded-full border-[30px] border-[#D6B56D]/10" />
      </section>

      {/* Error message */}
      {error && (
        <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <AlertCircle size={18} className="mt-0.5 shrink-0" />
          <div className="min-w-0 flex-1">
            <p className="font-semibold">Something went wrong</p>
            <p className="mt-1 break-words">{error}</p>
          </div>
          <button
            type="button"
            onClick={() => setError('')}
            aria-label="Dismiss error"
            className="rounded-lg p-1 transition hover:bg-red-100"
          >
            <X size={16} />
          </button>
        </div>
      )}

      {/* Success message */}
      {success && (
        <div className="flex items-start gap-3 rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-800">
          <CheckCircle2 size={18} className="mt-0.5 shrink-0" />
          <div className="min-w-0 flex-1">
            <p className="font-semibold">Submission successful</p>
            <p className="mt-1">{success}</p>
          </div>
          <button
            type="button"
            onClick={() => setSuccess('')}
            aria-label="Dismiss success message"
            className="rounded-lg p-1 transition hover:bg-green-100"
          >
            <X size={16} />
          </button>
        </div>
      )}

      {/* New attendance submission */}
      <section className="overflow-hidden rounded-2xl border border-gray-200/80 bg-white shadow-sm">
        <div className="flex items-center justify-between gap-3 border-b border-gray-100 px-5 py-5 sm:px-6">
          <div>
            <h2 className="text-base font-bold text-[#123D2A]">
              Submit Attendance
            </h2>
            <p className="mt-1 text-xs text-gray-400">
              Submit your attendance date, explanation and supporting proof
            </p>
          </div>

          <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#D6B56D]/10 text-[#A17A35]">
            <Upload size={19} />
          </div>
        </div>

        <form
          onSubmit={handleAttendanceSubmit}
          className="space-y-5 p-5 sm:p-6"
        >
          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label
                htmlFor="attendance-date"
                className="mb-2 block text-xs font-semibold text-gray-600"
              >
                Attendance Date
              </label>

              <input
                id="attendance-date"
                type="date"
                value={attendanceDate}
                max={getLocalDate()}
                onChange={(event) => {
                  setAttendanceDate(event.target.value)
                  setError('')
                  setSuccess('')
                }}
                disabled={submitting}
                required
                className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm text-gray-700 outline-none transition focus:border-[#A17A35] focus:ring-2 focus:ring-[#D6B56D]/20 disabled:bg-gray-50"
              />

              <p className="mt-2 text-[11px] text-gray-400">
                Future dates cannot be submitted.
              </p>
            </div>

            <div>
              <label className="mb-2 block text-xs font-semibold text-gray-600">
                Submission Status
              </label>

              <div className="flex min-h-[46px] items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3">
                <Clock3 size={16} className="text-[#A17A35]" />
                <span className="text-xs font-semibold text-[#A17A35]">
                  Pending admin review
                </span>
              </div>

              <p className="mt-2 text-[11px] text-gray-400">
                All new submissions require administrator approval.
              </p>
            </div>
          </div>

          <div>
            <label
              htmlFor="member-note"
              className="mb-2 block text-xs font-semibold text-gray-600"
            >
              Explanation / Additional Details
              <span className="ml-2 font-normal text-gray-400">
                Optional
              </span>
            </label>

            <textarea
              id="member-note"
              value={memberNote}
              onChange={(event) => setMemberNote(event.target.value)}
              maxLength={2000}
              rows={3}
              disabled={submitting}
              placeholder="Explain if you were late, away from your usual location, or have any additional details for the administrator..."
              className="w-full resize-y rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm text-gray-700 outline-none transition placeholder:text-gray-400 focus:border-[#A17A35] focus:ring-2 focus:ring-[#D6B56D]/20 disabled:bg-gray-50"
            />

            <p className="mt-1 text-right text-[11px] text-gray-400">
              {memberNote.length}/2000 characters
            </p>
          </div>

          <div>
            <label
              htmlFor="attendance-proof"
              className="mb-2 block text-xs font-semibold text-gray-600"
            >
              Attendance Proof
            </label>

            <label
              htmlFor="attendance-proof"
              className={`flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-5 py-8 text-center transition ${
                selectedFile
                  ? 'border-[#A17A35]/50 bg-[#D6B56D]/5'
                  : 'border-gray-200 bg-gray-50/70 hover:border-[#D6B56D] hover:bg-[#D6B56D]/5'
              } ${submitting ? 'pointer-events-none opacity-60' : ''}`}
            >
              <div className="flex size-12 items-center justify-center rounded-xl bg-white text-[#A17A35] shadow-sm">
                {selectedFile ? (
                  <FileText size={22} />
                ) : (
                  <Upload size={22} />
                )}
              </div>

              {selectedFile ? (
                <>
                  <p className="mt-4 max-w-full break-all text-sm font-semibold text-[#123D2A]">
                    {selectedFile.name}
                  </p>
                  <p className="mt-1 text-xs text-gray-400">
                    {formatFileSize(selectedFile.size)}
                  </p>
                  <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-[#A17A35]">
                    <Check size={14} />
                    File selected
                  </span>
                </>
              ) : (
                <>
                  <p className="mt-4 text-sm font-semibold text-[#123D2A]">
                    Click to upload your proof
                  </p>
                  <p className="mt-1 text-xs text-gray-400">
                    PDF, JPG or PNG · Maximum size 2 MB
                  </p>
                </>
              )}
            </label>

            <input
              key={fileInputKey}
              id="attendance-proof"
              type="file"
              accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
              onChange={handleFileChange}
              disabled={submitting}
              className="sr-only"
            />
          </div>

          {alreadySubmitted && (
            <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
              <AlertCircle size={16} className="mt-0.5 shrink-0" />
              <p>
                You already have an attendance submission for this date.
                If it was rejected, use its resubmission section below.
              </p>
            </div>
          )}

          <div className="flex flex-col justify-between gap-3 border-t border-gray-100 pt-5 sm:flex-row sm:items-center">
            <p className="text-[11px] leading-5 text-gray-400">
              Your proof is stored privately and can only be accessed by
              authorized administrators.
            </p>

            <button
              type="submit"
              disabled={
                submitting ||
                isLoading ||
                alreadySubmitted ||
                !selectedFile ||
                profile?.role !== 'member' ||
                profile?.account_status !== 'active'
              }
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-[#123D2A] px-5 py-3 text-xs font-bold text-white shadow-sm transition hover:bg-[#194F37] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {submitting ? (
                <>
                  <RefreshCw size={15} className="animate-spin" />
                  Submitting...
                </>
              ) : (
                <>
                  <Upload size={15} />
                  Submit Attendance
                </>
              )}
            </button>
          </div>
        </form>
      </section>

      {/* Attendance statistics */}
      <section>
        <div className="mb-5">
          <h2 className="text-lg font-bold text-[#123D2A]">
            Attendance Overview
          </h2>
          <p className="mt-1 text-xs text-gray-400">
            A summary of your attendance activity
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            title="Total Submissions"
            value={isLoading ? '—' : stats.total}
            icon={CalendarDays}
            description="All your attendance records"
          />

          <StatCard
            title="Pending Reviews"
            value={isLoading ? '—' : stats.pending}
            icon={Clock3}
            description="Awaiting admin approval"
          />

          <StatCard
            title="Approved"
            value={isLoading ? '—' : stats.approved}
            icon={CheckCircle2}
            description="Successfully approved records"
          />

          <StatCard
            title="Rejected"
            value={isLoading ? '—' : stats.rejected}
            icon={XCircle}
            description="Records requiring attention"
          />
        </div>
      </section>

      {/* Recent attendance and resubmission */}
      <section className="overflow-hidden rounded-2xl border border-gray-200/80 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-gray-100 px-5 py-5 sm:px-6">
          <div>
            <h2 className="text-base font-bold text-[#123D2A]">
              Recent Attendance
            </h2>
            <p className="mt-1 text-xs text-gray-400">
              View your submissions and respond to rejected attendance
            </p>
          </div>

          <div className="flex size-10 items-center justify-center rounded-xl bg-[#D6B56D]/10 text-[#A17A35]">
            <CalendarDays size={19} />
          </div>
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center gap-3 py-14 text-sm text-gray-400">
            <RefreshCw size={17} className="animate-spin" />
            Loading attendance...
          </div>
        ) : attendance.length === 0 ? (
          <div className="px-5 py-14 text-center">
            <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-[#F7F8F5] text-[#A17A35]">
              <CalendarDays size={25} />
            </div>

            <h3 className="mt-4 text-sm font-bold text-[#123D2A]">
              No attendance records yet
            </h3>

            <p className="mt-2 text-xs text-gray-400">
              Your attendance submissions will appear here.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-gray-100">
            {attendance.slice(0, 5).map((item) => (
              <div key={item.id} className="px-5 py-5 sm:px-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="flex size-10 items-center justify-center rounded-xl bg-[#D6B56D]/10 text-[#A17A35]">
                      <CalendarDays size={18} />
                    </div>

                    <div>
                      <p className="text-sm font-semibold text-[#172019]">
                        {formatDate(item.attendance_date)}
                      </p>
                      <p className="mt-1 text-[11px] text-gray-400">
                        Submitted {formatDate(item.submitted_at)}
                      </p>
                    </div>
                  </div>

                  <span
                    className={`rounded-full px-3 py-1.5 text-[10px] font-bold capitalize ring-1 ${
                      statusStyles[item.status] ||
                      'bg-gray-50 text-gray-600 ring-gray-200'
                    }`}
                  >
                    {item.status}
                  </span>
                </div>

                {item.member_note && (
                  <div className="mt-4 rounded-xl border border-gray-100 bg-gray-50 p-3">
                    <p className="flex items-center gap-2 text-[11px] font-bold text-gray-600">
                      <MessageSquare size={13} />
                      Your explanation
                    </p>
                    <p className="mt-2 whitespace-pre-wrap text-xs leading-5 text-gray-600">
                      {item.member_note}
                    </p>
                  </div>
                )}

                {item.status === 'rejected' && (
                  <div className="mt-4 space-y-4">
                    <div className="rounded-xl border border-red-200 bg-red-50 p-4">
                      <p className="flex items-center gap-2 text-xs font-bold text-red-700">
                        <AlertCircle size={15} />
                        Administrator's rejection reason
                      </p>

                      <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-red-800">
                        {item.rejection_reason ||
                          'No rejection reason was provided. Please contact an administrator.'}
                      </p>
                    </div>

                    {item.member_response && (
                      <div className="rounded-xl border border-blue-200 bg-blue-50 p-4">
                        <p className="text-xs font-bold text-blue-800">
                          Your previous response
                        </p>
                        <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-blue-900">
                          {item.member_response}
                        </p>
                      </div>
                    )}

                    <form
                      onSubmit={(event) => handleResubmission(event, item)}
                      className="space-y-4 rounded-xl border border-[#D6B56D]/40 bg-[#D6B56D]/5 p-4"
                    >
                      <div>
                        <h3 className="text-sm font-bold text-[#123D2A]">
                          Respond and Resubmit
                        </h3>
                        <p className="mt-1 text-xs leading-5 text-gray-500">
                          Explain your situation and upload corrected or
                          additional proof for the administrator.
                        </p>
                      </div>

                      <div>
                        <label
                          htmlFor={`response-${item.id}`}
                          className="mb-2 block text-xs font-semibold text-gray-700"
                        >
                          Your response to the administrator
                        </label>

                        <textarea
                          id={`response-${item.id}`}
                          value={resubmissionResponses[item.id] || ''}
                          onChange={(event) =>
                            setResubmissionResponses((current) => ({
                              ...current,
                              [item.id]: event.target.value,
                            }))
                          }
                          maxLength={2000}
                          rows={3}
                          disabled={Boolean(resubmittingId)}
                          required
                          placeholder="Write your response to the rejection reason..."
                          className="w-full resize-y rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm text-gray-700 outline-none transition placeholder:text-gray-400 focus:border-[#A17A35] focus:ring-2 focus:ring-[#D6B56D]/20 disabled:bg-gray-50"
                        />

                        <p className="mt-1 text-right text-[11px] text-gray-400">
                          {(resubmissionResponses[item.id] || '').length}/2000
                          characters
                        </p>
                      </div>

                      <div>
                        <label
                          htmlFor={`replacement-proof-${item.id}`}
                          className="mb-2 block text-xs font-semibold text-gray-700"
                        >
                          Replacement Attendance Proof
                        </label>

                        <label
                          htmlFor={`replacement-proof-${item.id}`}
                          className="flex cursor-pointer items-center gap-3 rounded-xl border-2 border-dashed border-gray-200 bg-white p-4 transition hover:border-[#D6B56D]"
                        >
                          <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-[#D6B56D]/10 text-[#A17A35]">
                            <FileText size={19} />
                          </div>

                          <div className="min-w-0">
                            {resubmissionFiles[item.id] ? (
                              <>
                                <p className="break-all text-xs font-semibold text-[#123D2A]">
                                  {resubmissionFiles[item.id].name}
                                </p>
                                <p className="mt-1 text-[11px] text-gray-400">
                                  {formatFileSize(
                                    resubmissionFiles[item.id].size
                                  )}
                                </p>
                              </>
                            ) : (
                              <>
                                <p className="text-xs font-semibold text-[#123D2A]">
                                  Choose replacement proof
                                </p>
                                <p className="mt-1 text-[11px] text-gray-400">
                                  PDF, JPG or PNG · Maximum 2 MB
                                </p>
                              </>
                            )}
                          </div>

                          <Upload
                            size={17}
                            className="ml-auto shrink-0 text-[#A17A35]"
                          />
                        </label>

                        <input
                          key={resubmissionFileKeys[item.id] || 0}
                          id={`replacement-proof-${item.id}`}
                          type="file"
                          accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
                          onChange={(event) =>
                            handleResubmissionFileChange(item.id, event)
                          }
                          disabled={Boolean(resubmittingId)}
                          className="sr-only"
                        />
                      </div>

                      <div className="flex flex-col justify-between gap-3 border-t border-[#D6B56D]/20 pt-4 sm:flex-row sm:items-center">
                        <p className="text-[11px] leading-5 text-gray-500">
                          Previous review details are retained in your
                          attendance history.
                        </p>

                        <button
                          type="submit"
                          disabled={
                            Boolean(resubmittingId) ||
                            !resubmissionFiles[item.id] ||
                            !(resubmissionResponses[item.id] || '').trim() ||
                            profile?.role !== 'member' ||
                            profile?.account_status !== 'active'
                          }
                          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-[#123D2A] px-5 py-3 text-xs font-bold text-white shadow-sm transition hover:bg-[#194F37] disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          {resubmittingId === item.id ? (
                            <>
                              <RefreshCw size={15} className="animate-spin" />
                              Resubmitting...
                            </>
                          ) : (
                            <>
                              <Send size={15} />
                              Resubmit Attendance
                            </>
                          )}
                        </button>
                      </div>
                    </form>
                  </div>
                )}

                {item.status === 'pending' && (
                  <p className="mt-3 flex items-center gap-2 text-[11px] text-amber-700">
                    <Clock3 size={13} />
                    Awaiting administrator review
                    {item.resubmission_count > 0 &&
                      ` · Resubmission ${item.resubmission_count}`}
                  </p>
                )}

                {item.status === 'approved' && (
                  <p className="mt-3 flex items-center gap-2 text-[11px] text-green-700">
                    <CheckCircle2 size={13} />
                    Your attendance has been approved.
                  </p>
                )}
              </div>
            ))}
          </div>
        )}

        {attendance.length > 5 && !isLoading && (
          <div className="border-t border-gray-100 px-5 py-4 text-center">
            <p className="text-[11px] text-gray-400">
              Showing your 5 most recent records
            </p>
          </div>
        )}
      </section>

      {/* Account information */}
      <section className="overflow-hidden rounded-2xl border border-gray-200/80 bg-white shadow-sm">
        <div className="flex items-center gap-3 border-b border-gray-100 px-5 py-5 sm:px-6">
          <div className="flex size-10 items-center justify-center rounded-xl bg-[#D6B56D]/10 text-[#A17A35]">
            <UserRound size={19} />
          </div>

          <div>
            <h2 className="text-base font-bold text-[#123D2A]">
              Account Information
            </h2>
            <p className="mt-1 text-xs text-gray-400">
              Your registered member details
            </p>
          </div>
        </div>

        <div className="grid gap-6 p-5 sm:grid-cols-2 sm:p-6">
          <div>
            <p className="text-[10px] font-semibold tracking-wider text-gray-400">
              FULL NAME
            </p>
            <p className="mt-2 text-sm font-semibold text-[#172019]">
              {profile?.full_name || '—'}
            </p>
          </div>

          <div>
            <p className="text-[10px] font-semibold tracking-wider text-gray-400">
              EMAIL ADDRESS
            </p>
            <p className="mt-2 break-all text-sm font-semibold text-[#172019]">
              {user?.email || '—'}
            </p>
          </div>

          <div>
            <p className="text-[10px] font-semibold tracking-wider text-gray-400">
              MEMBER CODE
            </p>
            <p className="mt-2 text-sm font-semibold text-[#172019]">
              {profile?.member_code || '—'}
            </p>
          </div>

          <div>
            <p className="text-[10px] font-semibold tracking-wider text-gray-400">
              ACCOUNT STATUS
            </p>

            <span className="mt-2 inline-flex rounded-full bg-green-50 px-3 py-1.5 text-[10px] font-bold capitalize text-[#123D2A] ring-1 ring-green-200">
              {profile?.account_status || '—'}
            </span>
          </div>
        </div>
      </section>

      {/* Sign out */}
      <div className="flex justify-end">
        <button
          type="button"
          onClick={handleSignOut}
          disabled={signingOut || submitting || Boolean(resubmittingId)}
          className="flex items-center gap-2 rounded-xl border border-red-200 bg-white px-4 py-3 text-xs font-semibold text-red-600 transition hover:bg-red-50 disabled:opacity-50"
        >
          <LogOut size={16} />
          {signingOut ? 'Signing out...' : 'Sign out'}
        </button>
      </div>
    </div>
  )
}
