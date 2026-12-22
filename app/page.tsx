'use client'

import Link from 'next/link'
import { useTheme } from '@/lib/context/ThemeContext'
import { useLanguage } from '@/lib/context/LanguageContext'
import ThemeToggle from '@/components/ThemeToggle'

const sampleCodeLines = [
  'def hitung_rata_rata(daftar_nilai):',
  '    """Hitung rata-rata nilai dari daftar angka."""',
  '    if not daftar_nilai:',
  '        return 0.0',
  '    return sum(daftar_nilai) / len(daftar_nilai)',
]

export default function HomePage() {
  const { theme } = useTheme()
  const { language, setLanguage } = useLanguage()
  const isDark = theme === 'dark'
  const tr = (id: string, en: string) => (language === 'id' ? id : en)

  return (
    <div
      className={`min-h-screen flex flex-col transition-colors duration-150 ${
        isDark ? 'bg-slate-900 text-slate-50' : 'bg-slate-50 text-slate-900'
      }`}
    >
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:px-4 focus:py-2 focus:rounded-lg focus:bg-violet-700 focus:text-white"
      >
        {tr('Lewati ke konten utama', 'Skip to main content')}
      </a>

      <header
        className={`sticky top-0 z-30 border-b transition-colors duration-150 ${
          isDark ? 'bg-slate-900 border-slate-600' : 'bg-white border-slate-300'
        }`}
      >
        <nav
          aria-label={tr('Navigasi utama', 'Primary navigation')}
          className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3"
        >
          <Link href="/" className="flex items-center gap-3 min-h-[44px]">
            <span className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-violet-700 text-white shrink-0">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4"
                />
              </svg>
            </span>
            <span className="flex flex-col leading-tight">
              <span className="text-lg font-semibold tracking-tight">CLING</span>
              <span className={`text-xs hidden sm:inline ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                {tr('Compiler Python & Analisis PEP 8', 'Python Compiler & PEP 8 Analysis')}
              </span>
            </span>
          </Link>

          <div className="flex items-center gap-2 sm:gap-3">
            <a
              href="#cara-kerja"
              className={`hidden md:inline-flex items-center min-h-[44px] px-3 text-sm font-medium rounded-lg transition-colors duration-150 ${
                isDark ? 'text-slate-300 hover:text-white hover:bg-slate-800' : 'text-slate-700 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              {tr('Alur Analisis', 'How It Works')}
            </a>
            <a
              href="#untuk-siapa"
              className={`hidden md:inline-flex items-center min-h-[44px] px-3 text-sm font-medium rounded-lg transition-colors duration-150 ${
                isDark ? 'text-slate-300 hover:text-white hover:bg-slate-800' : 'text-slate-700 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              {tr('Siswa & Guru', 'Students & Teachers')}
            </a>

            <button
              type="button"
              onClick={() => setLanguage(language === 'id' ? 'en' : 'id')}
              aria-label={tr('Ganti bahasa ke Inggris', 'Switch language to Indonesian')}
              className={`inline-flex items-center justify-center min-h-[44px] min-w-[44px] px-3 rounded-lg border text-xs font-mono font-medium transition-colors duration-150 ${
                isDark
                  ? 'bg-slate-800 border-slate-700 text-slate-200 hover:bg-slate-700'
                  : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-100'
              }`}
            >
              {language === 'id' ? 'ID' : 'EN'}
            </button>

            <ThemeToggle />

            <Link
              href="/login"
              className="inline-flex items-center justify-center min-h-[44px] px-4 sm:px-5 rounded-lg bg-violet-700 hover:bg-violet-800 text-white text-sm font-medium transition-colors duration-150"
            >
              {tr('Masuk', 'Sign In')}
            </Link>
          </div>
        </nav>
      </header>

      <main id="main-content" className="flex-1">
        {/* Hero: asymmetric split between classroom copy and live PEP 8 score specimen */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 py-12 sm:py-16 lg:py-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <div className="lg:col-span-6 space-y-6">
              <h1 className="text-[clamp(2rem,4.2vw,3.25rem)] font-semibold leading-[1.12] tracking-[-0.02em] text-balance">
                {tr('Tulis kode Python yang rapi dan terukur di kelas', 'Write readable, measurable Python code in class')}
              </h1>
              <p className={`text-base sm:text-lg leading-relaxed max-w-xl ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                {tr(
                  'CLING menyatukan compiler Python di browser, pemeriksaan PEP 8 berbasis Pylint, materi belajar, dan ujian terstruktur untuk siswa dan guru SMK.',
                  'CLING brings together a browser Python compiler, Pylint PEP 8 checks, study materials, and structured exams for vocational school classrooms.'
                )}
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <Link
                  href="/login"
                  className="inline-flex items-center justify-center min-h-[44px] px-6 py-3 rounded-lg bg-violet-700 hover:bg-violet-800 text-white font-medium text-base transition-colors duration-150"
                >
                  {tr('Buka Compiler', 'Open Compiler')}
                </Link>
                <Link
                  href="/register"
                  className={`inline-flex items-center justify-center min-h-[44px] px-6 py-3 rounded-lg border font-medium text-base transition-colors duration-150 ${
                    isDark
                      ? 'border-slate-600 text-slate-100 hover:bg-slate-800'
                      : 'border-slate-300 bg-white text-slate-800 hover:bg-slate-100'
                  }`}
                >
                  {tr('Daftar Akun Kelas', 'Create Class Account')}
                </Link>
              </div>
            </div>

            {/* Product specimen: code buffer paired with PEP 8 breakdown */}
            <div className="lg:col-span-6">
              <div
                className={`rounded-xl border overflow-hidden ${
                  isDark ? 'bg-slate-800 border-slate-600' : 'bg-white border-slate-300'
                }`}
              >
                <div
                  className={`flex items-center justify-between px-4 py-3 border-b text-xs font-mono ${
                    isDark ? 'bg-slate-900/70 border-slate-600 text-slate-300' : 'bg-slate-100 border-slate-300 text-slate-700'
                  }`}
                >
                  <span>latihan_rata_rata.py</span>
                  <span className={isDark ? 'text-violet-400' : 'text-violet-700'}>
                    PEP 8 &middot; Pylint
                  </span>
                </div>

                <div className="bg-slate-950 text-slate-100 p-4 sm:p-5 overflow-x-auto">
                  <pre className="font-mono text-xs sm:text-sm leading-6">
                    <code>
                      {sampleCodeLines.map((line, index) => (
                        <div key={index} className="flex gap-4">
                          <span className="select-none text-slate-500 w-4 text-right tabular-nums shrink-0">
                            {index + 1}
                          </span>
                          <span className="whitespace-pre">{line}</span>
                        </div>
                      ))}
                    </code>
                  </pre>
                </div>

                <div
                  className={`p-4 sm:p-5 border-t grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x ${
                    isDark ? 'border-slate-600 divide-slate-600 bg-slate-800' : 'border-slate-300 divide-slate-300 bg-white'
                  }`}
                >
                  <div className="pb-3 sm:pb-0 sm:pr-4">
                    <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                      {tr('Penamaan Variabel', 'Meaningful Names')}
                    </p>
                    <p className="mt-1 font-mono text-base font-semibold tabular-nums text-emerald-600 dark:text-emerald-400">
                      snake_case
                    </p>
                  </div>
                  <div className="py-3 sm:py-0 sm:px-4">
                    <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                      {tr('Duplikasi Kode', 'Code Duplication')}
                    </p>
                    <p className="mt-1 font-mono text-base font-semibold tabular-nums">
                      {tr('0 blok berulang', '0 repeated blocks')}
                    </p>
                  </div>
                  <div className="pt-3 sm:pt-0 sm:pl-4">
                    <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                      {tr('Skor Contoh', 'Sample Score')}
                    </p>
                    <p className="mt-1 font-mono text-base font-semibold tabular-nums text-emerald-700 dark:text-emerald-400">
                      10.0 / 10
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Section 2: Two-part workflow structure (not a 3-card copy-paste grid) */}
        <section
          id="cara-kerja"
          className={`border-y py-14 sm:py-20 transition-colors duration-150 ${
            isDark ? 'bg-slate-800/50 border-slate-600' : 'bg-white border-slate-300'
          }`}
        >
          <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-10">
            <div className="max-w-2xl">
              <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight">
                {tr('Bagaimana kode dinilai di CLING', 'How code is evaluated in CLING')}
              </h2>
              <p className={`mt-3 text-base leading-relaxed ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                {tr(
                  'Setiap kali siswa menjalankan analisis, sistem memeriksa struktur kode dengan Pylint dan menerjemahkan pesan teknis ke saran perbaikan yang mudah dipahami.',
                  'Every time a student runs an analysis, the system checks code structure with Pylint and translates diagnostic codes into plain-language suggestions.'
                )}
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div
                className={`lg:col-span-7 rounded-xl border p-6 sm:p-8 space-y-5 ${
                  isDark ? 'bg-slate-900 border-slate-600' : 'bg-slate-50 border-slate-300'
                }`}
              >
                <h3 className="text-lg font-semibold">
                  {tr('Tiga indikator utama Clean Code', 'Three core Clean Code indicators')}
                </h3>
                <dl className="space-y-4">
                  <div className={`pb-4 border-b ${isDark ? 'border-slate-600' : 'border-slate-300'}`}>
                    <dt className="font-medium text-sm sm:text-base">
                      {tr('1. Meaningful Names (Penamaan)', '1. Meaningful Names')}
                    </dt>
                    <dd className={`mt-1 text-sm ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                      {tr(
                        'Memeriksa konvensi snake_case pada variabel dan fungsi serta menghindari nama satu huruf yang membingungkan.',
                        'Checks snake_case naming for variables and functions and flags vague single-letter identifiers.'
                      )}
                    </dd>
                  </div>
                  <div className={`pb-4 border-b ${isDark ? 'border-slate-600' : 'border-slate-300'}`}>
                    <dt className="font-medium text-sm sm:text-base">
                      {tr('2. Code Duplication (Duplikasi)', '2. Code Duplication')}
                    </dt>
                    <dd className={`mt-1 text-sm ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                      {tr(
                        'Mendeteksi blok logika yang berulang agar siswa terbiasa memecah kode ke fungsi yang dapat dipakai ulang.',
                        'Detects repeated logic blocks so students learn to extract reusable functions.'
                      )}
                    </dd>
                  </div>
                  <div>
                    <dt className="font-medium text-sm sm:text-base">
                      {tr('3. Code Quality (PEP 8 & Pylint)', '3. Code Quality (PEP 8 & Pylint)')}
                    </dt>
                    <dd className={`mt-1 text-sm ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                      {tr(
                        'Menilai error, warning, refactor, dan konvensi format pada skala 0 hingga 10 beserta nomor baris dan contoh perbaikannya.',
                        'Scores errors, warnings, refactors, and formatting conventions on a 0 to 10 scale with line numbers and fixes.'
                      )}
                    </dd>
                  </div>
                </dl>
              </div>

              <div className="lg:col-span-5 flex flex-col gap-6">
                <div
                  className={`flex-1 rounded-xl border p-6 ${
                    isDark ? 'bg-slate-900 border-slate-600' : 'bg-slate-50 border-slate-300'
                  }`}
                >
                  <h3 className="text-lg font-semibold">
                    {tr('Eksekusi langsung di browser', 'Browser-based execution')}
                  </h3>
                  <p className={`mt-2 text-sm leading-relaxed ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                    {tr(
                      'Siswa tidak perlu memasang Python atau editor di komputer lab. Kode dijalankan di sandbox terbatas dengan batas waktu dan memori.',
                      'Students need no local Python setup on lab computers. Code runs in a restricted sandbox with time and memory limits.'
                    )}
                  </p>
                </div>

                <div
                  className={`flex-1 rounded-xl border p-6 ${
                    isDark ? 'bg-slate-900 border-slate-600' : 'bg-slate-50 border-slate-300'
                  }`}
                >
                  <h3 className="text-lg font-semibold">
                    {tr('Materi, Ujian, dan Peringkat Kelas', 'Materials, Exams, and Class Ranking')}
                  </h3>
                  <p className={`mt-2 text-sm leading-relaxed ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                    {tr(
                      'Guru mengunggah modul PDF/PPT, mengaktifkan ujian pretest dan posttest berbatas waktu, lalu memantau nilai per kelas.',
                      'Teachers upload PDF/PPT modules, activate timed pretest and posttest exams, and review scores by class.'
                    )}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Section 3: Roles comparison */}
        <section id="untuk-siapa" className="max-w-6xl mx-auto px-4 sm:px-6 py-14 sm:py-20">
          <div className="max-w-2xl mb-10">
            <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight">
              {tr('Dirancang untuk alur kelas SMK', 'Built for classroom workflows')}
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div
              className={`rounded-xl border p-6 sm:p-8 ${
                isDark ? 'bg-slate-800 border-slate-600' : 'bg-white border-slate-300'
              }`}
            >
              <h3 className="text-xl font-semibold mb-4">{tr('Untuk Siswa', 'For Students')}</h3>
              <ul className={`space-y-3 text-sm sm:text-base ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                {[
                  tr('Menulis dan menjalankan kode Python langsung di browser', 'Write and run Python code directly in the browser'),
                  tr('Membaca penjelasan kode Pylint dan saran perbaikan per baris', 'Read Pylint explanations and line-by-line suggestions'),
                  tr('Mengerjakan ujian pretest dan posttest dengan timer otomatis', 'Complete timed pretest and posttest refactoring exams'),
                  tr('Memantau poin latihan dan posisi di peringkat kelas', 'Track practice points and class leaderboard position'),
                ].map((item) => (
                  <li key={item} className="flex items-start gap-3">
                    <svg
                      className="w-5 h-5 text-violet-700 dark:text-violet-400 shrink-0 mt-0.5"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                      aria-hidden="true"
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div
              className={`rounded-xl border p-6 sm:p-8 ${
                isDark ? 'bg-slate-800 border-slate-600' : 'bg-white border-slate-300'
              }`}
            >
              <h3 className="text-xl font-semibold mb-4">{tr('Untuk Guru', 'For Teachers')}</h3>
              <ul className={`space-y-3 text-sm sm:text-base ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                {[
                  tr('Memantau skor harian (WIB) dan rata-rata setiap siswa per kelas', 'Monitor daily (WIB) and cumulative scores per class'),
                  tr('Membuat, mengaktifkan, dan mengelola soal ujian Python', 'Create, toggle, and manage Python refactoring exams'),
                  tr('Mengunggah materi PDF/PPT dan mengekspor rekap nilai ke Excel', 'Upload PDF/PPT materials and export score recaps to Excel'),
                  tr('Mengidentifikasi siswa yang membutuhkan pendampingan lebih awal', 'Spot students who need extra guidance early'),
                ].map((item) => (
                  <li key={item} className="flex items-start gap-3">
                    <svg
                      className="w-5 h-5 text-violet-700 dark:text-violet-400 shrink-0 mt-0.5"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                      aria-hidden="true"
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>
      </main>

      <footer
        className={`border-t py-8 transition-colors duration-150 ${
          isDark ? 'bg-slate-900 border-slate-600 text-slate-400' : 'bg-white border-slate-300 text-slate-600'
        }`}
      >
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-sm">
          <p className="font-medium">
            CLING &middot; Clean Learning Integrated Gateway
          </p>
          <p>
            &copy; 2026 {tr('Dikembangkan oleh', 'Developed by')} Solikhul Mauludin, S.Pd.
          </p>
        </div>
      </footer>
    </div>
  )
}
