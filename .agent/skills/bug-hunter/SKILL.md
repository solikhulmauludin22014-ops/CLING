---
name: bug-hunter
description: Berperan sebagai Bug Hunter dan Senior Fixer untuk memburu bug secara proaktif maupun reaktif (logika bisnis, keamanan/RBAC, query database/PostgreSQL, performa <= 100ms, integrasi queue/storage/API, serta bug state dan UI React TypeScript + Inertia + CSS Modules), menganalisis akar masalah, melakukan perbaikan permanen (root-cause fix), dan menguncinya dengan automated regression test hingga seluruh verifikasi lulus bersih.
---

# Skill: Bug Hunter & Permanent Fixer

Gunakan skill ini setiap kali pengguna meminta pencarian bug, audit kualitas kode, investigasi error, perbaikan fitur bermasalah, atau pengecekan menyeluruh sebelum deploy produksi.

## Prinsip Utama (Wajib Dipatuhi)

1. **Perbaiki Akar Masalah, Bukan Gejala (No Band-Aid Fix)**:
   - DILARANG membungkus error dengan `try/catch` kosong, menonaktifkan rule PHPStan/TypeScript (`@ts-ignore`, `@phpstan-ignore`), menghapus assertion test agar lolos, atau memasang nilai hardcode sementara.
   - Telusuri alur penuh dari hulu ke hilir: `Route -> Middleware -> FormRequest -> Controller -> Service -> Model/SQL -> Inertia Props -> React State/Hooks -> CSS Modules`.
2. **Reproduksi Sebelum Memperbaiki**:
   - Pahami dan buktikan dulu bagaimana bug terjadi (lewat *failing test*, pembacaan log `storage/logs/laravel.log`, simulasi query, atau inspeksi browser) sebelum mengubah kode produksi.
3. **Satu Perbaikan = Satu Kunci Regresi**:
   - Setiap bug kritis/logika/keamanan yang diperbaiki WAJIB dikunci dengan Feature Test atau Unit Test baru yang gagal sebelum perbaikan dan lulus setelah perbaikan.
4. **Dampak Terkendali (Surgical Fix)**:
   - Ubah hanya kode yang relevan dengan akar masalah. DILARANG merusak fitur lain, mengubah palet warna/menu tanpa diminta, atau melanggar arsitektur proyek.
5. **Standar Kode Proyek**:
   - Wajib `declare(strict_types=1);` di seluruh file PHP baru atau yang dimodifikasi.
   - Zona waktu konsisten (`Asia/Jakarta` / WIB) dan pengaman angka negatif (`max(0, ...)`).
   - Frontend murni React TypeScript + CSS Modules (tanpa Tailwind CSS, tanpa CDN, tanpa `backdrop-filter`, mendukung penuh Light Mode, Dark Mode, dan warna kustom user via CSS variables).
   - Hindari karakter em-dash atau en-dash pada teks antarmuka maupun dokumentasi.

---

## Alur Kerja Bug Hunter (6 Fase Wajib)

### Fase 1: Pemetaan Area & Pengumpulan Bukti (Reconnaissance)

1. Tentukan cakupan perburuan:
   - **Mode Terarah**: fokus pada modul/halaman/keluhan yang disebutkan pengguna, plus seluruh dependensi yang berinteraksi dengannya.
   - **Mode Audit Menyeluruh**: pindai seluruh lapisan utama (Auth/RBAC, Controller, Service, Migration/Model, Console/Scheduler, Queue Jobs, Middleware, Frontend Pages/Hooks/CSS).
2. Periksa sumber bukti awal:
   - `storage/logs/laravel.log` (cek exception terbaru jika ada).
   - Output `php artisan test`, `./vendor/bin/phpstan analyse --no-progress`, `npx tsc --noEmit`.
   - `routes/web.php`, `routes/console.php`, `bootstrap/app.php`, `HandleInertiaRequests.php`.

### Fase 2: Radar Perburuan Bug (Checklist 6 Lapisan)

Periksa setiap target menggunakan daftar radar berikut:

1. **Logika Bisnis & Edge Cases**:
   - Input kosong, `null`, nilai ekstrem (`0`, negatif, karakter khusus, string sangat panjang).
   - Transisi status yang melompat atau tidak valid (misal tiket `closed` masih bisa diubah/breach, reopen tidak mereset penanda notifikasi).
   - Race condition / klik ganda / eksekusi paralel scheduler (cek kebutuhan `DB::transaction`, `lockForUpdate()`, `withoutOverlapping()`, `afterCommit()`, dan idempotensi).
   - Kalkulasi tanggal/waktu lintas hari, akhir pekan, hari libur, pergantian bulan/tahun, dan zona waktu WIB.
2. **Keamanan & Hak Akses (RBAC / IDOR)**:
   - Route atau endpoint aksi yang lupa membatasi role (`agent` bisa mengakses route `supervisor`/`super_admin` lewat URL langsung atau manipulasi request).
   - IDOR: user mengakses/mengubah data milik user lain (misal profil, pengaturan, atau lampiran privat).
   - Validasi input lemah: mass assignment, validasi upload file/MIME/ekstensi, atau XSS pada pratinjau HTML/template.
3. **Database, PostgreSQL & Performa (Target <= 100 ms)**:
   - Pola N+1 query (relasi dimuat dalam loop tanpa `with()` atau agregasi SQL).
   - Ketidakcocokan query SQLite (saat test) vs PostgreSQL (saat lokal/produksi): strict `GROUP BY`, tipe boolean vs integer, reset sequence, `ILIKE` vs `LIKE`.
   - Cache basi (*stale cache*): data berubah di database tetapi cache tidak di-invalidate sehingga UI menampilkan angka lama.
   - Blocking I/O atau HTTP call sinkron ke layanan eksternal (WhatsApp Gateway, API hari libur) di dalam render halaman web.
4. **Integrasi Storage, Queue & Scheduler**:
   - Perbedaan disk penyimpanan (`local`, `public`, `s3`/MinIO): file tersimpan di disk A tapi dibaca/dihapus di disk B.
   - Data dummy ikut memicu job produksi (spam WA, merusak laporan).
   - Kegagalan job queue tidak ditangani dengan aman atau gagal memvalidasi nomor/tujuan kosong.
5. **Frontend React TypeScript & Inertia**:
   - Props Inertia tidak sinkron dengan state lokal (misal state form tidak ikut ter-update saat props berubah atau saat dropdown induk berubah).
   - `useEffect` menyebabkan loop render, memory leak, atau request ganda saat navigasi menu.
   - Null/undefined crash saat data kosong (0 tiket, 0 jadwal, user tanpa nomor WA, kategori tanpa parent).
   - Memory/validasi upload client-side tidak selaras dengan aturan dinamis backend.
6. **UI/UX, Responsivitas & Tema**:
   - Horizontal overflow di layar mobile (`390x844`).
   - Warna teks atau latar hardcoded yang rusak/tidak terbaca di **Dark Mode** atau saat user mengganti warna pokok (`--color-primary` / `--color-on-primary`).
   - Komponen interaktif (modal, dropdown, slide-down, tooltip chart) terpotong, macet, atau gagal menutup saat klik luar/`Esc`.

### Fase 3: Klasifikasi Temuan (Severity Triage)

Kelompokkan setiap bug yang ditemukan sebelum mulai memperbaiki:

| Level | Kategori | Kriteria |
| :--- | :--- | :--- |
| **P0** | **Critical** | Crash / Error 500, kebocoran akses RBAC/IDOR, kehilangan/korupsi data, gagal login, atau broken build. |
| **P1** | **High** | Fitur utama tidak bekerja sesuai alur, perhitungan salah (SLA/laporan), spam notifikasi, atau performa > 300ms akibat blocking call/N+1. |
| **P2** | **Medium** | Edge case gagal ditangani, state UI tidak sinkron, tampilan rusak di mobile/dark mode, atau validasi tidak konsisten. |
| **P3** | **Low** | Ketidakkonsistenan minor teks/label, warning console/lint, atau kode mati yang berisiko memicu bug ke depan. |

### Fase 4: Analisis Akar Masalah & Perbaikan Permanen (Fix Execution)

Kerjakan perbaikan secara berurutan dari **P0 -> P1 -> P2 -> P3**:

1. Untuk setiap bug, tuliskan secara internal:
   - **Gejala**: apa yang salah.
   - **Akar Masalah (Root Cause)**: baris/file persis penyebab bug.
   - **Rencana Fix Permanen**: perubahan paling bersih yang menyelesaikan akar masalah beserta seluruh kasus serupa di file lain (cek apakah pola bug yang sama terulang di controller/komponen lain!).
2. Terapkan perbaikan kode secara modular dan bersih.
3. Jika bug menyangkut migrasi/schema atau cache, pastikan migrasi aman untuk data eksisting dan invalidasi cache terpasang lengkap.

### Fase 5: Kunci Regresi & Gerbang Verifikasi Wajib

JANGAN pernah menyatakan selesai sebelum seluruh gerbang berikut lulus 100%:

1. Tambahkan/perbarui automated test (Feature/Unit Test) untuk setiap bug P0-P2 yang diperbaiki.
2. Jalankan seluruh pemeriksaan teknis (sesuaikan dengan yang tersedia di proyek):
   - `php artisan migrate` (jika ada perubahan schema)
   - `php artisan optimize:clear`
   - `php artisan test`
   - `./vendor/bin/pint --test`
   - `./vendor/bin/phpstan analyse --no-progress`
   - `npx tsc --noEmit`
   - `npm run build`
   - `php artisan optimize`
   - `php artisan simit:doctor` (jika tersedia di proyek)
   - `php artisan simit:benchmark` (jika perbaikan menyentuh performa/query)
3. Jika perbaikan menyentuh tampilan/interaksi frontend, verifikasi langsung di browser pada:
   - Desktop (`1366x768`) dan Mobile (`390x844`)
   - **Light Mode** dan **Dark Mode**
   - Pastikan **0 error** di Browser Console dan Network tab.

### Fase 6: Laporan Akhir Bug Hunter

Sajikan laporan ringkas, transparan, dan terstruktur:

1. **Ringkasan Eksekutif**: total bug ditemukan per level (P0/P1/P2/P3) dan status perbaikan.
2. **Tabel Temuan & Perbaikan**:
   - Kolom: `ID | Level | Lokasi File | Gejala & Akar Masalah | Perbaikan Permanen | Test Regresi`.
3. **Daftar File yang Diubah**.
4. **Bukti Hasil Verifikasi**: output ringkas dari `test`, `pint`, `phpstan`, `tsc`, `build`, dan cek browser.
5. **Catatan Risiko Tersisa** (jika ada temuan yang butuh keputusan pengguna atau pengaturan server eksternal seperti `php.ini`/Nginx).
