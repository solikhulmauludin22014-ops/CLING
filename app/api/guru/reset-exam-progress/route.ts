import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { supabaseAdmin } from '@/lib/supabase/admin'

export const dynamic = 'force-dynamic'

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient()

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser()

    if (!user || authError) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })
    }

    const { data: profile } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .single()

    if (!profile || profile.role !== 'guru') {
      return NextResponse.json(
        { success: false, error: 'Forbidden: Hanya guru yang dapat mereset ujian siswa' },
        { status: 403 }
      )
    }

    const { studentId, examId } = await request.json()

    if (!studentId || !examId) {
      return NextResponse.json(
        { success: false, error: 'Student ID dan Exam ID diperlukan' },
        { status: 400 }
      )
    }

    if (!supabaseAdmin) {
      return NextResponse.json(
        { success: false, error: 'Layanan admin tidak tersedia' },
        { status: 503 }
      )
    }

    const [{ data: studentProfile }, { data: examRow }] = await Promise.all([
      supabaseAdmin
        .from('profiles')
        .select('role, name, full_name')
        .eq('id', studentId)
        .maybeSingle(),
      supabaseAdmin.from('exams').select('id, title, exam_type').eq('id', examId).maybeSingle(),
    ])

    if (!studentProfile) {
      return NextResponse.json({ success: false, error: 'Siswa tidak ditemukan' }, { status: 404 })
    }

    if (studentProfile.role !== 'siswa') {
      return NextResponse.json(
        { success: false, error: 'Hanya akun siswa yang dapat direset' },
        { status: 400 }
      )
    }

    if (!examRow) {
      return NextResponse.json({ success: false, error: 'Ujian tidak ditemukan' }, { status: 404 })
    }

    const { data: deletedSubmissions, error: deleteSubmissionError } = await supabaseAdmin
      .from('exam_submissions')
      .delete()
      .match({ user_id: studentId, exam_id: examId })
      .select('id')

    if (deleteSubmissionError) {
      console.error('Reset exam progress error:', deleteSubmissionError.message)
      return NextResponse.json(
        { success: false, error: 'Gagal mereset ujian siswa' },
        { status: 500 }
      )
    }

    const deletedCount = Array.isArray(deletedSubmissions) ? deletedSubmissions.length : 0

    if (deletedCount === 0) {
      return NextResponse.json(
        { success: false, error: 'Tidak ada submission yang ditemukan untuk direset' },
        { status: 404 }
      )
    }

    const studentName = studentProfile.full_name || studentProfile.name || 'Siswa'

    return NextResponse.json({
      success: true,
      message: `Ujian "${examRow.title}" untuk siswa "${studentName}" berhasil direset`,
      deletedCount,
    })
  } catch (error: unknown) {
    console.error('Reset exam progress error:', error)
    return NextResponse.json(
      { success: false, error: 'Gagal mereset ujian siswa' },
      { status: 500 }
    )
  }
}
