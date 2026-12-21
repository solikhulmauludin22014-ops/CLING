import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

export async function middleware(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
          supabaseResponse = NextResponse.next({ request })
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          )
        },
      },
    }
  )

  const pathname = request.nextUrl.pathname

  if (pathname.startsWith('/api') || pathname.startsWith('/_next')) {
    return supabaseResponse
  }

  const isAuthCallbackRoute = pathname === '/auth/callback'
  const isAuthConfirmRoute = pathname === '/auth/confirm'
  if (isAuthCallbackRoute || isAuthConfirmRoute) {
    return supabaseResponse
  }

  const code = request.nextUrl.searchParams.get('code')
  if (code) {
    const callbackUrl = new URL('/auth/callback', request.url)
    callbackUrl.searchParams.set('code', code)
    callbackUrl.searchParams.set('next', '/reset-password')
    return NextResponse.redirect(callbackUrl)
  }

  const tokenHash = request.nextUrl.searchParams.get('token_hash')
  const type = request.nextUrl.searchParams.get('type')
  if (tokenHash && type) {
    const confirmUrl = new URL('/auth/confirm', request.url)
    confirmUrl.searchParams.set('token_hash', tokenHash)
    confirmUrl.searchParams.set('type', type)
    confirmUrl.searchParams.set('next', '/reset-password')
    return NextResponse.redirect(confirmUrl)
  }

  const {
    data: { user },
  } = await supabase.auth.getUser()

  const isGuruRoute = pathname.startsWith('/guru')
  const isSiswaRoute = pathname.startsWith('/siswa')
  const isExamRoute = pathname.startsWith('/exams')
  const isLoginRoute = pathname === '/login'
  const isRegisterRoute = pathname === '/register'
  const isForgotPasswordRoute = pathname === '/lupa-password'
  const isResetPasswordRoute = pathname === '/reset-password'
  const isProtectedRoute = isGuruRoute || isSiswaRoute || isExamRoute

  if (isResetPasswordRoute && user) {
    return supabaseResponse
  }

  if (isProtectedRoute && !user) {
    return NextResponse.redirect(new URL('/login', request.url))
  }

  if (!user) {
    return supabaseResponse
  }

  // Fetch role once per request instead of querying profiles on every branch.
  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .maybeSingle()

  const userRole = profile?.role || (user.user_metadata?.role as string | undefined) || 'siswa'

  if (isLoginRoute || isRegisterRoute || isForgotPasswordRoute) {
    if (userRole === 'guru') {
      return NextResponse.redirect(new URL('/guru/dashboard', request.url))
    }
    return NextResponse.redirect(new URL('/siswa/compiler', request.url))
  }

  if (isProtectedRoute) {
    if ((isSiswaRoute || isExamRoute) && userRole === 'guru') {
      return NextResponse.redirect(new URL('/guru/dashboard', request.url))
    }

    if (isGuruRoute && userRole === 'siswa') {
      return NextResponse.redirect(new URL('/siswa/compiler', request.url))
    }
  }

  // Lock navigation while a student has an active unsubmitted exam.
  if (userRole === 'siswa') {
    const { data: activeExam } = await supabase
      .from('exam_submissions')
      .select('exam_id')
      .eq('user_id', user.id)
      .eq('is_submitted', false)
      .maybeSingle()

    if (activeExam?.exam_id) {
      const examPath = `/exams/${activeExam.exam_id}`
      if (!pathname.startsWith(examPath)) {
        return NextResponse.redirect(new URL(examPath, request.url))
      }
    }
  }

  return supabaseResponse
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
}
