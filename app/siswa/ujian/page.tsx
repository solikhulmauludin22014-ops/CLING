'use client'

import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { useTheme } from '@/lib/context/ThemeContext'
import { useLanguage } from '@/lib/context/LanguageContext'
import StudentShell from '@/components/StudentShell'

type ExamStatus = {
  activeExamId: string | null
  pretest: {
    id: string | null
    is_active: boolean
    available?: boolean
    done: boolean
  }
  posttest: {
    id: string | null
    is_active: boolean
    available?: boolean
    done: boolean
    unlocked: boolean
    materials: {
      done: number
      total: number
    }
  }
}

const translations = {
  id: {
    title: 'Ujian Clean Code',
    subtitle: 'Pretest dan posttest untuk mengukur pemahaman PEP 8',
    activeExam: 'Ada ujian yang sedang berjalan',
    continueExam: 'Lanjutkan Ujian',
    pretestTitle: 'Pretest',
    pretestDesc: 'Uji pemahaman awal Anda terhadap penulisan kode Python yang bersih sebelum mempelajari seluruh modul.',
    posttestTitle: 'Posttest',
    posttestDesc: 'Evaluasi akhir untuk mengukur peningkatan kualitas kode Python setelah mempelajari materi dan latihan.',
    available: 'Tersedia',
    notAvailable: 'Belum tersedia',
    completed: 'Selesai',
    locked: 'Terkunci',
    startPretest: 'Mulai Pretest',
    startPosttest: 'Mulai Posttest',
    materialsSummary: 'Materi diselesaikan',
    loading: 'Memuat status ujian...',
    refresh: 'Muat Ulang',
    failed: 'Gagal memuat status ujian. Silakan coba lagi.',
  },
  en: {
    title: 'Clean Code Exams',
    subtitle: 'Pretest and posttest to measure your PEP 8 progress',
    activeExam: 'You have an active exam in progress',
    continueExam: 'Continue Exam',
    pretestTitle: 'Pretest',
    pretestDesc: 'Baseline check of your Python Clean Code habits before studying the full course modules.',
    posttestTitle: 'Posttest',
    posttestDesc: 'Final evaluation to measure how much your Python refactoring improved after practice.',
    available: 'Available',
    notAvailable: 'Not available',
    completed: 'Completed',
    locked: 'Locked',
    startPretest: 'Start Pretest',
    startPosttest: 'Start Posttest',
    materialsSummary: 'Materials completed',
    loading: 'Loading exam status...',
    refresh: 'Refresh',
    failed: 'Failed to load exam status. Please try again.',
  },
}

export default function SiswaUjianPage() {
  const { theme } = useTheme()
  const { language } = useLanguage()
  const isDark = theme === 'dark'
  const t = useCallback(
    (key: keyof (typeof translations)['id']) => translations[language][key],
    [language]
  )

  const [userName, setUserName] = useState('Siswa')
  const [status, setStatus] = useState<ExamStatus | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const loadData = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const supabase = createClient()
      const {
        data: { user },
      } = await supabase.auth.getUser()

      if (user) {
        const { data: profile } = await supabase
          .from('profiles')
          .select('name, full_name')
          .eq('id', user.id)
          .maybeSingle()

        if (profile?.full_name || profile?.name) {
          setUserName(profile.full_name || profile.name)
        }
      }

      const response = await fetch('/api/exams/status')
      if (!response.ok) {
        const payload = await response.json().catch(() => null)
        throw new Error(payload?.error || t('failed'))
      }

      const data = (await response.json()) as ExamStatus
      setStatus(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : t('failed'))
    } finally {
      setLoading(false)
    }
  }, [t])

  useEffect(() => {
    loadData()
  }, [loadData])

  const pretestAvailable = Boolean(status?.pretest?.available && status?.pretest?.is_active && status?.pretest?.id)
  const pretestDone = Boolean(status?.pretest?.done)
  const posttestAvailable = Boolean(status?.posttest?.available && status?.posttest?.is_active && status?.posttest?.id)
  const posttestDone = Boolean(status?.posttest?.done)
  const posttestUnlocked = Boolean(status?.posttest?.unlocked)
  const materialsDone = status?.posttest?.materials?.done ?? 0
  const materialsTotal = status?.posttest?.materials?.total ?? 0

  const badgeClass = (kind: 'done' | 'open' | 'muted') => {
    if (kind === 'done') {
      return isDark
        ? 'bg-emerald-950 text-emerald-300 border border-emerald-800'
        : 'bg-emerald-50 text-emerald-800 border border-emerald-200'
    }
    if (kind === 'open') {
      return isDark
        ? 'bg-slate-700 text-slate-100 border border-slate-600'
        : 'bg-slate-100 text-slate-800 border border-slate-300'
    }
    return isDark
      ? 'bg-slate-900 text-slate-300 border border-slate-700'
      : 'bg-slate-100 text-slate-700 border border-slate-200'
  }

  return (
    <StudentShell title={t('title')} subtitle={t('subtitle')} userName={userName}>
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-xl sm:text-2xl font-semibold tracking-tight">{t('title')}</h2>
            <p className={`text-sm mt-1 ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>{t('subtitle')}</p>
          </div>
          <button
            type="button"
            onClick={loadData}
            disabled={loading}
            className={`min-h-[44px] px-4 py-2 rounded-lg border text-sm font-medium transition-colors duration-150 disabled:opacity-50 ${
              isDark
                ? 'bg-slate-800 border-slate-700 text-slate-200 hover:bg-slate-700'
                : 'bg-white border-slate-300 text-slate-800 hover:bg-slate-100'
            }`}
          >
            {t('refresh')}
          </button>
        </div>

        {status?.activeExamId && (
          <div
            className={`rounded-xl p-5 border flex flex-wrap items-center justify-between gap-4 ${
              isDark ? 'bg-emerald-950/40 border-emerald-800' : 'bg-emerald-50 border-emerald-200'
            }`}
          >
            <div>
              <p className={`text-xs font-medium ${isDark ? 'text-emerald-300' : 'text-emerald-800'}`}>
                {t('activeExam')}
              </p>
              <p className="text-base font-semibold mt-0.5">{t('continueExam')}</p>
            </div>
            <Link
              href={`/exams/${status.activeExamId}`}
              className="inline-flex items-center justify-center min-h-[44px] px-5 py-2.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-medium transition-colors duration-150"
            >
              {t('continueExam')}
            </Link>
          </div>
        )}

        {loading ? (
          <div
            role="status"
            className={`rounded-xl border p-10 text-center ${
              isDark ? 'bg-slate-800 border-slate-700 text-slate-300' : 'bg-white border-slate-200 text-slate-600'
            }`}
          >
            {t('loading')}
          </div>
        ) : error ? (
          <div
            role="alert"
            className={`rounded-xl border p-6 flex flex-wrap items-center justify-between gap-4 ${
              isDark ? 'bg-red-950/40 border-red-800 text-red-200' : 'bg-red-50 border-red-200 text-red-800'
            }`}
          >
            <p className="text-sm">{error}</p>
            <button
              type="button"
              onClick={loadData}
              className="min-h-[44px] px-4 py-2 rounded-lg bg-red-700 hover:bg-red-800 text-white text-sm font-medium transition-colors duration-150"
            >
              {t('refresh')}
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <section
              className={`rounded-xl border p-6 flex flex-col justify-between gap-5 ${
                isDark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-3">
                  <h3 className="text-lg font-semibold">{t('pretestTitle')}</h3>
                  <span
                    className={`px-2.5 py-1 rounded-md text-xs font-medium ${badgeClass(
                      pretestDone ? 'done' : pretestAvailable ? 'open' : 'muted'
                    )}`}
                  >
                    {pretestDone ? t('completed') : pretestAvailable ? t('available') : t('notAvailable')}
                  </span>
                </div>
                <p className={`mt-3 text-sm leading-relaxed ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                  {t('pretestDesc')}
                </p>
              </div>

              <div>
                {pretestAvailable && !pretestDone && status?.pretest?.id ? (
                  <Link
                    href={`/exams/${status.pretest.id}`}
                    className="inline-flex items-center justify-center min-h-[44px] px-5 py-2.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-medium transition-colors duration-150"
                  >
                    {t('startPretest')}
                  </Link>
                ) : (
                  <button
                    type="button"
                    disabled
                    className={`min-h-[44px] px-5 py-2.5 rounded-lg text-sm font-medium ${
                      isDark ? 'bg-slate-700 text-slate-300' : 'bg-slate-200 text-slate-700'
                    }`}
                  >
                    {pretestDone ? t('completed') : t('notAvailable')}
                  </button>
                )}
              </div>
            </section>

            <section
              className={`rounded-xl border p-6 flex flex-col justify-between gap-5 ${
                isDark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-3">
                  <h3 className="text-lg font-semibold">{t('posttestTitle')}</h3>
                  <span
                    className={`px-2.5 py-1 rounded-md text-xs font-medium ${badgeClass(
                      posttestDone ? 'done' : posttestAvailable && posttestUnlocked ? 'open' : 'muted'
                    )}`}
                  >
                    {posttestDone
                      ? t('completed')
                      : posttestAvailable && posttestUnlocked
                        ? t('available')
                        : posttestAvailable
                          ? t('locked')
                          : t('notAvailable')}
                  </span>
                </div>
                <p className={`mt-3 text-sm leading-relaxed ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                  {t('posttestDesc')}
                </p>
                {materialsTotal > 0 && (
                  <p className={`mt-3 text-xs font-mono tabular-nums ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                    {t('materialsSummary')}: {materialsDone} / {materialsTotal}
                  </p>
                )}
              </div>

              <div>
                {posttestAvailable && posttestUnlocked && !posttestDone && status?.posttest?.id ? (
                  <Link
                    href={`/exams/${status.posttest.id}`}
                    className="inline-flex items-center justify-center min-h-[44px] px-5 py-2.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-medium transition-colors duration-150"
                  >
                    {t('startPosttest')}
                  </Link>
                ) : (
                  <button
                    type="button"
                    disabled
                    className={`min-h-[44px] px-5 py-2.5 rounded-lg text-sm font-medium ${
                      isDark ? 'bg-slate-700 text-slate-300' : 'bg-slate-200 text-slate-700'
                    }`}
                  >
                    {posttestDone ? t('completed') : posttestAvailable ? t('locked') : t('notAvailable')}
                  </button>
                )}
              </div>
            </section>
          </div>
        )}
      </div>
    </StudentShell>
  )
}
