export interface StudentData {
  id: string
  name: string
  email: string
  nis: string
  kelas: string
  total_submissions: number
  total_points: number
  average_score: number
  highest_score: number
  latest_submission: string | null
  daily_score: number
  daily_submissions: number
  daily_highest_score: number
}

export interface Material {
  id: string
  teacher_id: string
  teacher_name?: string
  title: string
  description?: string
  file_name: string
  file_url: string
  file_type: 'pdf' | 'ppt' | 'pptx'
  file_size: number
  category?: string
  created_at: string
  updated_at: string
}

export interface ExamQuestion {
  id?: string
  order_number: number
  instruction_text: string
  dirty_code_template: string
}

export interface ExamRecord {
  id: string
  title: string
  exam_type: 'pretest' | 'posttest'
  duration_minutes: number
  is_active: boolean
  created_at?: string
  questions?: ExamQuestion[]
}

export interface ExamScoreRow {
  exam_id: string
  exam_title: string
  exam_type: 'pretest' | 'posttest'
  student_id: string
  student_name: string
  nis: string
  kelas: string
  final_score: number
  submitted_at: string | null
  answer_scores: Array<{ order_number: number; answer_score: number }>
  total_questions: number
}

export interface ExamFormState {
  title: string
  exam_type: 'pretest' | 'posttest'
  duration_minutes: number
  is_active: boolean
  questions: ExamQuestion[]
}

export type ConfirmAction =
  | { kind: 'logout' }
  | { kind: 'deleteStudent'; student: StudentData }
  | { kind: 'bulkDeleteStudents'; ids: string[] }
  | { kind: 'resetStudentProgress'; student: StudentData }
  | { kind: 'resetAllProgress' }
  | { kind: 'deleteMaterial'; material: Material }
  | { kind: 'deleteExam'; exam: ExamRecord }
  | { kind: 'resetExamProgress'; row: ExamScoreRow }

export const ALLOWED_MATERIAL_EXTS = new Set(['.pdf', '.ppt', '.pptx'])
export const ALLOWED_MATERIAL_MIMES = new Set([
  'application/pdf',
  'application/vnd.ms-powerpoint',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'application/octet-stream',
  '',
])

export function isSafeHttpUrl(url: string): boolean {
  try {
    const parsed = new URL(url)
    return parsed.protocol === 'https:' || parsed.protocol === 'http:'
  } catch {
    return false
  }
}

// Neutralize spreadsheet formula triggers (=, +, -, @, tab, CR) on exported string cells.
export function safeSpreadsheetCell(value: unknown): string {
  const str = String(value ?? '')
  return /^[=+\-@\t\r]/.test(str) ? `'${str}` : str
}

export function formatWibDate(iso: string | null | undefined, lang: 'id' | 'en', withTime = false): string {
  if (!iso) return '-'
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return '-'
  return new Intl.DateTimeFormat(lang === 'id' ? 'id-ID' : 'en-US', {
    timeZone: 'Asia/Jakarta',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    ...(withTime ? { hour: '2-digit', minute: '2-digit', hour12: false } : {}),
  }).format(date)
}

export function getWibFileStamp(date: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date)
  const year = parts.find((p) => p.type === 'year')?.value || '2026'
  const month = parts.find((p) => p.type === 'month')?.value || '01'
  const day = parts.find((p) => p.type === 'day')?.value || '01'
  return `${day}-${month}-${year}`
}

export function getGradeInfo(
  score: number,
  isDark: boolean,
  tr: (id: string, en: string) => string
): { label: string; badge: string } {
  if (score >= 8.0) {
    return {
      label: tr('Sangat Terampil', 'Excellent'),
      badge: isDark
        ? 'bg-emerald-950 text-emerald-300 border-emerald-800'
        : 'bg-emerald-50 text-emerald-800 border-emerald-200',
    }
  }
  if (score >= 6.0) {
    return {
      label: tr('Terampil', 'Skilled'),
      badge: isDark
        ? 'bg-sky-950 text-sky-200 border-sky-800'
        : 'bg-sky-50 text-sky-900 border-sky-200',
    }
  }
  if (score >= 4.0) {
    return {
      label: tr('Cukup Terampil', 'Fair'),
      badge: isDark
        ? 'bg-amber-950 text-amber-200 border-amber-800'
        : 'bg-amber-50 text-amber-900 border-amber-200',
    }
  }
  if (score > 0) {
    return {
      label: tr('Perlu Pendampingan', 'Needs Practice'),
      badge: isDark
        ? 'bg-red-950 text-red-200 border-red-800'
        : 'bg-red-50 text-red-800 border-red-200',
    }
  }
  return {
    label: tr('Belum Analisis', 'No Submissions'),
    badge: isDark
      ? 'bg-slate-900 text-slate-300 border-slate-700'
      : 'bg-slate-100 text-slate-700 border-slate-200',
  }
}
