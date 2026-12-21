export default function Loading() {
  return (
    <main
      role="status"
      aria-live="polite"
      className="min-h-screen flex items-center justify-center px-4 bg-slate-50 text-slate-900 dark:bg-slate-900 dark:text-slate-50"
    >
      <div className="flex items-center gap-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-5 py-3.5 text-sm font-medium">
        <span
          aria-hidden="true"
          className="inline-block w-4 h-4 rounded-full border-2 border-emerald-700 dark:border-emerald-400 border-t-transparent animate-spin"
        />
        <span>Memuat halaman CLING...</span>
      </div>
    </main>
  )
}
