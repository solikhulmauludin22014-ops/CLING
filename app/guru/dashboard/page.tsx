'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { useTheme } from '@/lib/context/ThemeContext'
import { useLanguage } from '@/lib/context/LanguageContext'
import ThemeToggle from '@/components/ThemeToggle'
import StudentsTab from '@/components/guru/StudentsTab'
import ExamsTab from '@/components/guru/ExamsTab'
import MaterialsTab from '@/components/guru/MaterialsTab'
import ExamFormModal from '@/components/guru/ExamFormModal'
import {
  ALLOWED_MATERIAL_EXTS,
  ALLOWED_MATERIAL_MIMES,
  ConfirmAction,
  ExamFormState,
  ExamRecord,
  ExamScoreRow,
  formatWibDate,
  getWibFileStamp,
  Material,
  safeSpreadsheetCell,
  StudentData,
} from '@/components/guru/types'

export default function GuruDashboard() {
  const { theme } = useTheme()
  const { language } = useLanguage()
  const isDark = theme === 'dark'
  const tr = useCallback((id: string, en: string) => (language === 'id' ? id : en), [language])

  const [userName, setUserName] = useState('Guru')
  const [activeTab, setActiveTab] = useState<'students' | 'materials' | 'exams'>('students')
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  const [students, setStudents] = useState<StudentData[]>([])
  const [studentsLoading, setStudentsLoading] = useState(true)
  const [studentsError, setStudentsError] = useState<string | null>(null)

  const [materials, setMaterials] = useState<Material[]>([])
  const [materialsLoading, setMaterialsLoading] = useState(false)
  const [materialsError, setMaterialsError] = useState<string | null>(null)
  const [materialsLoaded, setMaterialsLoaded] = useState(false)

  const [exams, setExams] = useState<ExamRecord[]>([])
  const [examsLoading, setExamsLoading] = useState(false)
  const [examsError, setExamsError] = useState<string | null>(null)
  const [examScoreRows, setExamScoreRows] = useState<ExamScoreRow[]>([])
  const [examScoresLoading, setExamScoresLoading] = useState(false)
  const [examsLoaded, setExamsLoaded] = useState(false)

  const [searchTerm, setSearchTerm] = useState('')
  const [selectedKelas, setSelectedKelas] = useState<string>('all')
  const [selectedNIS, setSelectedNIS] = useState<string>('all')
  const [sortOrder, setSortOrder] = useState<string>('default')
  const [selectedStudentIds, setSelectedStudentIds] = useState<string[]>([])

  const [examSearchTerm, setExamSearchTerm] = useState('')
  const [selectedExamType, setSelectedExamType] = useState<'all' | 'pretest' | 'posttest'>('all')
  const [selectedExamKelas, setSelectedExamKelas] = useState<string>('all')
  const [selectedExamNIS, setSelectedExamNIS] = useState<string>('all')
  const [examSortOrder, setExamSortOrder] = useState<'default' | 'score-high' | 'score-low'>('default')

  const [uploadForm, setUploadForm] = useState({ title: '', description: '', category: 'Umum' })
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [isUploading, setIsUploading] = useState(false)

  const [showExamModal, setShowExamModal] = useState(false)
  const [editingExamId, setEditingExamId] = useState<string | null>(null)
  const [savingExam, setSavingExam] = useState(false)
  const [examForm, setExamForm] = useState<ExamFormState>({
    title: '',
    exam_type: 'pretest',
    duration_minutes: 60,
    is_active: false,
    questions: [],
  })

  const [confirmAction, setConfirmAction] = useState<ConfirmAction | null>(null)
  const [actionBusy, setActionBusy] = useState(false)
  const [resetExamKey, setResetExamKey] = useState<string | null>(null)
  const [toast, setToast] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  const fileInputRef = useRef<HTMLInputElement>(null)
  const toastTimerRef = useRef<number | null>(null)

  const showToast = useCallback((text: string, type: 'success' | 'error' = 'success') => {
    if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current)
    setToast({ text, type })
    toastTimerRef.current = window.setTimeout(() => setToast(null), 4000)
  }, [])

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current)
    }
  }, [])

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      if (confirmAction) setConfirmAction(null)
      else if (showExamModal) setShowExamModal(false)
      else if (mobileMenuOpen) setMobileMenuOpen(false)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [confirmAction, showExamModal, mobileMenuOpen])

  const loadStudentData = useCallback(async () => {
    setStudentsLoading(true)
    setStudentsError(null)
    try {
      const response = await fetch('/api/guru/students')
      if (response.status === 401 || response.status === 403) {
        window.location.replace('/login')
        return
      }
      if (!response.ok) throw new Error(tr('Gagal memuat data siswa.', 'Failed to load student data.'))
      const data = await response.json()
      if (data.success && Array.isArray(data.students)) setStudents(data.students)
    } catch (err) {
      setStudentsError(
        err instanceof Error ? err.message : tr('Gagal memuat data siswa.', 'Failed to load student data.')
      )
    } finally {
      setStudentsLoading(false)
    }
  }, [tr])

  const loadMaterials = useCallback(async () => {
    setMaterialsLoading(true)
    setMaterialsError(null)
    try {
      const response = await fetch('/api/materials')
      if (!response.ok) throw new Error(tr('Gagal memuat daftar materi.', 'Failed to load materials.'))
      const data = await response.json()
      if (data.success && Array.isArray(data.materials)) setMaterials(data.materials)
      setMaterialsLoaded(true)
    } catch (err) {
      setMaterialsError(
        err instanceof Error ? err.message : tr('Gagal memuat daftar materi.', 'Failed to load materials.')
      )
    } finally {
      setMaterialsLoading(false)
    }
  }, [tr])

  const loadExamsAndScores = useCallback(async () => {
    setExamsLoading(true)
    setExamScoresLoading(true)
    setExamsError(null)
    try {
      const [examsRes, scoresRes] = await Promise.all([
        fetch('/api/guru/exams'),
        fetch('/api/guru/exams/scores'),
      ])
      if (examsRes.status === 401 || examsRes.status === 403) {
        window.location.replace('/login')
        return
      }
      if (!examsRes.ok || !scoresRes.ok) {
        throw new Error(tr('Gagal memuat data ujian dan nilai.', 'Failed to load exams and scores.'))
      }
      const [examsData, scoresData] = await Promise.all([examsRes.json(), scoresRes.json()])
      if (examsData.success && Array.isArray(examsData.exams)) setExams(examsData.exams)
      if (scoresData.success && Array.isArray(scoresData.exams)) {
        const flattened: ExamScoreRow[] = []
        scoresData.exams.forEach(
          (exam: {
            id: string
            title: string
            exam_type: 'pretest' | 'posttest'
            total_questions?: number
            submissions?: Array<{
              user_id: string
              student_name: string
              nis: string
              kelas: string
              final_score: number
              submitted_at: string | null
              answer_scores?: Array<{ order_number: number; answer_score: number }>
            }>
          }) => {
            ;(exam.submissions || []).forEach((sub) => {
              flattened.push({
                exam_id: exam.id,
                exam_title: exam.title,
                exam_type: exam.exam_type,
                student_id: sub.user_id,
                student_name: sub.student_name,
                nis: sub.nis || '-',
                kelas: sub.kelas || '-',
                final_score: Number(sub.final_score ?? 0),
                submitted_at: sub.submitted_at,
                answer_scores: sub.answer_scores || [],
                total_questions: Number(exam.total_questions ?? 0),
              })
            })
          }
        )
        setExamScoreRows(flattened)
      }
      setExamsLoaded(true)
    } catch (err) {
      setExamsError(
        err instanceof Error ? err.message : tr('Gagal memuat data ujian.', 'Failed to load exam data.')
      )
    } finally {
      setExamsLoading(false)
      setExamScoresLoading(false)
    }
  }, [tr])

  useEffect(() => {
    const loadInitial = async () => {
      try {
        const supabase = createClient()
        const { data: { user } } = await supabase.auth.getUser()
        if (user) {
          const { data: profile } = await supabase
            .from('profiles')
            .select('name, full_name')
            .eq('id', user.id)
            .maybeSingle()
          const resolved =
            profile?.full_name ||
            profile?.name ||
            (user.user_metadata?.name as string | undefined) ||
            user.email?.split('@')[0] ||
            'Guru'
          setUserName(resolved)
        }
      } finally {
        await loadStudentData()
      }
    }
    loadInitial()
  }, [loadStudentData])

  useEffect(() => {
    if (activeTab === 'materials' && !materialsLoaded) loadMaterials()
    else if (activeTab === 'exams' && !examsLoaded) loadExamsAndScores()
  }, [activeTab, materialsLoaded, examsLoaded, loadMaterials, loadExamsAndScores])

  useEffect(() => {
    setSelectedStudentIds((prev) => prev.filter((id) => students.some((s) => s.id === id)))
  }, [students])

  const kelasOptions = useMemo(
    () => [...new Set(students.map((s) => s.kelas).filter((k) => k && k.trim() !== '' && k !== '-'))].sort(),
    [students]
  )
  const nisOptions = useMemo(
    () => [...new Set(students.map((s) => s.nis).filter((n) => n && n.trim() !== '' && n !== '-'))].sort(),
    [students]
  )
  const examKelasOptions = useMemo(
    () => [...new Set(examScoreRows.map((r) => r.kelas).filter((k) => k && k.trim() !== '' && k !== '-'))].sort(),
    [examScoreRows]
  )
  const examNisOptions = useMemo(
    () => [...new Set(examScoreRows.map((r) => r.nis).filter((n) => n && n.trim() !== '' && n !== '-'))].sort(),
    [examScoreRows]
  )

  const filteredStudents = useMemo(() => {
    const q = searchTerm.trim().toLowerCase()
    const list = students.filter((student) => {
      const matchesSearch =
        !q ||
        student.name.toLowerCase().includes(q) ||
        student.email.toLowerCase().includes(q) ||
        (student.nis || '').toLowerCase().includes(q) ||
        (student.kelas || '').toLowerCase().includes(q)
      return (
        matchesSearch &&
        (selectedKelas === 'all' || student.kelas === selectedKelas) &&
        (selectedNIS === 'all' || student.nis === selectedNIS)
      )
    })

    return [...list].sort((a, b) => {
      switch (sortOrder) {
        case 'score-high':
          return b.highest_score - a.highest_score
        case 'score-low':
          return a.highest_score - b.highest_score
        case 'avg-high':
          return b.average_score - a.average_score
        case 'avg-low':
          return a.average_score - b.average_score
        default:
          return 0
      }
    })
  }, [students, searchTerm, selectedKelas, selectedNIS, sortOrder])

  const filteredStats = useMemo(() => {
    const totalStudents = filteredStudents.length
    const totalSubmissions = filteredStudents.reduce((sum, s) => sum + s.total_submissions, 0)
    const classAverage =
      totalStudents > 0
        ? filteredStudents.reduce((sum, s) => sum + s.average_score, 0) / totalStudents
        : 0
    const highestScore =
      totalStudents > 0 ? Math.max(...filteredStudents.map((s) => s.highest_score)) : 0
    return { totalStudents, totalSubmissions, classAverage, highestScore }
  }, [filteredStudents])

  const filteredExamScoreRows = useMemo(() => {
    const q = examSearchTerm.trim().toLowerCase()
    const rows = examScoreRows.filter((row) => {
      const matchesSearch =
        !q ||
        row.student_name.toLowerCase().includes(q) ||
        row.exam_title.toLowerCase().includes(q) ||
        row.nis.toLowerCase().includes(q) ||
        row.kelas.toLowerCase().includes(q)
      return (
        matchesSearch &&
        (selectedExamType === 'all' || row.exam_type === selectedExamType) &&
        (selectedExamKelas === 'all' || row.kelas === selectedExamKelas) &&
        (selectedExamNIS === 'all' || row.nis === selectedExamNIS)
      )
    })

    return [...rows].sort((a, b) => {
      if (examSortOrder === 'score-high') return b.final_score - a.final_score
      if (examSortOrder === 'score-low') return a.final_score - b.final_score
      return 0
    })
  }, [examScoreRows, examSearchTerm, selectedExamType, selectedExamKelas, selectedExamNIS, examSortOrder])

  const toggleSelectAllVisible = () => {
    const allVisibleSelected =
      filteredStudents.length > 0 &&
      filteredStudents.every((student) => selectedStudentIds.includes(student.id))
    if (allVisibleSelected) {
      const visibleSet = new Set(filteredStudents.map((s) => s.id))
      setSelectedStudentIds((prev) => prev.filter((id) => !visibleSet.has(id)))
    } else {
      setSelectedStudentIds((prev) => [...new Set([...prev, ...filteredStudents.map((s) => s.id)])])
    }
  }

  const toggleSelectStudent = (id: string) => {
    setSelectedStudentIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    )
  }

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const lower = file.name.toLowerCase()
    const dotIdx = lower.lastIndexOf('.')
    const ext = dotIdx >= 0 ? lower.substring(dotIdx) : ''
    if (!ALLOWED_MATERIAL_EXTS.has(ext) || !ALLOWED_MATERIAL_MIMES.has(file.type)) {
      showToast(tr('Hanya file PDF, PPT, atau PPTX yang diizinkan.', 'Only PDF, PPT, or PPTX files are allowed.'), 'error')
      e.target.value = ''
      return
    }
    if (file.size > 50 * 1024 * 1024) {
      showToast(tr('Ukuran file maksimal 50 MB.', 'Maximum file size is 50 MB.'), 'error')
      e.target.value = ''
      return
    }
    setSelectedFile(file)
    if (!uploadForm.title.trim()) {
      setUploadForm((prev) => ({ ...prev, title: file.name.replace(/\.[^/.]+$/, '') }))
    }
  }

  const handleUploadMaterial = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedFile || !uploadForm.title.trim()) {
      showToast(tr('Pilih file dan isi judul materi terlebih dahulu.', 'Select a file and enter a title first.'), 'error')
      return
    }
    setIsUploading(true)
    try {
      const formData = new FormData()
      formData.append('file', selectedFile)
      formData.append('title', uploadForm.title.trim())
      formData.append('description', uploadForm.description.trim())
      formData.append('category', uploadForm.category.trim() || 'Umum')

      const response = await fetch('/api/materials', { method: 'POST', body: formData })
      const data = await response.json().catch(() => null)
      if (!response.ok || !data?.success) {
        throw new Error(data?.error || tr('Gagal mengunggah materi.', 'Failed to upload material.'))
      }

      setUploadForm({ title: '', description: '', category: 'Umum' })
      setSelectedFile(null)
      if (fileInputRef.current) fileInputRef.current.value = ''
      showToast(tr('Materi berhasil diunggah.', 'Material uploaded.'))
      await loadMaterials()
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : tr('Gagal mengunggah materi.', 'Failed to upload material.'),
        'error'
      )
    } finally {
      setIsUploading(false)
    }
  }

  const openCreateExamModal = () => {
    setEditingExamId(null)
    setExamForm({
      title: '',
      exam_type: 'pretest',
      duration_minutes: 60,
      is_active: false,
      questions: [{ order_number: 1, instruction_text: '', dirty_code_template: '' }],
    })
    setShowExamModal(true)
  }

  const openEditExamModal = (exam: ExamRecord) => {
    setEditingExamId(exam.id)
    setExamForm({
      title: exam.title,
      exam_type: exam.exam_type,
      duration_minutes: Math.max(1, Number(exam.duration_minutes || 60)),
      is_active: Boolean(exam.is_active),
      questions: (exam.questions || []).map((q, idx) => ({
        order_number: idx + 1,
        instruction_text: q.instruction_text || '',
        dirty_code_template: q.dirty_code_template || '',
      })),
    })
    setShowExamModal(true)
  }

  const handleSaveExam = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!examForm.title.trim()) {
      showToast(tr('Judul ujian wajib diisi.', 'Exam title is required.'), 'error')
      return
    }
    if (!Number.isFinite(examForm.duration_minutes) || examForm.duration_minutes < 1) {
      showToast(tr('Durasi ujian minimal 1 menit.', 'Duration must be at least 1 minute.'), 'error')
      return
    }

    setSavingExam(true)
    try {
      const payload = {
        title: examForm.title.trim(),
        exam_type: examForm.exam_type,
        duration_minutes: Math.floor(examForm.duration_minutes),
        is_active: examForm.is_active,
        questions: examForm.questions.map((q, idx) => ({
          order_number: idx + 1,
          instruction_text: q.instruction_text.trim(),
          dirty_code_template: q.dirty_code_template,
        })),
      }
      const url = editingExamId ? `/api/guru/exams/${encodeURIComponent(editingExamId)}` : '/api/guru/exams'
      const response = await fetch(url, {
        method: editingExamId ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      const data = await response.json().catch(() => null)
      if (!response.ok || !data?.success) {
        throw new Error(data?.error || tr('Gagal menyimpan ujian.', 'Failed to save exam.'))
      }

      setShowExamModal(false)
      showToast(editingExamId ? tr('Ujian berhasil diperbarui.', 'Exam updated.') : tr('Ujian berhasil dibuat.', 'Exam created.'))
      await loadExamsAndScores()
    } catch (err) {
      showToast(err instanceof Error ? err.message : tr('Gagal menyimpan ujian.', 'Failed to save exam.'), 'error')
    } finally {
      setSavingExam(false)
    }
  }

  const toggleExamActive = async (exam: ExamRecord) => {
    try {
      const response = await fetch(`/api/guru/exams/${encodeURIComponent(exam.id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ is_active: !exam.is_active }),
      })
      if (!response.ok) throw new Error()
      showToast(!exam.is_active ? tr('Ujian diaktifkan.', 'Exam activated.') : tr('Ujian dinonaktifkan.', 'Exam deactivated.'))
      await loadExamsAndScores()
    } catch {
      showToast(tr('Gagal mengubah status ujian.', 'Failed to update exam status.'), 'error')
    }
  }

  const executeConfirmAction = async () => {
    if (!confirmAction) return
    setActionBusy(true)
    try {
      if (confirmAction.kind === 'logout') {
        const supabase = createClient()
        await supabase.auth.signOut()
        window.location.replace('/login')
        return
      }
      if (confirmAction.kind === 'deleteStudent') {
        const res = await fetch('/api/guru/delete-student', {
          method: 'DELETE',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ studentId: confirmAction.student.id }),
        })
        const data = await res.json().catch(() => null)
        if (!res.ok || !data?.success) throw new Error(data?.error || tr('Gagal menghapus siswa.', 'Failed to delete student.'))
        showToast(tr('Akun siswa berhasil dihapus.', 'Student account deleted.'))
        await loadStudentData()
      } else if (confirmAction.kind === 'bulkDeleteStudents') {
        const results = await Promise.allSettled(
          confirmAction.ids.map(async (studentId) => {
            const res = await fetch('/api/guru/delete-student', {
              method: 'DELETE',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ studentId }),
            })
            if (!res.ok) throw new Error(studentId)
            return studentId
          })
        )
        const failedIds = confirmAction.ids.filter((_, idx) => results[idx].status === 'rejected')
        const deletedCount = confirmAction.ids.length - failedIds.length
        setSelectedStudentIds(failedIds)
        await loadStudentData()
        showToast(
          failedIds.length > 0
            ? tr(`${deletedCount} siswa dihapus, ${failedIds.length} gagal dihapus.`, `${deletedCount} deleted, ${failedIds.length} failed.`)
            : tr(`${deletedCount} akun siswa berhasil dihapus.`, `${deletedCount} student accounts deleted.`),
          failedIds.length > 0 ? 'error' : 'success'
        )
      } else if (confirmAction.kind === 'resetStudentProgress') {
        const res = await fetch('/api/guru/reset-student-progress', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ studentId: confirmAction.student.id }),
        })
        const data = await res.json().catch(() => null)
        if (!res.ok || !data?.success) throw new Error(data?.error || tr('Gagal mereset progres.', 'Failed to reset progress.'))
        showToast(tr('Progres siswa berhasil direset.', 'Student progress reset.'))
        await loadStudentData()
      } else if (confirmAction.kind === 'resetAllProgress') {
        const res = await fetch('/api/guru/reset-all-progress', { method: 'POST' })
        const data = await res.json().catch(() => null)
        if (!res.ok || !data?.success) throw new Error(data?.error || tr('Gagal mereset semua progres.', 'Failed to reset all progress.'))
        showToast(tr('Semua progres siswa berhasil direset.', 'All student progress reset.'))
        await loadStudentData()
      } else if (confirmAction.kind === 'deleteMaterial') {
        const res = await fetch(`/api/materials?id=${encodeURIComponent(confirmAction.material.id)}`, { method: 'DELETE' })
        const data = await res.json().catch(() => null)
        if (!res.ok || !data?.success) throw new Error(data?.error || tr('Gagal menghapus materi.', 'Failed to delete material.'))
        showToast(tr('Materi berhasil dihapus.', 'Material deleted.'))
        await loadMaterials()
      } else if (confirmAction.kind === 'deleteExam') {
        const res = await fetch(`/api/guru/exams/${encodeURIComponent(confirmAction.exam.id)}`, { method: 'DELETE' })
        const data = await res.json().catch(() => null)
        if (!res.ok || !data?.success) throw new Error(data?.error || tr('Gagal menghapus ujian.', 'Failed to delete exam.'))
        showToast(tr('Ujian berhasil dihapus.', 'Exam deleted.'))
        await loadExamsAndScores()
      } else if (confirmAction.kind === 'resetExamProgress') {
        const row = confirmAction.row
        const key = `${row.exam_id}:${row.student_id}`
        setResetExamKey(key)
        try {
          const res = await fetch('/api/guru/reset-exam-progress', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ studentId: row.student_id, examId: row.exam_id }),
          })
          const data = await res.json().catch(() => null)
          if (!res.ok || !data?.success) throw new Error(data?.error || tr('Gagal mereset ujian siswa.', 'Failed to reset student exam.'))
          showToast(tr('Hasil ujian siswa berhasil direset.', 'Student exam attempt reset.'))
          await loadExamsAndScores()
        } finally {
          setResetExamKey(null)
        }
      }
      setConfirmAction(null)
    } catch (err) {
      showToast(err instanceof Error ? err.message : tr('Terjadi kesalahan.', 'Action failed.'), 'error')
    } finally {
      setActionBusy(false)
    }
  }

  const downloadExcel = async () => {
    const XLSX = await import('xlsx')
    const todayWib = formatWibDate(new Date().toISOString(), 'id')

    const excelData: Record<string, string | number>[] = filteredStudents.map((student, index) => ({
      No: index + 1,
      'Nama Siswa': safeSpreadsheetCell(student.name),
      Kelas: safeSpreadsheetCell(student.kelas),
      NIS: safeSpreadsheetCell(student.nis),
      'Total Analisis': student.total_submissions,
      'Rata-rata Skor': Number(student.average_score.toFixed(2)),
      'Skor Tertinggi': Number(student.highest_score.toFixed(2)),
      'Persentase (%)': Number(((student.average_score / 10) * 100).toFixed(1)),
      'Skor Hari Ini': Number((student.daily_score || 0).toFixed(2)),
      'Analisis Hari Ini': student.daily_submissions || 0,
      'Tertinggi Hari Ini': Number((student.daily_highest_score || 0).toFixed(2)),
      'Terakhir Analisis': formatWibDate(student.latest_submission, 'id', true),
    }))

    const totalDailySubmissions = filteredStudents.reduce((sum, s) => sum + (s.daily_submissions || 0), 0)
    const studentsWithDaily = filteredStudents.filter((s) => (s.daily_score || 0) > 0)
    const avgDailyScore =
      studentsWithDaily.length > 0
        ? studentsWithDaily.reduce((sum, s) => sum + (s.daily_score || 0), 0) / studentsWithDaily.length
        : 0

    excelData.push({
      No: '',
      'Nama Siswa': 'RINGKASAN DATA TERFILTER',
      Kelas: `${filteredStats.totalStudents} Siswa`,
      NIS: '',
      'Total Analisis': filteredStats.totalSubmissions,
      'Rata-rata Skor': Number(filteredStats.classAverage.toFixed(2)),
      'Skor Tertinggi': Number(filteredStats.highestScore.toFixed(2)),
      'Persentase (%)': Number(((filteredStats.classAverage / 10) * 100).toFixed(1)),
      'Skor Hari Ini': Number(avgDailyScore.toFixed(2)),
      'Analisis Hari Ini': totalDailySubmissions,
      'Tertinggi Hari Ini': '',
      'Terakhir Analisis': todayWib,
    })

    const worksheet = XLSX.utils.json_to_sheet(excelData)
    worksheet['!cols'] = [
      { wch: 5 }, { wch: 26 }, { wch: 10 }, { wch: 15 }, { wch: 14 }, { wch: 14 },
      { wch: 14 }, { wch: 14 }, { wch: 14 }, { wch: 16 }, { wch: 16 }, { wch: 22 },
    ]
    const workbook = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Clean Code Progress')
    XLSX.writeFile(workbook, `Laporan_Clean_Code_Siswa_${getWibFileStamp()}.xlsx`)
  }

  const downloadExamScoresExcel = async () => {
    const XLSX = await import('xlsx')
    const maxQuestions = filteredExamScoreRows.reduce((max, row) => {
      const count = Math.max(row.total_questions || 0, row.answer_scores?.length || 0)
      return Math.max(max, count)
    }, 0)
    const cols = Math.max(10, maxQuestions)

    const exportRows: Record<string, string | number>[] = []
    const subheader: Record<string, string | number> = {
      'No.': '',
      'Nama Siswa': `Skor Maks: 10 / soal | Total: ${cols * 10}`,
      NIS: '',
      Kelas: '',
      Ujian: '',
    }
    for (let q = 1; q <= cols; q++) subheader[`S${q}`] = '0-10'
    exportRows.push(subheader)

    filteredExamScoreRows.forEach((row, index) => {
      const record: Record<string, string | number> = {
        'No.': index + 1,
        'Nama Siswa': safeSpreadsheetCell(row.student_name),
        NIS: safeSpreadsheetCell(row.nis),
        Kelas: safeSpreadsheetCell(row.kelas),
        Ujian: safeSpreadsheetCell(row.exam_title),
      }
      for (let q = 1; q <= cols; q++) {
        const answer = row.answer_scores?.find((a) => a.order_number === q)
        record[`S${q}`] = answer ? Number(answer.answer_score.toFixed(2)) : '-'
      }
      exportRows.push(record)
    })

    const worksheet = XLSX.utils.json_to_sheet(exportRows)
    const workbook = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Rekap Ujian')
    XLSX.writeFile(workbook, `Rekap_Hasil_Ujian_Siswa_${getWibFileStamp()}.xlsx`)
  }

  const inputClass = `min-h-[44px] px-3.5 py-2 rounded-lg border text-sm transition-colors duration-150 ${
    isDark
      ? 'bg-slate-900 border-slate-600 text-slate-100 placeholder-slate-400'
      : 'bg-white border-slate-300 text-slate-900 placeholder-slate-500'
  }`

  const navButtons = [
    { id: 'students' as const, label: tr('Daftar Siswa', 'Students') },
    { id: 'exams' as const, label: tr('Ujian & Nilai', 'Exams & Scores') },
    { id: 'materials' as const, label: tr('Materi Belajar', 'Materials') },
  ]

  const renderSidebarNav = (closeMobile: boolean) => (
    <div className="flex flex-col h-full">
      <div className="px-4 py-4 border-b border-slate-300 dark:border-slate-600">
        <p className="text-xs text-slate-500 dark:text-slate-400">{tr('Akun guru', 'Teacher account')}</p>
        <p className="mt-0.5 text-sm font-semibold truncate">{userName}</p>
      </div>
      <nav aria-label={tr('Menu dashboard guru', 'Teacher dashboard navigation')} className="flex-1 p-3 space-y-1">
        {navButtons.map((item) => {
          const isCurrent = activeTab === item.id
          return (
            <button
              key={item.id}
              type="button"
              aria-current={isCurrent ? 'page' : undefined}
              onClick={() => {
                setActiveTab(item.id)
                if (closeMobile) setMobileMenuOpen(false)
              }}
              className={`w-full flex items-center min-h-[44px] px-3 py-2 rounded-lg text-sm font-medium text-left transition-colors duration-150 ${
                isCurrent
                  ? isDark
                    ? 'bg-violet-700 text-white border border-violet-500'
                    : 'bg-violet-700 text-white border border-violet-800'
                  : isDark
                    ? 'text-slate-300 hover:bg-slate-800 hover:text-white border border-transparent'
                    : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900 border border-transparent'
              }`}
            >
              {item.label}
            </button>
          )
        })}

        <Link
          href="/guru/profile"
          onClick={() => {
            if (closeMobile) setMobileMenuOpen(false)
          }}
          className={`w-full flex items-center min-h-[44px] px-3 py-2 rounded-lg text-sm font-medium transition-colors duration-150 ${
            isDark
              ? 'text-slate-300 hover:bg-slate-800 hover:text-white'
              : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
          }`}
        >
          {tr('Profil Guru', 'Teacher Profile')}
        </Link>
      </nav>
      <div className="p-3 border-t border-slate-300 dark:border-slate-600">
        <button
          type="button"
          onClick={() => {
            setMobileMenuOpen(false)
            setConfirmAction({ kind: 'logout' })
          }}
          className={`w-full flex items-center min-h-[44px] px-3 py-2 rounded-lg text-sm font-medium transition-colors duration-150 ${
            isDark ? 'text-red-300 hover:bg-red-700 hover:text-white' : 'text-red-700 hover:bg-red-700 hover:text-white'
          }`}
        >
          {tr('Keluar', 'Sign out')}
        </button>
      </div>
    </div>
  )

  const confirmDialogCopy = (() => {
    if (!confirmAction) return null
    switch (confirmAction.kind) {
      case 'logout':
        return {
          title: tr('Keluar dari akun', 'Sign out'),
          desc: tr('Apakah Anda yakin ingin keluar dari dashboard guru?', 'Are you sure you want to sign out of the teacher dashboard?'),
          confirmLabel: tr('Ya, keluar', 'Yes, sign out'),
          danger: true,
        }
      case 'deleteStudent':
        return {
          title: tr('Hapus akun siswa?', 'Delete student account?'),
          desc: tr(
            `Akun "${confirmAction.student.name}" beserta seluruh riwayat analisis dan ujiannya akan dihapus permanen.`,
            `Account "${confirmAction.student.name}" and all related submissions and exams will be permanently deleted.`
          ),
          confirmLabel: tr('Hapus akun', 'Delete account'),
          danger: true,
        }
      case 'bulkDeleteStudents':
        return {
          title: tr(`Hapus ${confirmAction.ids.length} akun siswa?`, `Delete ${confirmAction.ids.length} student accounts?`),
          desc: tr(
            'Seluruh data akun, submission, dan ujian dari siswa yang dipilih akan dihapus permanen.',
            'All selected student accounts, submissions, and exam records will be permanently deleted.'
          ),
          confirmLabel: tr('Hapus terpilih', 'Delete selected'),
          danger: true,
        }
      case 'resetStudentProgress':
        return {
          title: tr('Reset progres siswa?', 'Reset student progress?'),
          desc: tr(
            `Riwayat analisis kode dan poin peringkat milik "${confirmAction.student.name}" akan diatur ulang ke 0.`,
            `Code analysis history and leaderboard points for "${confirmAction.student.name}" will be reset to 0.`
          ),
          confirmLabel: tr('Reset progres', 'Reset progress'),
          danger: true,
        }
      case 'resetAllProgress':
        return {
          title: tr('Reset progres seluruh siswa?', 'Reset all student progress?'),
          desc: tr(
            'Seluruh submission kode dan poin peringkat semua siswa akan dihapus dan diatur ulang ke 0.',
            'All code submissions and leaderboard points for every student will be reset to 0.'
          ),
          confirmLabel: tr('Reset semua', 'Reset all'),
          danger: true,
        }
      case 'deleteMaterial':
        return {
          title: tr('Hapus materi belajar?', 'Delete learning material?'),
          desc: tr(
            `Materi "${confirmAction.material.title}" akan dihapus dari penyimpanan dan daftar siswa.`,
            `Material "${confirmAction.material.title}" will be permanently removed.`
          ),
          confirmLabel: tr('Hapus materi', 'Delete material'),
          danger: true,
        }
      case 'deleteExam':
        return {
          title: tr('Hapus ujian?', 'Delete exam?'),
          desc: tr(
            `Ujian "${confirmAction.exam.title}" beserta daftar soalnya akan dihapus permanen.`,
            `Exam "${confirmAction.exam.title}" and its questions will be permanently deleted.`
          ),
          confirmLabel: tr('Hapus ujian', 'Delete exam'),
          danger: true,
        }
      case 'resetExamProgress':
        return {
          title: tr('Reset hasil ujian siswa?', 'Reset student exam attempt?'),
          desc: tr(
            `Jawaban ${confirmAction.row.exam_type} "${confirmAction.row.exam_title}" milik ${confirmAction.row.student_name} akan dihapus agar siswa dapat mengerjakan ulang.`,
            `The ${confirmAction.row.exam_type} submission for "${confirmAction.row.exam_title}" by ${confirmAction.row.student_name} will be deleted so they can retake it.`
          ),
          confirmLabel: tr('Reset ujian', 'Reset exam'),
          danger: true,
        }
    }
  })()

  return (
    <div className={`min-h-screen flex flex-col transition-colors duration-150 ${isDark ? 'bg-slate-900 text-slate-50' : 'bg-slate-50 text-slate-900'}`}>
      <a
        href="#guru-main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:px-4 focus:py-2 focus:rounded-lg focus:bg-violet-700 focus:text-white"
      >
        {tr('Lewati ke konten utama', 'Skip to main content')}
      </a>

      {toast && (
        <div
          role={toast.type === 'error' ? 'alert' : 'status'}
          aria-live="polite"
          className={`fixed bottom-5 right-5 z-50 px-4 py-3 rounded-lg text-sm font-medium text-white shadow-lg ${
            toast.type === 'success' ? 'bg-emerald-700' : 'bg-red-700'
          }`}
        >
          {toast.text}
        </div>
      )}

      <header className={`sticky top-0 z-30 border-b ${isDark ? 'bg-slate-900 border-slate-600' : 'bg-white border-slate-300'}`}>
        <div className="px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-expanded={mobileMenuOpen}
              aria-controls="guru-mobile-drawer"
              aria-label={tr('Buka menu navigasi', 'Open navigation menu')}
              className={`lg:hidden inline-flex items-center gap-1.5 min-h-[44px] px-3 rounded-lg border text-sm font-medium transition-colors duration-150 ${
                isDark ? 'bg-slate-800 border-slate-600 text-slate-200 hover:bg-slate-700' : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-100'
              }`}
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M4 6h16M4 12h16M4 18h16" />
              </svg>
              <span>Menu</span>
            </button>

            <div className="min-w-0">
              <h1 className="text-base sm:text-lg font-semibold truncate leading-tight">
                {tr('Dashboard Guru CLING', 'CLING Teacher Dashboard')}
              </h1>
              <p className={`text-xs truncate hidden sm:block ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                {tr('Pemantauan Clean Code, Ujian, dan Materi Kelas', 'Clean Code Monitoring, Exams, and Course Materials')}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <Link
              href="/guru/profile"
              className={`hidden md:inline-flex items-center min-h-[44px] px-3.5 rounded-lg border text-sm font-medium transition-colors duration-150 ${
                isDark ? 'bg-slate-800 border-slate-600 text-slate-200 hover:bg-slate-700' : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-100'
              }`}
            >
              {userName}
            </Link>
            <ThemeToggle />
          </div>
        </div>
      </header>

      <div className="flex-1 flex min-w-0">
        <aside className={`hidden lg:block w-60 shrink-0 border-r ${isDark ? 'bg-slate-900 border-slate-600' : 'bg-white border-slate-300'}`}>
          <div className="sticky top-16 h-[calc(100vh-4rem)]">{renderSidebarNav(false)}</div>
        </aside>

        {mobileMenuOpen && (
          <div
            id="guru-mobile-drawer"
            role="dialog"
            aria-modal="true"
            aria-label={tr('Navigasi guru', 'Teacher navigation')}
            className="fixed inset-0 z-50 lg:hidden flex"
          >
            <div className="fixed inset-0 bg-slate-950/60" onClick={() => setMobileMenuOpen(false)} />
            <div className={`relative w-72 max-w-[85vw] h-full border-r flex flex-col ${isDark ? 'bg-slate-900 border-slate-600' : 'bg-white border-slate-300'}`}>
              <div className="flex items-center justify-between px-4 h-16 border-b border-slate-300 dark:border-slate-600">
                <span className="font-semibold">CLING</span>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label={tr('Tutup menu', 'Close menu')}
                  className={`inline-flex items-center justify-center min-h-[44px] min-w-[44px] rounded-lg ${
                    isDark ? 'text-slate-300 hover:bg-slate-800' : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
              <div className="flex-1 overflow-hidden">{renderSidebarNav(true)}</div>
            </div>
          </div>
        )}

        <main id="guru-main" className="flex-1 min-w-0 px-4 sm:px-6 py-6 sm:py-8 max-w-7xl mx-auto w-full space-y-6">
          {activeTab === 'students' && (
            <StudentsTab
              isDark={isDark}
              language={language}
              tr={tr}
              inputClass={inputClass}
              students={students}
              filteredStudents={filteredStudents}
              filteredStats={filteredStats}
              studentsLoading={studentsLoading}
              studentsError={studentsError}
              searchTerm={searchTerm}
              selectedKelas={selectedKelas}
              selectedNIS={selectedNIS}
              sortOrder={sortOrder}
              kelasOptions={kelasOptions}
              nisOptions={nisOptions}
              selectedStudentIds={selectedStudentIds}
              onSearchTermChange={setSearchTerm}
              onSelectedKelasChange={setSelectedKelas}
              onSelectedNISChange={setSelectedNIS}
              onSortOrderChange={setSortOrder}
              onResetFilters={() => {
                setSearchTerm('')
                setSelectedKelas('all')
                setSelectedNIS('all')
                setSortOrder('default')
              }}
              onToggleSelectAllVisible={toggleSelectAllVisible}
              onToggleSelectStudent={toggleSelectStudent}
              onRetryLoad={loadStudentData}
              onDownloadExcel={downloadExcel}
              onConfirmAction={setConfirmAction}
            />
          )}

          {activeTab === 'exams' && (
            <ExamsTab
              isDark={isDark}
              language={language}
              tr={tr}
              inputClass={inputClass}
              exams={exams}
              examsLoading={examsLoading}
              examsError={examsError}
              examScoresLoading={examScoresLoading}
              filteredExamScoreRows={filteredExamScoreRows}
              examSearchTerm={examSearchTerm}
              selectedExamType={selectedExamType}
              selectedExamKelas={selectedExamKelas}
              selectedExamNIS={selectedExamNIS}
              examSortOrder={examSortOrder}
              examKelasOptions={examKelasOptions}
              examNisOptions={examNisOptions}
              resetExamKey={resetExamKey}
              onExamSearchChange={setExamSearchTerm}
              onSelectedExamTypeChange={setSelectedExamType}
              onSelectedExamKelasChange={setSelectedExamKelas}
              onSelectedExamNISChange={setSelectedExamNIS}
              onExamSortOrderChange={setExamSortOrder}
              onCreateExam={openCreateExamModal}
              onEditExam={openEditExamModal}
              onToggleExamActive={toggleExamActive}
              onRetryLoad={loadExamsAndScores}
              onDownloadExamScoresExcel={downloadExamScoresExcel}
              onConfirmAction={setConfirmAction}
            />
          )}

          {activeTab === 'materials' && (
            <MaterialsTab
              isDark={isDark}
              language={language}
              tr={tr}
              inputClass={inputClass}
              materials={materials}
              materialsLoading={materialsLoading}
              materialsError={materialsError}
              uploadForm={uploadForm}
              selectedFile={selectedFile}
              isUploading={isUploading}
              fileInputRef={fileInputRef}
              onUploadFormChange={setUploadForm}
              onFileSelect={handleFileSelect}
              onClearFile={() => {
                setSelectedFile(null)
                if (fileInputRef.current) fileInputRef.current.value = ''
              }}
              onUploadMaterial={handleUploadMaterial}
              onRetryLoad={loadMaterials}
              onConfirmAction={setConfirmAction}
            />
          )}
        </main>
      </div>

      {showExamModal && (
        <ExamFormModal
          isDark={isDark}
          tr={tr}
          inputClass={inputClass}
          editingExamId={editingExamId}
          savingExam={savingExam}
          examForm={examForm}
          setExamForm={setExamForm}
          onClose={() => setShowExamModal(false)}
          onSubmit={handleSaveExam}
        />
      )}

      {confirmAction && confirmDialogCopy && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center px-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="guru-confirm-title"
        >
          <div className="absolute inset-0 bg-slate-950/60" onClick={() => !actionBusy && setConfirmAction(null)} />
          <div className={`relative w-full max-w-md rounded-2xl border p-6 shadow-xl ${isDark ? 'bg-slate-800 border-slate-600' : 'bg-white border-slate-300'}`}>
            <h2 id="guru-confirm-title" className="text-lg font-semibold">
              {confirmDialogCopy.title}
            </h2>
            <p className={`mt-2 text-sm ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
              {confirmDialogCopy.desc}
            </p>
            <div className="mt-6 flex flex-col-reverse sm:flex-row sm:justify-end gap-2">
              <button
                type="button"
                disabled={actionBusy}
                onClick={() => setConfirmAction(null)}
                className={`min-h-[44px] px-4 py-2 rounded-lg border text-sm font-medium ${
                  isDark ? 'border-slate-600 text-slate-200 hover:bg-slate-700' : 'border-slate-300 text-slate-700 hover:bg-slate-100'
                }`}
              >
                {tr('Batal', 'Cancel')}
              </button>
              <button
                type="button"
                disabled={actionBusy}
                onClick={executeConfirmAction}
                className={`min-h-[44px] px-4 py-2 rounded-lg text-white text-sm font-medium disabled:opacity-50 ${
                  confirmDialogCopy.danger ? 'bg-red-700 hover:bg-red-800' : 'bg-violet-700 hover:bg-violet-800'
                }`}
              >
                {actionBusy ? tr('Memproses...', 'Processing...') : confirmDialogCopy.confirmLabel}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
