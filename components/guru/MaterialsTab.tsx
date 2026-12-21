'use client'

import { RefObject } from 'react'
import { ConfirmAction, formatWibDate, isSafeHttpUrl, Material } from './types'

interface MaterialsTabProps {
  isDark: boolean
  language: 'id' | 'en'
  tr: (id: string, en: string) => string
  inputClass: string
  materials: Material[]
  materialsLoading: boolean
  materialsError: string | null
  uploadForm: { title: string; description: string; category: string }
  selectedFile: File | null
  isUploading: boolean
  fileInputRef: RefObject<HTMLInputElement>
  onUploadFormChange: (next: { title: string; description: string; category: string }) => void
  onFileSelect: (e: React.ChangeEvent<HTMLInputElement>) => void
  onClearFile: () => void
  onUploadMaterial: (e: React.FormEvent) => void
  onRetryLoad: () => void
  onConfirmAction: (action: ConfirmAction) => void
}

export default function MaterialsTab({
  isDark,
  language,
  tr,
  inputClass,
  materials,
  materialsLoading,
  materialsError,
  uploadForm,
  selectedFile,
  isUploading,
  fileInputRef,
  onUploadFormChange,
  onFileSelect,
  onClearFile,
  onUploadMaterial,
  onRetryLoad,
  onConfirmAction,
}: MaterialsTabProps) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <section
        aria-labelledby="upload-material-heading"
        className={`lg:col-span-5 rounded-xl border p-5 sm:p-6 ${
          isDark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'
        }`}
      >
        <h2 id="upload-material-heading" className="text-base font-semibold mb-4">
          {tr('Unggah Materi Baru', 'Upload New Material')}
        </h2>

        <form onSubmit={onUploadMaterial} className="space-y-4">
          <div>
            <label htmlFor="material-title" className={`block text-sm font-medium mb-1.5 ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>
              {tr('Judul materi', 'Material title')}
            </label>
            <input
              id="material-title"
              type="text"
              required
              value={uploadForm.title}
              onChange={(e) => onUploadFormChange({ ...uploadForm, title: e.target.value })}
              placeholder={tr('Contoh: Pengenalan PEP 8', 'Example: Introduction to PEP 8')}
              className={`w-full ${inputClass}`}
            />
          </div>

          <div>
            <label htmlFor="material-category-input" className={`block text-sm font-medium mb-1.5 ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>
              {tr('Kategori', 'Category')}
            </label>
            <input
              id="material-category-input"
              type="text"
              value={uploadForm.category}
              onChange={(e) => onUploadFormChange({ ...uploadForm, category: e.target.value })}
              placeholder={tr('Umum, Dasar Python, PEP 8...', 'General, Python Basics, PEP 8...')}
              className={`w-full ${inputClass}`}
            />
          </div>

          <div>
            <label htmlFor="material-desc" className={`block text-sm font-medium mb-1.5 ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>
              {tr('Deskripsi singkat', 'Short description')}
            </label>
            <textarea
              id="material-desc"
              rows={3}
              value={uploadForm.description}
              onChange={(e) => onUploadFormChange({ ...uploadForm, description: e.target.value })}
              placeholder={tr('Ringkasan isi modul...', 'Brief summary of module contents...')}
              className={`w-full px-3.5 py-2 rounded-lg border text-sm ${
                isDark
                  ? 'bg-slate-900 border-slate-600 text-slate-100 placeholder-slate-400'
                  : 'bg-white border-slate-300 text-slate-900 placeholder-slate-500'
              }`}
            />
          </div>

          <div>
            <label htmlFor="material-file-input" className={`block text-sm font-medium mb-1.5 ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>
              {tr('Berkas (PDF, PPT, PPTX, maks 50 MB)', 'File (PDF, PPT, PPTX, max 50 MB)')}
            </label>
            <input
              id="material-file-input"
              ref={fileInputRef}
              type="file"
              accept=".pdf,.ppt,.pptx,application/pdf,application/vnd.ms-powerpoint,application/vnd.openxmlformats-officedocument.presentationml.presentation"
              onChange={onFileSelect}
              className={`w-full text-sm file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-medium file:bg-emerald-700 file:text-white ${
                isDark ? 'text-slate-300' : 'text-slate-700'
              }`}
            />
            {selectedFile && (
              <div className="mt-2 flex items-center justify-between gap-2 text-xs">
                <span className="truncate">{selectedFile.name}</span>
                <button
                  type="button"
                  onClick={onClearFile}
                  className="min-h-[36px] px-2 text-red-700 dark:text-red-300 font-medium underline"
                >
                  {tr('Batalkan file', 'Remove file')}
                </button>
              </div>
            )}
          </div>

          <button
            type="submit"
            disabled={isUploading || !selectedFile}
            className="w-full min-h-[44px] px-4 py-2.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-medium transition-colors duration-150 disabled:opacity-50"
          >
            {isUploading ? tr('Mengunggah materi...', 'Uploading material...') : tr('Unggah Materi', 'Upload Material')}
          </button>
        </form>
      </section>

      <section
        aria-labelledby="materials-list-heading"
        className={`lg:col-span-7 rounded-xl border p-5 sm:p-6 space-y-4 ${
          isDark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'
        }`}
      >
        <h2 id="materials-list-heading" className="text-base font-semibold">
          {tr('Daftar Materi Terunggah', 'Uploaded Materials')} ({materials.length})
        </h2>

        {materialsLoading ? (
          <p role="status" className={`py-8 text-center text-sm ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
            {tr('Memuat daftar materi...', 'Loading materials...')}
          </p>
        ) : materialsError ? (
          <div role="alert" className="py-8 text-center space-y-3">
            <p className={`text-sm ${isDark ? 'text-red-300' : 'text-red-700'}`}>{materialsError}</p>
            <button
              type="button"
              onClick={onRetryLoad}
              className="min-h-[44px] px-4 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-medium"
            >
              {tr('Coba lagi', 'Retry')}
            </button>
          </div>
        ) : materials.length === 0 ? (
          <p className={`py-8 text-center text-sm ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
            {tr('Belum ada materi yang diunggah.', 'No materials uploaded yet.')}
          </p>
        ) : (
          <div className="space-y-3">
            {materials.map((material) => {
              const safeUrl = isSafeHttpUrl(material.file_url)
              return (
                <div
                  key={material.id}
                  className={`rounded-lg border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                    isDark ? 'bg-slate-900 border-slate-700' : 'bg-slate-50 border-slate-200'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs uppercase font-semibold text-emerald-700 dark:text-emerald-400">
                        {material.file_type}
                      </span>
                      {material.category && (
                        <span className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                          &middot; {material.category}
                        </span>
                      )}
                    </div>
                    <p className="mt-1 font-medium truncate">{material.title}</p>
                    <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                      {formatWibDate(material.created_at, language)}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {safeUrl && (
                      <a
                        href={material.file_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`inline-flex items-center min-h-[44px] px-3 py-2 rounded-lg border text-xs font-medium transition-colors duration-150 ${
                          isDark
                            ? 'border-slate-600 text-slate-200 hover:bg-slate-800'
                            : 'border-slate-300 bg-white text-slate-800 hover:bg-slate-100'
                        }`}
                      >
                        {tr('Buka', 'Open')}
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={() => onConfirmAction({ kind: 'deleteMaterial', material })}
                      className="min-h-[44px] px-3 py-2 rounded-lg bg-red-700 hover:bg-red-800 text-white text-xs font-medium transition-colors duration-150"
                    >
                      {tr('Hapus', 'Delete')}
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </section>
    </div>
  )
}
