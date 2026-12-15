import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import {
  ArrowLeft, ArrowUpRight, CheckCircle2, Eye, EyeOff, Loader2,
  LockKeyhole, Mail, ShieldCheck, Sparkles, UserRound
} from 'lucide-react'
import api from '../lib/api'
import { saveAuthSession } from '../lib/auth'

const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID || ''
let googleScriptPromise

function loadGoogleIdentity() {
  if (window.google?.accounts?.id) return Promise.resolve()
  if (!googleScriptPromise) {
    googleScriptPromise = new Promise((resolve, reject) => {
      const script = document.createElement('script')
      script.src = 'https://accounts.google.com/gsi/client'
      script.async = true
      script.defer = true
      script.onload = resolve
      script.onerror = () => reject(new Error('Google sign-in could not be loaded.'))
      document.head.appendChild(script)
    })
  }
  return googleScriptPromise
}

function PasswordField({ id, label, value, onChange, autoComplete, error }) {
  const [visible, setVisible] = useState(false)
  return (
    <div>
      <label htmlFor={id} className="mb-2 block text-sm font-medium text-slate-700">{label}</label>
      <div className={`flex items-center rounded-xl border bg-white transition focus-within:ring-4 ${error ? 'border-rose-300 focus-within:border-rose-400 focus-within:ring-rose-100' : 'border-slate-200 focus-within:border-blue-500 focus-within:ring-blue-100'}`}>
        <LockKeyhole size={17} className="ml-4 shrink-0 text-slate-400" />
        <input
          id={id}
          name={id}
          type={visible ? 'text' : 'password'}
          value={value}
          onChange={onChange}
          autoComplete={autoComplete}
          minLength={8}
          maxLength={128}
          required
          className="h-12 min-w-0 flex-1 bg-transparent px-3 text-sm text-slate-900 outline-none placeholder:text-slate-400"
          placeholder="At least 8 characters"
          aria-invalid={Boolean(error)}
        />
        <button type="button" onClick={() => setVisible(value => !value)} className="mr-3 rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700" aria-label={visible ? 'Hide password' : 'Show password'} aria-pressed={visible}>
          {visible ? <EyeOff size={17} /> : <Eye size={17} />}
        </button>
      </div>
    </div>
  )
}

function responseError(error, fallback) {
  if (error?.response?.data?.error) return error.response.data.error
  if (error?.message === 'The server returned an incomplete sign-in response.') {
    return 'The server accepted the request but did not return a complete sign-in session. Restart the Flask backend and try again.'
  }
  if (error?.request && !error?.response) {
    return `The SkillBridge API did not respond at ${api.defaults.baseURL}. Start the Flask backend and try again.`
  }
  if (error?.response?.status >= 500) {
    return 'The server encountered an error while processing your request. Check the Flask backend output and try again.'
  }
  return fallback
}

export default function AuthPage() {
  const location = useLocation()
  const navigate = useNavigate()
  const mode = location.pathname === '/signup'
    ? 'signup'
    : location.pathname === '/forgot-password'
      ? 'forgot'
      : location.pathname === '/reset-password'
        ? 'reset'
        : 'login'

  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [rememberMe, setRememberMe] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [googleLoadError, setGoogleLoadError] = useState(false)
  const googleButtonRef = useRef(null)
  const resetToken = new URLSearchParams(location.search).get('token') || ''
  const isRecovery = mode === 'forgot' || mode === 'reset'

  useEffect(() => {
    setName('')
    setEmail('')
    setPassword('')
    setConfirmPassword('')
    setRememberMe(false)
    setError('')
    setNotice('')
  }, [mode])

  const handleGoogleCredential = useCallback(async credential => {
    if (!credential) {
      setError('Google did not return a sign-in credential. Please try again.')
      return
    }
    setBusy(true)
    setError('')
    try {
      const { data } = await api.post('/auth/google', { credential, remember_me: rememberMe })
      saveAuthSession(data, rememberMe)
      navigate('/dashboard', { replace: true })
    } catch (requestError) {
      setError(responseError(requestError, 'Google sign-in failed. Please try again.'))
    } finally {
      setBusy(false)
    }
  }, [navigate, rememberMe])

  useEffect(() => {
    if (!GOOGLE_CLIENT_ID || isRecovery) return undefined
    let active = true
    loadGoogleIdentity()
      .then(() => {
        if (!active || !googleButtonRef.current) return
        window.google.accounts.id.initialize({
          client_id: GOOGLE_CLIENT_ID,
          callback: result => handleGoogleCredential(result.credential)
        })
        window.google.accounts.id.renderButton(googleButtonRef.current, {
          theme: 'outline',
          size: 'large',
          shape: 'pill',
          text: 'continue_with',
          width: Math.min(400, Math.max(220, googleButtonRef.current.clientWidth))
        })
      })
      .catch(() => {
        if (active) setGoogleLoadError(true)
      })

    return () => {
      active = false
      googleButtonRef.current?.replaceChildren()
    }
  }, [handleGoogleCredential, isRecovery])

  async function handleSubmit(event) {
    event.preventDefault()
    if (busy) return
    setError('')
    setNotice('')

    if (mode === 'signup' && password !== confirmPassword) {
      setError('Your passwords do not match.')
      return
    }
    if (mode === 'reset' && password !== confirmPassword) {
      setError('Your passwords do not match.')
      return
    }
    if (mode === 'reset' && !resetToken) {
      setError('This password reset link is invalid or has expired.')
      return
    }

    setBusy(true)
    try {
      if (mode === 'forgot') {
        const { data } = await api.post('/auth/forgot-password', { email: email.trim() })
        setNotice(data.message)
      } else if (mode === 'reset') {
        const { data } = await api.post('/auth/reset-password', { token: resetToken, password })
        setNotice(data.message)
        setPassword('')
        setConfirmPassword('')
      } else {
        const endpoint = mode === 'signup' ? '/auth/register' : '/auth/login'
        const body = mode === 'signup'
          ? { name: name.trim(), email: email.trim(), password, remember_me: rememberMe }
          : { email: email.trim(), password, remember_me: rememberMe }
        const { data } = await api.post(endpoint, body)
        saveAuthSession(data, rememberMe)
        navigate('/dashboard', { replace: true })
      }
    } catch (requestError) {
      setError(responseError(requestError, 'We could not complete your request. Please try again.'))
    } finally {
      setBusy(false)
    }
  }

  const title = mode === 'signup' ? 'Create your account'
    : mode === 'forgot' ? 'Reset your password'
      : mode === 'reset' ? 'Choose a new password'
        : 'Welcome back'
  const subtitle = mode === 'signup' ? 'Start building a career plan that fits you.'
    : mode === 'forgot' ? 'We’ll email you a secure password reset link.'
      : mode === 'reset' ? 'Choose a new password for your account.'
        : 'Sign in to continue your career journey.'
  const submitLabel = mode === 'signup' ? 'Create account'
    : mode === 'forgot' ? 'Send reset link'
      : mode === 'reset' ? 'Save new password'
        : 'Sign in'
  const progressLabel = mode === 'signup' ? 'Creating your account…'
    : mode === 'login' ? 'Signing you in…'
      : mode === 'forgot' ? 'Sending your reset request…'
        : 'Updating your password…'

  return (
    <div className="min-h-screen bg-[#F4F7FB] lg:grid lg:grid-cols-[minmax(0,1.05fr)_minmax(500px,.95fr)]">
      <aside className="relative hidden min-h-screen overflow-hidden bg-[#10213D] px-12 py-10 text-white lg:flex lg:flex-col xl:px-16">
        <div className="absolute -left-36 top-36 h-96 w-96 rounded-full bg-blue-500/15 blur-3xl" />
        <div className="absolute -bottom-48 right-[-6rem] h-[32rem] w-[32rem] rounded-full bg-orange-400/10 blur-3xl" />
        <Link to="/" className="relative z-10 inline-flex w-fit items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/10 ring-1 ring-white/15"><Sparkles size={22} className="text-orange-300" /></span>
          <span className="text-lg font-bold tracking-tight">SkillBridge <span className="text-blue-300">AI</span></span>
        </Link>

        <div className="relative z-10 my-auto max-w-xl py-16">
          <p className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[.06] px-3.5 py-2 text-xs font-medium text-blue-100">
            <Sparkles size={14} className="text-orange-300" /> Your next chapter starts here
          </p>
          <h1 className="text-5xl font-semibold leading-[1.12] tracking-tight xl:text-6xl">Build skills.<br /><span className="text-blue-300">Bridge your</span><br />future.</h1>
          <p className="mt-6 max-w-md text-base leading-7 text-slate-300">Turn your experience into a clear, practical roadmap for the career you want.</p>

          <div className="mt-10 space-y-4">
            {[
              ['Personalized direction', 'Explore roles that align with your strengths.'],
              ['A plan you can follow', 'Make steady progress with focused learning steps.'],
              ['Your skills, clearly mapped', 'See what you already bring and what to build next.']
            ].map(([heading, detail]) => (
              <div key={heading} className="flex items-start gap-3">
                <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-blue-400/15 text-blue-200"><CheckCircle2 size={15} /></span>
                <div><p className="text-sm font-semibold text-white">{heading}</p><p className="mt-0.5 text-xs leading-5 text-slate-400">{detail}</p></div>
              </div>
            ))}
          </div>
        </div>

        <div className="relative z-10 flex items-center justify-between border-t border-white/10 pt-5 text-xs text-slate-400">
          <span>SkillBridge AI · Career intelligence</span>
          <span className="inline-flex items-center gap-1.5"><ShieldCheck size={14} /> Secure account access</span>
        </div>
      </aside>

      <main className="flex min-h-screen items-center justify-center px-5 py-9 sm:px-8 lg:px-12">
        <div className="w-full max-w-[440px]">
          <Link to="/" className="mb-9 inline-flex items-center gap-2 text-sm font-semibold text-[#10213D] lg:hidden">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#10213D] text-orange-300"><Sparkles size={18} /></span>
            SkillBridge AI
          </Link>

          <div className="rounded-3xl bg-white p-6 shadow-[0_24px_70px_-35px_rgba(16,33,61,.28)] ring-1 ring-slate-200/80 sm:p-9">
            {mode === 'reset' && <Link to="/login" className="mb-6 inline-flex items-center gap-2 text-xs font-medium text-slate-500 transition hover:text-[#10213D]"><ArrowLeft size={15} /> Back to sign in</Link>}
            <div className="mb-7">
              <p className="mb-2 text-xs font-semibold uppercase tracking-[.16em] text-blue-700">{isRecovery ? 'Account recovery' : 'SkillBridge AI'}</p>
              <h2 className="text-3xl font-semibold tracking-tight text-[#10213D]">{title}</h2>
              <p className="mt-2 text-sm leading-6 text-slate-500">{subtitle}</p>
            </div>

            {error && <div role="alert" className="mb-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm leading-5 text-rose-800">{error}</div>}
            {notice && <div role="status" className="mb-5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm leading-5 text-emerald-800">{notice}</div>}

            <form onSubmit={handleSubmit} className="space-y-4">
              {(mode === 'signup') && (
                <div>
                  <label htmlFor="full-name" className="mb-2 block text-sm font-medium text-slate-700">Full name</label>
                  <div className="flex items-center rounded-xl border border-slate-200 bg-white transition focus-within:border-blue-500 focus-within:ring-4 focus-within:ring-blue-100">
                    <UserRound size={17} className="ml-4 shrink-0 text-slate-400" />
                    <input id="full-name" name="name" type="text" autoComplete="name" value={name} onChange={event => setName(event.target.value)} maxLength={80} required placeholder="Your name" className="h-12 min-w-0 flex-1 bg-transparent px-3 text-sm text-slate-900 outline-none placeholder:text-slate-400" />
                  </div>
                </div>
              )}

              {mode !== 'reset' && (
                <div>
                  <label htmlFor="email" className="mb-2 block text-sm font-medium text-slate-700">Email address</label>
                  <div className="flex items-center rounded-xl border border-slate-200 bg-white transition focus-within:border-blue-500 focus-within:ring-4 focus-within:ring-blue-100">
                    <Mail size={17} className="ml-4 shrink-0 text-slate-400" />
                    <input id="email" name="email" type="email" autoComplete="email" value={email} onChange={event => setEmail(event.target.value)} maxLength={254} required placeholder="you@example.com" className="h-12 min-w-0 flex-1 bg-transparent px-3 text-sm text-slate-900 outline-none placeholder:text-slate-400" />
                  </div>
                </div>
              )}

              {(mode === 'login' || mode === 'signup' || mode === 'reset') && (
                <PasswordField id="password" label={mode === 'reset' ? 'New password' : 'Password'} value={password} onChange={event => setPassword(event.target.value)} autoComplete={mode === 'login' ? 'current-password' : mode === 'signup' ? 'new-password' : 'new-password'} />
              )}
              {(mode === 'signup' || mode === 'reset') && (
                <PasswordField id="confirm-password" label="Confirm password" value={confirmPassword} onChange={event => setConfirmPassword(event.target.value)} autoComplete="new-password" />
              )}

              {(mode === 'login' || mode === 'signup') && (
                <div className="flex items-center justify-between pt-0.5">
                  <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-slate-600">
                    <input type="checkbox" checked={rememberMe} onChange={event => setRememberMe(event.target.checked)} className="h-4 w-4 rounded border-slate-300 text-blue-700 focus:ring-blue-600" />
                    Remember me
                  </label>
                  {mode === 'login' && <Link to="/forgot-password" className="text-xs font-semibold text-blue-700 transition hover:text-blue-900">Forgot password?</Link>}
                </div>
              )}

              <button type="submit" disabled={busy} className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#10213D] px-4 text-sm font-semibold text-white shadow-lg shadow-[#10213D]/15 transition hover:bg-[#19365F] focus:outline-none focus:ring-4 focus:ring-blue-200 disabled:cursor-not-allowed disabled:opacity-65">
                {busy && <Loader2 size={17} className="animate-spin" />}
                {busy ? progressLabel : submitLabel}
                {!busy && !isRecovery && <ArrowUpRight size={16} />}
              </button>
              {busy && <p role="status" aria-live="polite" className="text-center text-xs text-slate-500">Your request is processing. Please wait for it to finish.</p>}
            </form>

            {(mode === 'login' || mode === 'signup') && (
              <>
                <div className="my-6 flex items-center gap-3"><span className="h-px flex-1 bg-slate-200" /><span className="text-[11px] font-medium uppercase tracking-[.12em] text-slate-400">Or continue with</span><span className="h-px flex-1 bg-slate-200" /></div>
                {GOOGLE_CLIENT_ID ? (
                  <>
                    <div ref={googleButtonRef} className="flex min-h-10 justify-center" />
                    {googleLoadError && <p role="alert" className="mt-2 text-center text-xs text-rose-700">Google sign-in could not load. Please use your email and password.</p>}
                  </>
                ) : (
                  <div>
                    <button type="button" disabled title="Configure VITE_GOOGLE_CLIENT_ID and GOOGLE_CLIENT_ID to enable Google sign-in" className="flex h-11 w-full cursor-not-allowed items-center justify-center gap-2.5 rounded-xl border border-slate-200 bg-white text-sm font-medium text-slate-400">
                      <span className="font-bold text-base text-blue-500">G</span> Continue with Google
                    </button>
                    <p className="mt-2 text-center text-[11px] leading-5 text-slate-400">Google sign-in requires a configured OAuth client ID.</p>
                  </div>
                )}
              </>
            )}

            <div className="mt-7 border-t border-slate-100 pt-5 text-center text-sm text-slate-500">
              {mode === 'login' && <>New to SkillBridge AI? <Link to="/signup" className="font-semibold text-blue-700 hover:text-blue-900">Create an account</Link></>}
              {mode === 'signup' && <>Already have an account? <Link to="/login" className="font-semibold text-blue-700 hover:text-blue-900">Sign in</Link></>}
              {mode === 'forgot' && <>Remembered it? <Link to="/login" className="font-semibold text-blue-700 hover:text-blue-900">Back to sign in</Link></>}
              {mode === 'reset' && <>Password updated? <Link to="/login" className="font-semibold text-blue-700 hover:text-blue-900">Sign in</Link></>}
            </div>
          </div>
          <p className="mt-5 text-center text-[11px] text-slate-400">Your career journey, built one step at a time.</p>
        </div>
      </main>
    </div>
  )
}
