
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  Eye,
  EyeOff,
  Mail,
  LockKeyhole,
  ArrowRight,
  ShieldCheck,
  LoaderCircle,
  AlertCircle,
  Users,
  Fingerprint,
} from 'lucide-react'

import { useAuth } from '../../context/useAuth'
import { supabase } from '../../lib/supabase'

export default function Login() {
  const navigate = useNavigate()
  const { signIn, signOut } = useAuth()

  const [form, setForm] = useState({
    email: '',
    password: '',
  })

  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleChange = (e) => {
    const { name, value } = e.target

    setForm((prev) => ({
      ...prev,
      [name]: value,
    }))

    setError('')
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    const email = form.email.trim().toLowerCase()
    const password = form.password

    if (!email || !password) {
      setError('Please enter your email and password.')
      return
    }

    setLoading(true)

    try {
      // Authenticate using Supabase
      const { data, error: loginError } = await signIn(
        email,
        password
      )

      if (loginError) throw loginError

      if (!data?.user) {
        throw new Error('Unable to authenticate your account.')
      }

      // Fetch the user's database profile
      const { data: profile, error: profileError } =
        await supabase
          .from('profiles')
          .select('user_id, full_name, role, account_status')
          .eq('user_id', data.user.id)
          .maybeSingle()

      if (profileError) throw profileError

      if (!profile) {
        await signOut()
        throw new Error(
          'Your profile was not found. Please contact the administrator.'
        )
      }

      // Check account status
      if (profile.account_status !== 'active') {
        await signOut()
        throw new Error(
          'Your account is inactive. Please contact the administrator.'
        )
      }

      // Redirect according to database role
      if (profile.role === 'admin') {
        navigate('/admin/dashboard', { replace: true })
      } else if (profile.role === 'member') {
        navigate('/member/dashboard', { replace: true })
      } else {
        await signOut()
        throw new Error(
          'Your account has an invalid access role.'
        )
      }

    } catch (err) {
      console.error('Login error:', err)

      const message = err?.message || ''

      if (message.toLowerCase().includes('invalid login credentials')) {
        setError('Incorrect email or password. Please try again.')
      } else if (
        message.toLowerCase().includes('email not confirmed')
      ) {
        setError('Please verify your email before signing in.')
      } else {
        setError(message || 'Something went wrong. Please try again.')
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-[#f7f8fa] flex items-center justify-center p-4 sm:p-6">

      <div className="w-full max-w-6xl bg-white rounded-2xl shadow-xl overflow-hidden grid md:grid-cols-2 min-h-[650px]">

        {/* LEFT BRANDING SECTION */}

        <section className="relative hidden md:flex flex-col justify-between overflow-hidden bg-[#101e35] p-10 lg:p-14 text-white">

          {/* Decorative elements */}
          <div className="absolute -right-32 top-20 w-96 h-96 rounded-full border border-[#d5ad69]/15" />
          <div className="absolute -right-20 top-32 w-72 h-72 rounded-full border border-[#d5ad69]/15" />
          <div className="absolute -left-32 -bottom-40 w-96 h-96 rounded-full bg-[#d5ad69]/5 blur-3xl" />

          {/* Brand */}
          <div className="relative z-10 flex items-center gap-4">
            <div className="w-14 h-14 rounded-xl border border-[#d5ad69]/60 flex items-center justify-center text-[#d5ad69]">
              <ShieldCheck size={30} />
            </div>

            <div>
              <h1 className="text-xl font-extrabold tracking-[3px]">
                RIJAL AL FAJR
              </h1>
              <p className="text-[9px] tracking-[2px] text-slate-400 mt-1">
                MEMBERSHIP MANAGEMENT
              </p>
            </div>
          </div>

          {/* Main branding content */}
          <div className="relative z-10 max-w-md">

            <div className="flex items-center gap-3 text-[#d5ad69] text-[10px] font-bold tracking-[3px] mb-7">
              <span className="w-8 h-px bg-[#d5ad69]" />
              WELCOME TO OUR COMMUNITY
            </div>

            <h2 className="text-4xl lg:text-5xl xl:text-6xl font-bold leading-[1.15] tracking-tight">
              Together we build.
              <span className="block text-[#d5ad69] mt-2">
                Together we grow.
              </span>
            </h2>

            <p className="text-slate-300 text-sm leading-8 mt-7 max-w-sm">
              A dedicated platform for our community to
              stay connected, manage attendance and
              strengthen our collective journey.
            </p>

            {/* Features */}
            <div className="mt-12 space-y-6">

              <div className="flex items-center gap-4">
                <div className="w-10 h-10 rounded-lg bg-white/5 border border-white/10 flex items-center justify-center text-[#d5ad69]">
                  <ShieldCheck size={19} />
                </div>

                <div>
                  <p className="text-sm font-semibold">
                    Secure Member Access
                  </p>
                  <p className="text-xs text-slate-400 mt-1">
                    Protected authentication system
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-4">
                <div className="w-10 h-10 rounded-lg bg-white/5 border border-white/10 flex items-center justify-center text-[#d5ad69]">
                  <Users size={19} />
                </div>

                <div>
                  <p className="text-sm font-semibold">
                    Community Management
                  </p>
                  <p className="text-xs text-slate-400 mt-1">
                    One platform for every member
                  </p>
                </div>
              </div>

            </div>
          </div>

          {/* Footer */}
          <div className="relative z-10 border-t border-white/10 pt-6 flex justify-between text-[9px] tracking-widest text-slate-400">
            <span>RIJAL AL FAJR</span>
            <span>SECURE MEMBER PORTAL</span>
          </div>
        </section>

        {/* RIGHT LOGIN SECTION */}

        <section className="flex flex-col justify-center p-6 sm:p-10 lg:p-14">

          {/* Mobile branding */}
          <div className="md:hidden flex items-center gap-3 mb-12">
            <div className="w-12 h-12 rounded-xl bg-[#101e35] flex items-center justify-center text-[#d5ad69]">
              <ShieldCheck size={25} />
            </div>

            <div>
              <h1 className="text-lg font-extrabold tracking-wider text-[#101e35]">
                RIJAL AL FAJR
              </h1>
              <p className="text-[9px] tracking-widest text-slate-500">
                MEMBERSHIP MANAGEMENT
              </p>
            </div>
          </div>

          <div className="w-full max-w-md mx-auto">

            {/* Heading */}
            <div className="mb-9">

              <div className="w-12 h-12 rounded-xl bg-[#f7f0e5] text-[#a77d3e] flex items-center justify-center mb-6">
                <Fingerprint size={26} />
              </div>

              <p className="text-[10px] font-bold tracking-[2px] text-[#a77d3e] mb-3">
                SECURE MEMBER ACCESS
              </p>

              <h2 className="text-3xl sm:text-4xl font-bold text-[#14243c] tracking-tight">
                Welcome back
              </h2>

              <p className="text-sm text-slate-500 leading-7 mt-3">
                Sign in to access your Rijal Al Fajr account
                and continue your journey with us.
              </p>
            </div>

            {/* Error message */}
            {error && (
              <div
                role="alert"
                className="mb-6 flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-red-700"
              >
                <AlertCircle size={19} className="shrink-0 mt-0.5" />

                <p className="text-xs leading-6">
                  {error}
                </p>
              </div>
            )}

            {/* Login form */}
            <form onSubmit={handleSubmit} className="space-y-6">

              {/* Email */}
              <div>
                <label
                  htmlFor="email"
                  className="block text-xs font-bold text-[#344258] mb-3"
                >
                  Email address
                </label>

                <div className="flex items-center gap-3 h-14 px-4 rounded-xl border border-slate-200 bg-slate-50 focus-within:bg-white focus-within:border-[#b48a47] focus-within:ring-4 focus-within:ring-[#b48a47]/10 transition-all">

                  <Mail size={19} className="text-slate-400 shrink-0" />

                  <input
                    id="email"
                    type="email"
                    name="email"
                    placeholder="Enter your email address"
                    value={form.email}
                    onChange={handleChange}
                    autoComplete="username"
                    required
                    className="w-full min-w-0 bg-transparent outline-none text-sm text-[#24344b] placeholder:text-slate-400"
                  />
                </div>
              </div>

              {/* Password */}
              <div>
                <label
                  htmlFor="password"
                  className="block text-xs font-bold text-[#344258] mb-3"
                >
                  Password
                </label>

                <div className="flex items-center gap-3 h-14 px-4 rounded-xl border border-slate-200 bg-slate-50 focus-within:bg-white focus-within:border-[#b48a47] focus-within:ring-4 focus-within:ring-[#b48a47]/10 transition-all">

                  <LockKeyhole size={19} className="text-slate-400 shrink-0" />

                  <input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    name="password"
                    placeholder="Enter your password"
                    value={form.password}
                    onChange={handleChange}
                    autoComplete="current-password"
                    required
                    className="w-full min-w-0 bg-transparent outline-none text-sm text-[#24344b] placeholder:text-slate-400"
                  />

                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="text-slate-400 hover:text-[#a77d3e] transition-colors"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? (
                      <EyeOff size={19} />
                    ) : (
                      <Eye size={19} />
                    )}
                  </button>

                </div>
              </div>

              {/* Security information */}
              <div className="flex items-center justify-between gap-2">

                <div className="flex items-center gap-2 text-[11px] text-slate-400">
                  <ShieldCheck size={15} />
                  Secure connection
                </div>

                <span className="text-[11px] text-slate-400">
                  Forgot password? Contact administrator
                </span>

              </div>

              {/* Submit button */}
              <button
                type="submit"
                disabled={loading}
                className="w-full h-14 rounded-xl bg-[#142943] hover:bg-[#203c5e] text-white flex items-center justify-center gap-3 font-semibold text-sm shadow-lg shadow-[#142943]/10 hover:shadow-xl hover:-translate-y-0.5 transition-all disabled:opacity-60 disabled:cursor-not-allowed disabled:transform-none"
              >
                {loading ? (
                  <>
                    <LoaderCircle size={19} className="animate-spin" />
                    Signing in...
                  </>
                ) : (
                  <>
                    Sign in to your account
                    <ArrowRight size={19} />
                  </>
                )}
              </button>

            </form>

            {/* Registration link */}
            <div className="mt-9 pt-7 border-t border-slate-100 text-center">

              <p className="text-xs text-slate-500">
                New to Rijal Al Fajr?
              </p>

              <Link
                to="/register"
                className="inline-flex items-center gap-2 mt-3 text-sm font-bold text-[#a77d3e] hover:text-[#142943] transition-colors"
              >
                Create a member account
                <ArrowRight size={16} />
              </Link>

            </div>

            {/* Security footer */}
            <div className="mt-9 flex justify-center items-center gap-2 text-[10px] text-slate-400">
              <LockKeyhole size={13} />
              Your account information is protected and secure.
            </div>

          </div>

        </section>

      </div>
    </div>
  )
}
