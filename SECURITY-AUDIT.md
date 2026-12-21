# Security Audit Report (CLING)

Audit defensif berbasis source code untuk platform CLING (Next.js App Router + Supabase + FastAPI Python runner). Laporan ini merangkum temuan terkonfirmasi yang sudah diperbaiki serta langkah validasi operasional yang harus dijalankan di lingkungan deployment.

## 1. Trust Boundaries

1. **Browser -> Next.js App Router & API Routes**: seluruh input user, parameter query, payload kode Python, dan header redirect dianggap tidak tepercaya.
2. **Next.js API -> Supabase (Anon + Service Role)**: kontrol akses ditegakkan di dua lapis, yaitu pengecekan sesi & role pada route handler serta Row Level Security (RLS) di PostgreSQL.
3. **Next.js API -> Python FastAPI Service (`python_service/main.py`)**: komunikasi dilindungi shared secret (`X-API-Secret` dengan `hmac.compare_digest`), batas payload 50 KB, AST safety filter, serta subprocess terisolasi dengan batas waktu dan memori.

## 2. Confirmed Findings Fixed

| ID | Severity | Finding | Remediation Applied |
|---|---|---|---|
| SEC-01 | Critical | Unauthenticated debug route `app/api/debug/check-data/route.ts` memaparkan data user dan submission tanpa auth. | Route dihapus permanen. |
| SEC-02 | Critical | Hardcoded teacher registration token di `app/api/auth/register/route.ts` memungkinkan siapa saja mendaftar sebagai `guru`. | Diganti ke `process.env.TEACHER_REGISTRATION_TOKEN` dengan `safeTokenCompare` (constant-time) + rollback akun auth jika insert profil gagal. |
| SEC-03 | Critical | Kebijakan RLS di `supabase/schema.sql` mengizinkan user memperbarui kolom `role` pada tabel `profiles` (self-escalation ke `guru`), serta kebijakan `FOR ALL USING (true)` pada `leaderboard`. | Dibuat migrasi idempoten `supabase/FIX_RLS_PRIVILEGE_ESCALATION.sql` yang mengunci kolom `role`, menghapus kebijakan permisif `leaderboard`, membatasi `SELECT` hanya untuk `authenticated`, dan mengunci `search_path = public` pada fungsi `SECURITY DEFINER`. |
| SEC-04 | Critical | Sandbox runner Python di `python_service/main.py` mengekspos `__import__` asli di scope eksekusi serta kurang memfilter import/atribut berbahaya. | Diperkeras dengan AST checker `check_code_safety` (blokir import berbahaya, builtin berbahaya, dan akses dunder sensitif), scope eksekusi terisolasi tanpa bocoran `_original_import`, serta perbandingan secret `hmac.compare_digest`. |
| SEC-05 | High | Missing auth/RBAC pada `GET /api/guru/exams`, `GET /api/exams/[id]`, `POST /api/compiler/execute`, `POST /api/compiler/analyze`, dan `GET /api/leaderboard`. | Semua endpoint tersebut kini mewajibkan sesi valid (`401`), pengecekan peran `guru` (`403`) untuk rute guru, dan pengecekan `is_active` untuk soal siswa. |
| SEC-06 | High | Open redirect pada `app/auth/callback/route.ts` dan `app/auth/confirm/route.ts` via parameter `next`. | Ditambahkan `sanitizeRedirectPath` di `lib/utils/security.ts` yang hanya menerima path relatif aman. |
| SEC-07 | Medium | Tidak ada rate limiting pada endpoint registrasi dan eksekusi/analisis kode Python, serta tidak ada batas ukuran kode di endpoint compiler. | Ditambahkan `lib/utils/rateLimit.ts` (10 req/15 menit untuk register, 30 req/menit per user untuk execute & analyze) dan batas payload 50 KB. |
| SEC-08 | Medium | Formula injection pada ekspor Excel di dashboard guru dan tautan materi tanpa validasi protokol URL. | Ditambahkan `safeSpreadsheetCell` (menetralkan awalan `=`, `+`, `-`, `@`, tab, CR) dan `isSafeHttpUrl` (hanya `http:` / `https:`) di `components/guru/types.ts`. |
| SEC-09 | Medium | Header keamanan HTTP belum dikonfigurasi di `next.config.js` dan detail error database sempat dikembalikan ke klien di `submit-answer`. | Ditambahkan `CSP`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`, dan `HSTS` di `next.config.js`; pesan error database generik dikembalikan ke klien. |

## 3. Needs Validation (Deployment Action Items)

Item berikut memerlukan eksekusi di lingkungan target (Supabase / hosting) karena tidak dapat diterapkan secara otomatis dari repositori lokal:

1. **Migrasi RLS Supabase (Selesai Dijalankan)**: `supabase/FIX_RLS_PRIVILEGE_ESCALATION.sql` sudah dieksekusi dan berhasil di Supabase SQL Editor. Policy aktif pada `profiles` dan `leaderboard` kini menolak eskalasi peran `role` dan akses tulis langsung ke `leaderboard` dari klien.
2. **Konfigurasi Environment Variables Produksi**:
   - Set `TEACHER_REGISTRATION_TOKEN` dengan secret acak minimal 32 karakter (registrasi guru akan menolak permintaan jika variabel ini kosong).
   - Set `PYTHON_API_SECRET` yang identik pada Next.js dan layanan FastAPI `python_service`.
   - Set `ALLOWED_ORIGINS` pada `python_service` hanya ke origin frontend resmi (jangan `*`).
3. **Distributed Rate Limiting (Multi-Region Scale)**: `lib/utils/rateLimit.ts` saat ini menggunakan bucket in-memory per instance. Jika trafik berjalan di banyak region/instance paralel, migrasikan backend rate limit ke Upstash Redis.
4. **CSP Tightening**: `Content-Security-Policy` saat ini masih mengizinkan `'unsafe-inline'` untuk kompatibilitas skrip anti-FOUC tema Next.js; evaluasi penggunaan nonce berbasis middleware jika diperlukan kebijakan CSP ketat.
