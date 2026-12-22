'use client'

import { useEffect, useRef } from 'react'
import { ConfirmAction, formatWibDate, getGradeInfo, StudentData } from './types'

interface StudentsTabProps {
  isDark: boolean
  language: 'id' | 'en'
  tr: (id: string, en: string) => string
  inputClass: string
  students: StudentData[]
  filteredStudents: StudentData[]
  filteredStats: {
    totalStudents: number
    totalSubmissions: number
    classAverage: number
    highestScore: number
  }
  studentsLoading: boolean
  studentsError: string | null
  searchTerm: string
  selectedKelas: string
  selectedNIS: string
  sortOrder: string
  kelasOptions: string[]
  nisOptions: string[]
  selectedStudentIds: string[]
  onSearchTermChange: (value: string) => void
  onSelectedKelasChange: (value: string) => void
  onSelectedNISChange: (value: string) => void
  onSortOrderChange: (value: string) => void
  onResetFilters: () => void
  onToggleSelectAllVisible: () => void
  onToggleSelectStudent: (id: string) => void
  onRetryLoad: () => void
  onDownloadExcel: () => void
  onConfirmAction: (action: ConfirmAction) => void
}

export default function StudentsTab({
  isDark,
  language,
  tr,
  inputClass,
  students,
  filteredStudents,
  filteredStats,
  studentsLoading,
  studentsError,
  searchTerm,
  selectedKelas,
  selectedNIS,
  sortOrder,
  kelasOptions,
  nisOptions,
  selectedStudentIds,
  onSearchTermChange,
  onSelectedKelasChange,
  onSelectedNISChange,
  onSortOrderChange,
  onResetFilters,
  onToggleSelectAllVisible,
  onToggleSelectStudent,
  onRetryLoad,
  onDownloadExcel,
  onConfirmAction,
}: StudentsTabProps) {
  const selectAllRef = useRef<HTMLInputElement>(null)

  const allVisibleSelected =
    filteredStudents.length > 0 &&
    filteredStudents.every((student) => selectedStudentIds.includes(student.id))
  const someVisibleSelected = filteredStudents.some((student) =>
    selectedStudentIds.includes(student.id)
  )

  useEffect(() => {
    if (selectAllRef.current) {
      selectAllRef.current.indeterminate = !allVisibleSelected && someVisibleSelected
    }
  }, [allVisibleSelected, someVisibleSelected])

  return (
    <>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className={`rounded-xl border p-4 ${isDark ? 'bg-slate-800 border-slate-600' : 'bg-white border-slate-300'}`}>
          <p className={`text-xs font-medium ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
            {tr('Total Siswa (Terfilter)', 'Students (Filtered)')}
          </p>
          <p className="mt-1 font-mono text-2xl font-semibold tabular-nums">{filteredStats.totalStudents}</p>
        </div>
        <div className={`rounded-xl border p-4 ${isDark ? 'bg-slate-800 border-slate-600' : 'bg-white border-slate-300'}`}>
          <p className={`text-xs font-medium ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
            {tr('Total Analisis', 'Total Submissions')}
          </p>
          <p className="mt-1 font-mono text-2xl font-semibold tabular-nums">{filteredStats.totalSubmissions}</p>
        </div>
        <div className={`rounded-xl border p-4 ${isDark ? 'bg-slate-800 border-slate-600' : 'bg-white border-slate-300'}`}>
          <p className={`text-xs font-medium ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
            {tr('Rata-rata Kelas', 'Class Average')}
          </p>
          <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-violet-700 dark:text-violet-400">
            {filteredStats.classAverage.toFixed(2)} / 10
          </p>
        </div>
        <div className={`rounded-xl border p-4 ${isDark ? 'bg-slate-800 border-slate-600' : 'bg-white border-slate-300'}`}>
          <p className={`text-xs font-medium ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
            {tr('Skor Tertinggi', 'Highest Score')}
          </p>
          <p className="mt-1 font-mono text-2xl font-semibold tabular-nums">
            {filteredStats.highestScore.toFixed(2)} / 10
          </p>
        </div>
      </div>

      <section
        aria-labelledby="students-table-heading"
        className={`rounded-xl border overflow-hidden ${
          isDark ? 'bg-slate-800 border-slate-600' : 'bg-white border-slate-300'
        }`}
      >
        <div className={`p-4 sm:p-5 border-b space-y-4 ${isDark ? 'border-slate-600' : 'border-slate-300'}`}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 id="students-table-heading" className="text-base font-semibold">
              {tr('Daftar Progres Siswa', 'Student Progress Table')}
            </h2>
            <div className="flex flex-wrap items-center gap-2">
              {selectedStudentIds.length > 0 && (
                <button
                  type="button"
                  onClick={() => onConfirmAction({ kind: 'bulkDeleteStudents', ids: selectedStudentIds })}
                  className="min-h-[44px] px-3.5 py-2 rounded-lg bg-red-700 hover:bg-red-800 text-white text-sm font-medium transition-colors duration-150"
                >
                  {tr(`Hapus (${selectedStudentIds.length})`, `Delete (${selectedStudentIds.length})`)}
                </button>
              )}
              <button
                type="button"
                onClick={onDownloadExcel}
                disabled={filteredStudents.length === 0}
                className="min-h-[44px] px-3.5 py-2 rounded-lg bg-violet-700 hover:bg-violet-800 text-white text-sm font-medium transition-colors duration-150 disabled:opacity-50"
              >
                {tr('Ekspor Excel', 'Export Excel')}
              </button>
              <button
                type="button"
                onClick={() => onConfirmAction({ kind: 'resetAllProgress' })}
                disabled={students.length === 0}
                className={`min-h-[44px] px-3.5 py-2 rounded-lg border text-sm font-medium transition-colors duration-150 disabled:opacity-50 ${
                  isDark
                    ? 'bg-amber-700 hover:bg-amber-800 border-amber-500 text-white'
                    : 'bg-amber-700 hover:bg-amber-800 border-amber-800 text-white'
                }`}
              >
                {tr('Reset Semua Progres', 'Reset All Progress')}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div>
              <label htmlFor="student-search" className="sr-only">
                {tr('Cari siswa', 'Search students')}
              </label>
              <input
                id="student-search"
                type="search"
                value={searchTerm}
                onChange={(e) => onSearchTermChange(e.target.value)}
                placeholder={tr('Cari nama, email, NIS, kelas...', 'Search name, email, ID, class...')}
                className={`w-full ${inputClass}`}
              />
            </div>
            <div>
              <label htmlFor="student-filter-kelas" className="sr-only">
                {tr('Filter kelas', 'Filter class')}
              </label>
              <select
                id="student-filter-kelas"
                value={selectedKelas}
                onChange={(e) => onSelectedKelasChange(e.target.value)}
                className={`w-full ${inputClass}`}
              >
                <option value="all">{tr('Semua kelas', 'All classes')}</option>
                {kelasOptions.map((k) => (
                  <option key={k} value={k}>
                    {k}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="student-filter-nis" className="sr-only">
                {tr('Filter NIS', 'Filter student ID')}
              </label>
              <select
                id="student-filter-nis"
                value={selectedNIS}
                onChange={(e) => onSelectedNISChange(e.target.value)}
                className={`w-full ${inputClass}`}
              >
                <option value="all">{tr('Semua NIS', 'All student IDs')}</option>
                {nisOptions.map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="student-sort" className="sr-only">
                {tr('Urutkan siswa', 'Sort students')}
              </label>
              <select
                id="student-sort"
                value={sortOrder}
                onChange={(e) => onSortOrderChange(e.target.value)}
                className={`w-full ${inputClass}`}
              >
                <option value="default">{tr('Urutan default', 'Default order')}</option>
                <option value="score-high">{tr('Tertinggi ke terendah', 'Highest score first')}</option>
                <option value="score-low">{tr('Terendah ke tertinggi', 'Lowest score first')}</option>
                <option value="avg-high">{tr('Rata-rata tertinggi', 'Highest average first')}</option>
                <option value="avg-low">{tr('Rata-rata terendah', 'Lowest average first')}</option>
              </select>
            </div>
          </div>
        </div>

        {studentsLoading ? (
          <div role="status" className={`p-10 text-center text-sm ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
            {tr('Memuat data siswa...', 'Loading student records...')}
          </div>
        ) : studentsError ? (
          <div role="alert" className="p-8 text-center space-y-3">
            <p className={`text-sm ${isDark ? 'text-red-300' : 'text-red-700'}`}>{studentsError}</p>
            <button
              type="button"
              onClick={onRetryLoad}
              className="min-h-[44px] px-4 py-2 rounded-lg bg-violet-700 hover:bg-violet-800 text-white text-sm font-medium"
            >
              {tr('Muat ulang', 'Retry')}
            </button>
          </div>
        ) : filteredStudents.length === 0 ? (
          <div className="p-10 text-center space-y-3">
            <p className={`text-sm ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
              {students.length > 0
                ? tr('Tidak ada siswa yang sesuai dengan filter saat ini.', 'No students match your current filter.')
                : tr('Belum ada siswa yang terdaftar.', 'No students registered yet.')}
            </p>
            {students.length > 0 && (
              <button
                type="button"
                onClick={onResetFilters}
                className="min-h-[44px] px-4 py-2 rounded-lg bg-violet-700 hover:bg-violet-800 text-white text-sm font-medium"
              >
                {tr('Reset filter', 'Reset filters')}
              </button>
            )}
          </div>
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
                  <th className="py-3 px-4 w-12">
                    <input
                      ref={selectAllRef}
                      type="checkbox"
                      checked={allVisibleSelected}
                      onChange={onToggleSelectAllVisible}
                      aria-label={tr('Pilih semua siswa yang tampil', 'Select all visible students')}
                      className="w-4 h-4 accent-violet-700"
                    />
                  </th>
                  <th className="py-3 px-4 font-semibold">{tr('Siswa', 'Student')}</th>
                  <th className="py-3 px-4 font-semibold">{tr('Kelas / NIS', 'Class / ID')}</th>
                  <th className="py-3 px-4 font-semibold text-right">{tr('Rata-rata', 'Avg')}</th>
                  <th className="py-3 px-4 font-semibold text-right">{tr('Skor Hari Ini', 'Today')}</th>
                  <th className="py-3 px-4 font-semibold">{tr('Kategori', 'Category')}</th>
                  <th className="py-3 px-4 font-semibold">{tr('Terakhir Analisis (WIB)', 'Last Active (WIB)')}</th>
                  <th className="py-3 px-4 font-semibold text-right">{tr('Aksi', 'Actions')}</th>
                </tr>
              </thead>
              <tbody className={`divide-y ${isDark ? 'divide-slate-600' : 'divide-slate-300'}`}>
                {filteredStudents.map((student) => {
                  const avgGrade = getGradeInfo(student.average_score, isDark, tr)
                  const dailyGrade = getGradeInfo(student.daily_score, isDark, tr)
                  return (
                    <tr
                      key={student.id}
                      className={`divide-x ${
                        isDark
                          ? 'divide-slate-600 hover:bg-slate-700'
                          : 'divide-slate-300 hover:bg-slate-100'
                      }`}
                    >
                      <td className="py-3 px-4">
                        <input
                          type="checkbox"
                          checked={selectedStudentIds.includes(student.id)}
                          onChange={() => onToggleSelectStudent(student.id)}
                          aria-label={tr(`Pilih ${student.name}`, `Select ${student.name}`)}
                          className="w-4 h-4 accent-violet-700"
                        />
                      </td>
                      <td className="py-3 px-4">
                        <p className="font-medium">{student.name}</p>
                        <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>{student.email}</p>
                      </td>
                      <td className="py-3 px-4">
                        <p className="font-medium">{student.kelas}</p>
                        <p className={`text-xs font-mono ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>{student.nis}</p>
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums">
                        <p className="font-semibold">{student.average_score.toFixed(2)}</p>
                        <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                          {student.total_submissions} {tr('kali', 'runs')}
                        </p>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <span className={`inline-block px-2 py-0.5 rounded border font-mono text-xs font-semibold tabular-nums ${dailyGrade.badge}`}>
                          {(student.daily_score || 0).toFixed(2)}
                        </span>
                        <p className={`text-xs mt-0.5 tabular-nums ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                          {student.daily_submissions || 0} {tr('hari ini', 'today')}
                        </p>
                      </td>
                      <td className="py-3 px-4">
                        <span className={`inline-block px-2.5 py-1 rounded-md border text-xs font-medium ${avgGrade.badge}`}>
                          {avgGrade.label}
                        </span>
                      </td>
                      <td className={`py-3 px-4 text-xs tabular-nums ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                        {formatWibDate(student.latest_submission, language, true)}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => onConfirmAction({ kind: 'resetStudentProgress', student })}
                            className={`min-h-[44px] px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors duration-150 ${
                              isDark
                                ? 'bg-amber-700 hover:bg-amber-800 border-amber-500 text-white'
                                : 'bg-amber-700 hover:bg-amber-800 border-amber-800 text-white'
                            }`}
                          >
                            {tr('Reset', 'Reset')}
                          </button>
                          <button
                            type="button"
                            onClick={() => onConfirmAction({ kind: 'deleteStudent', student })}
                            className="min-h-[44px] px-3 py-1.5 rounded-lg bg-red-700 hover:bg-red-800 text-white text-xs font-medium transition-colors duration-150"
                          >
                            {tr('Hapus', 'Delete')}
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  )
}
