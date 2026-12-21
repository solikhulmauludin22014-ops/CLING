'use client'

import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { useTheme } from '@/lib/context/ThemeContext'
import { useLanguage } from '@/lib/context/LanguageContext'
import StudentShell from '@/components/StudentShell'

interface LeaderboardEntry {
  rank: number
  student_id: string
  name: string | null
  avatar_url: string | null
  total_points: number
  total_submissions: number
  average_score: number
  highest_score: number
  kelas: string | null
  updated_at: string
}

function isSafeAvatarUrl(url: string | null): boolean {
  if (!url) return false
  try {
    const parsed = new URL(url)
    return parsed.protocol === 'https:' || parsed.protocol === 'http:'
  } catch {
    return false
  }
}

function getInitial(name: string | null): string {
  const trimmed = (name || '').trim()
  return trimmed ? trimmed[0].toUpperCase() : 'S'
}

export default function SiswaLeaderboardPage() {
  const { theme } = useTheme()
  const { language } = useLanguage()
  const isDark = theme === 'dark'
  const tr = useCallback((id: string, en: string) => (language === 'id' ? id : en), [language])

  const [userName, setUserName] = useState('Siswa')
  const [userId, setUserId] = useState('')
  const [userKelas, setUserKelas] = useState('')
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [currentUserRank, setCurrentUserRank] = useState<LeaderboardEntry | null>(null)

  const loadUserAndLeaderboard = useCallback(async () => {
    setLoading(true)
    setLoadError(null)
    try {
      const supabase = createClient()
      const {
        data: { user },
      } = await supabase.auth.getUser()

      let kelas = ''
      const uid = user?.id || ''
      setUserId(uid)

      if (user) {
        const { data: profile } = await supabase
          .from('profiles')
          .select('name, full_name, kelas')
          .eq('id', user.id)
          .maybeSingle()

        if (profile) {
          setUserName(profile.full_name || profile.name || 'Siswa')
          kelas = profile.kelas || ''
          setUserKelas(kelas)
        }
      }

      const url = kelas ? `/api/leaderboard?kelas=${encodeURIComponent(kelas)}` : '/api/leaderboard'
      const response = await fetch(url)
      if (!response.ok) {
        throw new Error(tr('Gagal memuat peringkat kelas.', 'Failed to load class ranking.'))
      }

      const data = await response.json()
      const entries: LeaderboardEntry[] = Array.isArray(data.leaderboard) ? data.leaderboard : []
      setLeaderboard(entries)
      setCurrentUserRank(entries.find((entry) => entry.student_id === uid) || null)
    } catch (err) {
      setLoadError(
        err instanceof Error ? err.message : tr('Gagal memuat peringkat kelas.', 'Failed to load class ranking.')
      )
    } finally {
      setLoading(false)
    }
  }, [tr])

  useEffect(() => {
    loadUserAndLeaderboard()
  }, [loadUserAndLeaderboard])

  const getScoreColorClass = (score: number) => {
    if (score >= 8.0) return isDark ? 'text-emerald-400' : 'text-emerald-700'
    if (score >= 6.0) return isDark ? 'text-sky-300' : 'text-sky-800'
    if (score >= 4.0) return isDark ? 'text-amber-300' : 'text-amber-800'
    return isDark ? 'text-red-300' : 'text-red-700'
  }

  const pointsUnit = tr('poin', 'pts')

  return (
    <StudentShell
      title={tr('Peringkat Kelas', 'Class Ranking')}
      subtitle={
        userKelas
          ? tr(`Peringkat Kelas ${userKelas}`, `Class ${userKelas} Ranking`)
          : tr('Peringkat Semua Siswa', 'All Students Ranking')
      }
      userName={userName}
    >
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
        {loading ? (
          <div
            role="status"
            className={`rounded-xl border p-12 text-center text-sm ${
              isDark ? 'bg-slate-800 border-slate-700 text-slate-300' : 'bg-white border-slate-200 text-slate-600'
            }`}
          >
            {tr('Memuat data peringkat...', 'Loading ranking data...')}
          </div>
        ) : loadError ? (
          <div
            role="alert"
            className={`rounded-xl border p-6 flex flex-wrap items-center justify-between gap-4 ${
              isDark ? 'bg-red-950/40 border-red-800 text-red-200' : 'bg-red-50 border-red-200 text-red-800'
            }`}
          >
            <p className="text-sm">{loadError}</p>
            <button
              type="button"
              onClick={loadUserAndLeaderboard}
              className="min-h-[44px] px-4 py-2 rounded-lg bg-red-700 hover:bg-red-800 text-white text-sm font-medium transition-colors duration-150"
            >
              {tr('Coba lagi', 'Retry')}
            </button>
          </div>
        ) : (
          <>
            {currentUserRank && (
              <section
                aria-label={tr('Ringkasan peringkat Anda', 'Your rank summary')}
                className={`rounded-xl p-5 sm:p-6 border ${
                  isDark ? 'bg-slate-800 border-emerald-800' : 'bg-emerald-50/70 border-emerald-200'
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5">
                  <div className="flex items-center gap-4 min-w-0">
                    <div className="w-14 h-14 rounded-xl bg-emerald-700 text-white flex items-center justify-center font-mono text-xl font-semibold tabular-nums shrink-0">
                      #{currentUserRank.rank}
                    </div>
                    <div className="min-w-0">
                      <p className={`text-xs font-medium ${isDark ? 'text-emerald-300' : 'text-emerald-800'}`}>
                        {tr('Posisi Anda saat ini', 'Your current standing')}
                      </p>
                      <h2 className="text-lg sm:text-xl font-semibold truncate">{userName}</h2>
                      <p className={`text-xs ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                        #{currentUserRank.rank} {tr('dari', 'of')} {leaderboard.length} {tr('siswa', 'students')}
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-4 sm:gap-6 text-left sm:text-right">
                    <div>
                      <p className="font-mono text-xl sm:text-2xl font-semibold tabular-nums">
                        {Number(currentUserRank.total_points ?? 0)}
                      </p>
                      <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                        {tr('Total Poin', 'Points')}
                      </p>
                    </div>
                    <div>
                      <p className="font-mono text-xl sm:text-2xl font-semibold tabular-nums">
                        {Number(currentUserRank.total_submissions ?? 0)}
                      </p>
                      <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                        {tr('Analisis', 'Submissions')}
                      </p>
                    </div>
                    <div>
                      <p
                        className={`font-mono text-xl sm:text-2xl font-semibold tabular-nums ${getScoreColorClass(
                          Number(currentUserRank.highest_score ?? 0)
                        )}`}
                      >
                        {Number(currentUserRank.highest_score ?? 0).toFixed(1)}
                      </p>
                      <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                        {tr('Tertinggi', 'Best')}
                      </p>
                    </div>
                  </div>
                </div>
              </section>
            )}

            {leaderboard.length >= 3 && (
              <section aria-labelledby="top-three-heading" className="space-y-4">
                <h2 id="top-three-heading" className="text-base font-semibold">
                  {tr('Tiga Peringkat Teratas', 'Top 3 Students')}
                </h2>
                <div className="grid grid-cols-3 gap-2 sm:gap-4 items-end">
                  {[leaderboard[1], leaderboard[0], leaderboard[2]].map((entry, colIdx) => {
                    const isFirst = colIdx === 1
                    const rankLabel = isFirst ? '#1' : colIdx === 0 ? '#2' : '#3'
                    const displayName = entry.name || tr('Siswa', 'Student')
                    return (
                      <div
                        key={entry.student_id}
                        className={`rounded-xl border p-3 sm:p-5 text-center flex flex-col items-center ${
                          isFirst
                            ? isDark
                              ? 'bg-slate-800 border-emerald-700'
                              : 'bg-white border-emerald-300'
                            : isDark
                              ? 'bg-slate-800/80 border-slate-700'
                              : 'bg-white border-slate-200'
                        }`}
                      >
                        <span
                          className={`px-2 py-0.5 rounded-md text-xs font-mono font-semibold mb-2 ${
                            isFirst
                              ? 'bg-emerald-700 text-white'
                              : isDark
                                ? 'bg-slate-700 text-slate-200'
                                : 'bg-slate-100 text-slate-700'
                          }`}
                        >
                          {rankLabel}
                        </span>
                        <div
                          className={`${
                            isFirst ? 'w-14 h-14 sm:w-16 sm:h-16' : 'w-11 h-11 sm:w-14 sm:h-14'
                          } rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden flex items-center justify-center font-semibold text-slate-800 dark:text-slate-100`}
                        >
                          {isSafeAvatarUrl(entry.avatar_url) ? (
                            <img
                              src={entry.avatar_url!}
                              alt={displayName}
                              width={64}
                              height={64}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <span>{getInitial(entry.name)}</span>
                          )}
                        </div>
                        <p className="mt-2 text-xs sm:text-sm font-semibold truncate w-full">{displayName}</p>
                        <p className={`mt-0.5 font-mono text-xs sm:text-sm tabular-nums ${isDark ? 'text-emerald-400' : 'text-emerald-700'}`}>
                          {Number(entry.total_points ?? 0)} {pointsUnit}
                        </p>
                      </div>
                    )
                  })}
                </div>
              </section>
            )}

            <section
              aria-labelledby="full-ranking-heading"
              className={`rounded-xl border overflow-hidden ${
                isDark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'
              }`}
            >
              <div className={`px-5 py-4 border-b flex items-center justify-between gap-2 ${isDark ? 'border-slate-700' : 'border-slate-200'}`}>
                <h2 id="full-ranking-heading" className="text-base font-semibold">
                  {tr('Peringkat Lengkap', 'Full Ranking')}
                </h2>
                {userKelas && (
                  <span
                    className={`px-2.5 py-0.5 rounded-md text-xs font-medium ${
                      isDark ? 'bg-slate-700 text-slate-200' : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    {tr('Kelas', 'Class')} {userKelas}
                  </span>
                )}
              </div>

              {leaderboard.length === 0 ? (
                <div className="p-10 text-center space-y-3">
                  <p className="text-base font-medium">
                    {tr('Belum ada data peringkat', 'No ranking data yet')}
                  </p>
                  <p className={`text-sm ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                    {tr(
                      'Jalankan analisis kode Python di compiler untuk mulai mengumpulkan poin.',
                      'Run Python code analysis in the compiler to start collecting points.'
                    )}
                  </p>
                  <Link
                    href="/siswa/compiler"
                    className="inline-flex items-center justify-center min-h-[44px] px-5 py-2.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-medium transition-colors duration-150"
                  >
                    {tr('Buka Compiler', 'Open Compiler')}
                  </Link>
                </div>
              ) : (
                <div className={`divide-y ${isDark ? 'divide-slate-700' : 'divide-slate-200'}`}>
                  {leaderboard.map((entry) => {
                    const isMe = entry.student_id === userId
                    const displayName = entry.name || tr('Siswa', 'Student')
                    return (
                      <div
                        key={entry.student_id}
                        className={`px-4 sm:px-5 py-3.5 flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4 transition-colors duration-150 ${
                          isMe
                            ? isDark
                              ? 'bg-emerald-950/40'
                              : 'bg-emerald-50/70'
                            : isDark
                              ? 'hover:bg-slate-700/40'
                              : 'hover:bg-slate-50'
                        }`}
                      >
                        <div className="flex items-center gap-3 flex-1 min-w-0">
                          <span
                            className={`w-9 h-9 rounded-lg flex items-center justify-center font-mono text-sm font-semibold tabular-nums shrink-0 ${
                              entry.rank <= 3
                                ? 'bg-emerald-700 text-white'
                                : isDark
                                  ? 'bg-slate-700 text-slate-200'
                                  : 'bg-slate-100 text-slate-700'
                            }`}
                          >
                            #{entry.rank}
                          </span>

                          <div className="w-9 h-9 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden flex items-center justify-center text-sm font-semibold text-slate-800 dark:text-slate-100 shrink-0">
                            {isSafeAvatarUrl(entry.avatar_url) ? (
                              <img
                                src={entry.avatar_url!}
                                alt={displayName}
                                width={36}
                                height={36}
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <span>{getInitial(entry.name)}</span>
                            )}
                          </div>

                          <div className="min-w-0">
                            <p className="text-sm font-semibold truncate">
                              {displayName}
                              {isMe && (
                                <span
                                  className={`ml-2 px-2 py-0.5 rounded text-xs font-medium ${
                                    isDark ? 'bg-emerald-900 text-emerald-200' : 'bg-emerald-100 text-emerald-800'
                                  }`}
                                >
                                  {tr('Anda', 'You')}
                                </span>
                              )}
                            </p>
                            <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                              {Number(entry.total_submissions ?? 0)} {tr('analisis', 'submissions')}
                            </p>
                          </div>
                        </div>

                        <div className="grid grid-cols-3 gap-4 sm:gap-6 text-left sm:text-right pl-12 sm:pl-0 shrink-0">
                          <div>
                            <p className="font-mono text-sm font-semibold tabular-nums">
                              {Number(entry.total_points ?? 0)}
                            </p>
                            <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                              {tr('Poin', 'Points')}
                            </p>
                          </div>
                          <div>
                            <p
                              className={`font-mono text-sm font-semibold tabular-nums ${getScoreColorClass(
                                Number(entry.average_score ?? 0)
                              )}`}
                            >
                              {Number(entry.average_score ?? 0).toFixed(1)}
                            </p>
                            <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                              {tr('Rata-rata', 'Avg')}
                            </p>
                          </div>
                          <div>
                            <p
                              className={`font-mono text-sm font-semibold tabular-nums ${getScoreColorClass(
                                Number(entry.highest_score ?? 0)
                              )}`}
                            >
                              {Number(entry.highest_score ?? 0).toFixed(1)}
                            </p>
                            <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                              {tr('Tertinggi', 'Best')}
                            </p>
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </section>
          </>
        )}
      </div>
    </StudentShell>
  )
}
