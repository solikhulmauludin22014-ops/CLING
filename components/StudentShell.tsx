'use client'

import { useEffect, useState, type ReactNode } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { useTheme } from '@/lib/context/ThemeContext'
import { useLanguage } from '@/lib/context/LanguageContext'
import ThemeToggle from '@/components/ThemeToggle'

interface StudentShellProps {
  title: string
  subtitle?: string
  userName: string
  headerRight?: ReactNode
  children: ReactNode
}

export default function StudentShell({
  title,
  subtitle,
  userName,
  headerRight,
  children,
}: StudentShellProps) {
  const pathname = usePathname()
  const router = useRouter()
  const { theme } = useTheme()
  const { language } = useLanguage()
  const isDark = theme === 'dark'
  const tr = (id: string, en: string) => (language === 'id' ? id : en)

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [showLogoutModal, setShowLogoutModal] = useState(false)
  const [loggingOut, setLoggingOut] = useState(false)

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        if (showLogoutModal) setShowLogoutModal(false)
        else if (mobileMenuOpen) setMobileMenuOpen(false)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [mobileMenuOpen, showLogoutModal])

  const navItems = [
    {
      href: '/siswa/compiler',
      label: tr('Compiler Python', 'Python Compiler'),
      icon: (
        <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4" />
        </svg>
      ),
    },
    {
      href: '/siswa/materi',
      label: tr('Materi Belajar', 'Learning Materials'),
      icon: (
        <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
        </svg>
      ),
    },
    {
      href: '/siswa/ujian',
      label: tr('Ujian', 'Exams'),
      icon: (
        <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
        </svg>
      ),
    },
    {
      href: '/siswa/leaderboard',
      label: tr('Peringkat Kelas', 'Class Ranking'),
      icon: (
        <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
        </svg>
      ),
    },
    {
      href: '/siswa/profile',
      label: tr('Profil', 'Profile'),
      icon: (
        <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
        </svg>
      ),
    },
  ]

  const confirmLogout = async () => {
    setLoggingOut(true)
    try {
      const supabase = createClient()
      await supabase.auth.signOut()
      router.push('/login')
    } finally {
      setLoggingOut(false)
      setShowLogoutModal(false)
    }
  }

  const renderNavLinks = (closeOnNavigate: boolean) => (
    <div className="flex flex-col h-full">
      <div className="px-4 py-4 border-b border-slate-300 dark:border-slate-600">
        <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
          {tr('Akun siswa', 'Student account')}
        </p>
        <p className="mt-0.5 text-sm font-semibold truncate">{userName || tr('Siswa', 'Student')}</p>
      </div>

      <nav aria-label={tr('Menu siswa', 'Student navigation')} className="flex-1 p-3 space-y-1 overflow-y-auto">
        <p className="px-3 pt-1 pb-2 text-xs font-medium text-slate-500 dark:text-slate-400">
          {tr('Ruang belajar', 'Learning space')}
        </p>
        {navItems.map((item) => {
          const isActive = pathname === item.href
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={isActive ? 'page' : undefined}
              onClick={() => {
                if (closeOnNavigate) setMobileMenuOpen(false)
              }}
              className={`flex items-center gap-3 min-h-[44px] px-3 py-2 rounded-lg text-sm font-medium transition-colors duration-150 ${
                isActive
                  ? isDark
                    ? 'bg-violet-700 text-white border border-violet-500'
                    : 'bg-violet-700 text-white border border-violet-800'
                  : isDark
                    ? 'text-slate-300 hover:bg-slate-800 hover:text-white border border-transparent'
                    : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900 border border-transparent'
              }`}
            >
              {item.icon}
              <span>{item.label}</span>
            </Link>
          )
        })}
      </nav>

      <div className="p-3 border-t border-slate-300 dark:border-slate-600">
        <button
          type="button"
          onClick={() => {
            setMobileMenuOpen(false)
            setShowLogoutModal(true)
          }}
          className={`w-full flex items-center gap-3 min-h-[44px] px-3 py-2 rounded-lg text-sm font-medium transition-colors duration-150 ${
            isDark
              ? 'text-red-300 hover:bg-red-700 hover:text-white'
              : 'text-red-700 hover:bg-red-700 hover:text-white'
          }`}
        >
          <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
          </svg>
          <span>{tr('Keluar', 'Sign out')}</span>
        </button>
      </div>
    </div>
  )

  return (
    <div
      className={`min-h-screen flex flex-col transition-colors duration-150 ${
        isDark ? 'bg-slate-900 text-slate-50' : 'bg-slate-50 text-slate-900'
      }`}
    >
      <a
        href="#student-main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:px-4 focus:py-2 focus:rounded-lg focus:bg-violet-700 focus:text-white"
      >
        {tr('Lewati ke konten utama', 'Skip to main content')}
      </a>

      <header
        className={`sticky top-0 z-30 border-b transition-colors duration-150 ${
          isDark ? 'bg-slate-900 border-slate-600' : 'bg-white border-slate-300'
        }`}
      >
        <div className="px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-expanded={mobileMenuOpen}
              aria-controls="student-mobile-drawer"
              aria-label={tr('Buka menu navigasi', 'Toggle navigation menu')}
              className={`lg:hidden inline-flex items-center gap-1.5 min-h-[44px] px-3 rounded-lg border text-sm font-medium transition-colors duration-150 ${
                isDark
                  ? 'bg-slate-800 border-slate-600 text-slate-200 hover:bg-slate-700'
                  : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-100'
              }`}
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M4 6h16M4 12h16M4 18h16" />
              </svg>
              <span>{tr('Menu', 'Menu')}</span>
            </button>

            <Link href="/siswa/compiler" className="hidden lg:inline-flex items-center justify-center w-9 h-9 rounded-lg bg-violet-700 text-white shrink-0" aria-label="CLING">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4" />
              </svg>
            </Link>

            <div className="min-w-0">
              <h1 className="text-base sm:text-lg font-semibold truncate leading-tight">{title}</h1>
              {subtitle && (
                <p className={`text-xs truncate hidden sm:block ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                  {subtitle}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {headerRight}
            <ThemeToggle />
          </div>
        </div>
      </header>

      <div className="flex-1 flex min-w-0">
        {/* Persistent desktop sidebar (CSS-driven, zero post-hydration CLS). */}
        <aside
          className={`hidden lg:block w-64 shrink-0 border-r ${
            isDark ? 'bg-slate-900 border-slate-600' : 'bg-white border-slate-300'
          }`}
        >
          <div className="sticky top-16 h-[calc(100vh-4rem)]">{renderNavLinks(false)}</div>
        </aside>

        {/* Mobile navigation drawer: only mounted when open so hidden links never trap Tab focus. */}
        {mobileMenuOpen && (
          <div
            id="student-mobile-drawer"
            role="dialog"
            aria-modal="true"
            aria-label={tr('Navigasi siswa', 'Student navigation')}
            className="fixed inset-0 z-50 lg:hidden flex"
          >
            <div
              className="fixed inset-0 bg-slate-950/60"
              onClick={() => setMobileMenuOpen(false)}
            />
            <div
              className={`relative w-72 max-w-[85vw] h-full border-r flex flex-col ${
                isDark ? 'bg-slate-900 border-slate-600' : 'bg-white border-slate-300'
              }`}
            >
              <div className="flex items-center justify-between px-4 h-16 border-b border-slate-300 dark:border-slate-600">
                <span className="font-semibold">CLING</span>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label={tr('Tutup menu', 'Close menu')}
                  className={`inline-flex items-center justify-center min-h-[44px] min-w-[44px] rounded-lg ${
                    isDark ? 'text-slate-300 hover:bg-slate-800' : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
              <div className="flex-1 overflow-hidden">{renderNavLinks(true)}</div>
            </div>
          </div>
        )}

        <main id="student-main" className="flex-1 min-w-0">
          {children}
        </main>
      </div>

      {showLogoutModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center px-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="student-logout-title"
        >
          <div
            className="absolute inset-0 bg-slate-950/60"
            onClick={() => setShowLogoutModal(false)}
          />
          <div
            className={`relative w-full max-w-sm rounded-2xl border p-6 shadow-xl ${
              isDark ? 'bg-slate-800 border-slate-600' : 'bg-white border-slate-300'
            }`}
          >
            <h2 id="student-logout-title" className="text-lg font-semibold">
              {tr('Keluar dari akun', 'Sign out')}
            </h2>
            <p className={`mt-2 text-sm ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
              {tr('Apakah Anda yakin ingin keluar dari sesi CLING saat ini?', 'Are you sure you want to sign out of your current CLING session?')}
            </p>
            <div className="mt-6 flex flex-col-reverse sm:flex-row sm:justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowLogoutModal(false)}
                className={`min-h-[44px] px-4 py-2 rounded-lg border text-sm font-medium transition-colors duration-150 ${
                  isDark
                    ? 'border-slate-600 text-slate-200 hover:bg-slate-700'
                    : 'border-slate-300 text-slate-700 hover:bg-slate-100'
                }`}
              >
                {tr('Batal', 'Cancel')}
              </button>
              <button
                type="button"
                disabled={loggingOut}
                onClick={confirmLogout}
                className="min-h-[44px] px-4 py-2 rounded-lg bg-red-700 hover:bg-red-800 text-white text-sm font-medium transition-colors duration-150 disabled:opacity-50"
              >
                {loggingOut ? tr('Keluar...', 'Signing out...') : tr('Ya, keluar', 'Yes, sign out')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
