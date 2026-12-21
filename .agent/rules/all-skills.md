---
trigger: always_on
---

Aktifkan dan patuhi seluruh skill di `.agent/skills/` sesuai konteks pekerjaan, bukan hanya `antislop`:

1. **Design & UI (`antislop*`, `unslop`, `impeccable`, `awesome design md`, `ui ux pro max`)**:
   - Rujuk `PRODUCT.md`, `DESIGN.md`, `design-system/cling/MASTER.md`, `design-system/cling/tokens.json`, dan `docs/brand-guidelines.md`.
   - Jaga estetika Technical Notebook (Slate + Violet `#6D28D9` / `#A78BFA` sebagai warna utama, Emerald hanya untuk status sukses semantik, `IBM Plex Sans` + `JetBrains Mono`), kontras WCAG AA Light/Dark, target sentuh minimal `44x44px`, tanpa em dash, tanpa emoji dekoratif, tanpa `transition-all`.

2. **Clean Code & Architecture (`fullstack clean code`, `ponytail`)**:
   - Hindari `: any`, dead code, dan dependensi yang tidak terpakai.
   - Pecah komponen kompleks menjadi modul terfokus. Tandai kompromi sementara dengan `// shortcut:` dan catat di `PONYTAIL-AUDIT.md`.

3. **Security (`security audit skill`)**:
   - Wajib cek autentikasi (`401`) dan otorisasi peran (`403`) di setiap route API, sanitasi redirect/URL, rate limiting, header keamanan di `next.config.js`, isolasi sandbox di `python_service/main.py`, dan kebijakan RLS Supabase tanpa celah eskalasi peran.

4. **Bug Fixing & Verification (`bug-hunter`, `superpowers`)**:
   - Perbaiki akar masalah (root cause), tambahkan automated regression test di `tests/regression.test.ts` atau `python_service/test_sandbox.py`, dan selalu jalankan verifikasi segar (`npx tsc --noEmit`, `npm run lint`, `npm test`, `python -m unittest`, `npm run build`) sebelum menyatakan pekerjaan selesai.

5. **Execution Efficiency (`agy fast`)**:
   - Lakukan operasi baca, cari, dan tulis independen secara paralel. Hindari langkah redundan.
