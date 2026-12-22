'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useTheme } from '@/lib/context/ThemeContext'
import { useLanguage } from '@/lib/context/LanguageContext'
import { usePyodide, type PyAstMessage } from '@/lib/hooks/usePyodide'
import StudentShell from '@/components/StudentShell'

interface AnalysisResult {
  final_score: number
  grade: string
  breakdown: {
    meaningful_names: { score: number; details: string; issues: string[] }
    code_duplication: { score: number; details: string; issues: string[] }
    code_quality: { score: number; details: string; issues: string[] }
  }
  suggestions: string[]
}

interface HistoryEntry {
  id: string
  code: string
  clean_code_score: number
  grade: string
  submitted_at: string
  analysis_result?: AnalysisResult
}

const MAX_CODE_CHARS = 50_000

const getDefaultCode = (lang: 'id' | 'en') =>
  lang === 'id'
    ? `def main():
    """Fungsi utama untuk kalkulasi total pembayaran buku."""
    harga_buku = 45000
    jumlah_beli = 2
    diskon = 5000
    total_bayar = (harga_buku * jumlah_beli) - diskon
    print(total_bayar)


if __name__ == "__main__":
    main()
`
    : `def main():
    """Main function to calculate total book payment."""
    book_price = 45000
    quantity = 2
    discount = 5000
    total_payment = (book_price * quantity) - discount
    print(total_payment)


if __name__ == "__main__":
    main()
`

export default function SiswaCompilerPage() {
  const { theme } = useTheme()
  const { language } = useLanguage()
  const isDark = theme === 'dark'
  const tr = useCallback((id: string, en: string) => (language === 'id' ? id : en), [language])

  const { runtimeStatus, executePython, analyzePythonAst } = usePyodide()
  const [userName, setUserName] = useState('Siswa')
  const [code, setCode] = useState(() => getDefaultCode('id'))
  const [userEditedCode, setUserEditedCode] = useState(false)
  const [output, setOutput] = useState('')
  const [executionTime, setExecutionTime] = useState('')
  const [analysis, setAnalysis] = useState<AnalysisResult | null>(null)
  const [astDiagnostics, setAstDiagnostics] = useState<PyAstMessage[]>([])
  const [runLoading, setRunLoading] = useState(false)
  const [analysisLoading, setAnalysisLoading] = useState(false)
  const [activeTab, setActiveTab] = useState<'output' | 'analysis'>('output')
  const [cleanCodeScore, setCleanCodeScore] = useState<number>(0)
  const [alert, setAlert] = useState<{ message: string; type: 'success' | 'error' | 'warning' } | null>(null)

  const [history, setHistory] = useState<HistoryEntry[]>([])
  const [historyLoading, setHistoryLoading] = useState(false)
  const [historyError, setHistoryError] = useState<string | null>(null)
  const [showHistoryModal, setShowHistoryModal] = useState(false)
  const [selectedHistoryId, setSelectedHistoryId] = useState<string | null>(null)
  const [pendingAction, setPendingAction] = useState<
    { kind: 'clear' } | { kind: 'loadHistory'; entry: HistoryEntry } | null
  >(null)

  const textareaRef = useRef<HTMLTextAreaElement | null>(null)
  const gutterRef = useRef<HTMLDivElement | null>(null)
  const alertTimerRef = useRef<number | null>(null)

  const showAlert = useCallback((message: string, type: 'success' | 'error' | 'warning') => {
    if (alertTimerRef.current !== null) {
      window.clearTimeout(alertTimerRef.current)
    }
    setAlert({ message, type })
    alertTimerRef.current = window.setTimeout(() => setAlert(null), 4000)
  }, [])

  useEffect(() => {
    return () => {
      if (alertTimerRef.current !== null) {
        window.clearTimeout(alertTimerRef.current)
      }
    }
  }, [])

  useEffect(() => {
    if (!userEditedCode) {
      setCode(getDefaultCode(language))
    }
  }, [language, userEditedCode])

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        if (pendingAction) setPendingAction(null)
        else if (showHistoryModal) setShowHistoryModal(false)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [pendingAction, showHistoryModal])

  const loadHistory = useCallback(async () => {
    setHistoryLoading(true)
    setHistoryError(null)
    try {
      const supabase = createClient()
      const {
        data: { user },
      } = await supabase.auth.getUser()

      if (!user) return

      const { data: submissions, error } = await supabase
        .from('code_submissions')
        .select('id, code, clean_code_score, grade, submitted_at, analysis_result')
        .eq('student_id', user.id)
        .order('submitted_at', { ascending: false })
        .limit(50)

      if (error) throw error

      const list = (submissions || []) as HistoryEntry[]
      setHistory(list)
      if (list.length > 0) {
        setCleanCodeScore(Number(list[0].clean_code_score ?? 0))
      }
    } catch {
      setHistoryError(tr('Gagal memuat riwayat analisis.', 'Failed to load analysis history.'))
    } finally {
      setHistoryLoading(false)
    }
  }, [tr])

  useEffect(() => {
    const loadUserAndData = async () => {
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

          const resolvedName =
            profile?.full_name ||
            profile?.name ||
            (user.user_metadata?.name as string | undefined) ||
            user.email?.split('@')[0] ||
            'Siswa'
          setUserName(resolvedName)
        }

        await loadHistory()
      } catch {
        // Handled by loadHistory error state
      }
    }

    loadUserAndData()
  }, [loadHistory])

  const lineNumbers = useMemo(
    () => Array.from({ length: Math.max(1, code.split('\n').length) }, (_, i) => i + 1),
    [code]
  )

  const historyStats = useMemo(() => {
    if (history.length === 0) {
      return { avg: 0, highest: 0, lowest: 0, total: 0, trend: 'stable' as const }
    }
    const scores = history.map((h) => Number(h.clean_code_score ?? 0))
    const avg = scores.reduce((a, b) => a + b, 0) / scores.length
    const highest = Math.max(...scores)
    const lowest = Math.min(...scores)

    let trend: 'up' | 'down' | 'stable' = 'stable'
    if (history.length >= 2) {
      const recent = scores.slice(0, Math.min(5, scores.length))
      const older = scores.slice(Math.min(5, scores.length), Math.min(10, scores.length))
      if (older.length > 0) {
        const recentAvg = recent.reduce((a, b) => a + b, 0) / recent.length
        const olderAvg = older.reduce((a, b) => a + b, 0) / older.length
        if (recentAvg > olderAvg + 0.5) trend = 'up'
        else if (recentAvg < olderAvg - 0.5) trend = 'down'
      }
    }

    return { avg, highest, lowest, total: history.length, trend }
  }, [history])

  const syncGutterScroll = () => {
    if (textareaRef.current && gutterRef.current) {
      gutterRef.current.scrollTop = textareaRef.current.scrollTop
    }
  }

  const handleExecute = async () => {
    if (!code.trim()) {
      showAlert(tr('Tulis kode Python terlebih dahulu.', 'Write some Python code first.'), 'warning')
      return
    }
    if (code.length > MAX_CODE_CHARS) {
      showAlert(tr('Kode melebihi batas 50 KB.', 'Code exceeds the 50 KB limit.'), 'error')
      return
    }

    setRunLoading(true)
    setOutput(
      runtimeStatus === 'ready'
        ? tr('Menjalankan kode...', 'Running code...')
        : tr('Memuat runtime Python di browser (unduhan pertama)...', 'Loading Python browser runtime (first run)...')
    )
    setExecutionTime('')
    setActiveTab('output')

    try {
      const result = await executePython(code)
      if (result.execution_time > 0) {
        setExecutionTime(`${result.execution_time} ms`)
      }
      if (result.success) {
        setOutput(result.output || tr('Program selesai tanpa keluaran teks.', 'Program finished with no output.'))
        showAlert(tr('Kode berhasil dijalankan di browser.', 'Code executed in browser.'), 'success')
      } else {
        const combined = [result.output, result.error].filter(Boolean).join('\n')
        setOutput(combined || tr('Terjadi kesalahan saat eksekusi.', 'Execution error occurred.'))
        showAlert(tr('Ada kesalahan pada kode Anda.', 'There is an error in your code.'), 'error')
      }
    } catch {
      setOutput(tr('Gagal menjalankan runtime Python di browser.', 'Failed to run Python browser runtime.'))
      showAlert(tr('Runtime Python mengalami gangguan.', 'Python runtime error.'), 'error')
    } finally {
      setRunLoading(false)
    }
  }

  const handleAnalyze = async () => {
    if (!code.trim()) {
      showAlert(tr('Tulis kode Python terlebih dahulu.', 'Write some Python code first.'), 'warning')
      return
    }
    if (code.length > MAX_CODE_CHARS) {
      showAlert(tr('Kode melebihi batas 50 KB.', 'Code exceeds the 50 KB limit.'), 'error')
      return
    }

    setAnalysisLoading(true)
    setAstDiagnostics([])
    setActiveTab('analysis')

    try {
      const [astResult, response] = await Promise.all([
        analyzePythonAst(code, language).catch(() => ({ success: false, messages: [] as PyAstMessage[], execution_time: 0 })),
        fetch('/api/compiler/analyze', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ code, language }),
        }),
      ])

      if (astResult.success && Array.isArray(astResult.messages)) {
        setAstDiagnostics(astResult.messages)
      }

      const data = await response.json().catch(() => null)
      if (!response.ok || !data?.success) {
        showAlert(
          data?.error || tr('Analisis gagal diproses. Silakan coba lagi.', 'Analysis failed. Please try again.'),
          'error'
        )
        return
      }

      setAnalysis(data.analysis)
      const score = Number(data.analysis?.final_score ?? 0)
      setCleanCodeScore(score)
      showAlert(
        tr(`Analisis selesai. Skor: ${score.toFixed(2)}/10.`, `Analysis complete. Score: ${score.toFixed(2)}/10.`),
        'success'
      )

      if (data.pointsSaved) {
        await loadHistory()
      }
    } catch {
      showAlert(tr('Gagal terhubung ke server. Silakan coba lagi.', 'Network error. Please try again.'), 'error')
    } finally {
      setAnalysisLoading(false)
    }
  }

  const executePendingAction = () => {
    if (!pendingAction) return
    if (pendingAction.kind === 'clear') {
      setCode('')
      setUserEditedCode(true)
      setOutput('')
      setExecutionTime('')
      setAnalysis(null)
      setAstDiagnostics([])
    } else {
      const entry = pendingAction.entry
      setCode(entry.code)
      setUserEditedCode(true)
      setOutput('')
      setExecutionTime('')
      if (entry.analysis_result) {
        setAnalysis(entry.analysis_result)
        setActiveTab('analysis')
      } else {
        setAnalysis(null)
      }
      setShowHistoryModal(false)
      showAlert(tr('Kode dimuat dari riwayat.', 'Code loaded from history.'), 'success')
    }
    setPendingAction(null)
  }

  const copyCodeToClipboard = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text)
      showAlert(tr('Kode berhasil disalin.', 'Code copied to clipboard.'), 'success')
    } catch {
      showAlert(tr('Gagal menyalin kode ke clipboard.', 'Could not copy code to clipboard.'), 'error')
    }
  }

  const formatHistoryDate = (dateString: string) => {
    const date = new Date(dateString)
    if (Number.isNaN(date.getTime())) return '-'
    return date.toLocaleDateString(language === 'id' ? 'id-ID' : 'en-US', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
  }

  const scoreToneClass = (score: number) => {
    if (score >= 8.0) {
      return isDark
        ? 'bg-emerald-700 text-white border-emerald-500'
        : 'bg-emerald-700 text-white border-emerald-800'
    }
    if (score >= 6.0) {
      return isDark
        ? 'bg-sky-700 text-white border-sky-500'
        : 'bg-sky-700 text-white border-sky-800'
    }
    if (score >= 4.0) {
      return isDark
        ? 'bg-amber-700 text-white border-amber-500'
        : 'bg-amber-700 text-white border-amber-800'
    }
    return isDark
      ? 'bg-red-700 text-white border-red-500'
      : 'bg-red-700 text-white border-red-800'
  }

  const scorePercentage = Math.min(100, Math.max(0, Math.round((cleanCodeScore / 10) * 100)))

  return (
    <StudentShell
      title={tr('Compiler Python', 'Python Compiler')}
      subtitle={tr('Tulis, jalankan, dan evaluasi Clean Code PEP 8', 'Write, execute, and evaluate PEP 8 Clean Code')}
      userName={userName}
      headerRight={
        <div
          className={`hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-lg border text-xs font-mono tabular-nums ${scoreToneClass(
            cleanCodeScore
          )}`}
        >
          <span>{tr('Skor terakhir', 'Latest score')}</span>
          <strong className="font-semibold">{cleanCodeScore.toFixed(2)}/10</strong>
        </div>
      }
    >
      {alert && (
        <div
          role={alert.type === 'error' ? 'alert' : 'status'}
          aria-live="polite"
          className={`fixed bottom-5 right-5 z-50 px-4 py-3 rounded-lg text-sm font-medium text-white shadow-lg flex items-center gap-3 ${
            alert.type === 'success'
              ? 'bg-emerald-700'
              : alert.type === 'warning'
                ? 'bg-amber-700'
                : 'bg-red-700'
          }`}
        >
          <span>{alert.message}</span>
          <button
            type="button"
            onClick={() => setAlert(null)}
            aria-label={tr('Tutup notifikasi', 'Dismiss notification')}
            className="inline-flex items-center justify-center min-h-[32px] min-w-[32px] rounded hover:bg-white/15"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
      )}

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          {/* Code Editor Panel */}
          <section
            aria-labelledby="editor-heading"
            className={`xl:col-span-7 rounded-xl border overflow-hidden ${
              isDark ? 'bg-slate-800 border-slate-600' : 'bg-white border-slate-300'
            }`}
          >
            <div
              className={`px-4 py-3 border-b flex flex-wrap items-center justify-between gap-3 ${
                isDark ? 'bg-slate-900 border-slate-600' : 'bg-slate-100 border-slate-300'
              }`}
            >
              <div className="flex flex-wrap items-center gap-2">
                <h2 id="editor-heading" className="text-sm font-mono font-semibold">
                  main.py
                </h2>
                <span className={`text-xs font-mono tabular-nums ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                  ({lineNumbers.length} {tr('baris', 'lines')})
                </span>
                <span
                  className={`px-2 py-0.5 rounded border text-xs font-mono font-medium ${
                    runtimeStatus === 'ready'
                      ? isDark
                        ? 'bg-emerald-700 text-white border-emerald-500'
                        : 'bg-emerald-700 text-white border-emerald-800'
                      : runtimeStatus === 'error'
                        ? isDark
                          ? 'bg-red-700 text-white border-red-500'
                          : 'bg-red-700 text-white border-red-800'
                        : isDark
                          ? 'bg-slate-700 text-slate-100 border-slate-500'
                          : 'bg-slate-200 text-slate-800 border-slate-400'
                  }`}
                >
                  {runtimeStatus === 'ready'
                    ? tr('Python WASM siap', 'Python WASM ready')
                    : runtimeStatus === 'loading'
                      ? tr('Memuat Python...', 'Loading Python...')
                      : runtimeStatus === 'error'
                        ? tr('Gagal memuat Python', 'Python load failed')
                        : tr('Python browser', 'Browser Python')}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleExecute}
                  disabled={runLoading}
                  className="min-h-[44px] px-4 py-2 rounded-lg bg-violet-700 hover:bg-violet-800 text-white text-sm font-medium transition-colors duration-150 disabled:opacity-50"
                >
                  {runLoading ? tr('Menjalankan...', 'Running...') : tr('Jalankan', 'Run')}
                </button>
                <button
                  type="button"
                  onClick={handleAnalyze}
                  disabled={analysisLoading}
                  className={`min-h-[44px] px-4 py-2 rounded-lg border text-sm font-medium transition-colors duration-150 disabled:opacity-50 ${
                    isDark
                      ? 'bg-slate-900 border-violet-500 text-violet-200 hover:bg-violet-700 hover:text-white'
                      : 'bg-white border-violet-700 text-violet-800 hover:bg-violet-700 hover:text-white'
                  }`}
                >
                  {analysisLoading ? tr('Menganalisis...', 'Analyzing...') : tr('Analisis PEP 8', 'Analyze PEP 8')}
                </button>
                <button
                  type="button"
                  onClick={() => setPendingAction({ kind: 'clear' })}
                  aria-label={tr('Hapus semua kode di editor', 'Clear editor code')}
                  title={tr('Bersihkan editor', 'Clear editor')}
                  className={`inline-flex items-center justify-center min-h-[44px] min-w-[44px] px-3 rounded-lg border text-sm transition-colors duration-150 ${
                    isDark
                      ? 'border-slate-600 text-slate-300 hover:bg-slate-700'
                      : 'border-slate-300 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                  </svg>
                </button>
              </div>
            </div>

            <div className="flex bg-slate-950 text-slate-100 border-t border-slate-700 dark:border-slate-600">
              <div
                ref={gutterRef}
                aria-hidden="true"
                className="w-12 py-4 pr-3 pl-2 text-right font-mono text-xs leading-6 text-slate-400 bg-slate-900 border-r border-slate-800 select-none overflow-hidden h-[420px] sm:h-[480px] tabular-nums"
              >
                {lineNumbers.map((num) => (
                  <div key={num}>{num}</div>
                ))}
              </div>
              <div className="flex-1 min-w-0">
                <label htmlFor="python-code-editor" className="sr-only">
                  {tr('Editor kode Python', 'Python code editor')}
                </label>
                <textarea
                  id="python-code-editor"
                  ref={textareaRef}
                  value={code}
                  onChange={(e) => {
                    setCode(e.target.value)
                    setUserEditedCode(true)
                  }}
                  onScroll={syncGutterScroll}
                  spellCheck={false}
                  placeholder={tr('# Tulis kode Python Anda di sini', '# Write your Python code here')}
                  className="w-full h-[420px] sm:h-[480px] p-4 bg-slate-950 text-slate-100 font-mono text-xs sm:text-sm leading-6 resize-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-violet-400"
                />
              </div>
            </div>
          </section>

          {/* Output & Analysis Panel */}
          <section
            aria-label={tr('Keluaran dan hasil analisis', 'Output and analysis results')}
            className={`xl:col-span-5 rounded-xl border overflow-hidden ${
              isDark ? 'bg-slate-800 border-slate-600' : 'bg-white border-slate-300'
            }`}
          >
            <div
              role="tablist"
              aria-label={tr('Tab hasil compiler', 'Compiler result tabs')}
              className={`grid grid-cols-2 border-b ${isDark ? 'border-slate-600' : 'border-slate-300'}`}
            >
              <button
                type="button"
                role="tab"
                id="tab-output"
                aria-selected={activeTab === 'output'}
                aria-controls="panel-output"
                onClick={() => setActiveTab('output')}
                className={`min-h-[44px] px-4 py-3 text-sm font-medium transition-colors duration-150 border-b-2 ${
                  activeTab === 'output'
                    ? isDark
                      ? 'border-violet-400 text-white bg-violet-700'
                      : 'border-violet-800 text-white bg-violet-700'
                    : isDark
                      ? 'border-transparent text-slate-300 hover:text-white'
                      : 'border-transparent text-slate-600 hover:text-slate-900'
                }`}
              >
                {tr('Keluaran', 'Output')}
              </button>
              <button
                type="button"
                role="tab"
                id="tab-analysis"
                aria-selected={activeTab === 'analysis'}
                aria-controls="panel-analysis"
                onClick={() => setActiveTab('analysis')}
                className={`min-h-[44px] px-4 py-3 text-sm font-medium transition-colors duration-150 border-b-2 ${
                  activeTab === 'analysis'
                    ? isDark
                      ? 'border-violet-400 text-white bg-violet-700'
                      : 'border-violet-800 text-white bg-violet-700'
                    : isDark
                      ? 'border-transparent text-slate-300 hover:text-white'
                      : 'border-transparent text-slate-600 hover:text-slate-900'
                }`}
              >
                {tr('Analisis PEP 8', 'PEP 8 Analysis')}
              </button>
            </div>

            <div className="p-4 sm:p-5 h-[420px] sm:h-[480px] overflow-y-auto scrollbar-thin">
              {activeTab === 'output' ? (
                <div id="panel-output" role="tabpanel" aria-labelledby="tab-output" className="space-y-3">
                  {executionTime && (
                    <p className={`text-xs font-mono tabular-nums ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                      {tr('Waktu eksekusi:', 'Execution time:')} {executionTime}
                    </p>
                  )}
                  <pre className="bg-slate-950 text-emerald-300 font-mono text-xs sm:text-sm rounded-lg border border-slate-700 dark:border-slate-600 p-4 min-h-[260px] overflow-x-auto whitespace-pre-wrap break-words">
                    {output || tr('Klik "Jalankan" untuk melihat keluaran program Python Anda.', 'Click "Run" to view your Python program output.')}
                  </pre>
                </div>
              ) : (
                <div id="panel-analysis" role="tabpanel" aria-labelledby="tab-analysis" className="space-y-4">
                  {analysisLoading ? (
                    <div role="status" className={`py-12 text-center text-sm ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                      {tr('Menganalisis kode dengan Pylint...', 'Analyzing code with Pylint...')}
                    </div>
                  ) : analysis ? (
                    <>
                      <div className={`rounded-lg border p-4 flex items-center justify-between gap-4 ${scoreToneClass(analysis.final_score)}`}>
                        <div>
                          <p className="text-xs font-medium">{tr('Skor Clean Code', 'Clean Code Score')}</p>
                          <p className="mt-1 font-mono text-2xl font-semibold tabular-nums">
                            {analysis.final_score.toFixed(2)} / 10
                          </p>
                        </div>
                        <span className="font-mono text-sm font-medium">{analysis.grade}</span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div className={`rounded-lg border p-3 ${isDark ? 'bg-slate-900 border-slate-600' : 'bg-slate-50 border-slate-300'}`}>
                          <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                            {tr('Penamaan', 'Names')}
                          </p>
                          <p className="mt-1 font-mono text-base font-semibold tabular-nums">
                            {Math.round(analysis.breakdown.meaningful_names.score)}%
                          </p>
                        </div>
                        <div className={`rounded-lg border p-3 ${isDark ? 'bg-slate-900 border-slate-600' : 'bg-slate-50 border-slate-300'}`}>
                          <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                            {tr('Duplikasi', 'Duplication')}
                          </p>
                          <p className="mt-1 font-mono text-base font-semibold tabular-nums">
                            {Math.round(analysis.breakdown.code_duplication.score)}%
                          </p>
                        </div>
                        <div className={`rounded-lg border p-3 ${isDark ? 'bg-slate-900 border-slate-600' : 'bg-slate-50 border-slate-300'}`}>
                          <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                            {tr('Kualitas PEP 8', 'PEP 8 Quality')}
                          </p>
                          <p className="mt-1 font-mono text-base font-semibold tabular-nums">
                            {Math.round(analysis.breakdown.code_quality.score)}%
                          </p>
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <h3 className="text-sm font-semibold">{tr('Saran perbaikan', 'Improvement notes')}</h3>
                        <div
                          className={`rounded-lg border p-3.5 font-mono text-xs leading-5 space-y-1 max-h-60 overflow-y-auto scrollbar-thin ${
                            isDark ? 'bg-slate-900 border-slate-600 text-slate-200' : 'bg-slate-50 border-slate-300 text-slate-800'
                          }`}
                        >
                          {analysis.suggestions.filter(Boolean).map((line, i) => (
                            <p key={i} className="whitespace-pre-wrap break-words">
                              {line}
                            </p>
                          ))}
                        </div>
                      </div>

                      {astDiagnostics.length > 0 && (
                        <div className="space-y-1.5">
                          <h3 className="text-sm font-semibold">
                            {tr('Pemeriksaan AST Python (Browser)', 'Python AST Check (Browser)')} ({astDiagnostics.length})
                          </h3>
                          <ul
                            className={`rounded-lg border p-3.5 font-mono text-xs leading-5 space-y-1.5 max-h-52 overflow-y-auto scrollbar-thin ${
                              isDark ? 'bg-slate-900 border-slate-600 text-slate-200' : 'bg-slate-50 border-slate-300 text-slate-800'
                            }`}
                          >
                            {astDiagnostics.map((item, i) => (
                              <li key={`${item.code}-${item.line}-${i}`} className="break-words">
                                <span
                                  className={`inline-block mr-2 px-1.5 py-0.5 rounded text-[11px] font-semibold ${
                                    item.category === 'error'
                                      ? 'bg-red-700 text-white'
                                      : item.category === 'warning'
                                        ? 'bg-amber-700 text-white'
                                        : 'bg-violet-700 text-white'
                                  }`}
                                >
                                  {item.code}
                                </span>
                                <span className="font-semibold">
                                  {tr('Baris', 'Line')} {item.line}:
                                </span>{' '}
                                {item.message}
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </>
                  ) : (
                    <div className={`py-12 text-center text-sm ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                      {tr(
                        'Klik "Analisis PEP 8" untuk memeriksa penamaan, duplikasi, dan skor Pylint.',
                        'Click "Analyze PEP 8" to inspect naming, duplication, and Pylint score.'
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          </section>
        </div>

        {/* Progress & History Summary */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
          <section
            aria-labelledby="progress-heading"
            className={`md:col-span-7 rounded-xl border p-5 space-y-4 ${
              isDark ? 'bg-slate-800 border-slate-600' : 'bg-white border-slate-300'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 id="progress-heading" className="text-base font-semibold">
                {tr('Riwayat & Progres Analisis', 'Analysis Progress & History')}
              </h2>
              <button
                type="button"
                onClick={() => setShowHistoryModal(true)}
                className={`min-h-[44px] px-3 py-1.5 rounded-lg border text-sm font-medium transition-colors duration-150 ${
                  isDark
                    ? 'border-slate-600 text-slate-200 hover:bg-slate-700'
                    : 'border-slate-300 text-slate-700 hover:bg-slate-100'
                }`}
              >
                {tr('Lihat semua riwayat', 'View all history')} ({historyStats.total})
              </button>
            </div>

            <div>
              <div className="flex items-center justify-between text-xs mb-1.5">
                <span className={isDark ? 'text-slate-400' : 'text-slate-600'}>
                  {tr('Skor terakhir terhadap nilai maksimal (10.0)', 'Latest score vs maximum (10.0)')}
                </span>
                <span className="font-mono font-semibold tabular-nums">{scorePercentage}%</span>
              </div>
              <div className={`h-2.5 w-full rounded-full overflow-hidden border ${isDark ? 'bg-slate-700 border-slate-600' : 'bg-slate-200 border-slate-300'}`}>
                <div
                  className="h-full bg-violet-600 dark:bg-violet-500 transition-[width] duration-200"
                  style={{ width: `${scorePercentage}%` }}
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3 pt-1">
              <div className={`rounded-lg border p-3 ${isDark ? 'bg-slate-900 border-slate-600' : 'bg-slate-50 border-slate-300'}`}>
                <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>{tr('Rata-rata', 'Average')}</p>
                <p className="mt-1 font-mono text-lg font-semibold tabular-nums">{historyStats.avg.toFixed(1)}</p>
              </div>
              <div className={`rounded-lg border p-3 ${isDark ? 'bg-slate-900 border-slate-600' : 'bg-slate-50 border-slate-300'}`}>
                <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>{tr('Tertinggi', 'Highest')}</p>
                <p className="mt-1 font-mono text-lg font-semibold tabular-nums text-violet-700 dark:text-violet-400">
                  {historyStats.highest.toFixed(1)}
                </p>
              </div>
              <div className={`rounded-lg border p-3 ${isDark ? 'bg-slate-900 border-slate-600' : 'bg-slate-50 border-slate-300'}`}>
                <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>{tr('Total', 'Total')}</p>
                <p className="mt-1 font-mono text-lg font-semibold tabular-nums">{historyStats.total}</p>
              </div>
            </div>
          </section>

          <section
            aria-labelledby="pep8-reminder-heading"
            className={`md:col-span-5 rounded-xl border p-5 space-y-3 ${
              isDark ? 'bg-slate-800 border-slate-600' : 'bg-white border-slate-300'
            }`}
          >
            <h2 id="pep8-reminder-heading" className="text-base font-semibold">
              {tr('Panduan ringkas PEP 8', 'Quick PEP 8 checklist')}
            </h2>
            <ul className={`space-y-2 text-sm ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
              <li>{tr('1. Gunakan snake_case untuk variabel dan fungsi.', '1. Use snake_case for variables and functions.')}</li>
              <li>{tr('2. Pakai 4 spasi untuk indentasi, hindari tab.', '2. Use 4 spaces per indent level; avoid tabs.')}</li>
              <li>{tr('3. Maksimal 79 karakter per baris.', '3. Keep lines at most 79 characters long.')}</li>
              <li>{tr('4. Tambahkan docstring pada fungsi utama.', '4. Add a concise docstring to key functions.')}</li>
            </ul>
          </section>
        </div>
      </div>

      {/* History Modal */}
      {showHistoryModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center px-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="history-modal-title"
        >
          <div className="absolute inset-0 bg-slate-950/60" onClick={() => setShowHistoryModal(false)} />
          <div
            className={`relative w-full max-w-2xl max-h-[85vh] flex flex-col rounded-2xl border shadow-xl ${
              isDark ? 'bg-slate-800 border-slate-600' : 'bg-white border-slate-300'
            }`}
          >
            <div className={`px-5 py-4 border-b flex items-center justify-between ${isDark ? 'border-slate-600' : 'border-slate-300'}`}>
              <h2 id="history-modal-title" className="text-lg font-semibold">
                {tr('Riwayat Analisis Kode', 'Code Analysis History')}
              </h2>
              <button
                type="button"
                onClick={() => setShowHistoryModal(false)}
                aria-label={tr('Tutup dialog riwayat', 'Close history dialog')}
                className={`inline-flex items-center justify-center min-h-[44px] min-w-[44px] rounded-lg ${
                  isDark ? 'text-slate-300 hover:bg-slate-700' : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-3 scrollbar-thin">
              {historyLoading ? (
                <p role="status" className={`text-sm text-center py-8 ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                  {tr('Memuat riwayat...', 'Loading history...')}
                </p>
              ) : historyError ? (
                <div role="alert" className="text-center py-8 space-y-3">
                  <p className={`text-sm ${isDark ? 'text-red-300' : 'text-red-700'}`}>{historyError}</p>
                  <button
                    type="button"
                    onClick={loadHistory}
                    className="min-h-[44px] px-4 py-2 rounded-lg bg-violet-700 hover:bg-violet-800 text-white text-sm font-medium"
                  >
                    {tr('Coba lagi', 'Retry')}
                  </button>
                </div>
              ) : history.length === 0 ? (
                <p className={`text-sm text-center py-8 ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                  {tr('Belum ada riwayat analisis. Klik "Analisis PEP 8" untuk menyimpan hasil pertama Anda.', 'No analysis history yet. Click "Analyze PEP 8" to save your first result.')}
                </p>
              ) : (
                history.map((entry) => {
                  const isExpanded = selectedHistoryId === entry.id
                  const score = Number(entry.clean_code_score ?? 0)
                  return (
                    <div
                      key={entry.id}
                      className={`rounded-xl border overflow-hidden ${
                        isDark ? 'bg-slate-900 border-slate-600' : 'bg-slate-50 border-slate-300'
                      }`}
                    >
                      <button
                        type="button"
                        aria-expanded={isExpanded}
                        onClick={() => setSelectedHistoryId(isExpanded ? null : entry.id)}
                        className="w-full min-h-[44px] px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-left"
                      >
                        <div>
                          <span className={`inline-block px-2 py-0.5 rounded border font-mono text-xs font-semibold tabular-nums ${scoreToneClass(score)}`}>
                            {score.toFixed(2)} / 10
                          </span>
                          <span className={`ml-3 text-xs ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                            {formatHistoryDate(entry.submitted_at)}
                          </span>
                        </div>
                        <span className={`text-xs font-medium ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                          {isExpanded ? tr('Sembunyikan', 'Hide') : tr('Lihat kode', 'View code')}
                        </span>
                      </button>

                      {isExpanded && (
                        <div className={`px-4 pb-4 space-y-3 border-t ${isDark ? 'border-slate-600' : 'border-slate-300'}`}>
                          <pre className="mt-3 bg-slate-950 text-slate-100 font-mono text-xs p-3 rounded-lg border border-slate-700 dark:border-slate-600 overflow-x-auto max-h-48">
                            {entry.code}
                          </pre>
                          <div className="flex flex-wrap gap-2">
                            <button
                              type="button"
                              onClick={() => setPendingAction({ kind: 'loadHistory', entry })}
                              className="min-h-[44px] px-4 py-2 rounded-lg bg-violet-700 hover:bg-violet-800 text-white text-xs font-medium"
                            >
                              {tr('Muat ke editor', 'Load into editor')}
                            </button>
                            <button
                              type="button"
                              onClick={() => copyCodeToClipboard(entry.code)}
                              className={`min-h-[44px] px-4 py-2 rounded-lg border text-xs font-medium ${
                                isDark ? 'border-slate-600 text-slate-200 hover:bg-slate-800' : 'border-slate-300 text-slate-700 hover:bg-white'
                              }`}
                            >
                              {tr('Salin kode', 'Copy code')}
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  )
                })
              )}
            </div>
          </div>
        </div>
      )}

      {/* Confirm Clear / Load History Modal */}
      {pendingAction && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center px-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="compiler-confirm-title"
        >
          <div className="absolute inset-0 bg-slate-950/60" onClick={() => setPendingAction(null)} />
          <div
            className={`relative w-full max-w-sm rounded-2xl border p-6 shadow-xl ${
              isDark ? 'bg-slate-800 border-slate-600' : 'bg-white border-slate-300'
            }`}
          >
            <h2 id="compiler-confirm-title" className="text-lg font-semibold">
              {pendingAction.kind === 'clear'
                ? tr('Bersihkan editor kode?', 'Clear code editor?')
                : tr('Muat kode dari riwayat?', 'Load code from history?')}
            </h2>
            <p className={`mt-2 text-sm ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
              {pendingAction.kind === 'clear'
                ? tr('Seluruh kode dan hasil keluaran saat ini akan dihapus.', 'All current code and output will be cleared.')
                : tr('Kode yang sedang ditulis di editor akan diganti dengan kode dari riwayat ini.', 'Your current code in the editor will be replaced with this history entry.')}
            </p>
            <div className="mt-6 flex flex-col-reverse sm:flex-row sm:justify-end gap-2">
              <button
                type="button"
                onClick={() => setPendingAction(null)}
                className={`min-h-[44px] px-4 py-2 rounded-lg border text-sm font-medium ${
                  isDark ? 'border-slate-600 text-slate-200 hover:bg-slate-700' : 'border-slate-300 text-slate-700 hover:bg-slate-100'
                }`}
              >
                {tr('Batal', 'Cancel')}
              </button>
              <button
                type="button"
                onClick={executePendingAction}
                className={`min-h-[44px] px-4 py-2 rounded-lg text-white text-sm font-medium ${
                  pendingAction.kind === 'clear' ? 'bg-red-700 hover:bg-red-800' : 'bg-violet-700 hover:bg-violet-800'
                }`}
              >
                {pendingAction.kind === 'clear' ? tr('Bersihkan', 'Clear') : tr('Muat kode', 'Load code')}
              </button>
            </div>
          </div>
        </div>
      )}
    </StudentShell>
  )
}
