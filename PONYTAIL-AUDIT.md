# Ponytail Audit & Debt Ledger (CLING)

Ringkasan audit keringkasan repositori (prinsip Ponytail: hapus beban tanpa nilai, jaga modularitas, dan catat kompromi teknis secara transparan).

## 1. Bloat & Dead Code Removed

- **Unused npm dependencies removed (`package.json`)**:
  - `axios` (0 impor di seluruh `app/`, `components/`, `lib/`).
  - `@supabase/auth-helpers-nextjs` (0 impor; proyek sudah menggunakan `@supabase/ssr`).
- **Dead routes & variables removed**:
  - Menghapus `app/api/debug/check-data/route.ts` (endpoint debug tanpa auth).
  - Menghapus variabel tidak terpakai `allMaterialsDone` di `app/api/exams/status/route.ts`.
  - Menghapus dead helper/commentary generik di `lib/services/CleanCodeAnalyzer.ts`.
- **Monolith decomposition**:
  - Memecah `app/guru/dashboard/page.tsx` menjadi koordinator ramping + modul terfokus di `components/guru/` (`types.ts`, `StudentsTab.tsx`, `ExamsTab.tsx`, `MaterialsTab.tsx`, `ExamFormModal.tsx`).
  - Menyatukan navigasi siswa ke `components/StudentShell.tsx` agar sidebar, drawer mobile, dan keyboard handling tidak diduplikasi antar halaman siswa.
  - Menghapus seluruh penggunaan `: any` pada route API ujian guru (`app/api/guru/exams/route.ts`, `app/api/guru/exams/[id]/route.ts`).

## 2. Active Shortcut Ledger (`// shortcut:`)

Daftar kompromi terukur yang sengaja dipilih agar implementasi tetap ringan dan langsung jalan, beserta pemicu kapan harus ditingkatkan:

| Location | Shortcut | Upgrade Trigger |
|---|---|---|
| `lib/utils/rateLimit.ts:1` | Bucket rate limit in-memory (maks 5.000 key) per instance serverless/server; reset saat cold start. | Upgrade ke Redis/Upstash saat aplikasi di-scale ke banyak instance/region atau menghadapi trafik spam terdistribusi. |

## 3. Known Environment / Tooling Notes

- **Next.js 16 middleware deprecation warning**: `middleware.ts` masih memakai konvensi middleware Next.js; migrasi ke `proxy.ts` direkomendasikan ketika menaikkan versi Next.js berikutnya.
- **Python local `.venv`**: virtualenv lama di repositori menunjuk ke interpreter path mesin lain (`C:\Users\hp\...`). Untuk pengujian lokal yang konsisten, gunakan `python -m unittest -v test_sandbox.py` dengan Python sistem atau buat ulang `.venv` baru dan pasang `python_service/requirements.txt`.
