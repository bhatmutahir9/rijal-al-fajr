
import { useState } from 'react'
import {
  NavLink,
  Outlet,
  useLocation,
  useNavigate,
} from 'react-router-dom'

import {
  LayoutDashboard,
  Users,
  CalendarCheck,
  ClipboardCheck,
  ChartNoAxesCombined,
  History,
  ShieldCheck,
  Menu,
  X,
  LogOut,
  ChevronRight,
  LockKeyhole,
} from 'lucide-react'

import { useAuth } from '../context/useAuth'

const navigation = [
  {
    label: 'WORKSPACE',
    items: [
      {
        name: 'Dashboard',
        path: '/admin/dashboard',
        icon: LayoutDashboard,
      },
    ],
  },
  {
    label: 'MANAGEMENT',
    items: [
      {
        name: 'Members',
        path: '/admin/members',
        icon: Users,
      },
      {
        name: 'Attendance',
        path: '/admin/attendance',
        icon: CalendarCheck,
      },
      {
        name: 'Attendance Reviews',
        icon: ClipboardCheck,
      },
    ],
  },
  {
    label: 'INSIGHTS',
    items: [
      {
        name: 'Reports & Analytics',
        icon: ChartNoAxesCombined,
      },
      {
        name: 'Activity Logs',
        icon: History,
      },
    ],
  },
]

function getInitials(name = '') {
  return (
    name
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase())
      .join('') || 'A'
  )
}

function SidebarContent({
  profile,
  onNavigate,
  onSignOut,
  signingOut,
}) {
  const fullName = profile?.full_name || 'Administrator'

  return (
    <div className="flex h-full min-h-0 flex-col bg-[#123D2A] text-white">
      {/* Brand */}
      <div className="flex h-[82px] shrink-0 items-center gap-3 border-b border-white/10 px-5">
        <div className="flex size-11 shrink-0 items-center justify-center rounded-2xl border border-[#D6B56D]/40 bg-[#D6B56D]/10 text-[#E5C77F]">
          <ShieldCheck size={24} />
        </div>

        <div className="min-w-0">
          <p className="truncate text-sm font-extrabold tracking-[0.13em]">
            RIJAL AL FAJR
          </p>
          <p className="mt-1 text-[9px] tracking-[0.2em] text-green-100/50">
            ADMINISTRATION
          </p>
        </div>
      </div>

      {/* Navigation */}
      <nav className="min-h-0 flex-1 space-y-8 overflow-y-auto px-3 py-7">
        {navigation.map((group) => (
          <div key={group.label}>
            <p className="mb-3 px-3 text-[9px] font-bold tracking-[0.2em] text-green-100/40">
              {group.label}
            </p>

            <div className="space-y-1.5">
              {group.items.map((item) => {
                const Icon = item.icon

                if (!item.path) {
                  return (
                    <div
                      key={item.name}
                      title="Available in a later development step"
                      className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm text-green-100/40"
                    >
                      <Icon size={18} className="shrink-0" />

                      <span className="min-w-0 flex-1 truncate">
                        {item.name}
                      </span>

                      <LockKeyhole
                        size={13}
                        className="shrink-0 opacity-60"
                      />
                    </div>
                  )
                }

                return (
                  <NavLink
                    key={item.name}
                    to={item.path}
                    onClick={onNavigate}
                    className={({ isActive }) =>
                      `flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium transition ${
                        isActive
                          ? 'bg-[#D6B56D] text-[#102A1D] shadow-md'
                          : 'text-green-50/75 hover:bg-white/10 hover:text-white'
                      }`
                    }
                  >
                    <Icon size={18} className="shrink-0" />

                    <span className="min-w-0 flex-1 truncate">
                      {item.name}
                    </span>

                    <ChevronRight
                      size={15}
                      className="shrink-0 opacity-60"
                    />
                  </NavLink>
                )
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Profile and sign out */}
      <div className="shrink-0 border-t border-white/10 p-4">
        <div className="mb-4 flex items-center gap-3">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-full border border-[#D6B56D]/40 bg-[#D6B56D]/10 text-sm font-bold text-[#E5C77F]">
            {getInitials(fullName)}
          </div>

          <div className="min-w-0">
            <p className="truncate text-xs font-semibold">
              {fullName}
            </p>
            <p className="mt-1 text-[10px] text-green-100/50">
              Administrator
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onSignOut}
          disabled={signingOut}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/15 px-4 py-3 text-xs font-semibold text-green-50/80 transition hover:border-red-300/40 hover:bg-red-400/10 hover:text-red-200 disabled:opacity-50"
        >
          {signingOut ? (
            'Signing out...'
          ) : (
            <>
              <LogOut size={16} />
              Sign out
            </>
          )}
        </button>
      </div>
    </div>
  )
}

export default function AdminLayout() {
  const { profile, signOut } = useAuth()

  const navigate = useNavigate()
  const location = useLocation()

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [signingOut, setSigningOut] = useState(false)
  const [logoutError, setLogoutError] = useState('')

  const closeMobileMenu = () => {
    setMobileMenuOpen(false)
  }

  const handleSignOut = async () => {
    if (signingOut) return

    setSigningOut(true)
    setLogoutError('')

    try {
      const { error } = await signOut()

      if (error) throw error

      closeMobileMenu()
      navigate('/login', { replace: true })
    } catch (error) {
      console.error('Sign out error:', error)
      setLogoutError('Unable to sign out. Please try again.')
    } finally {
      setSigningOut(false)
    }
  }

  const currentPage = location.pathname.includes('/members')
    ? 'Members'
    : location.pathname.includes('/attendance')
      ? 'Attendance'
      : location.pathname.endsWith('/dashboard')
        ? 'Dashboard'
        : 'Administration'

  return (
    <div className="flex min-h-screen w-full bg-[#F7F8F5] text-[#172019]">
      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-screen w-[260px] shrink-0 lg:block">
        <SidebarContent
          profile={profile}
          onNavigate={closeMobileMenu}
          onSignOut={handleSignOut}
          signingOut={signingOut}
        />
      </aside>

      {/* Mobile drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-[100] lg:hidden">
          <button
            type="button"
            aria-label="Close navigation"
            onClick={closeMobileMenu}
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
          />

          <aside className="absolute inset-y-0 left-0 w-[min(290px,85vw)] shadow-2xl">
            <button
              type="button"
              aria-label="Close menu"
              onClick={closeMobileMenu}
              className="absolute right-3 top-5 z-10 flex size-9 items-center justify-center rounded-lg bg-white/10 text-white"
            >
              <X size={19} />
            </button>

            <SidebarContent
              profile={profile}
              onNavigate={closeMobileMenu}
              onSignOut={handleSignOut}
              signingOut={signingOut}
            />
          </aside>
        </div>
      )}

      {/* Main workspace */}
      <div className="flex min-h-screen min-w-0 flex-1 flex-col">
        {/* Header */}
        <header className="sticky top-0 z-30 flex h-[72px] shrink-0 items-center justify-between gap-3 border-b border-gray-200/80 bg-white/95 px-4 backdrop-blur-xl sm:px-6 xl:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              aria-label="Open navigation"
              aria-expanded={mobileMenuOpen}
              onClick={() => setMobileMenuOpen(true)}
              className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-gray-200 text-[#14532D] hover:bg-green-50 lg:hidden"
            >
              <Menu size={20} />
            </button>

            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-[#123D2A] sm:text-base">
                Administration
              </p>

              <div className="mt-1 flex items-center gap-1.5 text-[10px] text-gray-400 sm:text-xs">
                <span>Rijal Al Fajr</span>
                <ChevronRight size={12} />

                <span className="truncate font-medium text-[#A17A35]">
                  {currentPage}
                </span>
              </div>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-3">
            <div className="hidden text-right sm:block">
              <p className="max-w-[170px] truncate text-xs font-semibold text-[#123D2A]">
                {profile?.full_name || 'Administrator'}
              </p>

              <p className="mt-1 text-[10px] text-gray-400">
                Admin account
              </p>
            </div>

            <div className="flex size-10 items-center justify-center rounded-full border border-[#D6B56D]/40 bg-[#D6B56D]/15 text-xs font-bold text-[#856323]">
              {getInitials(profile?.full_name)}
            </div>
          </div>
        </header>

        {/* Logout error */}
        {logoutError && (
          <div className="mx-4 mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700 sm:mx-6 lg:mx-8">
            {logoutError}
          </div>
        )}

        {/* Page content */}
        <main className="w-full min-w-0 flex-1 px-4 py-6 sm:px-6 sm:py-8 lg:px-8 xl:px-10">
          <Outlet />
        </main>

        {/* Footer */}
        <footer className="px-4 pb-6 pt-2 text-center text-[10px] text-gray-400 sm:px-6 lg:px-8">
          © {new Date().getFullYear()} Rijal Al Fajr. Developed and Designed by Mutahir Showket.
        </footer>
      </div>
    </div>
  )
}
