import Link from 'next/link'

export default function NotFound() {
  return (
    <main className="min-h-screen flex items-center justify-center px-4 py-12 bg-slate-50 text-slate-900 dark:bg-slate-900 dark:text-slate-50">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-6 sm:p-8 space-y-5">
        <div className="space-y-2">
          <p className="font-mono text-xs font-semibold uppercase tracking-wide text-emerald-700 dark:text-emerald-400">
            404 Not Found
          </p>
          <h1 className="text-2xl font-semibold">Halaman tidak ditemukan</h1>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Tautan yang Anda buka tidak tersedia atau sudah dipindahkan. Kembali ke beranda atau masuk ke akun CLING Anda.
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <Link
            href="/"
            className="inline-flex items-center min-h-[44px] px-4 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-medium transition-colors duration-150"
          >
            Ke Beranda
          </Link>
          <Link
            href="/login"
            className="inline-flex items-center min-h-[44px] px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-600 text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 text-sm font-medium transition-colors duration-150"
          >
            Masuk
          </Link>
        </div>
      </div>
    </main>
  )
}
