import { NextRequest, NextResponse } from 'next/server'
import { createClient as createSupabase } from '@supabase/supabase-js'
import { createClient as createServerClient } from '@/lib/supabase/server'
import Anthropic from '@anthropic-ai/sdk'
import { chunkText } from '@/lib/utils'
import { LeaseAbstract } from '@/types'

export const maxDuration = 300

const SYSTEM_PROMPT = `You are an expert commercial real estate attorney and lease abstractor. Your task is to extract structured data from commercial lease documents. Be thorough, accurate, and precise. When a value is not found or unclear, return null. When you have low confidence in a value, add it to confidence_notes with a brief explanation.`

const EXTRACTION_PROMPT = `Extract ALL of the following fields from this commercial lease document. Return ONLY valid JSON — no markdown, no explanation, just the JSON object.

Required JSON structure:
{
  "confidence_notes": {
    "field_path": "reason for low confidence"
  },
  "parties": {
    "landlord_name": "string or null",
    "tenant_name": "string or null",
    "guarantor": "string or null"
  },
  "premises": {
    "address": "full street address or null",
    "suite": "suite/unit number or null",
    "floor": "floor number or null",
    "rsf": number_or_null,
    "usf": number_or_null,
    "lease_type": "NNN or Gross or Modified Gross or null"
  },
  "term": {
    "commencement_date": "YYYY-MM-DD or null",
    "expiration_date": "YYYY-MM-DD or null",
    "term_months": number_or_null
  },
  "rent": {
    "schedule": [
      {
        "period": "e.g. Year 1 or Months 1-12",
        "monthly_base_rent": number_or_null,
        "annual_base_rent": number_or_null,
        "psf": number_or_null
      }
    ],
    "escalation_type": "Fixed or CPI or Greater of CPI or Fixed or null",
    "escalation_rate": number_or_null
  },
  "operating_expenses": {
    "expense_structure": "NNN or Gross or Modified Gross or Base Year Stop or null",
    "base_year": number_or_null,
    "cap_percentage": number_or_null,
    "estimated_nnn_psf": number_or_null
  },
  "ti_allowance": {
    "amount": number_or_null,
    "per_sf": number_or_null,
    "deadline": "YYYY-MM-DD or description or null",
    "conditions": "string describing conditions or null"
  },
  "options": {
    "renewal_options": [
      {
        "count": number,
        "notice_deadline_months": number_or_null,
        "rent_formula": "description of how renewal rent is determined or null"
      }
    ],
    "expansion_option": "description or null",
    "termination_option": "description or null"
  },
  "assignment": {
    "subletting_allowed": boolean_or_null,
    "landlord_consent_required": boolean_or_null,
    "recapture_right": boolean_or_null
  },
  "rofo_rofr": {
    "exists": boolean_or_null,
    "description": "string or null"
  },
  "key_dates": {
    "rent_commencement": "YYYY-MM-DD or null",
    "first_escalation": "YYYY-MM-DD or null",
    "option_notice_deadlines": ["YYYY-MM-DD or description"]
  },
  "special_provisions": {
    "free_rent_period": "description or null",
    "parking_ratio": "e.g. 4/1000 RSF or null",
    "signage_rights": "description or null",
    "exclusivity": "description or null"
  }
}

LEASE DOCUMENT:
`

async function extractFromChunk(
  client: Anthropic,
  chunk: string,
  chunkIndex: number,
  totalChunks: number
): Promise<Partial<LeaseAbstract>> {
  const prompt =
    totalChunks > 1
      ? `${EXTRACTION_PROMPT}[CHUNK ${chunkIndex + 1} of ${totalChunks}]\n\n${chunk}`
      : `${EXTRACTION_PROMPT}${chunk}`

  const response = await client.messages.create({
    model: 'claude-sonnet-4-20250514',
    max_tokens: 4096,
    system: SYSTEM_PROMPT,
    messages: [{ role: 'user', content: prompt }],
  })

  const text = response.content[0].type === 'text' ? response.content[0].text : ''

  // Strip markdown code fences if present
  const cleaned = text.replace(/^```(?:json)?\n?/m, '').replace(/\n?```$/m, '').trim()

  try {
    return JSON.parse(cleaned)
  } catch {
    console.error('Failed to parse chunk response:', cleaned.slice(0, 200))
    return {}
  }
}

function mergeAbstracts(results: Partial<LeaseAbstract>[]): LeaseAbstract {
  const merged: LeaseAbstract = {
    confidence_notes: {},
    parties: { landlord_name: null, tenant_name: null, guarantor: null },
    premises: { address: null, suite: null, floor: null, rsf: null, usf: null, lease_type: null },
    term: { commencement_date: null, expiration_date: null, term_months: null },
    rent: { schedule: [], escalation_type: null, escalation_rate: null },
    operating_expenses: { expense_structure: null, base_year: null, cap_percentage: null, estimated_nnn_psf: null },
    ti_allowance: { amount: null, per_sf: null, deadline: null, conditions: null },
    options: { renewal_options: [], expansion_option: null, termination_option: null },
    assignment: { subletting_allowed: null, landlord_consent_required: null, recapture_right: null },
    rofo_rofr: { exists: null, description: null },
    key_dates: { rent_commencement: null, first_escalation: null, option_notice_deadlines: [] },
    special_provisions: { free_rent_period: null, parking_ratio: null, signage_rights: null, exclusivity: null },
  }

  for (const result of results) {
    if (!result) continue

    // Merge confidence notes
    if (result.confidence_notes) {
      merged.confidence_notes = { ...merged.confidence_notes, ...result.confidence_notes }
    }

    // Merge all sections — later chunks override null values from earlier ones
    const sections = [
      'parties', 'premises', 'term', 'operating_expenses',
      'ti_allowance', 'assignment', 'rofo_rofr', 'special_provisions',
    ] as const

    for (const section of sections) {
      if (result[section]) {
        const target = merged[section] as Record<string, unknown>
        const source = result[section] as Record<string, unknown>
        for (const key of Object.keys(source)) {
          if (source[key] !== null && source[key] !== undefined) {
            target[key] = source[key]
          }
        }
      }
    }

    // Merge rent
    if (result.rent) {
      if (result.rent.schedule?.length) {
        merged.rent.schedule = [...merged.rent.schedule, ...result.rent.schedule]
      }
      if (result.rent.escalation_type) merged.rent.escalation_type = result.rent.escalation_type
      if (result.rent.escalation_rate) merged.rent.escalation_rate = result.rent.escalation_rate
    }

    // Merge options
    if (result.options) {
      if (result.options.renewal_options?.length) {
        merged.options.renewal_options = [...merged.options.renewal_options, ...result.options.renewal_options]
      }
      if (result.options.expansion_option) merged.options.expansion_option = result.options.expansion_option
      if (result.options.termination_option) merged.options.termination_option = result.options.termination_option
    }

    // Merge key_dates
    if (result.key_dates) {
      if (result.key_dates.rent_commencement) merged.key_dates.rent_commencement = result.key_dates.rent_commencement
      if (result.key_dates.first_escalation) merged.key_dates.first_escalation = result.key_dates.first_escalation
      if (result.key_dates.option_notice_deadlines?.length) {
        merged.key_dates.option_notice_deadlines = [
          ...merged.key_dates.option_notice_deadlines,
          ...result.key_dates.option_notice_deadlines,
        ]
      }
    }
  }

  // Deduplicate rent schedule
  const seen = new Set<string>()
  merged.rent.schedule = merged.rent.schedule.filter((item) => {
    const key = item.period
    if (seen.has(key)) return false
    seen.add(key)
    return true
  })

  return merged
}

export async function POST(request: NextRequest) {
  const supabaseAuth = await createServerClient()
  const { data: { user }, error: authError } = await supabaseAuth.auth.getUser()

  if (authError || !user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { abstractionId, storagePath } = await request.json()

  if (!abstractionId || !storagePath) {
    return NextResponse.json({ error: 'Missing abstractionId or storagePath' }, { status: 400 })
  }

  const supabaseAdmin = createSupabase(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  )

  // Verify ownership
  const { data: record, error: fetchError } = await supabaseAdmin
    .from('abstractions')
    .select('id, user_id')
    .eq('id', abstractionId)
    .eq('user_id', user.id)
    .single()

  if (fetchError || !record) {
    return NextResponse.json({ error: 'Abstraction not found' }, { status: 404 })
  }

  // Mark as processing
  await supabaseAdmin
    .from('abstractions')
    .update({ status: 'processing' })
    .eq('id', abstractionId)

  try {
    // Download PDF from storage
    const { data: fileData, error: dlError } = await supabaseAdmin.storage
      .from('leases')
      .download(storagePath)

    if (dlError || !fileData) {
      throw new Error('Failed to download PDF from storage')
    }

    // Parse PDF text
    const arrayBuffer = await fileData.arrayBuffer()
    const buffer = Buffer.from(arrayBuffer)

    let rawText = ''
    try {
      // Dynamic import to avoid edge runtime issues
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const pdfModule = await import('pdf-parse') as any
      const pdfParse = pdfModule.default ?? pdfModule
      const pdfData = await pdfParse(buffer)
      rawText = pdfData.text
    } catch (pdfErr) {
      console.error('pdf-parse error:', pdfErr)
      throw new Error('Could not extract text from PDF. The file may be scanned or password-protected.')
    }

    if (!rawText || rawText.trim().length < 100) {
      throw new Error('PDF appears to be empty or unreadable. Please ensure the PDF contains selectable text.')
    }

    // Save raw text
    await supabaseAdmin
      .from('abstractions')
      .update({ raw_text: rawText.slice(0, 500000) }) // cap at 500k chars
      .eq('id', abstractionId)

    // Chunk if needed
    const chunks = chunkText(rawText, 80000, 2000)

    // Extract with Claude
    const anthropic = new Anthropic({
      apiKey: process.env.ANTHROPIC_API_KEY!,
    })

    const chunkResults: Partial<LeaseAbstract>[] = []
    for (let i = 0; i < chunks.length; i++) {
      const result = await extractFromChunk(anthropic, chunks[i], i, chunks.length)
      chunkResults.push(result)
    }

    // Merge results from all chunks
    const extractedJson = mergeAbstracts(chunkResults)

    // Save to DB
    await supabaseAdmin
      .from('abstractions')
      .update({
        extracted_json: extractedJson,
        status: 'complete',
        error_message: null,
      })
      .eq('id', abstractionId)

    return NextResponse.json({ success: true, abstractionId })
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Extraction failed'
    console.error('Extraction error:', message)

    await supabaseAdmin
      .from('abstractions')
      .update({
        status: 'error',
        error_message: message,
      })
      .eq('id', abstractionId)

    return NextResponse.json({ error: message }, { status: 500 })
  }
}
