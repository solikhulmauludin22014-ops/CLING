import { NextRequest, NextResponse } from 'next/server'
import { cleanCodeAnalyzer } from '@/lib/services/CleanCodeAnalyzer'
import { createClient } from '@/lib/supabase/server'
import { supabaseAdmin } from '@/lib/supabase/admin'
import { checkRateLimit } from '@/lib/utils/rateLimit'

export const dynamic = 'force-dynamic'

const MAX_CODE_LENGTH = 50_000

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient()

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser()

    if (authError || !user) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })
    }

    const rate = checkRateLimit(`analyze:${user.id}`, 30, 60 * 1000)
    if (!rate.allowed) {
      return NextResponse.json(
        { success: false, error: 'Terlalu banyak permintaan analisis. Tunggu sebentar.' },
        { status: 429, headers: { 'Retry-After': String(rate.retryAfterSeconds) } }
      )
    }

    const body = await request.json().catch(() => null)
    const code = body?.code
    const analysisLanguage = body?.language === 'en' ? 'en' : 'id'

    if (!code || typeof code !== 'string') {
      return NextResponse.json({ success: false, error: 'Invalid code' }, { status: 400 })
    }

    if (code.length > MAX_CODE_LENGTH) {
      return NextResponse.json(
        { success: false, error: 'Kode melebihi batas maksimal 50 KB.' },
        { status: 400 }
      )
    }

    const analysis = await cleanCodeAnalyzer.analyze(code, analysisLanguage)
    const clampedScore = Math.max(0, Math.min(10, analysis.final_score))
    const pointsEarned = Math.round(clampedScore * 10)

    let userRole: string | null = null
    if (user && !authError) {
      const { data: profile } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', user.id)
        .maybeSingle()
      userRole = profile?.role || null
    }

    if (user && !authError && userRole === 'siswa') {
      const { error: insertError } = await supabase.from('code_submissions').insert({
        student_id: user.id,
        code,
        clean_code_score: clampedScore,
        grade: analysis.grade,
        analysis_result: analysis,
        submitted_at: new Date().toISOString(),
      })

      if (insertError) {
        console.error('Failed to insert submission:', insertError.message)
      }

      await updateLeaderboardPoints(user.id, pointsEarned, clampedScore)
    }

    return NextResponse.json({
      success: true,
      analysis,
      requires_login: !user,
      userRole,
      pointsSaved: userRole === 'siswa',
    })
  } catch (error: unknown) {
    console.error('Analyze error:', error)
    return NextResponse.json(
      { success: false, error: 'Analysis failed' },
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    )
  }
}

async function updateLeaderboardPoints(studentId: string, pointsEarned: number, score: number) {
  if (!supabaseAdmin) {
    return
  }

  try {
    const [{ data: existing, error: selectError }, { data: allSubmissions }] = await Promise.all([
      supabaseAdmin
        .from('leaderboard')
        .select('total_points, total_submissions, highest_score')
        .eq('student_id', studentId)
        .maybeSingle(),
      supabaseAdmin
        .from('code_submissions')
        .select('clean_code_score')
        .eq('student_id', studentId),
    ])

    if (selectError) {
      console.error('Error selecting leaderboard:', selectError.message)
    }

    const newTotalPoints = Math.max(0, (existing?.total_points || 0) + pointsEarned)
    const newTotalSubmissions = (existing?.total_submissions || 0) + 1

    const totalScore =
      allSubmissions?.reduce((sum, s) => sum + Math.max(0, s.clean_code_score || 0), 0) || score
    const submissionCount = allSubmissions?.length || 1
    const newAverageScore = totalScore / submissionCount
    const newHighestScore = Math.max(existing?.highest_score || 0, score)

    const { error: upsertError } = await supabaseAdmin
      .from('leaderboard')
      .upsert(
        {
          student_id: studentId,
          total_points: newTotalPoints,
          total_submissions: newTotalSubmissions,
          average_score: newAverageScore,
          highest_score: newHighestScore,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'student_id' }
      )

    if (upsertError) {
      console.error('Leaderboard upsert error:', upsertError.message)
    }
  } catch (error) {
    console.error('Leaderboard update failed:', error)
  }
}
