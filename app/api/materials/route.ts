import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { supabaseAdmin } from '@/lib/supabase/admin'

export const dynamic = 'force-dynamic'

const ALLOWED_MIME_TYPES = new Set([
  'application/pdf',
  'application/vnd.ms-powerpoint',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'application/octet-stream',
  '',
])

async function getAuthenticatedUser(request: NextRequest) {
  const supabase = await createClient()
  const authHeader = request.headers.get('Authorization')

  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.substring(7)
    const res = await supabase.auth.getUser(token)
    return { supabase, user: res.data.user, authError: res.error }
  }

  const res = await supabase.auth.getUser()
  return { supabase, user: res.data.user, authError: res.error }
}

export async function GET() {
  try {
    const supabase = await createClient()
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser()

    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { data: materials, error } = await supabase
      .from('materials')
      .select(
        `
        *,
        profiles:teacher_id (
          name,
          full_name
        )
      `
      )
      .order('created_at', { ascending: false })

    if (error) {
      console.error('Error fetching materials:', error.message)
      return NextResponse.json({ error: 'Failed to fetch materials' }, { status: 500 })
    }

    const transformedMaterials =
      materials?.map((m) => ({
        ...m,
        teacher_name: m.profiles?.full_name || m.profiles?.name || 'Guru',
        profiles: undefined,
      })) || []

    return NextResponse.json({
      success: true,
      materials: transformedMaterials,
    })
  } catch (error: unknown) {
    console.error('Materials GET error:', error)
    return NextResponse.json({ error: 'Failed to fetch materials' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const { supabase, user, authError } = await getAuthenticatedUser(request)

    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { data: profile } = await supabase
      .from('profiles')
      .select('role, name, full_name')
      .eq('id', user.id)
      .single()

    if (profile?.role !== 'guru') {
      return NextResponse.json({ error: 'Only teachers can upload materials' }, { status: 403 })
    }

    if (!supabaseAdmin) {
      return NextResponse.json({ error: 'Storage service not configured' }, { status: 503 })
    }

    const formData = await request.formData()
    const file = formData.get('file') as File | null
    const title = String(formData.get('title') || '').trim()
    const description = String(formData.get('description') || '').trim()
    const category = String(formData.get('category') || '').trim()

    if (!file || !title) {
      return NextResponse.json({ error: 'File and title are required' }, { status: 400 })
    }

    const fileName = file.name.toLowerCase()
    const validExtensions = ['.pdf', '.ppt', '.pptx']
    const dotIndex = fileName.lastIndexOf('.')
    const fileExtension = dotIndex >= 0 ? fileName.substring(dotIndex) : ''

    if (!validExtensions.includes(fileExtension) || !ALLOWED_MIME_TYPES.has(file.type)) {
      return NextResponse.json(
        { error: 'Invalid file type. Only PDF, PPT, and PPTX are allowed' },
        { status: 400 }
      )
    }

    const maxSize = 50 * 1024 * 1024
    if (file.size > maxSize) {
      return NextResponse.json({ error: 'File too large. Maximum size is 50MB' }, { status: 400 })
    }

    const timestamp = Date.now()
    const safeName = fileName.replace(/[^a-z0-9.-]/gi, '_')
    const storagePath = `materials/${user.id}/${timestamp}_${safeName}`

    const { error: uploadError } = await supabaseAdmin.storage
      .from('materials')
      .upload(storagePath, file, {
        contentType: file.type || 'application/octet-stream',
        upsert: false,
      })

    if (uploadError) {
      console.error('Upload error:', uploadError.message)
      return NextResponse.json({ error: 'Gagal mengupload ke storage' }, { status: 500 })
    }

    const { data: urlData } = supabaseAdmin.storage.from('materials').getPublicUrl(storagePath)

    let fileType: 'pdf' | 'ppt' | 'pptx' = 'pdf'
    if (fileExtension === '.ppt') fileType = 'ppt'
    else if (fileExtension === '.pptx') fileType = 'pptx'

    const nowIso = new Date().toISOString()
    const { data: material, error: dbError } = await supabaseAdmin
      .from('materials')
      .insert({
        teacher_id: user.id,
        title,
        description: description || null,
        file_name: file.name,
        file_url: urlData.publicUrl,
        file_type: fileType,
        file_size: file.size,
        category: category || null,
        created_at: nowIso,
        updated_at: nowIso,
      })
      .select()
      .single()

    if (dbError) {
      console.error('Database error:', dbError.message)
      await supabaseAdmin.storage.from('materials').remove([storagePath])
      return NextResponse.json({ error: 'Gagal menyimpan info ke database' }, { status: 500 })
    }

    return NextResponse.json({
      success: true,
      message: 'Material uploaded successfully',
      material: {
        ...material,
        teacher_name: profile?.full_name || profile?.name,
      },
    })
  } catch (error: unknown) {
    console.error('Materials POST error:', error)
    return NextResponse.json({ error: 'Failed to upload material' }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const materialId = searchParams.get('id')

    if (!materialId) {
      return NextResponse.json({ error: 'Material ID required' }, { status: 400 })
    }

    const { supabase, user, authError } = await getAuthenticatedUser(request)

    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { data: profile } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .single()

    if (profile?.role !== 'guru') {
      return NextResponse.json({ error: 'Only teachers can delete materials' }, { status: 403 })
    }

    if (!supabaseAdmin) {
      return NextResponse.json({ error: 'Storage service not configured' }, { status: 503 })
    }

    const { data: material, error: fetchError } = await supabaseAdmin
      .from('materials')
      .select('id, file_url')
      .eq('id', materialId)
      .maybeSingle()

    if (fetchError || !material) {
      return NextResponse.json({ error: 'Material not found' }, { status: 404 })
    }

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || ''
    const publicUrlPrefix = `${supabaseUrl}/storage/v1/object/public/materials/`
    let storagePath = ''

    if (material.file_url.startsWith(publicUrlPrefix)) {
      storagePath = material.file_url.substring(publicUrlPrefix.length)
    } else {
      const urlParts = material.file_url.split('/materials/')
      if (urlParts.length > 2) {
        storagePath = urlParts.slice(2).join('/materials/')
      } else if (urlParts.length === 2) {
        storagePath = urlParts[1]
      }
    }

    if (storagePath) {
      const { error: removeError } = await supabaseAdmin.storage
        .from('materials')
        .remove([storagePath])
      if (removeError) console.error('Error removing file from storage:', removeError.message)
    }

    const { error: deleteError } = await supabaseAdmin
      .from('materials')
      .delete()
      .eq('id', materialId)

    if (deleteError) {
      console.error('Delete error:', deleteError.message)
      return NextResponse.json({ error: 'Failed to delete material' }, { status: 500 })
    }

    return NextResponse.json({
      success: true,
      message: 'Material deleted successfully',
    })
  } catch (error: unknown) {
    console.error('Materials DELETE error:', error)
    return NextResponse.json({ error: 'Failed to delete material' }, { status: 500 })
  }
}
