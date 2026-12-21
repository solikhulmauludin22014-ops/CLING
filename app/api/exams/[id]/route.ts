import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { supabaseAdmin } from '@/lib/supabase/admin'

export const dynamic = 'force-dynamic'

export async function GET(
  _request: Request,
  context: { params: Promise<{ id?: string }> | { id?: string } }
) {
  try {
    const supabase = await createClient()
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser()

    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const params = await Promise.resolve(context.params)
    const examId = params?.id
    if (!examId) {
      return NextResponse.json({ error: 'Exam ID required' }, { status: 400 })
    }

    const dataClient = supabaseAdmin ?? supabase

    const [{ data: profile }, { data: exam, error: examError }] = await Promise.all([
      dataClient.from('profiles').select('role').eq('id', user.id).maybeSingle(),
      dataClient
        .from('exams')
        .select('id, title, exam_type, duration_minutes, is_active')
        .eq('id', examId)
        .maybeSingle(),
    ])

    if (examError || !exam) {
      return NextResponse.json({ error: 'Exam not found' }, { status: 404 })
    }

    const isGuru = profile?.role === 'guru'
    if (!isGuru && !exam.is_active) {
      const { data: existingSub } = await dataClient
        .from('exam_submissions')
        .select('id')
        .eq('exam_id', examId)
        .eq('user_id', user.id)
        .maybeSingle()

      if (!existingSub) {
        return NextResponse.json({ error: 'Exam is not active' }, { status: 403 })
      }
    }

    const { data: questions, error: questionError } = await dataClient
      .from('exam_questions')
      .select('id, order_number, instruction_text, dirty_code_template')
      .eq('exam_id', examId)
      .order('order_number', { ascending: true })

    if (questionError) {
      console.error('Exam questions error:', questionError)
      return NextResponse.json({ error: 'Failed to load questions' }, { status: 500 })
    }

    return NextResponse.json({
      exam: {
        ...exam,
        questions: questions || [],
      },
    })
  } catch (error) {
    console.error('Exam load error:', error)
    return NextResponse.json({ error: 'Failed to load exam' }, { status: 500 })
  }
}
