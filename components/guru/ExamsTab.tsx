'use client'

import { ConfirmAction, ExamRecord, ExamScoreRow, formatWibDate, getGradeInfo } from './types'

interface ExamsTabProps {
  isDark: boolean
  language: 'id' | 'en'
  tr: (id: string, en: string) => string
  inputClass: string
  exams: ExamRecord[]
  examsLoading: boolean
  examsError: string | null
  examScoresLoading: boolean
  filteredExamScoreRows: ExamScoreRow[]
  examSearchTerm: string
  selectedExamType: 'all' | 'pretest' | 'posttest'
  selectedExamKelas: string
  selectedExamNIS: string
  examSortOrder: 'default' | 'score-high' | 'score-low'
  examKelasOptions: string[]
  examNisOptions: string[]
  resetExamKey: string | null
  onExamSearchChange: (value: string) => void
  onSelectedExamTypeChange: (value: 'all' | 'pretest' | 'posttest') => void
  onSelectedExamKelasChange: (value: string) => void
  onSelectedExamNISChange: (value: string) => void
  onExamSortOrderChange: (value: 'default' | 'score-high' | 'score-low') => void
  onCreateExam: () => void
  onEditExam: (exam: ExamRecord) => void
  onToggleExamActive: (exam: ExamRecord) => void
  onRetryLoad: () => void
  onDownloadExamScoresExcel: () => void
  onConfirmAction: (action: ConfirmAction) => void
}

export default function ExamsTab({
  isDark,
  language,
  tr,
  inputClass,
  exams,
  examsLoading,
  examsError,
  examScoresLoading,
  filteredExamScoreRows,
  examSearchTerm,
  selectedExamType,
  selectedExamKelas,
  selectedExamNIS,
  examSortOrder,
  examKelasOptions,
  examNisOptions,
  resetExamKey,
  onExamSearchChange,
  onSelectedExamTypeChange,
  onSelectedExamKelasChange,
  onSelectedExamNISChange,
  onExamSortOrderChange,
  onCreateExam,
  onEditExam,
  onToggleExamActive,
  onRetryLoad,
  onDownloadExamScoresExcel,
  onConfirmAction,
}: ExamsTabProps) {
  return (
    <div className="space-y-6">
      <section
        aria-labelledby="exams-manage-heading"
        className={`rounded-xl border p-5 space-y-4 ${
          isDark ? 'bg-slate-800 border-slate-600' : 'bg-white border-slate-300'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 id="exams-manage-heading" className="text-base font-semibold">
              {tr('Daftar Ujian', 'Manage Exams')}
            </h2>
            <p className={`text-xs mt-0.5 ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
              {tr('Buat soal pretest/posttest dan atur status aktifnya.', 'Create pretest/posttest exams and toggle availability.')}
            </p>
          </div>
          <button
            type="button"
            onClick={onCreateExam}
            className="min-h-[44px] px-4 py-2 rounded-lg bg-violet-700 hover:bg-violet-800 text-white text-sm font-medium transition-colors duration-150"
          >
            {tr('Buat Ujian Baru', 'New Exam')}
          </button>
        </div>

        {examsLoading ? (
          <p role="status" className={`text-sm py-6 text-center ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
            {tr('Memuat daftar ujian...', 'Loading exams...')}
          </p>
        ) : examsError ? (
          <div role="alert" className="py-6 text-center space-y-3">
            <p className={`text-sm ${isDark ? 'text-red-300' : 'text-red-700'}`}>{examsError}</p>
            <button
              type="button"
              onClick={onRetryLoad}
              className="min-h-[44px] px-4 py-2 rounded-lg bg-violet-700 hover:bg-violet-800 text-white text-sm font-medium"
            >
              {tr('Coba lagi', 'Retry')}
            </button>
          </div>
        ) : exams.length === 0 ? (
          <p className={`text-sm py-6 text-center ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
            {tr('Belum ada ujian yang dibuat.', 'No exams created yet.')}
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {exams.map((exam) => (
              <div
                key={exam.id}
                className={`rounded-xl border p-4 flex flex-col justify-between gap-4 ${
                  isDark ? 'bg-slate-900 border-slate-600' : 'bg-slate-50 border-slate-300'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs uppercase font-semibold text-violet-700 dark:text-violet-400">
                      {exam.exam_type}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded border text-xs font-medium ${
                        exam.is_active
                          ? isDark
                            ? 'bg-emerald-700 text-white border-emerald-500'
                            : 'bg-emerald-700 text-white border-emerald-800'
                          : isDark
                            ? 'bg-slate-700 text-slate-100 border-slate-500'
                            : 'bg-slate-200 text-slate-800 border-slate-400'
                      }`}
                    >
                      {exam.is_active ? tr('Aktif', 'Active') : tr('Nonaktif', 'Inactive')}
                    </span>
                  </div>
                  <h3 className="mt-2 text-base font-semibold">{exam.title}</h3>
                  <p className={`mt-1 text-xs font-mono tabular-nums ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                    {exam.duration_minutes} {tr('menit', 'min')} &middot; {exam.questions?.length || 0}{' '}
                    {tr('soal', 'questions')}
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => onToggleExamActive(exam)}
                    className={`min-h-[44px] px-3 py-2 rounded-lg border text-xs font-medium transition-colors duration-150 ${
                      isDark
                        ? 'border-slate-600 text-slate-200 hover:bg-slate-800'
                        : 'border-slate-300 bg-white text-slate-800 hover:bg-slate-100'
                    }`}
                  >
                    {exam.is_active ? tr('Nonaktifkan', 'Deactivate') : tr('Aktifkan', 'Activate')}
                  </button>
                  <button
                    type="button"
                    onClick={() => onEditExam(exam)}
                    className={`min-h-[44px] px-3 py-2 rounded-lg border text-xs font-medium transition-colors duration-150 ${
                      isDark
                        ? 'border-slate-600 text-slate-200 hover:bg-slate-800'
                        : 'border-slate-300 bg-white text-slate-800 hover:bg-slate-100'
                    }`}
                  >
                    {tr('Ubah', 'Edit')}
                  </button>
                  <button
                    type="button"
                    onClick={() => onConfirmAction({ kind: 'deleteExam', exam })}
                    className="min-h-[44px] px-3 py-2 rounded-lg bg-red-700 hover:bg-red-800 text-white text-xs font-medium transition-colors duration-150"
                  >
                    {tr('Hapus', 'Delete')}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section
        aria-labelledby="exam-scores-heading"
        className={`rounded-xl border overflow-hidden ${
          isDark ? 'bg-slate-800 border-slate-600' : 'bg-white border-slate-300'
        }`}
      >
        <div className={`p-4 sm:p-5 border-b space-y-4 ${isDark ? 'border-slate-600' : 'border-slate-300'}`}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 id="exam-scores-heading" className="text-base font-semibold">
              {tr('Rekap Nilai Ujian Siswa', 'Student Exam Scores')}
            </h2>
            <button
              type="button"
              onClick={onDownloadExamScoresExcel}
              disabled={filteredExamScoreRows.length === 0}
              className="min-h-[44px] px-4 py-2 rounded-lg bg-violet-700 hover:bg-violet-800 text-white text-sm font-medium transition-colors duration-150 disabled:opacity-50"
            >
              {tr('Ekspor Rekap Excel', 'Export Exam Excel')}
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <div>
              <label htmlFor="exam-score-search" className="sr-only">
                {tr('Cari hasil ujian', 'Search exam scores')}
              </label>
              <input
                id="exam-score-search"
                type="search"
                value={examSearchTerm}
                onChange={(e) => onExamSearchChange(e.target.value)}
                placeholder={tr('Cari siswa, ujian, NIS...', 'Search student, exam, ID...')}
                className={`w-full ${inputClass}`}
              />
            </div>
            <div>
              <label htmlFor="exam-filter-type" className="sr-only">
                {tr('Jenis ujian', 'Exam type')}
              </label>
              <select
                id="exam-filter-type"
                value={selectedExamType}
                onChange={(e) => onSelectedExamTypeChange(e.target.value as 'all' | 'pretest' | 'posttest')}
                className={`w-full ${inputClass}`}
              >
                <option value="all">{tr('Semua jenis', 'All types')}</option>
                <option value="pretest">Pretest</option>
                <option value="posttest">Posttest</option>
              </select>
            </div>
            <div>
              <label htmlFor="exam-filter-kelas" className="sr-only">
                {tr('Kelas ujian', 'Exam class')}
              </label>
              <select
                id="exam-filter-kelas"
                value={selectedExamKelas}
                onChange={(e) => onSelectedExamKelasChange(e.target.value)}
                className={`w-full ${inputClass}`}
              >
                <option value="all">{tr('Semua kelas', 'All classes')}</option>
                {examKelasOptions.map((k) => (
                  <option key={k} value={k}>
                    {k}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="exam-filter-nis" className="sr-only">
                {tr('NIS ujian', 'Exam student ID')}
              </label>
              <select
                id="exam-filter-nis"
                value={selectedExamNIS}
                onChange={(e) => onSelectedExamNISChange(e.target.value)}
                className={`w-full ${inputClass}`}
              >
                <option value="all">{tr('Semua NIS', 'All student IDs')}</option>
                {examNisOptions.map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="exam-sort" className="sr-only">
                {tr('Urutkan nilai ujian', 'Sort exam scores')}
              </label>
              <select
                id="exam-sort"
                value={examSortOrder}
                onChange={(e) => onExamSortOrderChange(e.target.value as 'default' | 'score-high' | 'score-low')}
                className={`w-full ${inputClass}`}
              >
                <option value="default">{tr('Urutan default', 'Default order')}</option>
                <option value="score-high">{tr('Skor tertinggi', 'Highest score')}</option>
                <option value="score-low">{tr('Skor terendah', 'Lowest score')}</option>
              </select>
            </div>
          </div>
        </div>

        {examScoresLoading ? (
          <p role="status" className={`p-10 text-center text-sm ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
            {tr('Memuat rekap nilai ujian...', 'Loading exam scores...')}
          </p>
        ) : filteredExamScoreRows.length === 0 ? (
          <p className={`p-10 text-center text-sm ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
            {tr('Belum ada data nilai ujian yang cocok.', 'No exam score records found.')}
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr
                  className={`border-b divide-x text-xs ${
                    isDark
                      ? 'bg-slate-900 border-slate-600 divide-slate-600 text-slate-200'
                      : 'bg-slate-100 border-slate-300 divide-slate-300 text-slate-800'
                  }`}
                >
                  <th className="py-3 px-4 font-semibold">{tr('Siswa', 'Student')}</th>
                  <th className="py-3 px-4 font-semibold">{tr('Kelas / NIS', 'Class / ID')}</th>
                  <th className="py-3 px-4 font-semibold">{tr('Ujian', 'Exam')}</th>
                  <th className="py-3 px-4 font-semibold text-right">{tr('Skor Akhir', 'Final Score')}</th>
                  <th className="py-3 px-4 font-semibold">{tr('Waktu Submit (WIB)', 'Submitted (WIB)')}</th>
                  <th className="py-3 px-4 font-semibold text-right">{tr('Aksi', 'Action')}</th>
                </tr>
              </thead>
              <tbody className={`divide-y ${isDark ? 'divide-slate-600' : 'divide-slate-300'}`}>
                {filteredExamScoreRows.map((row) => {
                  const rowKey = `${row.exam_id}:${row.student_id}`
                  const grade = getGradeInfo(row.final_score, isDark, tr)
                  return (
                    <tr
                      key={rowKey}
                      className={`divide-x ${
                        isDark
                          ? 'divide-slate-600 hover:bg-slate-700'
                          : 'divide-slate-300 hover:bg-slate-100'
                      }`}
                    >
                      <td className="py-3 px-4 font-medium">{row.student_name}</td>
                      <td className="py-3 px-4">
                        <p>{row.kelas}</p>
                        <p className={`text-xs font-mono ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>{row.nis}</p>
                      </td>
                      <td className="py-3 px-4">
                        <p className="font-medium">{row.exam_title}</p>
                        <p className="text-xs font-mono uppercase text-violet-700 dark:text-violet-400">
                          {row.exam_type}
                        </p>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <span className={`inline-block px-2.5 py-0.5 rounded border font-mono text-xs font-semibold tabular-nums ${grade.badge}`}>
                          {row.final_score.toFixed(2)} / 10
                        </span>
                      </td>
                      <td className={`py-3 px-4 text-xs tabular-nums ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                        {formatWibDate(row.submitted_at, language, true)}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <button
                          type="button"
                          disabled={resetExamKey === rowKey}
                          onClick={() => onConfirmAction({ kind: 'resetExamProgress', row })}
                          className={`min-h-[44px] px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors duration-150 disabled:opacity-50 ${
                            isDark
                              ? 'bg-amber-700 hover:bg-amber-800 border-amber-500 text-white'
                              : 'bg-amber-700 hover:bg-amber-800 border-amber-800 text-white'
                          }`}
                        >
                          {resetExamKey === rowKey ? tr('Mereset...', 'Resetting...') : tr('Reset Ujian', 'Reset Exam')}
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  )
}
