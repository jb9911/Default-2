import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { createClient as createServerClient } from '@/lib/supabase/server'

export const maxDuration = 60

export async function POST(request: NextRequest) {
  // Authenticate user
  const supabaseAuth = await createServerClient()
  const { data: { user }, error: authError } = await supabaseAuth.auth.getUser()

  if (authError || !user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const formData = await request.formData()
  const file = formData.get('file') as File | null

  if (!file) {
    return NextResponse.json({ error: 'No file provided' }, { status: 400 })
  }

  if (file.type !== 'application/pdf') {
    return NextResponse.json({ error: 'File must be a PDF' }, { status: 400 })
  }

  const maxSize = 50 * 1024 * 1024 // 50MB
  if (file.size > maxSize) {
    return NextResponse.json({ error: 'File exceeds 50MB limit' }, { status: 400 })
  }

  // Use service role client for storage operations
  const supabaseAdmin = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  )

  const fileName = `${user.id}/${Date.now()}-${file.name.replace(/[^a-zA-Z0-9.\-_]/g, '_')}`
  const arrayBuffer = await file.arrayBuffer()
  const buffer = Buffer.from(arrayBuffer)

  // Upload to Supabase Storage
  const { error: uploadError } = await supabaseAdmin.storage
    .from('leases')
    .upload(fileName, buffer, {
      contentType: 'application/pdf',
      upsert: false,
    })

  if (uploadError) {
    console.error('Storage upload error:', uploadError)
    return NextResponse.json({ error: 'Failed to upload file' }, { status: 500 })
  }

  // Get public/signed URL
  const { data: urlData } = supabaseAdmin.storage
    .from('leases')
    .getPublicUrl(fileName)

  // Create abstraction record in DB
  const { data: abstraction, error: dbError } = await supabaseAdmin
    .from('abstractions')
    .insert({
      user_id: user.id,
      file_name: file.name,
      file_url: urlData.publicUrl,
      status: 'pending',
    })
    .select()
    .single()

  if (dbError) {
    console.error('DB insert error:', dbError)
    return NextResponse.json({ error: 'Failed to create record' }, { status: 500 })
  }

  return NextResponse.json({
    abstractionId: abstraction.id,
    fileUrl: urlData.publicUrl,
    storagePath: fileName,
  })
}
