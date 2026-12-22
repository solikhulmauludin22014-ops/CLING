'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import { useParams, useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { useTheme } from '@/lib/context/ThemeContext'
import { useLanguage } from '@/lib/context/LanguageContext'
import { usePyodide } from '@/lib/hooks/usePyodide'
import ThemeToggle from '@/components/ThemeToggle'

type ExamQuestion = {
  id: string
  order_number: number
  instruction_text: string
  dirty_code_template: string
}

type ExamData = {
  id: string
  title: string
  exam_type: 'pretest' | 'posttest'
  duration_minutes: number
  is_active: boolean
  questions: ExamQuestion[]
}

const translations = {
  id: {
    run: 'Jalankan Kode',
    saveNext: 'Simpan & Lanjut',
    saveCurrent: 'Simpan Jawaban',
    submit: 'Selesaikan Ujian',
    processing: 'Memproses penyelesaian ujian...',
    loadingExam: 'Memuat data ujian...',
    notFound: 'Ujian tidak tersedia',
    notFoundDesc: 'Ujian ini tidak ditemukan atau sedang tidak aktif. Hubungi guru jika menurut Anda ini sebuah kesalahan.',
    noQuestions: 'Soal ujian belum tersedia. Hubungi guru untuk mengonfirmasi jadwal ujian.',
    backToExams: 'Kembali ke Daftar Ujian',
    retry: 'Muat Ulang',
    question: 'Soal',
    from: 'dari',
    instructions: 'Instruksi Soal',
    starterCode: 'Kode Awal (Perlu Dirapikan)',
    editorLabel: 'Editor kode jawaban Python',
    output: 'Keluaran Program',
    runTip: 'Klik "Jalankan Kode" untuk memeriksa keluaran atau error.',
    navTitle: 'Navigasi Soal',
    saving: 'Menyimpan...',
    running: 'Menjalankan...',
    savedOk: 'Jawaban tersimpan.',
    networkError: 'Gagal terhubung ke server. Periksa koneksi Anda.',
    saveError: 'Gagal menyimpan jawaban. Silakan coba lagi.',
    submitError: 'Gagal menyelesaikan ujian. Silakan coba lagi.',
    scoreLabel: 'Skor soal ini',
    scoreNote: 'Dihitung dari analisis Pylint saat jawaban disimpan.',
    confirmSubmitTitle: 'Selesaikan ujian sekarang?',
    confirmSubmitDesc: 'Jawaban yang sedang dibuka akan disimpan terlebih dahulu. Setelah diselesaikan, ujian tidak dapat diubah lagi.',
    confirmSubmitBtn: 'Ya, selesaikan ujian',
    cancel: 'Batal',
    submittedTitle: 'Ujian selesai',
    submittedScore: 'Skor akhir Anda',
    timeRemaining: 'Sisa waktu',
    timeUp: 'Waktu habis. Mengirim ujian...',
  },
  en: {
    run: 'Run Code',
    saveNext: 'Save & Next',
    saveCurrent: 'Save Answer',
    submit: 'Finish Exam',
    processing: 'Submitting exam...',
    loadingExam: 'Loading exam...',
    notFound: 'Exam unavailable',
    notFoundDesc: 'This exam could not be found or is not currently active. Contact your teacher if you believe this is an error.',
    noQuestions: 'No questions have been added to this exam yet. Contact your teacher.',
    backToExams: 'Back to Exams',
    retry: 'Retry',
    question: 'Question',
    from: 'of',
    instructions: 'Instructions',
    starterCode: 'Starter Code (Needs Refactoring)',
    editorLabel: 'Python answer code editor',
    output: 'Program Output',
    runTip: 'Click "Run Code" to inspect output or errors.',
    navTitle: 'Question Navigation',
    saving: 'Saving...',
    running: 'Running...',
    savedOk: 'Answer saved.',
    networkError: 'Network error. Check your connection and try again.',
    saveError: 'Failed to save answer. Please try again.',
    submitError: 'Failed to finish exam. Please try again.',
    scoreLabel: 'Question score',
    scoreNote: 'Calculated from Pylint analysis when the answer is saved.',
    confirmSubmitTitle: 'Finish exam now?',
    confirmSubmitDesc: 'Your current answer will be saved first. Once submitted, your exam cannot be edited.',
    confirmSubmitBtn: 'Yes, finish exam',
    cancel: 'Cancel',
    submittedTitle: 'Exam completed',
    submittedScore: 'Your final score',
    timeRemaining: 'Time left',
    timeUp: 'Time is up. Submitting exam...',
  },
}

function formatSeconds(totalSeconds: number): string {
  const safe = Math.max(0, totalSeconds)
  const mins = Math.floor(safe / 60)
  const secs = safe % 60
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
}

export default function ExamPage() {
  const router = useRouter()
  const { theme } = useTheme()
  const { language } = useLanguage()
  const isDark = theme === 'dark'
  const t = useCallback(
    (key: keyof (typeof translations)['id']) => translations[language][key],
    [language]
  )
  const routeParams = useParams<{ id?: string }>()
  const examId = typeof routeParams?.id === 'string' ? routeParams.id : ''

  const { runtimeStatus, executePython } = usePyodide()
  const [exam, setExam] = useState<ExamData | null>(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [currentIndex, setCurrentIndex] = useState(0)
  const [answersByQuestionId, setAnswersByQuestionId] = useState<Record<string, string>>({})
  const [output, setOutput] = useState('')
  const [lastRunStatus, setLastRunStatus] = useState<'not_run' | 'success' | 'error'>('not_run')
  const [runLoading, setRunLoading] = useState(false)
  const [saveLoading, setSaveLoading] = useState(false)
  const [submitLoading, setSubmitLoading] = useState(false)
  const [answeredIds, setAnsweredIds] = useState<Set<string>>(new Set())
  const [questionScores, setQuestionScores] = useState<Record<string, number>>({})
  const [statusBanner, setStatusBanner] = useState<{ type: 'info' | 'error'; text: string } | null>(null)
  const [showSubmitConfirm, setShowSubmitConfirm] = useState(false)
  const [finalScoreResult, setFinalScoreResult] = useState<number | null>(null)
  const [remainingSeconds, setRemainingSeconds] = useState<number | null>(null)
  const autoSubmittedRef = useRef(false)

  const questions = useMemo(() => exam?.questions || [], [exam])
  const currentQuestion = questions[currentIndex]
  const currentCode = currentQuestion
    ? (answersByQuestionId[currentQuestion.id] ?? currentQuestion.dirty_code_template ?? '')
    : ''

  const loadExam = useCallback(async () => {
    setLoading(true)
    setLoadError(null)
    try {
      if (!examId) {
        setExam(null)
        return
      }

      const res = await fetch(`/api/exams/${encodeURIComponent(examId)}`)
      if (res.status === 401) {
        router.replace('/login')
        return
      }
      if (!res.ok) {
        setExam(null)
        if (res.status >= 500) {
          setLoadError(t('networkError'))
        }
        return
      }

      const data = await res.json()
      const examData = data?.exam as ExamData | undefined
      if (!examData) {
        setExam(null)
        return
      }

      const sortedQuestions = [...(examData.questions || [])].sort(
        (a, b) => a.order_number - b.order_number
      )
      setExam({ ...examData, questions: sortedQuestions })

      // Hydrate any previously saved answers and start time for an active submission.
      const supabase = createClient()
      const {
        data: { user },
      } = await supabase.auth.getUser()

      const initialDrafts: Record<string, string> = {}
      sortedQuestions.forEach((q) => {
        initialDrafts[q.id] = q.dirty_code_template || ''
      })

      let startMs = Date.now()
      if (user) {
        const { data: sub } = await supabase
          .from('exam_submissions')
          .select('id, started_at, is_submitted')
          .eq('exam_id', examData.id)
          .eq('user_id', user.id)
          .maybeSingle()

        if (sub?.is_submitted) {
          router.replace('/siswa/ujian')
          return
        }

        if (sub?.started_at) {
          const parsed = new Date(sub.started_at).getTime()
          if (!Number.isNaN(parsed)) startMs = parsed
        }

        if (sub?.id) {
          const { data: savedAnswers } = await supabase
            .from('exam_answers')
            .select('question_id, answer_code, answer_score')
            .eq('submission_id', sub.id)

          if (Array.isArray(savedAnswers) && savedAnswers.length > 0) {
            const doneSet = new Set<string>()
            const scoreMap: Record<string, number> = {}
            savedAnswers.forEach((ans) => {
              if (ans.question_id) {
                initialDrafts[ans.question_id] = ans.answer_code ?? initialDrafts[ans.question_id] ?? ''
                doneSet.add(ans.question_id)
                if (typeof ans.answer_score === 'number') {
                  scoreMap[ans.question_id] = ans.answer_score
                }
              }
            })
            setAnsweredIds(doneSet)
            setQuestionScores(scoreMap)
          }
        }
      }

      setAnswersByQuestionId(initialDrafts)

      const durationSec = Math.max(1, Number(examData.duration_minutes || 60)) * 60
      const elapsedSec = Math.max(0, Math.floor((Date.now() - startMs) / 1000))
      setRemainingSeconds(Math.max(0, durationSec - elapsedSec))
    } catch {
      setLoadError(t('networkError'))
    } finally {
      setLoading(false)
    }
  }, [examId, router, t])

  useEffect(() => {
    loadExam()
  }, [loadExam])

  useEffect(() => {
    if (!showSubmitConfirm) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setShowSubmitConfirm(false)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [showSubmitConfirm])

  const handleRun = async () => {
    if (!currentCode.trim()) return
    setRunLoading(true)
    setOutput(
      runtimeStatus === 'ready'
        ? ''
        : language === 'id'
          ? 'Memuat runtime Python di browser...'
          : 'Loading Python browser runtime...'
    )
    setStatusBanner(null)
    try {
      const result = await executePython(currentCode)
      if (result.success) {
        setLastRunStatus('success')
        setOutput(result.output || 'OK')
      } else {
        setLastRunStatus('error')
        const combined = [result.output, result.error].filter(Boolean).join('\n')
        setOutput(combined || 'Error')
      }
    } catch {
      setLastRunStatus('error')
      setOutput(t('networkError'))
    } finally {
      setRunLoading(false)
    }
  }

  const saveAnswer = useCallback(async () => {
    if (!currentQuestion || !exam) return false
    setSaveLoading(true)
    setStatusBanner(null)
    try {
      const res = await fetch('/api/exams/submit-answer', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          examId: exam.id,
          questionId: currentQuestion.id,
          answerCode: currentCode,
          runStatus: lastRunStatus,
        }),
      })

      if (res.status === 401) {
        router.replace('/login')
        return false
      }

      const data = await res.json().catch(() => null)
      if (!res.ok || !data?.success) {
        setStatusBanner({ type: 'error', text: data?.error || t('saveError') })
        return false
      }

      if (typeof data.question_score === 'number') {
        setQuestionScores((prev) => ({ ...prev, [currentQuestion.id]: data.question_score }))
      }
      setAnsweredIds((prev) => new Set(prev).add(currentQuestion.id))
      setStatusBanner({ type: 'info', text: t('savedOk') })
      return true
    } catch {
      setStatusBanner({ type: 'error', text: t('networkError') })
      return false
    } finally {
      setSaveLoading(false)
    }
  }, [currentCode, currentQuestion, exam, lastRunStatus, router, t])

  const executeFinalSubmit = useCallback(async () => {
    if (!exam) return
    setShowSubmitConfirm(false)
    const saved = await saveAnswer()
    if (!saved) return

    setSubmitLoading(true)
    setStatusBanner(null)
    try {
      const res = await fetch('/api/exams/submit-all', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ examId: exam.id }),
      })
      const data = await res.json().catch(() => null)
      if (!res.ok || !data?.success) {
        setStatusBanner({ type: 'error', text: data?.error || t('submitError') })
        return
      }
      setFinalScoreResult(Number(data.final_score ?? 0))
    } catch {
      setStatusBanner({ type: 'error', text: t('networkError') })
    } finally {
      setSubmitLoading(false)
    }
  }, [exam, saveAnswer, t])

  useEffect(() => {
    if (remainingSeconds === null || finalScoreResult !== null || !exam) return
    if (remainingSeconds <= 0) {
      if (!autoSubmittedRef.current) {
        autoSubmittedRef.current = true
        setStatusBanner({ type: 'info', text: t('timeUp') })
        executeFinalSubmit()
      }
      return
    }

    const timer = window.setInterval(() => {
      setRemainingSeconds((prev) => (prev !== null ? Math.max(0, prev - 1) : null))
    }, 1000)

    return () => window.clearInterval(timer)
  }, [remainingSeconds, finalScoreResult, exam, executeFinalSubmit, t])

  const handleSaveNext = async () => {
    const ok = await saveAnswer()
    if (!ok) return
    if (currentIndex < questions.length - 1) {
      setCurrentIndex((prev) => prev + 1)
      setOutput('')
      setLastRunStatus('not_run')
    }
  }

  const switchToQuestion = (idx: number) => {
    setCurrentIndex(idx)
    setOutput('')
    setLastRunStatus('not_run')
    setStatusBanner(null)
  }

  const canGoTo = (idx: number) => {
    if (idx <= currentIndex) return true
    const prevQuestion = questions[idx - 1]
    return Boolean(prevQuestion && answeredIds.has(prevQuestion.id))
  }

  const pageShellClass = `min-h-screen transition-colors duration-150 ${
    isDark ? 'bg-slate-900 text-slate-50' : 'bg-slate-50 text-slate-900'
  }`

  if (loading) {
    return (
      <div className={`${pageShellClass} flex items-center justify-center p-4`}>
        <div
          role="status"
          className={`w-full max-w-md rounded-xl border p-8 text-center ${
            isDark ? 'bg-slate-800 border-slate-600' : 'bg-white border-slate-300'
          }`}
        >
          <p className="text-base font-medium">{t('loadingExam')}</p>
        </div>
      </div>
    )
  }

  if (loadError) {
    return (
      <div className={`${pageShellClass} flex items-center justify-center p-4`}>
        <main
          className={`w-full max-w-md rounded-xl border p-6 space-y-4 ${
            isDark ? 'bg-slate-800 border-slate-600' : 'bg-white border-slate-300'
          }`}
        >
          <h1 className="text-xl font-semibold">{t('notFound')}</h1>
          <p role="alert" className={`text-sm ${isDark ? 'text-red-300' : 'text-red-700'}`}>
            {loadError}
          </p>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={loadExam}
              className="min-h-[44px] px-4 py-2 rounded-lg bg-violet-700 hover:bg-violet-800 text-white text-sm font-medium transition-colors duration-150"
            >
              {t('retry')}
            </button>
            <Link
              href="/siswa/ujian"
              className={`inline-flex items-center min-h-[44px] px-4 py-2 rounded-lg border text-sm font-medium transition-colors duration-150 ${
                isDark ? 'border-slate-600 text-slate-200 hover:bg-slate-700' : 'border-slate-300 text-slate-700 hover:bg-slate-100'
              }`}
            >
              {t('backToExams')}
            </Link>
          </div>
        </main>
      </div>
    )
  }

  if (!exam || !currentQuestion) {
    return (
      <div className={`${pageShellClass} flex items-center justify-center p-4`}>
        <main
          className={`w-full max-w-md rounded-xl border p-6 space-y-4 ${
            isDark ? 'bg-slate-800 border-slate-600' : 'bg-white border-slate-300'
          }`}
        >
          <h1 className="text-xl font-semibold">{exam ? exam.title : t('notFound')}</h1>
          <p className={`text-sm ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
            {exam ? t('noQuestions') : t('notFoundDesc')}
          </p>
          <Link
            href="/siswa/ujian"
            className="inline-flex items-center min-h-[44px] px-4 py-2 rounded-lg bg-violet-700 hover:bg-violet-800 text-white text-sm font-medium transition-colors duration-150"
          >
            {t('backToExams')}
          </Link>
        </main>
      </div>
    )
  }

  if (finalScoreResult !== null) {
    return (
      <div className={`${pageShellClass} flex items-center justify-center p-4`}>
        <main
          className={`w-full max-w-md rounded-xl border p-8 text-center space-y-4 ${
            isDark ? 'bg-slate-800 border-slate-600' : 'bg-white border-slate-300'
          }`}
        >
          <h1 className="text-2xl font-semibold">{t('submittedTitle')}</h1>
          <p className={`text-sm ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>{t('submittedScore')}</p>
          <p className="text-4xl font-mono font-semibold tabular-nums text-violet-700 dark:text-violet-400">
            {finalScoreResult.toFixed(2)} / 10
          </p>
          <Link
            href="/siswa/ujian"
            className="inline-flex items-center justify-center w-full min-h-[44px] px-4 py-2.5 rounded-lg bg-violet-700 hover:bg-violet-800 text-white text-sm font-medium transition-colors duration-150"
          >
            {t('backToExams')}
          </Link>
        </main>
      </div>
    )
  }

  const isLastQuestion = currentIndex === questions.length - 1
  const lowTime = remainingSeconds !== null && remainingSeconds <= 300

  return (
    <div className={pageShellClass}>
      <header
        className={`sticky top-0 z-30 border-b ${
          isDark ? 'bg-slate-900 border-slate-600' : 'bg-white border-slate-300'
        }`}
      >
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <h1 className="text-lg sm:text-xl font-semibold truncate">{exam.title}</h1>
            <p className={`text-xs sm:text-sm ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
              {t('question')} {currentIndex + 1} {t('from')} {questions.length}
            </p>
          </div>
          <div className="flex items-center gap-3">
            {remainingSeconds !== null && (
              <div
                aria-live="off"
                className={`px-3 py-1.5 rounded-lg border font-mono text-sm font-semibold tabular-nums ${
                  lowTime
                    ? isDark
                      ? 'bg-red-700 border-red-500 text-white'
                      : 'bg-red-700 border-red-800 text-white'
                    : isDark
                      ? 'bg-slate-800 border-slate-600 text-slate-100'
                      : 'bg-slate-100 border-slate-300 text-slate-800'
                }`}
              >
                <span className="sr-only">{t('timeRemaining')}: </span>
                {formatSeconds(remainingSeconds)}
              </div>
            )}
            <ThemeToggle />
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-6 space-y-4">
        {statusBanner && (
          <div
            role={statusBanner.type === 'error' ? 'alert' : 'status'}
            className={`px-4 py-3 rounded-lg border text-sm ${
              statusBanner.type === 'error'
                ? isDark
                  ? 'bg-red-700 border-red-500 text-white'
                  : 'bg-red-700 border-red-800 text-white'
                : isDark
                  ? 'bg-emerald-700 border-emerald-500 text-white'
                  : 'bg-emerald-700 border-emerald-800 text-white'
            }`}
          >
            {statusBanner.text}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <section
            className={`rounded-xl border p-5 sm:p-6 space-y-5 ${
              isDark ? 'bg-slate-800 border-slate-600' : 'bg-white border-slate-300'
            }`}
          >
            <div>
              <h2 className="text-base font-semibold">{t('instructions')}</h2>
              <p className={`mt-2 text-sm leading-relaxed ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                {currentQuestion.instruction_text}
              </p>
            </div>

            <div>
              <h3 className={`text-sm font-medium ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>
                {t('starterCode')}
              </h3>
              <pre className="mt-2 bg-slate-950 text-slate-100 text-xs font-mono rounded-lg border border-slate-700 dark:border-slate-600 p-4 overflow-x-auto whitespace-pre-wrap break-words">
                {currentQuestion.dirty_code_template}
              </pre>
            </div>

            <div>
              <p className={`text-sm font-medium ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>
                {t('navTitle')}
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                {questions.map((q, idx) => {
                  const isCurrent = idx === currentIndex
                  const isAnswered = answeredIds.has(q.id)
                  const allowed = canGoTo(idx)
                  return (
                    <button
                      key={q.id}
                      type="button"
                      disabled={!allowed}
                      aria-current={isCurrent ? 'step' : undefined}
                      aria-label={`${t('question')} ${q.order_number}${isAnswered ? ' (tersimpan)' : ''}`}
                      onClick={() => switchToQuestion(idx)}
                      className={`min-w-[44px] min-h-[44px] rounded-lg border text-sm font-mono font-semibold tabular-nums transition-colors duration-150 ${
                        isCurrent
                          ? 'bg-violet-700 text-white border-violet-700'
                          : isAnswered
                            ? isDark
                              ? 'bg-emerald-700 text-white border-emerald-500 hover:bg-emerald-800'
                              : 'bg-emerald-700 text-white border-emerald-800 hover:bg-emerald-800'
                            : isDark
                              ? 'bg-slate-900 border-slate-600 text-slate-200 hover:bg-slate-700'
                              : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-100'
                      } disabled:opacity-45`}
                    >
                      {q.order_number}
                    </button>
                  )
                })}
              </div>
            </div>

            {questionScores[currentQuestion.id] !== undefined && (
              <div
                className={`rounded-lg p-4 border ${
                  isDark
                    ? 'bg-emerald-700 border-emerald-500 text-white'
                    : 'bg-emerald-700 border-emerald-800 text-white'
                }`}
              >
                <p className="text-xs font-medium">{t('scoreLabel')}</p>
                <p className="mt-1 text-2xl font-mono font-semibold tabular-nums">
                  {questionScores[currentQuestion.id].toFixed(2)} / 10
                </p>
                <p className="text-xs mt-1 opacity-85">{t('scoreNote')}</p>
              </div>
            )}
          </section>

          <section
            className={`rounded-xl border p-5 sm:p-6 space-y-4 ${
              isDark ? 'bg-slate-800 border-slate-600' : 'bg-white border-slate-300'
            }`}
          >
            <div>
              <label
                htmlFor="exam-code-editor"
                className={`block text-sm font-medium mb-2 ${isDark ? 'text-slate-200' : 'text-slate-800'}`}
              >
                {t('editorLabel')}
              </label>
              <textarea
                id="exam-code-editor"
                spellCheck={false}
                className={`w-full h-72 rounded-lg border p-3.5 font-mono text-sm leading-6 transition-colors duration-150 ${
                  isDark
                    ? 'bg-slate-950 text-slate-100 border-slate-600'
                    : 'bg-slate-50 text-slate-900 border-slate-300'
                }`}
                value={currentCode}
                onChange={(e) => {
                  const value = e.target.value
                  setAnswersByQuestionId((prev) => ({
                    ...prev,
                    [currentQuestion.id]: value,
                  }))
                }}
              />
            </div>

            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={handleRun}
                disabled={runLoading || submitLoading}
                className="min-h-[44px] px-4 py-2.5 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-700 text-sm font-medium transition-colors duration-150 disabled:opacity-50"
              >
                {runLoading ? t('running') : t('run')}
              </button>

              <button
                type="button"
                onClick={handleSaveNext}
                disabled={saveLoading || submitLoading}
                className="min-h-[44px] px-4 py-2.5 rounded-lg bg-violet-700 hover:bg-violet-800 text-white text-sm font-medium transition-colors duration-150 disabled:opacity-50"
              >
                {saveLoading ? t('saving') : isLastQuestion ? t('saveCurrent') : t('saveNext')}
              </button>

              <button
                type="button"
                onClick={() => setShowSubmitConfirm(true)}
                disabled={submitLoading || saveLoading}
                className="min-h-[44px] px-4 py-2.5 rounded-lg bg-red-700 hover:bg-red-800 text-white text-sm font-medium transition-colors duration-150 disabled:opacity-50"
              >
                {submitLoading ? t('processing') : t('submit')}
              </button>
            </div>

            <div>
              <p className={`text-sm font-medium ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>
                {t('output')}
              </p>
              <pre className="mt-2 bg-slate-950 text-emerald-300 font-mono text-xs rounded-lg border border-slate-700 dark:border-slate-600 p-4 min-h-[120px] max-h-64 overflow-auto whitespace-pre-wrap break-words">
                {output || t('runTip')}
              </pre>
            </div>
          </section>
        </div>
      </main>

      {showSubmitConfirm && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center px-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-submit-title"
        >
          <div className="absolute inset-0 bg-slate-950/60" onClick={() => setShowSubmitConfirm(false)} />
          <div
            className={`relative w-full max-w-md rounded-2xl border p-6 shadow-xl ${
              isDark ? 'bg-slate-800 border-slate-600' : 'bg-white border-slate-300'
            }`}
          >
            <h2 id="confirm-submit-title" className="text-lg font-semibold">
              {t('confirmSubmitTitle')}
            </h2>
            <p className={`mt-2 text-sm ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
              {t('confirmSubmitDesc')}
            </p>
            <div className="mt-6 flex flex-col-reverse sm:flex-row sm:justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowSubmitConfirm(false)}
                className={`min-h-[44px] px-4 py-2 rounded-lg border text-sm font-medium transition-colors duration-150 ${
                  isDark ? 'border-slate-600 text-slate-200 hover:bg-slate-700' : 'border-slate-300 text-slate-700 hover:bg-slate-100'
                }`}
              >
                {t('cancel')}
              </button>
              <button
                type="button"
                onClick={executeFinalSubmit}
                className="min-h-[44px] px-4 py-2 rounded-lg bg-red-700 hover:bg-red-800 text-white text-sm font-medium transition-colors duration-150"
              >
                {t('confirmSubmitBtn')}
              </button>
            </div>
          </div>
        </div>
      )}

      {submitLoading && (
        <div
          role="status"
          aria-live="assertive"
          className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center px-4"
        >
          <div
            className={`rounded-xl border px-6 py-4 text-sm font-medium shadow-xl ${
              isDark ? 'bg-slate-800 border-slate-600 text-slate-100' : 'bg-white border-slate-300 text-slate-900'
            }`}
          >
            {t('processing')}
          </div>
        </div>
      )}
    </div>
  )
}
