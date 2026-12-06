
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  UserRound,
  Mail,
  LockKeyhole,
  Eye,
  EyeOff,
  ArrowRight,
  ShieldCheck,
  LoaderCircle,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react'

import { useAuth } from '../../context/useAuth'
import { supabase } from '../../lib/supabase'

export default function Register() {
  const navigate = useNavigate()
  const { signUp } = useAuth()

  const [form, setForm] = useState({
    fullName: '',
    email: '',
    password: '',
    confirmPassword: '',
  })

  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)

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

    const fullName = form.fullName.trim()
    const email = form.email.trim().toLowerCase()
    const password = form.password

    if (!fullName || !email || !password || !form.confirmPassword) {
      setError('Please complete all fields.')
      return
    }

    if (fullName.length < 3) {
      setError('Full name must contain at least 3 characters.')
      return
    }

    if (password.length < 8) {
      setError('Password must contain at least 8 characters.')
      return
    }

    if (password !== form.confirmPassword) {
      setError('Passwords do not match.')
      return
    }

    setLoading(true)

    try {
      // Create a new Supabase authentication account.
      // The database trigger automatically creates the member profile.
      const { data, error: signUpError } = await signUp(
        email,
        password,
        fullName
      )

      if (signUpError) throw signUpError

      if (!data?.user) {
        throw new Error('Account creation failed. Please try again.')
      }

      // If email confirmation is disabled, Supabase may create
      // an active session immediately.
      if (data.session) {
        const { data: profile, error: profileError } =
          await supabase
            .from('profiles')
            .select('role, account_status')
            .eq('user_id', data.user.id)
            .maybeSingle()

        if (profileError) throw profileError

        if (
          profile?.role === 'member' &&
          profile?.account_status === 'active'
        ) {
          navigate('/member/dashboard', { replace: true })
          return
        }

        throw new Error(
          'Your account was created, but its member profile could not be verified. Please contact the administrator.'
        )
      }

      // When email confirmation is enabled, show a confirmation message.
      setSuccess(true)

    } catch (err) {
      console.error('Registration error:', err)

      const message = err?.message || ''

      if (message.toLowerCase().includes('already registered')) {
        setError('An account with this email already exists.')
      } else if (message.toLowerCase().includes('password')) {
        setError(message)
      } else {
        setError(message || 'Unable to create your account. Please try again.')
      }
    } finally {
      setLoading(false)
    }
  }

  // Registration success screen
  if (success) {
    return (
      <div className="min-h-screen bg-[#f7f8fa] flex items-center justify-center p-4">
        <div className="w-full max-w-lg bg-white rounded-2xl shadow-xl p-8 sm:p-12 text-center">

          <div className="w-20 h-20 mx-auto rounded-full bg-emerald-50 flex items-center justify-center text-emerald-600 mb-7">
            <CheckCircle2 size={42} />
          </div>

          <p className="text-[10px] font-bold tracking-[3px] text-[#a77d3e] mb-3">
            REGISTRATION SUCCESSFUL
          </p>

          <h1 className="text-3xl font-bold text-[#14243c]">
            Welcome to Rijal Al Fajr
          </h1>

          <p className="text-sm text-slate-500 leading-7 mt-5">
            Your account has been created successfully.
            Please check your email for a confirmation link
            before signing in.
          </p>

          <div className="mt-7 rounded-xl bg-slate-50 border border-slate-100 p-4 text-left">
            <div className="flex items-center gap-3">
              <Mail className="text-[#a77d3e]" size={20} />
              <div>
                <p className="text-xs font-semibold text-[#14243c]">
                  Confirmation email
                </p>
                <p className="text-xs text-slate-500 mt-1 break-all">
                  {form.email}
                </p>
              </div>
            </div>
          </div>

          <Link
            to="/login"
            className="mt-8 w-full h-14 rounded-xl bg-[#142943] hover:bg-[#203c5e] text-white flex items-center justify-center gap-3 font-semibold text-sm transition-all"
          >
            Continue to login
            <ArrowRight size={18} />
          </Link>

        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#f7f8fa] flex items-center justify-center p-4 sm:p-6">

      <div className="w-full max-w-6xl bg-white rounded-2xl shadow-xl overflow-hidden grid md:grid-cols-2 min-h-[680px]">

        {/* LEFT BRANDING SECTION */}

        <section className="relative hidden md:flex flex-col justify-between overflow-hidden bg-[#101e35] p-10 lg:p-14 text-white">

          <div className="absolute -right-32 top-20 w-96 h-96 rounded-full border border-[#d5ad69]/15" />
          <div className="absolute -right-20 top-32 w-72 h-72 rounded-full border border-[#d5ad69]/15" />
          <div className="absolute -left-32 -bottom-40 w-96 h-96 rounded-full bg-[#d5ad69]/5 blur-3xl" />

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

          <div className="relative z-10 max-w-md">

            <div className="flex items-center gap-3 text-[#d5ad69] text-[10px] font-bold tracking-[3px] mb-7">
              <span className="w-8 h-px bg-[#d5ad69]" />
              BECOME A MEMBER
            </div>

            <h2 className="text-4xl lg:text-5xl xl:text-6xl font-bold leading-[1.15] tracking-tight">
              Be part of
              <span className="block text-[#d5ad69] mt-2">
                something greater.
              </span>
            </h2>

            <p className="text-slate-300 text-sm leading-8 mt-7 max-w-sm">
              Join our community and become part of a
              connected network built on participation,
              responsibility and shared growth.
            </p>

            <div className="mt-12 space-y-6">

              <div className="flex items-center gap-4">
                <div className="w-10 h-10 rounded-lg bg-white/5 border border-white/10 flex items-center justify-center text-[#d5ad69]">
                  <UserRound size={19} />
                </div>

                <div>
                  <p className="text-sm font-semibold">
                    Personal Member Account
                  </p>
                  <p className="text-xs text-slate-400 mt-1">
                    Your own secure member profile
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-4">
                <div className="w-10 h-10 rounded-lg bg-white/5 border border-white/10 flex items-center justify-center text-[#d5ad69]">
                  <ShieldCheck size={19} />
                </div>

                <div>
                  <p className="text-sm font-semibold">
                    Protected Registration
                  </p>
                  <p className="text-xs text-slate-400 mt-1">
                    Secure account creation and access
                  </p>
                </div>
              </div>

            </div>
          </div>

          <div className="relative z-10 border-t border-white/10 pt-6 flex justify-between text-[9px] tracking-widest text-slate-400">
            <span>RIJAL AL FAJR</span>
            <span>MEMBER REGISTRATION</span>
          </div>

        </section>

        {/* RIGHT REGISTRATION FORM */}

        <section className="flex flex-col justify-center p-6 sm:p-10 lg:p-14">

          {/* Mobile branding */}
          <div className="md:hidden flex items-center gap-3 mb-10">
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

            <div className="mb-8">
              <p className="text-[10px] font-bold tracking-[2px] text-[#a77d3e] mb-3">
                MEMBER REGISTRATION
              </p>

              <h2 className="text-3xl sm:text-4xl font-bold text-[#14243c] tracking-tight">
                Create account
              </h2>

              <p className="text-sm text-slate-500 leading-7 mt-3">
                Enter your details to create your Rijal Al Fajr
                member account.
              </p>
            </div>

            {/* Error message */}
            {error && (
              <div
                role="alert"
                className="mb-6 flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-red-700"
              >
                <AlertCircle size={19} className="shrink-0 mt-0.5" />
                <p className="text-xs leading-6">{error}</p>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-5">

              {/* Full name */}
              <div>
                <label
                  htmlFor="fullName"
                  className="block text-xs font-bold text-[#344258] mb-3"
                >
                  Full name
                </label>

                <div className="flex items-center gap-3 h-13 px-4 rounded-xl border border-slate-200 bg-slate-50 focus-within:bg-white focus-within:border-[#b48a47] focus-within:ring-4 focus-within:ring-[#b48a47]/10 transition-all">
                  <UserRound size={19} className="text-slate-400 shrink-0" />

                  <input
                    id="fullName"
                    type="text"
                    name="fullName"
                    placeholder="Enter your full name"
                    value={form.fullName}
                    onChange={handleChange}
                    autoComplete="name"
                    minLength={3}
                    maxLength={100}
                    required
                    className="w-full min-w-0 bg-transparent outline-none text-sm text-[#24344b] placeholder:text-slate-400"
                  />
                </div>
              </div>

              {/* Email */}
              <div>
                <label
                  htmlFor="email"
                  className="block text-xs font-bold text-[#344258] mb-3"
                >
                  Email address
                </label>

                <div className="flex items-center gap-3 h-13 px-4 rounded-xl border border-slate-200 bg-slate-50 focus-within:bg-white focus-within:border-[#b48a47] focus-within:ring-4 focus-within:ring-[#b48a47]/10 transition-all">
                  <Mail size={19} className="text-slate-400 shrink-0" />

                  <input
                    id="email"
                    type="email"
                    name="email"
                    placeholder="Enter your email address"
                    value={form.email}
                    onChange={handleChange}
                    autoComplete="email"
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

                <div className="flex items-center gap-3 h-13 px-4 rounded-xl border border-slate-200 bg-slate-50 focus-within:bg-white focus-within:border-[#b48a47] focus-within:ring-4 focus-within:ring-[#b48a47]/10 transition-all">
                  <LockKeyhole size={19} className="text-slate-400 shrink-0" />

                  <input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    name="password"
                    placeholder="Create a password"
                    value={form.password}
                    onChange={handleChange}
                    autoComplete="new-password"
                    minLength={8}
                    required
                    className="w-full min-w-0 bg-transparent outline-none text-sm text-[#24344b] placeholder:text-slate-400"
                  />

                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="text-slate-400 hover:text-[#a77d3e] transition-colors"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
                  </button>
                </div>

                <p className="text-[10px] text-slate-400 mt-2">
                  Use at least 8 characters.
                </p>
              </div>

              {/* Confirm password */}
              <div>
                <label
                  htmlFor="confirmPassword"
                  className="block text-xs font-bold text-[#344258] mb-3"
                >
                  Confirm password
                </label>

                <div className="flex items-center gap-3 h-13 px-4 rounded-xl border border-slate-200 bg-slate-50 focus-within:bg-white focus-within:border-[#b48a47] focus-within:ring-4 focus-within:ring-[#b48a47]/10 transition-all">
                  <LockKeyhole size={19} className="text-slate-400 shrink-0" />

                  <input
                    id="confirmPassword"
                    type={showConfirmPassword ? 'text' : 'password'}
                    name="confirmPassword"
                    placeholder="Re-enter your password"
                    value={form.confirmPassword}
                    onChange={handleChange}
                    autoComplete="new-password"
                    required
                    className="w-full min-w-0 bg-transparent outline-none text-sm text-[#24344b] placeholder:text-slate-400"
                  />

                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword((prev) => !prev)}
                    className="text-slate-400 hover:text-[#a77d3e] transition-colors"
                    aria-label={showConfirmPassword ? 'Hide password' : 'Show password'}
                  >
                    {showConfirmPassword ? <EyeOff size={19} /> : <Eye size={19} />}
                  </button>
                </div>
              </div>

              {/* Submit */}
              <button
                type="submit"
                disabled={loading}
                className="w-full h-14 rounded-xl bg-[#142943] hover:bg-[#203c5e] text-white flex items-center justify-center gap-3 font-semibold text-sm shadow-lg shadow-[#142943]/10 hover:shadow-xl hover:-translate-y-0.5 transition-all disabled:opacity-60 disabled:cursor-not-allowed disabled:transform-none"
              >
                {loading ? (
                  <>
                    <LoaderCircle size={19} className="animate-spin" />
                    Creating account...
                  </>
                ) : (
                  <>
                    Create member account
                    <ArrowRight size={19} />
                  </>
                )}
              </button>

            </form>

            <div className="mt-8 pt-6 border-t border-slate-100 text-center">
              <p className="text-xs text-slate-500">
                Already have an account?
              </p>

              <Link
                to="/login"
                className="inline-flex items-center gap-2 mt-3 text-sm font-bold text-[#a77d3e] hover:text-[#142943] transition-colors"
              >
                Sign in instead
                <ArrowRight size={16} />
              </Link>
            </div>

            <div className="mt-7 flex justify-center items-center gap-2 text-[10px] text-slate-400">
              <LockKeyhole size={13} />
              Your information is protected and secure.
            </div>

          </div>
        </section>

      </div>
    </div>
  )
}
