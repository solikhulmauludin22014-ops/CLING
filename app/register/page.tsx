'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useTheme } from '@/lib/context/ThemeContext'
import { useLanguage } from '@/lib/context/LanguageContext'
import ThemeToggle from '@/components/ThemeToggle'

const KELAS_OPTIONS = [
  'X-1', 'X-2', 'X-3', 'X-4', 'X-5',
  'XI-1', 'XI-2', 'XI-3', 'XI-4', 'XI-5',
  'XII-1', 'XII-2', 'XII-3', 'XII-4', 'XII-5',
]

export default function RegisterPage() {
  const { theme } = useTheme()
  const { language } = useLanguage()
  const isDark = theme === 'dark'
  const tr = (id: string, en: string) => (language === 'id' ? id : en)

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
    role: 'siswa',
    nis: '',
    kelas: '',
    kodeToken: '',
  })
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)

  const validatePassword = (password: string) => {
    if (password.length < 6) {
      return tr('Password minimal 6 karakter.', 'Password must be at least 6 characters.')
    }
    if (!/\d/.test(password)) {
      return tr('Password harus mengandung minimal 1 angka.', 'Password must contain at least 1 number.')
    }
    return null
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    if (formData.password !== formData.confirmPassword) {
      setError(tr('Password dan konfirmasi password tidak sama.', 'Password and confirmation do not match.'))
      setLoading(false)
      return
    }

    const passwordError = validatePassword(formData.password)
    if (passwordError) {
      setError(passwordError)
      setLoading(false)
      return
    }

    try {
      const response = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: formData.email,
          password: formData.password,
          name: formData.name,
          role: formData.role,
          nis: formData.role === 'siswa' ? formData.nis : null,
          kelas: formData.role === 'siswa' ? formData.kelas : null,
          kodeToken: formData.role === 'guru' ? formData.kodeToken : null,
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        setError(data.error || tr('Registrasi gagal.', 'Registration failed.'))
        setLoading(false)
        return
      }

      setSuccess(true)
    } catch {
      setError(tr('Terjadi kesalahan. Silakan coba lagi.', 'An error occurred. Please try again.'))
    } finally {
      setLoading(false)
    }
  }

  const inputClasses = `w-full min-h-[44px] px-4 py-2.5 rounded-lg border text-sm transition-colors duration-150 ${
    isDark
      ? 'bg-slate-900 border-slate-600 text-slate-100 placeholder-slate-400 focus:border-emerald-400'
      : 'bg-white border-slate-300 text-slate-900 placeholder-slate-500 focus:border-emerald-700'
  }`

  const labelClasses = `block text-sm font-medium mb-1.5 ${isDark ? 'text-slate-200' : 'text-slate-800'}`

  if (success) {
    return (
      <div
        className={`min-h-screen flex items-center justify-center p-4 transition-colors duration-150 ${
          isDark ? 'bg-slate-900 text-slate-50' : 'bg-slate-50 text-slate-900'
        }`}
      >
        <main
          className={`rounded-xl p-6 sm:p-8 border max-w-md w-full text-center ${
            isDark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'
          }`}
        >
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300 mb-4">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <h1 className="text-2xl font-semibold mb-2">
            {tr('Registrasi berhasil', 'Registration complete')}
          </h1>
          <p className={`text-sm mb-6 ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
            {tr(
              'Akun Anda telah dibuat. Silakan masuk untuk mulai menggunakan CLING.',
              'Your account has been created. Sign in to start using CLING.'
            )}
          </p>
          <Link
            href="/login"
            className="inline-flex items-center justify-center w-full min-h-[44px] bg-emerald-700 hover:bg-emerald-800 text-white py-2.5 px-6 rounded-lg font-medium text-sm transition-colors duration-150"
          >
            {tr('Masuk sekarang', 'Sign in now')}
          </Link>
        </main>
      </div>
    )
  }

  return (
    <div
      className={`min-h-screen flex flex-col transition-colors duration-150 ${
        isDark ? 'bg-slate-900 text-slate-50' : 'bg-slate-50 text-slate-900'
      }`}
    >
      <header className="max-w-5xl w-full mx-auto px-4 sm:px-6 pt-4 flex items-center justify-between">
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

      <main className="flex-1 flex items-center justify-center px-4 py-8">
        <div
          className={`rounded-xl p-6 sm:p-8 border max-w-md w-full ${
            isDark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'
          }`}
        >
          <div className="mb-6">
            <h1 className="text-2xl font-semibold tracking-tight">
              {tr('Daftar akun CLING', 'Create a CLING account')}
            </h1>
            <p className={`mt-1 text-sm ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
              {tr('Lengkapi data sesuai peran Anda di kelas.', 'Fill in your details according to your classroom role.')}
            </p>
          </div>

          {error && (
            <div
              role="alert"
              className={`mb-5 px-4 py-3 rounded-lg border text-sm ${
                isDark ? 'bg-red-950/60 border-red-800 text-red-200' : 'bg-red-50 border-red-200 text-red-800'
              }`}
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="register-name" className={labelClasses}>
                {tr('Nama lengkap', 'Full name')}
              </label>
              <input
                id="register-name"
                type="text"
                autoComplete="name"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className={inputClasses}
                placeholder={tr('Masukkan nama lengkap', 'Enter your full name')}
                required
              />
            </div>

            <div>
              <label htmlFor="register-email" className={labelClasses}>
                Email
              </label>
              <input
                id="register-email"
                type="email"
                autoComplete="email"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                className={inputClasses}
                placeholder="nama@sekolah.sch.id"
                required
              />
            </div>

            <fieldset>
              <legend className={labelClasses}>{tr('Daftar sebagai', 'Register as')}</legend>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  aria-pressed={formData.role === 'siswa'}
                  onClick={() => setFormData({ ...formData, role: 'siswa', kodeToken: '' })}
                  className={`min-h-[44px] py-2.5 px-4 rounded-lg border text-sm font-medium transition-colors duration-150 ${
                    formData.role === 'siswa'
                      ? 'bg-emerald-700 border-emerald-700 text-white'
                      : isDark
                        ? 'bg-slate-900 border-slate-600 text-slate-200 hover:bg-slate-700'
                        : 'bg-slate-50 border-slate-300 text-slate-800 hover:bg-slate-100'
                  }`}
                >
                  {tr('Siswa', 'Student')}
                </button>
                <button
                  type="button"
                  aria-pressed={formData.role === 'guru'}
                  onClick={() => setFormData({ ...formData, role: 'guru', nis: '', kelas: '' })}
                  className={`min-h-[44px] py-2.5 px-4 rounded-lg border text-sm font-medium transition-colors duration-150 ${
                    formData.role === 'guru'
                      ? 'bg-emerald-700 border-emerald-700 text-white'
                      : isDark
                        ? 'bg-slate-900 border-slate-600 text-slate-200 hover:bg-slate-700'
                        : 'bg-slate-50 border-slate-300 text-slate-800 hover:bg-slate-100'
                  }`}
                >
                  {tr('Guru', 'Teacher')}
                </button>
              </div>
            </fieldset>

            {formData.role === 'siswa' ? (
              <>
                <div>
                  <label htmlFor="register-nis" className={labelClasses}>
                    {tr('NIS (Nomor Induk Siswa)', 'Student ID (NIS)')}
                  </label>
                  <input
                    id="register-nis"
                    type="text"
                    value={formData.nis}
                    onChange={(e) => setFormData({ ...formData, nis: e.target.value })}
                    className={inputClasses}
                    placeholder={tr('Masukkan NIS', 'Enter student ID')}
                    required
                  />
                </div>

                <div>
                  <label htmlFor="register-kelas" className={labelClasses}>
                    {tr('Kelas', 'Class')}
                  </label>
                  <select
                    id="register-kelas"
                    value={formData.kelas}
                    onChange={(e) => setFormData({ ...formData, kelas: e.target.value })}
                    className={inputClasses}
                    required
                  >
                    <option value="">{tr('Pilih kelas', 'Select class')}</option>
                    {KELAS_OPTIONS.map((kelas) => (
                      <option key={kelas} value={kelas}>
                        {kelas}
                      </option>
                    ))}
                  </select>
                </div>
              </>
            ) : (
              <div>
                <label htmlFor="register-token" className={labelClasses}>
                  {tr('Kode token sekolah', 'School token code')}
                </label>
                <input
                  id="register-token"
                  type="text"
                  value={formData.kodeToken}
                  onChange={(e) => setFormData({ ...formData, kodeToken: e.target.value })}
                  className={`${inputClasses} font-mono`}
                  placeholder="XXXX-XXXX-XXXX-XXXX"
                  required
                />
                <p className={`text-xs mt-1 ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                  {tr('Diperoleh dari administrator sekolah.', 'Provided by your school administrator.')}
                </p>
              </div>
            )}

            <div>
              <label htmlFor="register-password" className={labelClasses}>
                Password
              </label>
              <div className="relative">
                <input
                  id="register-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  className={`${inputClasses} pr-12`}
                  placeholder={tr('Minimal 6 karakter dan 1 angka', 'At least 6 characters and 1 number')}
                  required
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
              <p className={`text-xs mt-1 ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                {tr('Minimal 6 karakter dan memuat minimal 1 angka.', 'Minimum 6 characters and at least 1 number.')}
              </p>
            </div>

            <div>
              <label htmlFor="register-confirm-password" className={labelClasses}>
                {tr('Konfirmasi password', 'Confirm password')}
              </label>
              <div className="relative">
                <input
                  id="register-confirm-password"
                  type={showConfirmPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={formData.confirmPassword}
                  onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
                  className={`${inputClasses} pr-12`}
                  placeholder={tr('Ulangi password', 'Repeat password')}
                  required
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
              className="w-full min-h-[44px] bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white py-3 px-6 rounded-lg font-medium text-sm transition-colors duration-150 mt-2"
            >
              {loading ? tr('Mendaftar...', 'Creating account...') : tr('Daftar akun', 'Create account')}
            </button>
          </form>

          <div className={`mt-6 pt-5 border-t text-center text-sm ${isDark ? 'border-slate-700 text-slate-400' : 'border-slate-200 text-slate-600'}`}>
            {tr('Sudah punya akun?', 'Already have an account?')}{' '}
            <Link
              href="/login"
              className={`font-medium underline ${isDark ? 'text-emerald-400 hover:text-emerald-300' : 'text-emerald-700 hover:text-emerald-800'}`}
            >
              {tr('Masuk di sini', 'Sign in here')}
            </Link>
          </div>
        </div>
      </main>
    </div>
  )
}
