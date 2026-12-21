'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { useTheme } from '@/lib/context/ThemeContext'
import { useLanguage } from '@/lib/context/LanguageContext'
import ThemeToggle from '@/components/ThemeToggle'

export default function ResetPasswordPage() {
  const { theme } = useTheme()
  const { language } = useLanguage()
  const isDark = theme === 'dark'
  const tr = (id: string, en: string) => (language === 'id' ? id : en)

  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)
  const [loading, setLoading] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [checking, setChecking] = useState(true)

  useEffect(() => {
    const checkSession = async () => {
      const supabase = createClient()
      const {
        data: { session },
      } = await supabase.auth.getSession()

      if (session) {
        setIsAuthenticated(true)
      } else {
        setError(
          tr(
            'Sesi tidak valid. Silakan kirim ulang tautan reset password.',
            'Invalid session. Please request a new password reset link.'
          )
        )
      }
      setChecking(false)
    }

    checkSession()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    setError('')

    if (password.length < 6) {
      setError(tr('Password minimal 6 karakter.', 'Password must be at least 6 characters.'))
      return
    }

    if (!/\d/.test(password)) {
      setError(tr('Password harus mengandung minimal 1 angka.', 'Password must contain at least 1 number.'))
      return
    }

    if (password !== confirmPassword) {
      setError(tr('Password dan konfirmasi password tidak cocok.', 'Password and confirmation do not match.'))
      return
    }

    setLoading(true)

    try {
      const supabase = createClient()
      const { error: updateError } = await supabase.auth.updateUser({ password })

      if (updateError) {
        if (updateError.message.includes('should be different')) {
          setError(tr('Password baru harus berbeda dari password lama.', 'New password must be different from the old password.'))
        } else {
          setError(updateError.message)
        }
        return
      }

      setSuccess(true)
    } catch {
      setError(tr('Terjadi kesalahan. Silakan coba lagi.', 'An error occurred. Please try again.'))
    } finally {
      setLoading(false)
    }
  }

  const inputClass = `w-full min-h-[44px] px-4 py-2.5 pr-12 rounded-lg border text-sm transition-colors duration-150 ${
    isDark
      ? 'bg-slate-900 border-slate-600 text-slate-100 placeholder-slate-400 focus:border-emerald-400'
      : 'bg-white border-slate-300 text-slate-900 placeholder-slate-500 focus:border-emerald-700'
  }`

  const strengthText =
    password.length >= 12
      ? tr('Kuat', 'Strong')
      : password.length >= 8 && /\d/.test(password)
        ? tr('Cukup kuat', 'Moderate')
        : password.length >= 6
          ? tr('Lemah', 'Weak')
          : tr('Minimal 6 karakter dan 1 angka', 'Minimum 6 characters and 1 number')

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
          {checking ? (
            <div className="text-center py-8" role="status">
              <p className={`text-sm ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                {tr('Memverifikasi sesi pemulihan...', 'Verifying recovery session...')}
              </p>
            </div>
          ) : !isAuthenticated && !success ? (
            <div className="space-y-4">
              <h1 className="text-xl font-semibold">{tr('Sesi tidak valid', 'Invalid session')}</h1>
              <div
                role="alert"
                className={`px-4 py-3 rounded-lg border text-sm ${
                  isDark ? 'bg-amber-950/50 border-amber-800 text-amber-200' : 'bg-amber-50 border-amber-200 text-amber-900'
                }`}
              >
                {tr(
                  'Tautan reset password sudah kedaluwarsa atau tidak valid. Kirim ulang tautan baru.',
                  'The reset link has expired or is invalid. Request a new link.'
                )}
              </div>
              <Link
                href="/lupa-password"
                className="inline-flex items-center justify-center w-full min-h-[44px] bg-emerald-700 hover:bg-emerald-800 text-white py-2.5 px-4 rounded-lg font-medium text-sm transition-colors duration-150"
              >
                {tr('Kirim ulang tautan reset', 'Request new reset link')}
              </Link>
            </div>
          ) : success ? (
            <div className="space-y-4">
              <h1 className="text-xl font-semibold">
                {tr('Password berhasil diubah', 'Password updated')}
              </h1>
              <div
                role="status"
                className={`px-4 py-3 rounded-lg border text-sm ${
                  isDark
                    ? 'bg-emerald-950/60 border-emerald-800 text-emerald-200'
                    : 'bg-emerald-50 border-emerald-200 text-emerald-900'
                }`}
              >
                {tr(
                  'Password akun Anda telah diperbarui. Silakan masuk dengan password baru.',
                  'Your password has been updated. Sign in with your new password.'
                )}
              </div>
              <Link
                href="/login"
                className="inline-flex items-center justify-center w-full min-h-[44px] bg-emerald-700 hover:bg-emerald-800 text-white py-2.5 px-4 rounded-lg font-medium text-sm transition-colors duration-150"
              >
                {tr('Masuk sekarang', 'Sign in now')}
              </Link>
            </div>
          ) : (
            <>
              <h1 className="text-2xl font-semibold tracking-tight">
                {tr('Atur password baru', 'Set a new password')}
              </h1>
              <p className={`mt-1.5 text-sm ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                {tr('Gunakan minimal 6 karakter dengan setidaknya 1 angka.', 'Use at least 6 characters including 1 number.')}
              </p>

              {error && (
                <div
                  role="alert"
                  className={`mt-4 px-4 py-3 rounded-lg border text-sm ${
                    isDark ? 'bg-red-950/60 border-red-800 text-red-200' : 'bg-red-50 border-red-200 text-red-800'
                  }`}
                >
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit} className="mt-5 space-y-4">
                <div>
                  <label
                    htmlFor="reset-password"
                    className={`block text-sm font-medium mb-1.5 ${isDark ? 'text-slate-200' : 'text-slate-800'}`}
                  >
                    {tr('Password baru', 'New password')}
                  </label>
                  <div className="relative">
                    <input
                      id="reset-password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder={tr('Minimal 6 karakter dan 1 angka', 'At least 6 characters and 1 number')}
                      required
                      minLength={6}
                      className={inputClass}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={
                        showPassword
                          ? tr('Sembunyikan password baru', 'Hide new password')
                          : tr('Tampilkan password baru', 'Show new password')
                      }
                      aria-pressed={showPassword}
                      className={`absolute right-0.5 top-1/2 -translate-y-1/2 inline-flex items-center justify-center min-h-[44px] min-w-[44px] rounded-lg transition-colors duration-150 ${
                        isDark ? 'text-slate-300 hover:text-white' : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {showPassword ? (
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M13.875 18.825A10.05 10.05 0 0112 19c-5 0-9.27-3.11-11-7.5a12.1 12.1 0 013.256-4.752m3.357-2.27A9.956 9.956 0 0112 5c5 0 9.27 3.11 11 7.5a12.108 12.108 0 01-4.41 5.264M9.88 9.88a3 3 0 104.24 4.24" />
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M3 3l18 18" />
                        </svg>
                      ) : (
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.477 0 8.268 2.943 9.542 7-1.274 4.057-5.065 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                        </svg>
                      )}
                    </button>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="reset-confirm-password"
                    className={`block text-sm font-medium mb-1.5 ${isDark ? 'text-slate-200' : 'text-slate-800'}`}
                  >
                    {tr('Konfirmasi password baru', 'Confirm new password')}
                  </label>
                  <div className="relative">
                    <input
                      id="reset-confirm-password"
                      type={showConfirmPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder={tr('Ulangi password baru', 'Repeat new password')}
                      required
                      minLength={6}
                      className={inputClass}
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword((prev) => !prev)}
                      aria-label={
                        showConfirmPassword
                          ? tr('Sembunyikan konfirmasi password', 'Hide password confirmation')
                          : tr('Tampilkan konfirmasi password', 'Show password confirmation')
                      }
                      aria-pressed={showConfirmPassword}
                      className={`absolute right-0.5 top-1/2 -translate-y-1/2 inline-flex items-center justify-center min-h-[44px] min-w-[44px] rounded-lg transition-colors duration-150 ${
                        isDark ? 'text-slate-300 hover:text-white' : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {showConfirmPassword ? (
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M13.875 18.825A10.05 10.05 0 0112 19c-5 0-9.27-3.11-11-7.5a12.1 12.1 0 013.256-4.752m3.357-2.27A9.956 9.956 0 0112 5c5 0 9.27 3.11 11 7.5a12.108 12.108 0 01-4.41 5.264M9.88 9.88a3 3 0 104.24 4.24" />
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M3 3l18 18" />
                        </svg>
                      ) : (
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.477 0 8.268 2.943 9.542 7-1.274 4.057-5.065 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                        </svg>
                      )}
                    </button>
                  </div>
                </div>

                {password && (
                  <div className="space-y-1.5">
                    <div className="flex gap-1" aria-hidden="true">
                      {[1, 2, 3, 4].map((level) => (
                        <div
                          key={level}
                          className={`h-1.5 flex-1 rounded-full transition-colors duration-150 ${
                            password.length >= level * 3
                              ? password.length >= 12
                                ? 'bg-emerald-600'
                                : password.length >= 8
                                  ? 'bg-amber-500'
                                  : 'bg-red-600'
                              : isDark
                                ? 'bg-slate-700'
                                : 'bg-slate-200'
                          }`}
                        />
                      ))}
                    </div>
                    <p className={`text-xs ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                      {tr('Kekuatan password: ', 'Password strength: ')}
                      <span className="font-medium">{strengthText}</span>
                    </p>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full min-h-[44px] bg-emerald-700 hover:bg-emerald-800 text-white py-2.5 px-4 rounded-lg font-medium text-sm transition-colors duration-150 disabled:opacity-50"
                >
                  {loading ? tr('Menyimpan...', 'Saving...') : tr('Simpan password baru', 'Save new password')}
                </button>
              </form>
            </>
          )}
        </div>
      </main>
    </div>
  )
}
