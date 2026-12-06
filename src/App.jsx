
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'

import { AuthProvider } from './context/AuthContext.jsx'
import { useAuth } from './context/useAuth'

import ProtectedRoute from './routes/ProtectedRoute'

import Login from './pages/auth/Login'
import Register from './pages/auth/Register'

import AdminLayout from './layouts/AdminLayout'
import MemberLayout from './layouts/MemberLayout'

import AdminDashboard from './pages/admin/AdminDashboard'
import Members from './pages/admin/Members'
import Attendance from './pages/admin/Attendance'

import MemberDashboard from './pages/member/MemberDashboard'

function HomeRedirect() {
  const { user, profile, loading, profileLoading } = useAuth()

  if (loading || (user && profileLoading)) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-[#f7f8fa]">
        <p className="text-sm text-slate-500">
          Loading Rijal Al Fajr...
        </p>
      </div>
    )
  }

  if (!user) return <Navigate to="/login" replace />

  if (profile?.account_status !== 'active') {
    return <Navigate to="/login" replace />
  }

  if (profile.role === 'admin') {
    return <Navigate to="/admin/dashboard" replace />
  }

  if (profile.role === 'member') {
    return <Navigate to="/member/dashboard" replace />
  }

  return <Navigate to="/login" replace />
}

function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<HomeRedirect />} />

      {/* Authentication */}
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />

      {/* Admin Portal */}
      <Route element={<ProtectedRoute allowedRoles={['admin']} />}>
        <Route path="/admin" element={<AdminLayout />}>
          <Route index element={<Navigate to="dashboard" replace />} />

          <Route path="dashboard" element={<AdminDashboard />} />
          <Route path="members" element={<Members />} />
          <Route path="attendance" element={<Attendance />} />
        </Route>
      </Route>

      {/* Member Portal */}
      <Route element={<ProtectedRoute allowedRoles={['member']} />}>
        <Route path="/member" element={<MemberLayout />}>
          <Route index element={<Navigate to="dashboard" replace />} />

          <Route path="dashboard" element={<MemberDashboard />} />
        </Route>
      </Route>

      {/* Unknown Routes */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  )
}
