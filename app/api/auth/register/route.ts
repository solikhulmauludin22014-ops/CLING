import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase/admin'
import { safeTokenCompare } from '@/lib/utils/security'
import { checkRateLimit, getClientIdentifier } from '@/lib/utils/rateLimit'

export const dynamic = 'force-dynamic'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export async function POST(request: NextRequest) {
  try {
    const clientIp = getClientIdentifier(request)
    const rate = checkRateLimit(`register:${clientIp}`, 10, 15 * 60 * 1000)
    if (!rate.allowed) {
      return NextResponse.json(
        { error: 'Terlalu banyak percobaan pendaftaran. Coba lagi beberapa menit lagi.' },
        { status: 429, headers: { 'Retry-After': String(rate.retryAfterSeconds) } }
      )
    }

    const body = await request.json()
    const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : ''
    const password = typeof body?.password === 'string' ? body.password : ''
    const name = typeof body?.name === 'string' ? body.name.trim() : ''
    const role = typeof body?.role === 'string' ? body.role.trim() : ''
    const nis = typeof body?.nis === 'string' ? body.nis.trim() : ''
    const kelas = typeof body?.kelas === 'string' ? body.kelas.trim() : ''
    const kodeToken = typeof body?.kodeToken === 'string' ? body.kodeToken.trim() : ''

    if (!email || !password || !name || !role) {
      return NextResponse.json(
        { error: 'Email, password, nama, dan role wajib diisi.' },
        { status: 400 }
      )
    }

    if (!EMAIL_PATTERN.test(email)) {
      return NextResponse.json(
        { error: 'Format email tidak valid.' },
        { status: 400 }
      )
    }

    if (!['siswa', 'guru'].includes(role)) {
      return NextResponse.json(
        { error: 'Role harus siswa atau guru.' },
        { status: 400 }
      )
    }

    if (password.length < 6) {
      return NextResponse.json(
        { error: 'Password minimal 6 karakter.' },
        { status: 400 }
      )
    }

    if (!/\d/.test(password)) {
      return NextResponse.json(
        { error: 'Password harus mengandung minimal 1 angka.' },
        { status: 400 }
      )
    }

    if (role === 'siswa') {
      if (!nis) {
        return NextResponse.json(
          { error: 'NIS wajib diisi untuk siswa.' },
          { status: 400 }
        )
      }
      if (!kelas) {
        return NextResponse.json(
          { error: 'Kelas wajib diisi untuk siswa.' },
          { status: 400 }
        )
      }
    }

    if (role === 'guru') {
      const expectedToken = process.env.TEACHER_REGISTRATION_TOKEN?.trim()
      if (!expectedToken) {
        return NextResponse.json(
          { error: 'Pendaftaran guru belum dikonfigurasi. Hubungi administrator sekolah.' },
          { status: 503 }
        )
      }

      if (!kodeToken) {
        return NextResponse.json(
          { error: 'Kode Token Sekolah wajib diisi untuk guru.' },
          { status: 400 }
        )
      }

      if (!safeTokenCompare(kodeToken, expectedToken)) {
        return NextResponse.json(
          { error: 'Kode Token Sekolah tidak valid. Hubungi administrator sekolah.' },
          { status: 400 }
        )
      }
    }

    if (!supabaseAdmin) {
      return NextResponse.json(
        { error: 'Layanan pendaftaran sedang tidak tersedia.' },
        { status: 503 }
      )
    }

    const { data: authData, error: authError } = await supabaseAdmin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: {
        name,
        full_name: name,
        role,
        nis: role === 'siswa' ? nis : null,
        kelas: role === 'siswa' ? kelas : null,
      },
    })

    if (authError) {
      console.error('Auth error during registration:', authError.message)
      if (authError.message.toLowerCase().includes('already')) {
        return NextResponse.json(
          { error: 'Email sudah terdaftar.' },
          { status: 400 }
        )
      }
      return NextResponse.json(
        { error: 'Gagal membuat akun. Periksa kembali data Anda.' },
        { status: 400 }
      )
    }

    if (!authData.user) {
      return NextResponse.json(
        { error: 'Gagal membuat akun.' },
        { status: 500 }
      )
    }

    const nowIso = new Date().toISOString()
    const profileData = {
      id: authData.user.id,
      email,
      name,
      full_name: name,
      role,
      nis: role === 'siswa' ? nis : null,
      kelas: role === 'siswa' ? kelas : null,
      created_at: nowIso,
      updated_at: nowIso,
    }

    const { error: profileError } = await supabaseAdmin
      .from('profiles')
      .upsert(profileData, { onConflict: 'id' })

    if (profileError) {
      console.error('Profile creation failed, rolling back auth user:', profileError.message)
      await supabaseAdmin.auth.admin.deleteUser(authData.user.id)
      return NextResponse.json(
        { error: 'Gagal menyimpan profil akun. Silakan coba lagi.' },
        { status: 500 }
      )
    }

    if (role === 'siswa') {
      await supabaseAdmin.from('leaderboard').upsert(
        {
          student_id: authData.user.id,
          total_points: 0,
          total_submissions: 0,
          average_score: 0,
          highest_score: 0,
          updated_at: nowIso,
        },
        { onConflict: 'student_id' }
      )
    }

    return NextResponse.json({
      success: true,
      message: 'Registrasi berhasil. Silakan login.',
      user: {
        id: authData.user.id,
        email: authData.user.email,
        role,
      },
    })
  } catch (error: unknown) {
    console.error('Register error:', error)
    return NextResponse.json(
      { error: 'Registrasi gagal. Silakan coba lagi.' },
      { status: 500 }
    )
  }
}
