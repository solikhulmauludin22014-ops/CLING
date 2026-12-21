'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useTheme } from '@/lib/context/ThemeContext'
import { useLanguage } from '@/lib/context/LanguageContext'
import StudentShell from '@/components/StudentShell'

interface Material {
  id: string
  teacher_id: string
  teacher_name: string | null
  title: string
  description: string | null
  file_name: string
  file_url: string
  file_type: 'pdf' | 'ppt' | 'pptx'
  file_size: number
  category: string | null
  created_at: string
}

function isSafeHttpUrl(url: string): boolean {
  try {
    const parsed = new URL(url)
    return parsed.protocol === 'https:' || parsed.protocol === 'http:'
  } catch {
    return false
  }
}

export default function SiswaMateriPage() {
  const { theme } = useTheme()
  const { language } = useLanguage()
  const isDark = theme === 'dark'
  const tr = useCallback((id: string, en: string) => (language === 'id' ? id : en), [language])

  const [materials, setMaterials] = useState<Material[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [completedMaterials, setCompletedMaterials] = useState<Set<string>>(new Set())
  const [toastMessage, setToastMessage] = useState<string | null>(null)
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedCategory, setSelectedCategory] = useState<string>('all')
  const [userName, setUserName] = useState('Siswa')
  const [userId, setUserId] = useState<string | null>(null)
  const toastTimerRef = useRef<number | null>(null)

  const showToast = (message: string) => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current)
    }
    setToastMessage(message)
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null)
    }, 3000)
  }

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current)
      }
    }
  }, [])

  const loadUserAndMaterials = useCallback(async () => {
    setLoading(true)
    setLoadError(null)
    try {
      const supabase = createClient()
      const {
        data: { user },
      } = await supabase.auth.getUser()

      if (user) {
        setUserId(user.id)
        const [{ data: profile }, { data: progressData }] = await Promise.all([
          supabase.from('profiles').select('name, full_name').eq('id', user.id).maybeSingle(),
          supabase.from('material_progress').select('material_id').eq('user_id', user.id),
        ])

        if (profile?.full_name || profile?.name) {
          setUserName(profile.full_name || profile.name)
        }

        if (Array.isArray(progressData)) {
          setCompletedMaterials(new Set(progressData.map((p: { material_id: string }) => p.material_id)))
        }
      }

      const response = await fetch('/api/materials')
      if (!response.ok) {
        throw new Error(tr('Gagal memuat daftar materi. Silakan coba lagi.', 'Failed to load materials. Please try again.'))
      }

      const data = await response.json()
      if (data.success && Array.isArray(data.materials)) {
        setMaterials(data.materials)
      }
    } catch (err) {
      setLoadError(
        err instanceof Error
          ? err.message
          : tr('Gagal memuat daftar materi. Silakan coba lagi.', 'Failed to load materials. Please try again.')
      )
    } finally {
      setLoading(false)
    }
  }, [tr])

  useEffect(() => {
    loadUserAndMaterials()
  }, [loadUserAndMaterials])

  const categories = [...new Set(materials.map((m) => m.category).filter((c): c is string => Boolean(c)))]

  const formatFileSize = (bytes: number) => {
    if (!bytes || bytes <= 0) return '0 B'
    const k = 1024
    const sizes = ['B', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`
  }

  const formatDate = (dateString: string) => {
    const d = new Date(dateString)
    if (Number.isNaN(d.getTime())) return '-'
    return d.toLocaleDateString(language === 'id' ? 'id-ID' : 'en-US', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    })
  }

  const recordProgress = async (materialId: string) => {
    if (!userId) return
    try {
      const supabase = createClient()
      const { error } = await supabase
        .from('material_progress')
        .upsert({ user_id: userId, material_id: materialId }, { onConflict: 'user_id,material_id' })

      if (error) throw error
      setCompletedMaterials((prev) => new Set(prev).add(materialId))
      showToast(tr('Progres materi tersimpan.', 'Material progress saved.'))
    } catch {
      showToast(tr('Gagal menyimpan progres materi.', 'Could not save material progress.'))
    }
  }

  const filteredMaterials = materials.filter((material) => {
    const q = searchTerm.trim().toLowerCase()
    const matchesSearch =
      !q ||
      (material.title ?? '').toLowerCase().includes(q) ||
      (material.description ?? '').toLowerCase().includes(q) ||
      (material.teacher_name ?? '').toLowerCase().includes(q)

    const matchesCategory = selectedCategory === 'all' || material.category === selectedCategory
    return matchesSearch && matchesCategory
  })

  const inputClass = `min-h-[44px] px-4 py-2.5 rounded-lg border text-sm transition-colors duration-150 ${
    isDark
      ? 'bg-slate-800 border-slate-700 text-slate-100 placeholder-slate-400'
      : 'bg-white border-slate-300 text-slate-900 placeholder-slate-500'
  }`

  return (
    <StudentShell
      title={tr('Materi Belajar', 'Learning Materials')}
      subtitle={tr('Modul PDF dan presentasi dari guru', 'PDF and slide modules from teachers')}
      userName={userName}
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
        <div className="space-y-4">
          <div>
            <h2 className="text-xl sm:text-2xl font-semibold tracking-tight">
              {tr('Materi dari Guru', 'Materials from Teachers')}
            </h2>
            <p className={`text-sm mt-1 ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
              {tr(
                'Buka dan pelajari modul untuk memperkuat pemahaman konsep Clean Code Python.',
                'Open and study each module to strengthen your Python Clean Code skills.'
              )}
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            <div className="flex-1">
              <label htmlFor="material-search" className="sr-only">
                {tr('Cari materi', 'Search materials')}
              </label>
              <input
                id="material-search"
                type="search"
                placeholder={tr('Cari judul, deskripsi, atau nama guru...', 'Search title, description, or teacher...')}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className={`w-full ${inputClass}`}
              />
            </div>

            <div className="sm:w-56">
              <label htmlFor="material-category" className="sr-only">
                {tr('Filter kategori', 'Filter category')}
              </label>
              <select
                id="material-category"
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className={`w-full ${inputClass}`}
              >
                <option value="all">{tr('Semua kategori', 'All categories')}</option>
                {categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {loading ? (
          <div
            role="status"
            className={`rounded-xl border p-12 text-center text-sm ${
              isDark ? 'bg-slate-800 border-slate-700 text-slate-300' : 'bg-white border-slate-200 text-slate-600'
            }`}
          >
            {tr('Memuat daftar materi...', 'Loading materials...')}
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
              onClick={loadUserAndMaterials}
              className="min-h-[44px] px-4 py-2 rounded-lg bg-red-700 hover:bg-red-800 text-white text-sm font-medium transition-colors duration-150"
            >
              {tr('Coba lagi', 'Retry')}
            </button>
          </div>
        ) : filteredMaterials.length === 0 ? (
          <div
            className={`rounded-xl border p-12 text-center space-y-2 ${
              isDark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'
            }`}
          >
            <h3 className="text-base font-semibold">
              {searchTerm || selectedCategory !== 'all'
                ? tr('Tidak ada materi yang cocok', 'No matching materials')
                : tr('Belum ada materi', 'No materials yet')}
            </h3>
            <p className={`text-sm ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
              {searchTerm || selectedCategory !== 'all'
                ? tr('Coba ubah kata kunci pencarian atau pilih kategori lain.', 'Try another search term or reset the category filter.')
                : tr('Guru belum mengunggah materi pembelajaran.', 'Teachers have not uploaded learning materials yet.')}
            </p>
            {(searchTerm || selectedCategory !== 'all') && (
              <button
                type="button"
                onClick={() => {
                  setSearchTerm('')
                  setSelectedCategory('all')
                }}
                className="mt-2 min-h-[44px] px-4 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-medium transition-colors duration-150"
              >
                {tr('Reset filter', 'Reset filters')}
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredMaterials.map((material) => {
              const isCompleted = completedMaterials.has(material.id)
              const safeUrl = isSafeHttpUrl(material.file_url)
              const isPdf = material.file_type === 'pdf'

              return (
                <article
                  key={material.id}
                  className={`rounded-xl border p-5 flex flex-col justify-between gap-4 ${
                    isDark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'
                  }`}
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`px-2.5 py-0.5 rounded-md text-xs font-mono font-semibold uppercase ${
                          isPdf
                            ? isDark
                              ? 'bg-red-950 text-red-200 border border-red-800'
                              : 'bg-red-50 text-red-800 border border-red-200'
                            : isDark
                              ? 'bg-amber-950 text-amber-200 border border-amber-800'
                              : 'bg-amber-50 text-amber-900 border border-amber-200'
                        }`}
                      >
                        {material.file_type}
                      </span>
                      {material.category && (
                        <span
                          className={`px-2.5 py-0.5 rounded-md text-xs font-medium truncate max-w-[160px] ${
                            isDark ? 'bg-slate-700 text-slate-200' : 'bg-slate-100 text-slate-700'
                          }`}
                        >
                          {material.category}
                        </span>
                      )}
                    </div>

                    <div>
                      <h3 className="text-base font-semibold leading-snug line-clamp-2">{material.title}</h3>
                      {material.description && (
                        <p className={`mt-1.5 text-sm line-clamp-2 ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                          {material.description}
                        </p>
                      )}
                    </div>

                    <dl className={`text-xs space-y-1 ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                      <div className="flex justify-between gap-2">
                        <dt>{tr('Guru', 'Teacher')}</dt>
                        <dd className="font-medium truncate">{material.teacher_name || tr('Guru', 'Teacher')}</dd>
                      </div>
                      <div className="flex justify-between gap-2">
                        <dt>{tr('Tanggal', 'Date')}</dt>
                        <dd className="tabular-nums">{formatDate(material.created_at)}</dd>
                      </div>
                      <div className="flex justify-between gap-2">
                        <dt>{tr('Ukuran', 'Size')}</dt>
                        <dd className="font-mono tabular-nums">{formatFileSize(material.file_size)}</dd>
                      </div>
                    </dl>
                  </div>

                  <div className="flex items-center gap-2 pt-2 border-t border-slate-200 dark:border-slate-700">
                    {safeUrl ? (
                      <>
                        <a
                          href={material.file_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={() => {
                            void recordProgress(material.id)
                          }}
                          className={`flex-1 inline-flex items-center justify-center min-h-[44px] px-4 py-2 rounded-lg text-sm font-medium transition-colors duration-150 ${
                            isCompleted
                              ? isDark
                                ? 'bg-emerald-950 border border-emerald-700 text-emerald-200 hover:bg-emerald-900'
                                : 'bg-emerald-50 border border-emerald-300 text-emerald-900 hover:bg-emerald-100'
                              : 'bg-emerald-700 hover:bg-emerald-800 text-white'
                          }`}
                        >
                          {isCompleted ? tr('Sudah Dibuka', 'Opened') : tr('Buka Materi', 'Open Material')}
                        </a>

                        <a
                          href={material.file_url}
                          download={material.file_name}
                          onClick={() => {
                            void recordProgress(material.id)
                          }}
                          aria-label={`${tr('Unduh', 'Download')} ${material.title}`}
                          title={tr('Unduh berkas', 'Download file')}
                          className={`inline-flex items-center justify-center min-h-[44px] min-w-[44px] rounded-lg border transition-colors duration-150 ${
                            isDark
                              ? 'bg-slate-900 border-slate-700 text-slate-200 hover:bg-slate-700'
                              : 'bg-slate-50 border-slate-300 text-slate-700 hover:bg-slate-100'
                          }`}
                        >
                          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                          </svg>
                        </a>
                      </>
                    ) : (
                      <span className={`text-xs ${isDark ? 'text-red-300' : 'text-red-700'}`}>
                        {tr('Tautan berkas tidak valid', 'Invalid file link')}
                      </span>
                    )}
                  </div>
                </article>
              )
            })}
          </div>
        )}

        {materials.length > 0 && (
          <p className={`text-xs text-center tabular-nums ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
            {tr(
              `Menampilkan ${filteredMaterials.length} dari ${materials.length} materi`,
              `Showing ${filteredMaterials.length} of ${materials.length} materials`
            )}
          </p>
        )}
      </div>

      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 px-4 py-3 rounded-lg bg-slate-900 text-white dark:bg-emerald-700 text-sm font-medium shadow-lg"
        >
          {toastMessage}
        </div>
      )}
    </StudentShell>
  )
}
