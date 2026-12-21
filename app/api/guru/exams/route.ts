import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { supabaseAdmin } from '@/lib/supabase/admin'

export const dynamic = 'force-dynamic'

export async function GET() {
  try {
    const supabase = await createClient()
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser()

    if (authError || !user) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })
    }

    const { data: profile } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .single()

    if (!profile || profile.role !== 'guru') {
      return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 })
    }

    const dataClient = supabaseAdmin ?? supabase

    const { data: exams, error } = await dataClient
      .from('exams')
      .select('id, title, exam_type, duration_minutes, is_active, created_at')
      .order('created_at', { ascending: false })

    if (error) {
      console.error('Failed to fetch exams:', error)
      return NextResponse.json({ success: false, error: 'Failed to fetch exams' }, { status: 500 })
    }

    const examIds = (exams || []).map((exam) => exam.id)
    const { data: questions } = examIds.length > 0
      ? await dataClient
          .from('exam_questions')
          .select('id, exam_id, order_number, instruction_text, dirty_code_template')
          .in('exam_id', examIds)
          .order('order_number', { ascending: true })
      : { data: [] }

    type QuestionRow = {
      id: string
      exam_id: string
      order_number: number
      instruction_text: string
      dirty_code_template: string
    }
    const questionMap = new Map<string, QuestionRow[]>()
    ;(questions || []).forEach((question) => {
      const list = questionMap.get(question.exam_id) || []
      list.push(question as QuestionRow)
      questionMap.set(question.exam_id, list)
    })

    const examsWithQuestions = (exams || []).map((exam) => ({
      ...exam,
      questions: questionMap.get(exam.id) || [],
    }))

    return NextResponse.json({ success: true, exams: examsWithQuestions })
  } catch (err) {
    console.error('GET /api/guru/exams error:', err)
    return NextResponse.json({ success: false, error: 'Server error' }, { status: 500 })
  }
}

type CreateExamPayload = {
  title: string
  exam_type: 'pretest' | 'posttest'
  duration_minutes?: number
  is_active?: boolean
  questions?: Array<{
    order_number: number
    instruction_text: string
    dirty_code_template: string
  }>
}

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })
    }

    // Verify teacher role
    const { data: profile } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .single()

    if (!profile || profile.role !== 'guru') {
      return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 })
    }

    const payload = (await request.json()) as CreateExamPayload

    if (
      !payload?.title?.trim() ||
      !['pretest', 'posttest'].includes(payload.exam_type)
    ) {
      return NextResponse.json({ success: false, error: 'Invalid payload' }, { status: 400 })
    }

    const durationMinutes =
      payload.duration_minutes !== undefined ? Math.floor(Number(payload.duration_minutes)) : 60
    if (!Number.isFinite(durationMinutes) || durationMinutes < 1) {
      return NextResponse.json({ success: false, error: 'Duration must be at least 1 minute' }, { status: 400 })
    }

    const dataClient = supabaseAdmin ?? supabase

    const { data: createdExam, error: createError } = await dataClient
      .from('exams')
      .insert({
        title: payload.title.trim(),
        exam_type: payload.exam_type,
        duration_minutes: durationMinutes,
        is_active: Boolean(payload.is_active),
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .select('id')
      .single()

    if (createError || !createdExam) {
      console.error('Create exam error:', createError)
      return NextResponse.json({ success: false, error: 'Failed to create exam' }, { status: 500 })
    }

    const examId = createdExam.id

    if (payload.questions && payload.questions.length > 0) {
      const questionsToInsert = payload.questions.map((q) => ({
        exam_id: examId,
        order_number: q.order_number,
        instruction_text: q.instruction_text,
        dirty_code_template: q.dirty_code_template,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      }))

      const { error: qError } = await dataClient.from('exam_questions').insert(questionsToInsert)
      if (qError) {
        console.error('Insert questions error:', qError)
        return NextResponse.json({ success: false, error: 'Exam created but failed to insert questions' }, { status: 500 })
      }
    }

    return NextResponse.json({ success: true, examId })
  } catch (err) {
    console.error('POST /api/guru/exams error:', err)
    return NextResponse.json({ success: false, error: 'Server error' }, { status: 500 })
  }
}
