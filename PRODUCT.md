# CLING (Clean Learning Integrated Gateway)

## Product Summary

CLING is a classroom web platform for learning Python Clean Code (PEP 8 and Pylint) built for vocational high school (SMK) students and teachers. Students write and execute Python code in the browser, receive structured Clean Code analysis and line-by-line improvement suggestions, study course materials, complete timed pretest/posttest exams, and track progress on class leaderboards. Teachers monitor per-student and class performance, manage exam questions, review exam scores, upload learning materials, and export reports.

## Primary Users

- **Students (Siswa):** Learn Python fundamentals and PEP 8 habits in school labs or on mobile devices. Need immediate execution feedback, plain-language explanations of Pylint codes, distraction-free exam mode, and clear progress visibility.
- **Teachers (Guru):** Supervise multiple classes (X, XI, XII). Need accurate daily and cumulative class metrics, reliable pretest/posttest management, spreadsheet exports, and fast identification of students who need help.

## Core Surfaces & Modes

- **Landing (`/`) [Persuade]:** Introduces CLING directly with an honest preview of Python Clean Code scoring and clear paths to sign in or register.
- **Authentication (`/login`, `/register`, `/lupa-password`, `/reset-password`) [Operate]:** Fast, accessible sign-in and account recovery with explicit role handling for students and teachers.
- **Student Workspace (`/siswa/compiler`, `/siswa/materi`, `/siswa/ujian`, `/siswa/leaderboard`, `/siswa/profile`, `/exams/[id]`) [Operate]:** Distraction-free Python editor, real Pylint breakdown, course files, timed exams, and class ranking.
- **Teacher Workspace (`/guru/dashboard`, `/guru/profile`) [Operate]:** Class monitoring, daily/overall scores, material uploads, exam builder, and exam score analytics.

## Technical Stack

- **Frontend:** Next.js 16 (App Router), React 18, TypeScript, Tailwind CSS
- **Backend:** Next.js Route Handlers, Supabase Auth & PostgreSQL, FastAPI Python execution/Pylint service (`python_service/`)
- **Timezone:** `Asia/Jakarta` (WIB, UTC+7)
- **Languages:** Indonesian (`id`, default) and English (`en`)
