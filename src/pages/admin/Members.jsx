
import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  Users,
  Search,
  RefreshCw,
  UserRound,
  ShieldCheck,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  X,
  Hash,
  Clock3,
  AlertCircle,
  UserCheck,
  UserX,
} from 'lucide-react'

import { supabase } from '../../lib/supabase'

const PAGE_SIZE = 10

function formatDate(date) {
  if (!date) return '—'

  return new Date(date).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

function getInitials(name = '') {
  return (
    name.trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase())
      .join('') || 'M'
  )
}

function StatusBadge({ status }) {
  const active = status === 'active'

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-semibold ${
        active
          ? 'bg-emerald-50 text-emerald-700'
          : 'bg-red-50 text-red-600'
      }`}
    >
      <span
        className={`size-1.5 rounded-full ${
          active ? 'bg-emerald-500' : 'bg-red-500'
        }`}
      />
      {active ? 'Active' : 'Inactive'}
    </span>
  )
}

function MemberAvatar({ name, large = false }) {
  return (
    <div
      className={`flex shrink-0 items-center justify-center rounded-2xl border border-[#D6B56D]/30 bg-[#F5EEDC] font-bold text-[#765A25] ${
        large ? 'size-16 text-xl' : 'size-11 text-sm'
      }`}
    >
      {getInitials(name)}
    </div>
  )
}

function MemberDetailsModal({ member, onClose }) {
  if (!member) return null

  return (
    <div
      className="fixed inset-0 z-[110] flex items-center justify-center bg-[#102A1D]/60 p-4 backdrop-blur-sm"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="member-details-title"
        className="max-h-[90dvh] w-full max-w-lg overflow-y-auto rounded-3xl bg-white shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-gray-100 px-6 py-5">
          <div>
            <p className="text-[10px] font-bold tracking-[0.18em] text-[#A17A35]">
              MEMBER PROFILE
            </p>
            <h2
              id="member-details-title"
              className="mt-1 text-lg font-bold text-[#123D2A]"
            >
              Member details
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close member details"
            className="flex size-9 items-center justify-center rounded-xl border border-gray-200 text-gray-500 transition hover:bg-gray-50"
          >
            <X size={18} />
          </button>
        </div>

        <div className="p-6">
          <div className="flex flex-col items-center rounded-2xl bg-[#F7F8F5] p-6 text-center">
            <MemberAvatar name={member.full_name} large />

            <h3 className="mt-4 text-xl font-bold text-[#123D2A]">
              {member.full_name || 'Unnamed member'}
            </h3>

            <p className="mt-1 text-xs text-gray-500">
              {member.member_code || 'No member code'}
            </p>

            <div className="mt-3">
              <StatusBadge status={member.account_status} />
            </div>
          </div>

          <div className="mt-6 space-y-4">
            <DetailRow
              icon={Hash}
              label="Member Code"
              value={member.member_code || 'Not assigned'}
            />

            <DetailRow
              icon={ShieldCheck}
              label="Account Role"
              value={member.role || 'Member'}
            />

            <DetailRow
              icon={UserRound}
              label="Account Status"
              value={member.account_status || 'Unknown'}
            />

            <DetailRow
              icon={CalendarDays}
              label="Registration Date"
              value={formatDate(member.created_at)}
            />

            <DetailRow
              icon={Clock3}
              label="Last Profile Update"
              value={formatDate(member.updated_at)}
            />
          </div>

          <button
            type="button"
            onClick={onClose}
            className="mt-7 w-full rounded-xl bg-[#123D2A] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#1B573C]"
          >
            Close profile
          </button>
        </div>
      </section>
    </div>
  )
}

function DetailRow({ icon: Icon, label, value }) {
  return (
    <div className="flex items-center gap-3">
      <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#F5F6F2] text-[#92702F]">
        <Icon size={17} />
      </div>

      <div className="min-w-0 flex-1">
        <p className="text-[10px] font-medium uppercase tracking-wider text-gray-400">
          {label}
        </p>
        <p className="mt-1 break-words text-sm font-semibold capitalize text-[#26352B]">
          {value}
        </p>
      </div>
    </div>
  )
}

export default function Members() {
  const [members, setMembers] = useState([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [selectedMember, setSelectedMember] = useState(null)
  const [currentPage, setCurrentPage] = useState(1)

  const fetchMembers = useCallback(async (isRefresh = false) => {
    if (isRefresh) {
      setRefreshing(true)
    } else {
      setLoading(true)
    }

    setError('')

    try {
      const { data, error: fetchError } = await supabase
        .from('profiles')
        .select('user_id, full_name, member_code, role, account_status, created_at, updated_at')
        .eq('role', 'member')
        .order('created_at', { ascending: false })

      if (fetchError) throw fetchError

      setMembers(data || [])
    } catch (err) {
      console.error('Members fetch error:', err)
      setError(err.message || 'Unable to load members. Please try again.')
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [])
useEffect(() => {
  const timer = setTimeout(() => {
    fetchMembers()
  }, 0)

  return () => clearTimeout(timer)
}, [fetchMembers])
  const filteredMembers = useMemo(() => {
    const query = search.trim().toLowerCase()

    return members.filter((member) => {
      const matchesSearch =
        !query ||
        member.full_name?.toLowerCase().includes(query) ||
        member.member_code?.toLowerCase().includes(query)

      const matchesStatus =
        statusFilter === 'all' ||
        member.account_status === statusFilter

      return matchesSearch && matchesStatus
    })
  }, [members, search, statusFilter])

  const activeCount = members.filter(
    (member) => member.account_status === 'active'
  ).length

  const inactiveCount = members.filter(
    (member) => member.account_status !== 'active'
  ).length

  const totalPages = Math.max(
    1,
    Math.ceil(filteredMembers.length / PAGE_SIZE)
  )

  const safePage = Math.min(currentPage, totalPages)

  const paginatedMembers = filteredMembers.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE
  )

  const handleSearch = (value) => {
    setSearch(value)
    setCurrentPage(1)
  }

  const handleStatusFilter = (value) => {
    setStatusFilter(value)
    setCurrentPage(1)
  }

  return (
    <div className="mx-auto w-full max-w-[1600px] space-y-7">
      {/* Page heading */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-[#A17A35]">
            <Users size={15} />
            MEMBER MANAGEMENT
          </div>

          <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-[#123D2A] sm:text-3xl">
            Members
          </h1>

          <p className="mt-2 text-sm text-gray-500">
            View and manage registered Rijal Al Fajr members.
          </p>
        </div>

        <button
          type="button"
          onClick={() => fetchMembers(true)}
          disabled={loading || refreshing}
          className="inline-flex items-center justify-center gap-2 self-start rounded-xl border border-gray-200 bg-white px-4 py-3 text-xs font-semibold text-[#123D2A] shadow-sm transition hover:border-[#D6B56D] hover:bg-[#FBFAF6] disabled:opacity-50 sm:self-auto"
        >
          <RefreshCw
            size={15}
            className={refreshing ? 'animate-spin' : ''}
          />
          Refresh members
        </button>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <SummaryCard
          title="Total Members"
          value={members.length}
          icon={Users}
          description="All registered member accounts"
        />

        <SummaryCard
          title="Active Members"
          value={activeCount}
          icon={UserCheck}
          description="Accounts currently active"
        />

        <SummaryCard
          title="Inactive Members"
          value={inactiveCount}
          icon={UserX}
          description="Accounts not currently active"
        />
      </div>

      {/* Search and filters */}
      <section className="rounded-2xl border border-gray-100 bg-white p-4 shadow-sm sm:p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative w-full lg:max-w-md">
            <Search
              size={18}
              className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
            />

            <input
              type="search"
              value={search}
              onChange={(event) => handleSearch(event.target.value)}
              placeholder="Search name or member code..."
              className="w-full rounded-xl border border-gray-200 bg-[#FAFBF9] py-3 pl-11 pr-4 text-sm text-gray-800 outline-none transition placeholder:text-gray-400 focus:border-[#B99A59] focus:ring-4 focus:ring-[#D6B56D]/10"
            />
          </div>

          <div className="flex flex-wrap gap-2">
            {[
              { value: 'all', label: 'All Members' },
              { value: 'active', label: 'Active' },
              { value: 'inactive', label: 'Inactive' },
            ].map((filter) => (
              <button
                key={filter.value}
                type="button"
                onClick={() => handleStatusFilter(filter.value)}
                className={`rounded-xl px-4 py-2.5 text-xs font-semibold transition ${
                  statusFilter === filter.value
                    ? 'bg-[#123D2A] text-white shadow-sm'
                    : 'border border-gray-200 bg-white text-gray-500 hover:bg-gray-50'
                }`}
              >
                {filter.label}
              </button>
            ))}
          </div>
        </div>

        <p className="mt-4 text-xs text-gray-400">
          Showing <span className="font-semibold text-gray-700">{filteredMembers.length}</span> matching members
        </p>
      </section>

      {/* Error */}
      {error && (
        <div className="flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <AlertCircle size={18} className="mt-0.5 shrink-0" />
          <div className="min-w-0 flex-1">
            <p className="font-semibold">Unable to load members</p>
            <p className="mt-1 break-words text-xs">{error}</p>
            <button
              type="button"
              onClick={() => fetchMembers()}
              className="mt-3 text-xs font-bold underline"
            >
              Try again
            </button>
          </div>
        </div>
      )}

      {/* Desktop table */}
      <section className="hidden overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm md:block">
        <div className="flex items-center justify-between border-b border-gray-100 px-6 py-5">
          <div>
            <h2 className="font-bold text-[#123D2A]">Registered Members</h2>
            <p className="mt-1 text-xs text-gray-400">
              Member directory and account information
            </p>
          </div>

          <span className="rounded-lg bg-[#F5F6F2] px-3 py-2 text-xs font-semibold text-[#123D2A]">
            {filteredMembers.length} records
          </span>
        </div>

        {loading ? (
          <LoadingState />
        ) : error ? null : paginatedMembers.length === 0 ? (
          <EmptyState search={search} />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-left">
                <thead className="bg-[#F8F9F6]">
                  <tr className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
                    <th className="px-6 py-4">Member</th>
                    <th className="px-6 py-4">Member Code</th>
                    <th className="px-6 py-4">Joined</th>
                    <th className="px-6 py-4">Status</th>
                    <th className="px-6 py-4 text-right">Action</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-gray-100">
                  {paginatedMembers.map((member) => (
                    <tr
                      key={member.user_id}
                      className="transition hover:bg-[#FAFBF8]"
                    >
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <MemberAvatar name={member.full_name} />
                          <div className="min-w-0">
                            <p className="max-w-[220px] truncate text-sm font-semibold text-[#26352B]">
                              {member.full_name || 'Unnamed member'}
                            </p>
                            <p className="mt-1 text-[10px] text-gray-400">
                              Member account
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="px-6 py-4 text-xs font-semibold text-gray-600">
                        {member.member_code || '—'}
                      </td>

                      <td className="px-6 py-4 text-xs text-gray-500">
                        {formatDate(member.created_at)}
                      </td>

                      <td className="px-6 py-4">
                        <StatusBadge status={member.account_status} />
                      </td>

                      <td className="px-6 py-4 text-right">
                        <button
                          type="button"
                          onClick={() => setSelectedMember(member)}
                          className="rounded-lg border border-[#D6B56D]/40 px-3 py-2 text-[11px] font-bold text-[#8A692C] transition hover:bg-[#F8F2E5]"
                        >
                          View details
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <Pagination
              currentPage={safePage}
              totalPages={totalPages}
              onPageChange={setCurrentPage}
              totalItems={filteredMembers.length}
              pageSize={PAGE_SIZE}
            />
          </>
        )}
      </section>

      {/* Mobile cards */}
      <section className="space-y-3 md:hidden">
        <div className="flex items-center justify-between">
          <h2 className="font-bold text-[#123D2A]">Registered Members</h2>
          <span className="text-xs text-gray-400">
            {filteredMembers.length} records
          </span>
        </div>

        {loading ? (
          <LoadingState />
        ) : error ? null : paginatedMembers.length === 0 ? (
          <EmptyState search={search} />
        ) : (
          <>
            {paginatedMembers.map((member) => (
              <article
                key={member.user_id}
                className="rounded-2xl border border-gray-100 bg-white p-4 shadow-sm"
              >
                <div className="flex items-start gap-3">
                  <MemberAvatar name={member.full_name} />

                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold text-[#26352B]">
                      {member.full_name || 'Unnamed member'}
                    </p>

                    <p className="mt-1 text-xs text-gray-400">
                      {member.member_code || 'No member code'}
                    </p>

                    <div className="mt-2">
                      <StatusBadge status={member.account_status} />
                    </div>
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-gray-100 pt-3">
                  <span className="text-xs text-gray-400">
                    Joined {formatDate(member.created_at)}
                  </span>

                  <button
                    type="button"
                    onClick={() => setSelectedMember(member)}
                    className="text-xs font-bold text-[#8A692C]"
                  >
                    View details →
                  </button>
                </div>
              </article>
            ))}

            <Pagination
              currentPage={safePage}
              totalPages={totalPages}
              onPageChange={setCurrentPage}
              totalItems={filteredMembers.length}
              pageSize={PAGE_SIZE}
            />
          </>
        )}
      </section>

      <MemberDetailsModal
        member={selectedMember}
        onClose={() => setSelectedMember(null)}
      />
    </div>
  )
}

function SummaryCard({ title, value, icon: Icon, description }) {
  return (
    <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold text-gray-500">{title}</p>
          <p className="mt-3 text-3xl font-extrabold tracking-tight text-[#123D2A]">
            {value}
          </p>
        </div>

        <div className="flex size-11 items-center justify-center rounded-2xl bg-[#F5F1E6] text-[#98742E]">
          <Icon size={21} />
        </div>
      </div>

      <p className="mt-3 text-[10px] text-gray-400">{description}</p>
    </div>
  )
}

function LoadingState() {
  return (
    <div className="flex min-h-48 flex-col items-center justify-center gap-3 text-gray-400">
      <RefreshCw size={22} className="animate-spin text-[#A17A35]" />
      <p className="text-xs">Loading member records...</p>
    </div>
  )
}

function EmptyState({ search }) {
  return (
    <div className="flex min-h-52 flex-col items-center justify-center px-5 text-center">
      <div className="flex size-14 items-center justify-center rounded-2xl bg-[#F5F6F2] text-gray-400">
        <Users size={25} />
      </div>

      <h3 className="mt-4 font-bold text-[#123D2A]">
        No members found
      </h3>

      <p className="mt-2 max-w-xs text-xs leading-5 text-gray-400">
        {search
          ? 'Try a different name or member code.'
          : 'Registered member accounts will appear here.'}
      </p>
    </div>
  )
}

function Pagination({
  currentPage,
  totalPages,
  onPageChange,
  totalItems,
  pageSize,
}) {
  const start = totalItems === 0 ? 0 : (currentPage - 1) * pageSize + 1
  const end = Math.min(currentPage * pageSize, totalItems)

  return (
    <div className="flex flex-col items-center justify-between gap-3 border-t border-gray-100 px-5 py-4 sm:flex-row">
      <p className="text-xs text-gray-400">
        Showing <span className="font-semibold text-gray-700">{start}–{end}</span> of{' '}
        <span className="font-semibold text-gray-700">{totalItems}</span>
      </p>

      <div className="flex items-center gap-2">
        <button
          type="button"
          disabled={currentPage <= 1}
          onClick={() => onPageChange((page) => Math.max(1, page - 1))}
          className="flex size-9 items-center justify-center rounded-lg border border-gray-200 text-gray-500 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
          aria-label="Previous page"
        >
          <ChevronLeft size={17} />
        </button>

        <span className="px-2 text-xs font-semibold text-[#123D2A]">
          Page {currentPage} of {totalPages}
        </span>

        <button
          type="button"
          disabled={currentPage >= totalPages}
          onClick={() => onPageChange((page) => Math.min(totalPages, page + 1))}
          className="flex size-9 items-center justify-center rounded-lg border border-gray-200 text-gray-500 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
          aria-label="Next page"
        >
          <ChevronRight size={17} />
        </button>
      </div>
    </div>
  )
}
