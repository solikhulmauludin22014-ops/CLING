import { NextRequest, NextResponse } from 'next/server'
import { pythonCompiler } from '@/lib/services/PythonCompilerService'
import { createClient } from '@/lib/supabase/server'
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

    const rate = checkRateLimit(`execute:${user.id}`, 30, 60 * 1000)
    if (!rate.allowed) {
      return NextResponse.json(
        { success: false, error: 'Terlalu banyak permintaan eksekusi. Tunggu sebentar.' },
        { status: 429, headers: { 'Retry-After': String(rate.retryAfterSeconds) } }
      )
    }

    const body = await request.json().catch(() => null)
    const code = body?.code

    if (!code || typeof code !== 'string') {
      return NextResponse.json({ success: false, error: 'Invalid code' }, { status: 400 })
    }

    if (code.length > MAX_CODE_LENGTH) {
      return NextResponse.json(
        { success: false, error: 'Kode melebihi batas maksimal 50 KB.' },
        { status: 400 }
      )
    }

    const syntaxCheck = await pythonCompiler.validateSyntax(code)
    if (!syntaxCheck.valid) {
      return NextResponse.json({
        success: false,
        error: syntaxCheck.error,
        type: 'syntax_error',
      })
    }

    const result = await pythonCompiler.execute(code)
    return NextResponse.json({ ...result, requires_login: false })
  } catch (error: unknown) {
    console.error('Execute error:', error)
    return NextResponse.json(
      { success: false, error: 'Execution failed' },
      { status: 500 }
    )
  }
}
