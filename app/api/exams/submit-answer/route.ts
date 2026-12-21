import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { supabaseAdmin } from '@/lib/supabase/admin'
import { cleanCodeAnalyzer } from '@/lib/services/CleanCodeAnalyzer'

export const dynamic = 'force-dynamic'

type SubmitAnswerPayload = {
  examId: string
  questionId: string
  answerCode: string
  runStatus?: string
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

    const payload = (await request.json()) as SubmitAnswerPayload
    const { examId, questionId, answerCode, runStatus } = payload

    if (!examId || !questionId || typeof answerCode !== 'string') {
      return NextResponse.json({ success: false, error: 'Invalid payload' }, { status: 400 })
    }

    const dataClient = supabaseAdmin ?? supabase

    const [{ data: examRow }, { data: questionRow }, { data: existingSubmission, error: submissionError }] =
      await Promise.all([
        dataClient.from('exams').select('id, is_active').eq('id', examId).maybeSingle(),
        dataClient
          .from('exam_questions')
          .select('id')
          .eq('id', questionId)
          .eq('exam_id', examId)
          .maybeSingle(),
        dataClient
          .from('exam_submissions')
          .select('id, is_submitted')
          .eq('exam_id', examId)
          .eq('user_id', user.id)
          .maybeSingle(),
      ])

    if (!examRow) {
      return NextResponse.json({ success: false, error: 'Exam not found' }, { status: 404 })
    }

    if (!examRow.is_active && !existingSubmission) {
      return NextResponse.json({ success: false, error: 'Exam is not active' }, { status: 403 })
    }

    if (!questionRow) {
      return NextResponse.json({ success: false, error: 'Question does not belong to this exam' }, { status: 400 })
    }

    if (submissionError) {
      console.error('Submission lookup error:', submissionError)
      return NextResponse.json({ success: false, error: 'Failed to save answer' }, { status: 500 })
    }

    if (existingSubmission?.is_submitted) {
      return NextResponse.json({ success: false, error: 'Exam already submitted' }, { status: 400 })
    }

    const analysis = await cleanCodeAnalyzer.analyze(answerCode, 'id')
    const answerScore = Math.max(0, analysis.final_score)

    let submissionId = existingSubmission?.id

    if (!submissionId) {
      const nowIso = new Date().toISOString()
      const { data: createdSubmission, error: createError } = await dataClient
        .from('exam_submissions')
        .insert({
          exam_id: examId,
          user_id: user.id,
          is_submitted: false,
          started_at: nowIso,
          created_at: nowIso,
          updated_at: nowIso,
        })
        .select('id')
        .single()

      if (createError || !createdSubmission) {
        console.error('Submission create error:', createError)
        return NextResponse.json({ success: false, error: 'Failed to start exam' }, { status: 500 })
      }

      submissionId = createdSubmission.id
    }

    const nowIso = new Date().toISOString()
    let answerError = null

    const result = await dataClient
      .from('exam_answers')
      .upsert(
        {
          submission_id: submissionId,
          question_id: questionId,
          answer_code: answerCode,
          answer_score: answerScore,
          analysis_result: analysis,
          run_status: runStatus || 'not_run',
          submitted_at: nowIso,
          updated_at: nowIso,
        },
        { onConflict: 'submission_id,question_id' }
      )

    answerError = result.error

    // Fallback for databases where analysis_result migration has not been applied yet.
    if (answerError && /analysis_result/.test(answerError.message || '')) {
      const fallback = await dataClient
        .from('exam_answers')
        .upsert(
          {
            submission_id: submissionId,
            question_id: questionId,
            answer_code: answerCode,
            answer_score: answerScore,
            run_status: runStatus || 'not_run',
            submitted_at: nowIso,
            updated_at: nowIso,
          },
          { onConflict: 'submission_id,question_id' }
        )
      answerError = fallback.error
    }

    if (answerError) {
      console.error('Answer upsert error:', answerError)
      return NextResponse.json({ success: false, error: 'Failed to save answer' }, { status: 500 })
    }

    return NextResponse.json({
      success: true,
      question_score: answerScore,
      analysis,
    })
  } catch (error) {
    console.error('Submit answer error:', error)
    return NextResponse.json({ success: false, error: 'Failed to save answer' }, { status: 500 })
  }
}
