'use client'

import { useState } from 'react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { useTheme } from '@/lib/context/ThemeContext'
import { useLanguage } from '@/lib/context/LanguageContext'
import ThemeToggle from '@/components/ThemeToggle'

export default function ForgotPasswordPage() {
  const { theme } = useTheme()
  const { language } = useLanguage()
  const isDark = theme === 'dark'
  const tr = (id: string, en: string) => (language === 'id' ? id : en)

  const [email, setEmail] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    setError('')
    setLoading(true)

    try {
      const supabase = createClient()
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/auth/confirm?next=/reset-password`,
      })

      if (resetError) {
        setError(resetError.message)
        return
      }

      setSuccess(true)
    } catch {
      setError(tr('Terjadi kesalahan. Silakan coba lagi.', 'An error occurred. Please try again.'))
    } finally {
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
      <header className="max-w-5xl w-full mx-auto px-4 sm:px-6 pt-4 flex items-center justify-between">
        <Link
          href="/login"
          className={`inline-flex items-center gap-2 min-h-[44px] text-sm font-medium transition-colors duration-150 ${
            isDark ? 'text-slate-300 hover:text-white' : 'text-slate-700 hover:text-slate-900'
          }`}
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
          <span>{tr('Kembali ke halaman masuk', 'Back to sign in')}</span>
        </Link>
        <ThemeToggle />
      </header>

      <main className="flex-1 flex items-center justify-center px-4 py-8">
        <div
          className={`max-w-md w-full rounded-xl border p-6 sm:p-8 ${
            isDark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'
          }`}
        >
          <h1 className="text-2xl font-semibold tracking-tight">
            {tr('Lupa password', 'Forgot password')}
          </h1>
          <p className={`mt-1.5 text-sm ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
            {tr(
              'Masukkan email yang terdaftar untuk menerima tautan pengaturan ulang password.',
              'Enter your registered email to receive a password reset link.'
            )}
          </p>

          {success ? (
            <div className="mt-6 space-y-4">
              <div
                role="status"
                className={`px-4 py-4 rounded-lg border text-sm ${
                  isDark
                    ? 'bg-emerald-950/60 border-emerald-800 text-emerald-200'
                    : 'bg-emerald-50 border-emerald-200 text-emerald-900'
                }`}
              >
                <p className="font-medium">{tr('Email reset terkirim', 'Reset email sent')}</p>
                <p className="mt-1">
                  {tr('Tautan reset telah dikirim ke ', 'We sent a reset link to ')}
                  <strong>{email}</strong>. {tr('Periksa kotak masuk atau folder spam.', 'Check your inbox or spam folder.')}
                </p>
              </div>
              <Link
                href="/login"
                className="inline-flex items-center justify-center w-full min-h-[44px] bg-emerald-700 hover:bg-emerald-800 text-white py-2.5 px-4 rounded-lg font-medium text-sm transition-colors duration-150"
              >
                {tr('Kembali ke halaman masuk', 'Back to sign in')}
              </Link>
            </div>
          ) : (
            <div className="mt-6">
              {error && (
                <div
                  role="alert"
                  className={`mb-4 px-4 py-3 rounded-lg border text-sm ${
                    isDark ? 'bg-red-950/60 border-red-800 text-red-200' : 'bg-red-50 border-red-200 text-red-800'
                  }`}
                >
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label
                    htmlFor="forgot-page-email"
                    className={`block text-sm font-medium mb-1.5 ${isDark ? 'text-slate-200' : 'text-slate-800'}`}
                  >
                    Email
                  </label>
                  <input
                    id="forgot-page-email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="nama@sekolah.sch.id"
                    required
                    className={inputClass}
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full min-h-[44px] bg-emerald-700 hover:bg-emerald-800 text-white py-2.5 px-4 rounded-lg font-medium text-sm transition-colors duration-150 disabled:opacity-50"
                >
                  {loading ? tr('Mengirim...', 'Sending...') : tr('Kirim tautan reset', 'Send reset link')}
                </button>
              </form>
            </div>
          )}
        </div>
      </main>
    </div>
  )
}
