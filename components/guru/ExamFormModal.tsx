'use client'

import { Dispatch, SetStateAction } from 'react'
import { ExamFormState } from './types'

interface ExamFormModalProps {
  isDark: boolean
  tr: (id: string, en: string) => string
  inputClass: string
  editingExamId: string | null
  savingExam: boolean
  examForm: ExamFormState
  setExamForm: Dispatch<SetStateAction<ExamFormState>>
  onClose: () => void
  onSubmit: (e: React.FormEvent) => void
}

export default function ExamFormModal({
  isDark,
  tr,
  inputClass,
  editingExamId,
  savingExam,
  examForm,
  setExamForm,
  onClose,
  onSubmit,
}: ExamFormModalProps) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center px-4 py-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="exam-modal-title"
    >
      <div className="absolute inset-0 bg-slate-950/60" onClick={onClose} />
      <div
        className={`relative w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl border p-5 sm:p-6 shadow-xl ${
          isDark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'
        }`}
      >
        <div className="flex items-center justify-between gap-2 mb-5">
          <h2 id="exam-modal-title" className="text-lg font-semibold">
            {editingExamId ? tr('Ubah Ujian', 'Edit Exam') : tr('Buat Ujian Baru', 'Create New Exam')}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={tr('Tutup dialog ujian', 'Close exam dialog')}
            className={`inline-flex items-center justify-center min-h-[44px] min-w-[44px] rounded-lg ${
              isDark ? 'text-slate-300 hover:bg-slate-700' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <form onSubmit={onSubmit} className="space-y-4">
          <div>
            <label htmlFor="exam-form-title" className={`block text-sm font-medium mb-1.5 ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>
              {tr('Judul ujian', 'Exam title')}
            </label>
            <input
              id="exam-form-title"
              type="text"
              required
              value={examForm.title}
              onChange={(e) => setExamForm((prev) => ({ ...prev, title: e.target.value }))}
              className={`w-full ${inputClass}`}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
            <div>
              <label htmlFor="exam-form-type" className={`block text-sm font-medium mb-1.5 ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>
                {tr('Jenis', 'Type')}
              </label>
              <select
                id="exam-form-type"
                value={examForm.exam_type}
                onChange={(e) =>
                  setExamForm((prev) => ({
                    ...prev,
                    exam_type: e.target.value as 'pretest' | 'posttest',
                  }))
                }
                className={`w-full ${inputClass}`}
              >
                <option value="pretest">Pretest</option>
                <option value="posttest">Posttest</option>
              </select>
            </div>

            <div>
              <label htmlFor="exam-form-duration" className={`block text-sm font-medium mb-1.5 ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>
                {tr('Durasi (menit)', 'Duration (min)')}
              </label>
              <input
                id="exam-form-duration"
                type="number"
                min={1}
                required
                value={examForm.duration_minutes}
                onChange={(e) =>
                  setExamForm((prev) => ({
                    ...prev,
                    duration_minutes: Math.max(1, Number(e.target.value) || 1),
                  }))
                }
                className={`w-full ${inputClass}`}
              />
            </div>

            <label
              htmlFor="exam-form-active"
              className="inline-flex items-center gap-2 min-h-[44px] px-3 rounded-lg border border-slate-300 dark:border-slate-600 text-sm"
            >
              <input
                id="exam-form-active"
                type="checkbox"
                checked={examForm.is_active}
                onChange={(e) => setExamForm((prev) => ({ ...prev, is_active: e.target.checked }))}
                className="w-4 h-4 accent-emerald-700"
              />
              <span>{tr('Aktifkan ujian', 'Activate exam')}</span>
            </label>
          </div>

          <div className="space-y-3 pt-2">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold">
                {tr('Daftar Soal', 'Questions')} ({examForm.questions.length})
              </h3>
              <button
                type="button"
                onClick={() =>
                  setExamForm((prev) => ({
                    ...prev,
                    questions: [
                      ...prev.questions,
                      {
                        order_number: prev.questions.length + 1,
                        instruction_text: '',
                        dirty_code_template: '',
                      },
                    ],
                  }))
                }
                className="min-h-[44px] px-3 py-1.5 rounded-lg border border-emerald-700 text-emerald-700 dark:text-emerald-400 text-xs font-medium"
              >
                {tr('Tambah Soal', 'Add Question')}
              </button>
            </div>

            {examForm.questions.map((q, idx) => (
              <div
                key={idx}
                className={`rounded-xl border p-4 space-y-3 ${
                  isDark ? 'bg-slate-900 border-slate-700' : 'bg-slate-50 border-slate-200'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-mono font-semibold">
                    {tr('Soal', 'Question')} #{idx + 1}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setExamForm((prev) => ({
                        ...prev,
                        questions: prev.questions.filter((_, i) => i !== idx),
                      }))
                    }
                    className="min-h-[36px] px-2 text-xs font-medium text-red-700 dark:text-red-300"
                  >
                    {tr('Hapus soal', 'Remove')}
                  </button>
                </div>

                <div>
                  <label htmlFor={`q-inst-${idx}`} className="block text-xs font-medium mb-1">
                    {tr('Instruksi soal', 'Question instruction')}
                  </label>
                  <textarea
                    id={`q-inst-${idx}`}
                    rows={2}
                    value={q.instruction_text}
                    onChange={(e) => {
                      const val = e.target.value
                      setExamForm((prev) => ({
                        ...prev,
                        questions: prev.questions.map((item, i) =>
                          i === idx ? { ...item, instruction_text: val } : item
                        ),
                      }))
                    }}
                    className={`w-full px-3 py-2 rounded-lg border text-sm ${
                      isDark ? 'bg-slate-800 border-slate-600 text-slate-100' : 'bg-white border-slate-300 text-slate-900'
                    }`}
                  />
                </div>

                <div>
                  <label htmlFor={`q-code-${idx}`} className="block text-xs font-medium mb-1">
                    {tr('Template kode awal Python', 'Starter Python code')}
                  </label>
                  <textarea
                    id={`q-code-${idx}`}
                    rows={4}
                    spellCheck={false}
                    value={q.dirty_code_template}
                    onChange={(e) => {
                      const val = e.target.value
                      setExamForm((prev) => ({
                        ...prev,
                        questions: prev.questions.map((item, i) =>
                          i === idx ? { ...item, dirty_code_template: val } : item
                        ),
                      }))
                    }}
                    className={`w-full px-3 py-2 rounded-lg border font-mono text-xs ${
                      isDark ? 'bg-slate-950 border-slate-600 text-slate-100' : 'bg-white border-slate-300 text-slate-900'
                    }`}
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-700">
            <button
              type="button"
              onClick={onClose}
              className={`min-h-[44px] px-4 py-2 rounded-lg border text-sm font-medium ${
                isDark ? 'border-slate-600 text-slate-200 hover:bg-slate-700' : 'border-slate-300 text-slate-700 hover:bg-slate-100'
              }`}
            >
              {tr('Batal', 'Cancel')}
            </button>
            <button
              type="submit"
              disabled={savingExam}
              className="min-h-[44px] px-5 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-medium disabled:opacity-50"
            >
              {savingExam ? tr('Menyimpan...', 'Saving...') : tr('Simpan Ujian', 'Save Exam')}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
