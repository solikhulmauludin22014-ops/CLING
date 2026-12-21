'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { useTheme } from '@/lib/context/ThemeContext'
import { useLanguage } from '@/lib/context/LanguageContext'
import ThemeToggle from '@/components/ThemeToggle'

export default function LoginPage() {
  const { theme } = useTheme()
  const { language } = useLanguage()
  const isDark = theme === 'dark'
  const tr = (id: string, en: string) => (language === 'id' ? id : en)

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const primaryVisualSrc = '/images/login-user.gif'
  const fallbackVisualSrc = '/images/login-coding.gif'
  const [activeVisualSrc, setActiveVisualSrc] = useState(primaryVisualSrc)
  const [showVisualFallback, setShowVisualFallback] = useState(false)

  const [showForgotPassword, setShowForgotPassword] = useState(false)
  const [forgotEmail, setForgotEmail] = useState('')
  const [forgotError, setForgotError] = useState('')
  const [forgotSuccess, setForgotSuccess] = useState(false)
  const [forgotLoading, setForgotLoading] = useState(false)

  const closeForgotPassword = () => {
    setShowForgotPassword(false)
    setForgotEmail('')
    setForgotError('')
    setForgotSuccess(false)
    setForgotLoading(false)
  }

  useEffect(() => {
    if (!showForgotPassword) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        closeForgotPassword()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [showForgotPassword])

  const handleForgotPassword = async (event: React.FormEvent) => {
    event.preventDefault()
    setForgotError('')
    setForgotLoading(true)

    try {
      const supabase = createClient()
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(forgotEmail, {
        redirectTo: `${window.location.origin}/auth/confirm?next=/reset-password`,
      })

      if (resetError) {
        setForgotError(resetError.message)
        return
      }

      setForgotSuccess(true)
    } catch {
      setForgotError(tr('Terjadi kesalahan. Silakan coba lagi.', 'An error occurred. Please try again.'))
    } finally {
      setForgotLoading(false)
    }
  }

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    setError('')
    setLoading(true)

    try {
      const supabase = createClient()
      const { data, error: signInError } = await supabase.auth.signInWithPassword({
        email,
        password,
      })

      if (signInError) {
        if (signInError.message.includes('Invalid login credentials')) {
          setError(tr('Email atau password salah.', 'Incorrect email or password.'))
        } else {
          setError(signInError.message)
        }
        setLoading(false)
        return
      }

      if (data.user) {
        const { data: profile } = await supabase
          .from('profiles')
          .select('role')
          .eq('id', data.user.id)
          .maybeSingle()

        const userRole = profile?.role || 'siswa'
        window.location.href = userRole === 'guru' ? '/guru/dashboard' : '/siswa/compiler'
      }
    } catch {
      setError(tr('Terjadi kesalahan. Silakan coba lagi.', 'An error occurred. Please try again.'))
      setLoading(false)
    }
  }

  const inputClass = `w-full min-h-[44px] px-4 py-2.5 rounded-lg border text-sm transition-colors duration-150 ${
    isDark
      ? 'bg-slate-900 border-slate-600 text-slate-100 placeholder-slate-400 focus:border-emerald-400'
      : 'bg-white border-slate-300 text-slate-900 placeholder-slate-500 focus:border-emerald-700'
  }`

  return (
    <div
      className={`min-h-screen flex flex-col transition-colors duration-150 ${
        isDark ? 'bg-slate-900 text-slate-50' : 'bg-slate-50 text-slate-900'
      }`}
    >
      <header className="max-w-6xl w-full mx-auto px-4 sm:px-6 pt-4 flex items-center justify-between">
        <Link
          href="/"
          className={`inline-flex items-center gap-2 min-h-[44px] text-sm font-medium transition-colors duration-150 ${
            isDark ? 'text-slate-300 hover:text-white' : 'text-slate-700 hover:text-slate-900'
          }`}
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
          <span>{tr('Beranda CLING', 'CLING Home')}</span>
        </Link>
        <ThemeToggle />
      </header>

      <main className="flex-1 flex items-center justify-center px-4 sm:px-6 py-8 sm:py-12">
        <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-6 w-full max-w-md mx-auto">
            <div className="mb-6">
              <div className="flex items-center gap-3 mb-4">
                <span className="inline-flex items-center justify-center w-10 h-10 rounded-lg bg-emerald-700 text-white">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4" />
                  </svg>
                </span>
                <div>
                  <p className="text-lg font-semibold leading-tight">CLING</p>
                  <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                    Clean Learning Integrated Gateway
                  </p>
                </div>
              </div>
              <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight">
                {tr('Masuk ke akun CLING', 'Sign in to CLING')}
              </h1>
              <p className={`mt-1.5 text-sm ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                {tr('Gunakan akun siswa atau guru yang sudah terdaftar.', 'Use your registered student or teacher account.')}
              </p>
            </div>

            <div
              className={`rounded-xl border p-6 sm:p-8 ${
                isDark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'
              }`}
            >
              {error && (
                <div
                  role="alert"
                  className={`mb-5 px-4 py-3 rounded-lg border text-sm flex items-start gap-2.5 ${
                    isDark
                      ? 'bg-red-950/60 border-red-800 text-red-200'
                      : 'bg-red-50 border-red-200 text-red-800'
                  }`}
                >
                  <svg className="w-4 h-4 shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <span>{error}</span>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label
                    htmlFor="login-email"
                    className={`block text-sm font-medium mb-1.5 ${isDark ? 'text-slate-200' : 'text-slate-800'}`}
                  >
                    {tr('Email', 'Email')}
                  </label>
                  <input
                    id="login-email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="nama@sekolah.sch.id"
                    required
                    className={inputClass}
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label
                      htmlFor="login-password"
                      className={`block text-sm font-medium ${isDark ? 'text-slate-200' : 'text-slate-800'}`}
                    >
                      {tr('Password', 'Password')}
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setForgotEmail(email)
                        setShowForgotPassword(true)
                      }}
                      className={`text-xs font-medium min-h-[32px] px-1 rounded transition-colors duration-150 ${
                        isDark ? 'text-emerald-400 hover:text-emerald-300' : 'text-emerald-700 hover:text-emerald-800'
                      }`}
                    >
                      {tr('Lupa password?', 'Forgot password?')}
                    </button>
                  </div>
                  <div className="relative">
                    <input
                      id="login-password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="current-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder={tr('Masukkan password', 'Enter password')}
                      required
                      className={`${inputClass} pr-12`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={
                        showPassword
                          ? tr('Sembunyikan password', 'Hide password')
                          : tr('Tampilkan password', 'Show password')
                      }
                      aria-pressed={showPassword}
                      className={`absolute right-0.5 top-1/2 -translate-y-1/2 inline-flex items-center justify-center min-h-[44px] min-w-[44px] rounded-lg transition-colors duration-150 ${
                        isDark ? 'text-slate-300 hover:text-white' : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {showPassword ? (
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={1.75}
                            d="M13.875 18.825A10.05 10.05 0 0112 19c-5 0-9.27-3.11-11-7.5a12.1 12.1 0 013.256-4.752m3.357-2.27A9.956 9.956 0 0112 5c5 0 9.27 3.11 11 7.5a12.108 12.108 0 01-4.41 5.264M9.88 9.88a3 3 0 104.24 4.24"
                          />
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M3 3l18 18" />
                        </svg>
                      ) : (
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={1.75}
                            d="M2.458 12C3.732 7.943 7.523 5 12 5c4.477 0 8.268 2.943 9.542 7-1.274 4.057-5.065 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"
                          />
                        </svg>
                      )}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full min-h-[44px] bg-emerald-700 hover:bg-emerald-800 text-white py-3 px-4 rounded-lg font-medium text-sm transition-colors duration-150 disabled:opacity-50"
                >
                  {loading ? tr('Memproses...', 'Signing in...') : tr('Masuk', 'Sign In')}
                </button>
              </form>

              <div className={`mt-6 pt-5 border-t text-center text-sm ${isDark ? 'border-slate-700 text-slate-400' : 'border-slate-200 text-slate-600'}`}>
                {tr('Belum punya akun?', "Don't have an account?")}{' '}
                <Link
                  href="/register"
                  className={`font-medium underline ${isDark ? 'text-emerald-400 hover:text-emerald-300' : 'text-emerald-700 hover:text-emerald-800'}`}
                >
                  {tr('Daftar akun kelas', 'Register here')}
                </Link>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6 w-full max-w-xl lg:max-w-none mx-auto">
            <div
              className={`rounded-xl border overflow-hidden ${
                isDark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'
              }`}
            >
              <div className="relative aspect-[4/3] w-full bg-slate-900">
                {showVisualFallback ? (
                  <div className="h-full w-full flex flex-col items-center justify-center p-8 text-center text-slate-200">
                    <p className="font-mono text-sm text-emerald-400">CLING Python Lab</p>
                    <p className="mt-2 text-base font-medium">
                      {tr('Ruang praktik Clean Code Python', 'Python Clean Code practice space')}
                    </p>
                  </div>
                ) : (
                  <img
                    src={activeVisualSrc}
                    alt={tr('Ilustrasi aktivitas menulis kode Python', 'Coding practice illustration')}
                    width={800}
                    height={600}
                    className="h-full w-full object-cover object-center"
                    onError={() => {
                      if (activeVisualSrc !== fallbackVisualSrc) {
                        setActiveVisualSrc(fallbackVisualSrc)
                        return
                      }
                      setShowVisualFallback(true)
                    }}
                  />
                )}
              </div>
              <div className={`px-5 py-4 border-t ${isDark ? 'border-slate-700' : 'border-slate-200'}`}>
                <p className="text-sm font-medium">
                  {tr('Ruang Fokus Coding', 'Coding Focus Space')}
                </p>
                <p className={`text-xs mt-1 ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                  {tr(
                    'Lanjutkan latihan Python, lihat umpan balik Pylint, dan pantau perkembangan kelas Anda.',
                    'Continue your Python practice, review Pylint feedback, and follow your class progress.'
                  )}
                </p>
              </div>
            </div>
          </div>
        </div>
      </main>

      {showForgotPassword && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center px-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="forgot-password-title"
        >
          <div className="absolute inset-0 bg-slate-950/60" onClick={closeForgotPassword} />

          <div
            className={`relative w-full max-w-md rounded-2xl border p-6 sm:p-8 shadow-xl ${
              isDark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'
            }`}
          >
            <button
              type="button"
              onClick={closeForgotPassword}
              aria-label={tr('Tutup dialog lupa password', 'Close forgot password dialog')}
              className={`absolute top-3 right-3 inline-flex items-center justify-center min-h-[44px] min-w-[44px] rounded-lg transition-colors duration-150 ${
                isDark ? 'text-slate-300 hover:bg-slate-700' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>

            <h2 id="forgot-password-title" className="text-xl font-semibold pr-10">
              {tr('Reset Password', 'Reset Password')}
            </h2>
            <p className={`mt-1.5 text-sm ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
              {tr(
                'Masukkan email terdaftar agar kami mengirim tautan pengaturan ulang password.',
                'Enter your registered email to receive a password reset link.'
              )}
            </p>

            {forgotSuccess ? (
              <div className="mt-5 space-y-4">
                <div
                  role="status"
                  className={`px-4 py-4 rounded-lg border text-sm ${
                    isDark
                      ? 'bg-emerald-950/60 border-emerald-800 text-emerald-200'
                      : 'bg-emerald-50 border-emerald-200 text-emerald-900'
                  }`}
                >
                  <p className="font-medium">{tr('Tautan reset terkirim', 'Reset link sent')}</p>
                  <p className="mt-1">
                    {tr('Periksa kotak masuk atau folder spam pada ', 'Check your inbox or spam folder at ')}
                    <strong>{forgotEmail}</strong>.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={closeForgotPassword}
                  className="w-full min-h-[44px] bg-emerald-700 hover:bg-emerald-800 text-white py-2.5 px-4 rounded-lg font-medium text-sm transition-colors duration-150"
                >
                  {tr('Kembali ke halaman masuk', 'Back to sign in')}
                </button>
              </div>
            ) : (
              <div className="mt-5">
                {forgotError && (
                  <div
                    role="alert"
                    className={`mb-4 px-4 py-3 rounded-lg border text-sm ${
                      isDark
                        ? 'bg-red-950/60 border-red-800 text-red-200'
                        : 'bg-red-50 border-red-200 text-red-800'
                    }`}
                  >
                    {forgotError}
                  </div>
                )}

                <form onSubmit={handleForgotPassword} className="space-y-4">
                  <div>
                    <label
                      htmlFor="forgot-email"
                      className={`block text-sm font-medium mb-1.5 ${isDark ? 'text-slate-200' : 'text-slate-800'}`}
                    >
                      {tr('Email terdaftar', 'Registered email')}
                    </label>
                    <input
                      id="forgot-email"
                      type="email"
                      value={forgotEmail}
                      onChange={(e) => setForgotEmail(e.target.value)}
                      placeholder="nama@sekolah.sch.id"
                      required
                      autoFocus
                      className={inputClass}
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={forgotLoading}
                    className="w-full min-h-[44px] bg-emerald-700 hover:bg-emerald-800 text-white py-2.5 px-4 rounded-lg font-medium text-sm transition-colors duration-150 disabled:opacity-50"
                  >
                    {forgotLoading
                      ? tr('Mengirim...', 'Sending...')
                      : tr('Kirim tautan reset', 'Send reset link')}
                  </button>
                </form>

                <button
                  type="button"
                  onClick={closeForgotPassword}
                  className={`w-full min-h-[44px] mt-2 py-2.5 rounded-lg text-sm font-medium transition-colors duration-150 ${
                    isDark ? 'text-slate-300 hover:bg-slate-700' : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  {tr('Batal', 'Cancel')}
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
