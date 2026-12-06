
import { Navigate, Outlet } from 'react-router-dom'
import { LoaderCircle } from 'lucide-react'
import { useAuth } from '../context/useAuth'

export default function ProtectedRoute({ allowedRoles = [] }) {
  const {
    user,
    profile,
    loading,
    profileLoading,
    profileError,
  } = useAuth()

  if (loading || (user && profileLoading)) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#f7f8fa]">
        <div className="text-center">
          <LoaderCircle className="animate-spin text-[#a77d3e] mx-auto" size={36} />
          <p className="text-sm text-slate-500 mt-4">
            Verifying your account...
          </p>
        </div>
      </div>
    )
  }

  if (!user) {
    return <Navigate to="/login" replace />
  }

  if (profileError || !profile) {
    return <Navigate to="/login" replace />
  }

  if (profile.account_status !== 'active') {
    return <Navigate to="/login" replace />
  }

  if (!allowedRoles.includes(profile.role)) {
    if (profile.role === 'admin') {
      return <Navigate to="/admin/dashboard" replace />
    }

    if (profile.role === 'member') {
      return <Navigate to="/member/dashboard" replace />
    }

    return <Navigate to="/login" replace />
  }

  return <Outlet />
}
