import React, { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { AnimatePresence, m } from 'motion/react'
import { IconArrowLeft, IconArrowRight, IconEye, IconEyeOff, IconLock, IconMail, IconAlertCircle, IconInfoCircle } from '@tabler/icons-react'
import { useAuth } from '../context/AuthContext'
import { EASE_OUT, MaskLine, Stagger, StaggerItem } from '../components/motion'
import { AccentBar, DarkField, Logo } from '../components/public'
import loginPhoto from '../assets/photos/login-mechanic.webp'

const STATS = [
  { label: 'Job stages tracked', value: '5' },
  { label: 'Staff roles', value: '3' },
  { label: 'Invoice format', value: 'A5' },
]

export const Login = () => {
  const navigate = useNavigate()
  const { login } = useAuth()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [rememberMe, setRememberMe] = useState(true)
  const [error, setError] = useState('')
  const [showForgot, setShowForgot] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setSubmitting(true)

    try {
      await login(email, password, rememberMe)
      navigate('/dashboard')
    } catch (err) {
      setError(err.message || 'Authentication failed. Please verify credentials.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="min-h-screen bg-ink text-white font-sans antialiased lg:grid lg:grid-cols-[1.15fr_1fr]">
      {/* ── Brand panel: photo + headline (a short banner on phones) ── */}
      <aside className="relative overflow-hidden h-[260px] sm:h-[320px] lg:h-auto lg:min-h-screen">
        <m.img
          src={loginPhoto}
          alt=""
          decoding="async"
          fetchPriority="high"
          className="absolute inset-0 w-full h-full object-cover object-[center_30%]"
          initial={{ scale: 1.1, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 1.8, ease: EASE_OUT }}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/55 to-ink/25 lg:bg-gradient-to-r lg:from-ink/40 lg:via-ink/60 lg:to-ink" aria-hidden="true" />
        <div className="absolute inset-0 bg-gradient-to-t from-ink/90 via-transparent to-transparent" aria-hidden="true" />

        <div className="relative h-full flex flex-col justify-between p-6 sm:p-10 lg:p-14">
          <Logo />

          <div className="hidden lg:block max-w-[520px]">
            <m.div className="eyebrow mb-5" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.3 }}>
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-dot-pulse" /> Console online
            </m.div>
            <h2 className="display-title text-white text-[clamp(3rem,5vw,4.75rem)]">
              <MaskLine delay={0.2}>Every bay.</MaskLine>
              <MaskLine delay={0.32}>Every job.</MaskLine>
              <MaskLine delay={0.44} className="text-signal">One console.</MaskLine>
            </h2>
            <m.p className="mt-6 text-[16px] leading-relaxed text-white/70 max-w-[440px]"
              initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.7 }}>
              Track intake through delivery, balance technician workloads, keep parts stocked and issue VAT-ready invoices.
            </m.p>

            <Stagger onMount delay={0.9} gap={0.1} className="mt-10 pt-8 border-t border-white/15 grid grid-cols-3 gap-6">
              {STATS.map((s) => (
                <StaggerItem key={s.label}>
                  <div className="font-display text-[36px] font-bold leading-none text-white">{s.value}</div>
                  <div className="mt-2 text-[11px] font-bold uppercase tracking-[0.14em] text-white/55">{s.label}</div>
                </StaggerItem>
              ))}
            </Stagger>
          </div>
        </div>
      </aside>

      {/* ── Sign-in form ── */}
      <main className="relative flex items-start lg:items-center justify-center px-5 sm:px-10 pb-14 -mt-16 lg:mt-0 lg:py-16 lg:bg-ink2/40 lg:border-l lg:border-white/5">
        <m.div
          className="w-full max-w-[420px] rounded-xl lg:rounded-none border border-white/10 lg:border-0 bg-ink2 lg:bg-transparent p-6 sm:p-8 lg:p-0 shadow-[0_30px_60px_-30px_rgba(0,0,0,0.9)] lg:shadow-none"
          initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, delay: 0.15, ease: EASE_OUT }}
        >
          <div className="eyebrow mb-3">Staff access</div>
          <h1 className="display-title text-white text-[44px]">Sign in</h1>
          <AccentBar className="mt-4 mb-4" />
          <p className="text-[14px] text-white/60 mb-8">Use the email and password issued by your station administrator.</p>

          <AnimatePresence>
            {error && (
              <m.div role="alert"
                initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0, transition: { duration: 0.18 } }}
                transition={{ duration: 0.3, ease: EASE_OUT }}
                className="overflow-hidden"
              >
                <div className="mb-5 flex items-start gap-2.5 rounded-md border border-red-400/30 bg-red-500/10 px-4 py-3 text-[13px] text-red-200">
                  <IconAlertCircle size={17} className="shrink-0 mt-px" /> {error}
                </div>
              </m.div>
            )}
          </AnimatePresence>

          <form onSubmit={handleSubmit} className="space-y-5" id="login-form">
            <DarkField
              label="Email" id="login-email" type="email" icon={IconMail} required
              autoComplete="username" placeholder="you@station.lk"
              value={email} onChange={(e) => setEmail(e.target.value)}
            />

            <DarkField
              label="Password" id="login-password" type={showPassword ? 'text' : 'password'} icon={IconLock} required
              autoComplete="current-password"
              value={password} onChange={(e) => setPassword(e.target.value)}
              trailing={
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  className="w-10 h-10 inline-flex items-center justify-center rounded-md text-white/50 hover:text-white hover:bg-white/5 transition-colors"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  aria-pressed={showPassword}
                >
                  {showPassword ? <IconEyeOff size={18} /> : <IconEye size={18} />}
                </button>
              }
            />

            <div className="flex items-center justify-between gap-3 text-[13px]">
              <label htmlFor="login-remember" className="inline-flex items-center gap-2.5 min-h-[44px] text-white/70 select-none">
                <input
                  id="login-remember"
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="w-[18px] h-[18px] rounded accent-signalDeep"
                />
                Keep me signed in
              </label>
              <button
                type="button"
                onClick={() => setShowForgot((s) => !s)}
                className="min-h-[44px] font-semibold text-signal hover:text-white transition-colors"
                id="forgot-password"
                aria-expanded={showForgot}
                aria-controls="forgot-help"
              >
                Forgot password?
              </button>
            </div>

            <AnimatePresence>
              {showForgot && (
                <m.div id="forgot-help"
                  initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0, transition: { duration: 0.18 } }}
                  transition={{ duration: 0.3, ease: EASE_OUT }}
                  className="overflow-hidden"
                >
                  <div className="flex items-start gap-2.5 rounded-md border border-signal/25 bg-signal/10 px-4 py-3 text-[13px] text-white/80">
                    <IconInfoCircle size={17} className="shrink-0 mt-px text-signal" />
                    Please contact your station administrator to reset your password.
                  </div>
                </m.div>
              )}
            </AnimatePresence>

            <button type="submit" disabled={submitting} className="btn-signal w-full !h-[52px] disabled:opacity-60 disabled:cursor-wait" id="login-submit">
              {submitting
                ? <><span className="w-4 h-4 rounded-full border-2 border-white border-t-transparent animate-spin" /> Signing in…</>
                : <>Sign in <IconArrowRight size={18} /></>}
            </button>
          </form>

          <Link to="/" className="mt-8 inline-flex items-center gap-1.5 min-h-[44px] text-[13px] font-semibold text-white/55 hover:text-white transition-colors" id="login-back-home">
            <IconArrowLeft size={16} /> Back to home
          </Link>
        </m.div>
      </main>
    </div>
  )
}

export default Login
