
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
  Users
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
      const { data, error: loginError } = await signIn(
        email,
        password
      )

      if (loginError) throw loginError

      if (!data?.user) {
        throw new Error('Unable to authenticate your account.')
      }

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

      if (profile.account_status !== 'active') {
        await signOut()
        throw new Error(
          'Your account is inactive. Please contact the administrator.'
        )
      }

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
    <div className="min-h-screen w-full bg-[#F7F8F5] flex items-center justify-center p-3 sm:p-6">

      <div className="w-full max-w-6xl bg-white rounded-2xl shadow-xl overflow-hidden grid md:grid-cols-2 min-h-0 md:min-h-[650px]">

        {/* LEFT BRANDING SECTION */}

        <section className="relative hidden md:flex flex-col justify-between overflow-hidden bg-[#123D2A] p-8 lg:p-14 text-white">

          <div className="absolute -right-32 top-20 w-96 h-96 rounded-full border border-[#D6B56D]/15" />
          <div className="absolute -right-20 top-32 w-72 h-72 rounded-full border border-[#D6B56D]/15" />
          <div className="absolute -left-32 -bottom-40 w-96 h-96 rounded-full bg-[#D6B56D]/5 blur-3xl" />

          <div className="relative z-10 flex items-center gap-4">
            <div className="w-14 h-14 shrink-0 rounded-xl border border-[#D6B56D]/60 flex items-center justify-center text-[#D6B56D]">
              <ShieldCheck size={30} />
            </div>

            <div>
              <h1 className="text-xl font-extrabold tracking-[3px]">
                RIJAL AL FAJR
              </h1>
              <p className="text-[9px] tracking-[2px] text-[#C5D3CA] mt-1">
                COMMUNITY & MEMBERSHIP
              </p>
            </div>
          </div>

          <div className="relative z-10 max-w-md my-12">

            <div className="flex items-center gap-3 text-[#D6B56D] text-[10px] font-bold tracking-[3px] mb-7">
              <span className="w-8 h-px bg-[#D6B56D]" />
              ASSALAMU ALAIKUM
            </div>

            <h2 className="text-4xl lg:text-5xl xl:text-6xl font-bold leading-[1.15] tracking-tight">
              United in faith.
              <span className="block text-[#D6B56D] mt-2">
                Strong in brotherhood.
              </span>
            </h2>

            <p className="text-[#C5D3CA] text-sm leading-8 mt-7 max-w-sm">
              Faith. Brotherhood. Service.
            </p>

            <div className="mt-12 space-y-6">

              <div className="flex items-center gap-4">
                <div className="w-10 h-10 shrink-0 rounded-lg bg-white/5 border border-white/10 flex items-center justify-center text-[#D6B56D]">
                  <ShieldCheck size={19} />
                </div>

                <p className="text-sm font-semibold">
                  Amanah & Trust
                </p>
              </div>

              <div className="flex items-center gap-4">
                <div className="w-10 h-10 shrink-0 rounded-lg bg-white/5 border border-white/10 flex items-center justify-center text-[#D6B56D]">
                  <Users size={19} />
                </div>

                <p className="text-sm font-semibold">
                  Ukhuwwah & Unity
                </p>
              </div>

            </div>
          </div>

          <div className="relative z-10 border-t border-white/10 pt-6 flex justify-between gap-3 text-[9px] tracking-widest text-[#B8C9BD]">
            <span>RIJAL AL FAJR</span>
            <span>UNITED IN BROTHERHOOD</span>
          </div>
        </section>

        {/* RIGHT LOGIN SECTION */}

        <section className="flex flex-col justify-center p-5 sm:p-8 lg:p-14">

          {/* Mobile branding */}
          <div className="md:hidden flex items-center gap-3 mb-8 sm:mb-10">
            <div className="w-11 h-11 shrink-0 rounded-xl bg-[#123D2A] flex items-center justify-center text-[#D6B56D]">
              <ShieldCheck size={24} />
            </div>

            <div>
              <h1 className="text-base sm:text-lg font-extrabold tracking-wider text-[#123D2A]">
                RIJAL AL FAJR
              </h1>
              <p className="text-[9px] tracking-widest text-slate-500">
                COMMUNITY & MEMBERSHIP
              </p>
            </div>
          </div>

          <div className="w-full max-w-md mx-auto">

            {/* Heading */}
            <div className="mb-7 sm:mb-9">

             

              <p className="text-[10px] font-bold tracking-[2px] text-[#A17A35] mb-2">
                MEMBER ACCESS
              </p>

              <h2 className="text-3xl sm:text-4xl font-bold text-[#123D2A] tracking-tight">
                Welcome back
              </h2>

              <p className="text-sm text-slate-500 leading-6 mt-3">
                Assalamu Alaikum. Sign in to continue.
              </p>
            </div>

            {/* Error message */}
            {error && (
              <div
                role="alert"
                className="mb-5 flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-3 sm:p-4 text-red-700"
              >
                <AlertCircle size={19} className="shrink-0 mt-0.5" />

                <p className="text-xs leading-6 break-words">
                  {error}
                </p>
              </div>
            )}

            {/* Login form */}
            <form onSubmit={handleSubmit} className="space-y-5 sm:space-y-6">

              {/* Email */}
              <div>
                <label
                  htmlFor="email"
                  className="block text-xs font-bold text-[#344258] mb-2 sm:mb-3"
                >
                  Email address
                </label>

                <div className="flex items-center gap-3 h-13 sm:h-14 px-3 sm:px-4 rounded-xl border border-slate-200 bg-[#F8FAF8] focus-within:bg-white focus-within:border-[#A17A35] focus-within:ring-4 focus-within:ring-[#D6B56D]/15 transition-all">

                  <Mail size={19} className="text-slate-400 shrink-0" />

                  <input
                    id="email"
                    type="email"
                    name="email"
                    placeholder="Enter your email"
                    value={form.email}
                    onChange={handleChange}
                    autoComplete="username"
                    required
                    className="w-full min-w-0 bg-transparent outline-none text-sm text-[#243D30] placeholder:text-slate-400"
                  />
                </div>
              </div>

              {/* Password */}
              <div>
                <label
                  htmlFor="password"
                  className="block text-xs font-bold text-[#344258] mb-2 sm:mb-3"
                >
                  Password
                </label>

                <div className="flex items-center gap-3 h-13 sm:h-14 px-3 sm:px-4 rounded-xl border border-slate-200 bg-[#F8FAF8] focus-within:bg-white focus-within:border-[#A17A35] focus-within:ring-4 focus-within:ring-[#D6B56D]/15 transition-all">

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
                    className="w-full min-w-0 bg-transparent outline-none text-sm text-[#243D30] placeholder:text-slate-400"
                  />

                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="shrink-0 text-slate-400 hover:text-[#A17A35] transition-colors"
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
              <div className="flex flex-wrap items-center justify-between gap-2">

                <div className="flex items-center gap-2 text-[11px] text-slate-400">
                  <ShieldCheck size={15} />
                  Amanah & Privacy
                </div>

                <span className="text-[10px] sm:text-[11px] text-slate-400">
                  Forgot password? Contact admin
                </span>

              </div>

              {/* Submit button */}
              <button
                type="submit"
                disabled={loading}
                className="w-full min-h-13 sm:h-14 rounded-xl bg-[#123D2A] hover:bg-[#1B5139] text-white flex items-center justify-center gap-3 font-semibold text-sm shadow-lg shadow-[#123D2A]/10 hover:shadow-xl hover:-translate-y-0.5 transition-all disabled:opacity-60 disabled:cursor-not-allowed disabled:transform-none"
              >
                {loading ? (
                  <>
                    <LoaderCircle size={19} className="animate-spin" />
                    Signing in...
                  </>
                ) : (
                  <>
                    Sign in
                    <ArrowRight size={19} />
                  </>
                )}
              </button>

            </form>

            {/* Registration link */}
            <div className="mt-8 sm:mt-9 pt-6 sm:pt-7 border-t border-slate-100 text-center">

              <p className="text-xs text-slate-500">
                New to Rijal Al Fajr?
              </p>

              <Link
                to="/register"
                className="inline-flex items-center justify-center gap-2 mt-3 text-sm font-bold text-[#A17A35] hover:text-[#123D2A] transition-colors"
              >
                Join our brotherhood
                <ArrowRight size={16} />
              </Link>

            </div>

            {/* Security footer */}
            <div className="mt-7 sm:mt-9 flex justify-center items-center gap-2 text-[10px] text-slate-400 text-center">
              <LockKeyhole size={13} className="shrink-0" />
              <span>Developed by Mutahir Showket</span>
            </div>

          </div>

        </section>

      </div>
    </div>
  )
}
