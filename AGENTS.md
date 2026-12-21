# AGENTS.md

Panduan kerja agen untuk repositori CLING (Clean Learning Integrated Gateway). Setiap perubahan kode, UI, API, database, dan dokumentasi wajib mengikuti dokumen acuan serta seluruh 16 skill di `.agent/skills/`.

## Project Anchors

- Product vision and UX principles: `PRODUCT.md`
- Visual design system (9-section Stitch format): `DESIGN.md`
- Master design system tokens and components: `design-system/cling/MASTER.md`, `design-system/cling/tokens.json`, `design-system/cling/tokens.css`
- Brand identity and copywriting rules: `docs/brand-guidelines.md`
- Security posture and remediation log: `SECURITY-AUDIT.md`
- Codebase lean audit and shortcut debt ledger: `PONYTAIL-AUDIT.md`

## Skill Routing Matrix (All 16 Skills)

### 1. Design, UI, Layout, Accessibility, and Copy
- `antislop` + `antislop-ui` + `antislop-layoutmobile` + `antislop-copywriting` + `antislop-human` + `antislop-code`:
  - Patuhi aturan di `.agent/rules/antislop.md` pada setiap perubahan UI, teks, dan komentar kode.
  - Dilarang memakai em dash, emoji dekoratif, kata promosi generik AI, `transition-all`, atau animasi loop tanpa henti.
  - Pertahankan kontras WCAG AA (`>= 4.5:1` teks normal, `>= 3:1` komponen UI), target sentuh minimal `44x44px`, keyboard navigation (`Escape` untuk modal/drawer), dan tanpa overflow horizontal pada viewport mobile (`375px`).
- `unslop`:
  - Selaraskan tata letak, hierarki visual, dan dial estetika (`ENERGY 2 / RHYTHM 2 / MOTION 1`) dengan `PRODUCT.md` dan `DESIGN.md`.
- `impeccable`:
  - Pastikan semua state nyata tersedia (loading, empty, error dengan tombol retry, sukses), tipografi `tabular-nums` untuk angka/skor, dan permukaan terang/gelap yang konsisten.
- `awesome design md`:
  - Jaga `DESIGN.md` tetap terstruktur dalam 9 bagian standar Stitch saat menambah komponen atau token baru.
- `ui ux pro max`:
  - Jadikan `design-system/cling/MASTER.md`, `tokens.json`, `tokens.css`, dan `docs/brand-guidelines.md` sebagai sumber tunggal token desain dan panduan brand.

### 2. Engineering, Clean Code, and Bug Hunting
- `fullstack clean code`:
  - Jaga komponen tetap modular dan fokus (hindari file monolitik), gunakan TypeScript ketat tanpa `: any`, pisahkan helper murni agar mudah diuji, dan hindari pemborosan query/render.
- `bug-hunter`:
  - Setiap temuan bug harus diperbaiki pada akar masalahnya (root-cause fix), lalu dikunci dengan automated regression test di `tests/regression.test.ts` atau `python_service/test_sandbox.py`.
- `ponytail`:
  - Pertahankan kode tetap ramping, hapus dead code dan dependensi tanpa impor, hindari abstraksi spekulatif, dan catat setiap kompromi sementara dengan tag `// shortcut:` lalu lacak di `PONYTAIL-AUDIT.md`.

### 3. Security
- `security audit skill`:
  - Validasi autentikasi (`401`) dan otorisasi peran (`403` untuk rute `guru`) di setiap API route.
  - Gunakan sanitasi redirect (`sanitizeRedirectPath`), perbandingan token constant-time (`safeTokenCompare`), pembatasan ukuran payload dan rate limit (`lib/utils/rateLimit.ts`), serta proteksi sandbox AST dan isolasi proses di `python_service/main.py`.
  - Pastikan migrasi RLS Supabase mencegah eskalasi peran (`supabase/FIX_RLS_PRIVILEGE_ESCALATION.sql`) dan jangan pernah membocorkan rahasia atau detail error database ke klien.

### 4. Process, Verification, and Execution Efficiency
- `superpowers`:
  - Gunakan alur debugging sistematis, tulis regression test untuk perbaikan penting, dan terapkan aturan verifikasi sebelum klaim selesai: jalankan perintah verifikasi segar setelah edit terakhir sebelum melaporkan status lulus.
- `agy fast`:
  - Batch pembacaan file, pencarian, dan penulisan paralel dalam satu giliran. Hindari polling berulang atau inspeksi berlebih pada file yang sudah dipahami.

## Verification Commands

Jalankan seluruh perintah berikut setelah perubahan akhir:

```bash
npx tsc --noEmit
npm run lint
npm test
python -m unittest -v python_service/test_sandbox.py
npm run build
```
