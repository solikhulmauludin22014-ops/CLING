'use client'

import { useEffect } from 'react'

interface GlobalErrorProps {
  error: Error & { digest?: string }
  reset: () => void
}

export default function GlobalError({ error, reset }: GlobalErrorProps) {
  useEffect(() => {
    console.error('Unhandled global error:', error)
  }, [error])

  return (
    <html lang="id">
      <body className="min-h-screen flex items-center justify-center px-4 py-12 bg-slate-50 text-slate-900 font-sans antialiased">
        <main className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 space-y-5">
          <div className="space-y-2">
            <p className="font-mono text-xs font-semibold uppercase tracking-wide text-red-700">
              Application Error
            </p>
            <h1 className="text-xl font-semibold">Aplikasi tidak dapat dimuat</h1>
            <p className="text-sm text-slate-600">
              Terjadi kendala tak terduga pada aplikasi CLING. Tekan tombol di bawah untuk memuat ulang sesi.
            </p>
          </div>
          <button
            type="button"
            onClick={reset}
            className="min-h-[44px] px-4 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-medium"
          >
            Muat Ulang Aplikasi
          </button>
        </main>
      </body>
    </html>
  )
}
