'use client'

export const dynamic = 'force-dynamic'

import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import Navbar from '@/components/layout/Navbar'
import LeaseAbstractView from '@/components/ui/LeaseAbstractView'
import { createClient } from '@/lib/supabase/client'
import { Abstraction } from '@/types'
import {
  ArrowLeft,
  Download,
  FileText,
  Loader2,
  AlertCircle,
  RefreshCw,
} from 'lucide-react'

export default function AbstractPage() {
  const params = useParams()
  const id = params.id as string
  const router = useRouter()
  const [abstraction, setAbstraction] = useState<Abstraction | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let interval: NodeJS.Timeout | null = null

    const fetchAbstraction = async () => {
      const supabase = createClient()
      const { data, error: dbError } = await supabase
        .from('abstractions')
        .select('*')
        .eq('id', id)
        .single()

      if (dbError) {
        setError('Abstract not found or you do not have access.')
        setLoading(false)
        return
      }

      setAbstraction(data as Abstraction)
      setLoading(false)

      // Poll if still processing
      if (data.status === 'processing' || data.status === 'pending') {
        if (!interval) {
          interval = setInterval(fetchAbstraction, 3000)
        }
      } else {
        if (interval) {
          clearInterval(interval)
          interval = null
        }
      }
    }

    fetchAbstraction()

    return () => {
      if (interval) clearInterval(interval)
    }
  }, [id])

  const title = abstraction?.extracted_json?.premises?.address
    ? `${abstraction.extracted_json.premises.address}${abstraction.extracted_json.premises.suite ? ` — Suite ${abstraction.extracted_json.premises.suite}` : ''}`
    : abstraction?.file_name ?? 'Lease Abstract'

  const flaggedCount = abstraction?.extracted_json?.confidence_notes
    ? Object.keys(abstraction.extracted_json.confidence_notes).length
    : 0

  return (
    <div className="flex min-h-screen flex-col bg-gray-50">
      <Navbar />

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8">
        {/* Header */}
        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <Link
              href="/dashboard"
              className="mb-2 inline-flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-900"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Dashboard
            </Link>
            <h1 className="text-xl font-bold text-[#0f2444]">{title}</h1>
            {abstraction && (
              <p className="mt-1 text-sm text-gray-500">
                {abstraction.file_name} ·{' '}
                {new Date(abstraction.created_at).toLocaleDateString('en-US', {
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric',
                })}
                {flaggedCount > 0 && (
                  <span className="ml-2 inline-flex items-center gap-1 text-amber-600">
                    · ⚠ {flaggedCount} field{flaggedCount !== 1 ? 's' : ''} flagged for review
                  </span>
                )}
              </p>
            )}
          </div>

          {abstraction?.status === 'complete' && (
            <div className="flex items-center gap-2">
              <span className="rounded-full bg-green-50 px-3 py-1 text-xs font-semibold text-green-700 ring-1 ring-green-200">
                Complete
              </span>
              <Link
                href={`/abstract/${id}/report`}
                className="btn-primary gap-2"
                target="_blank"
              >
                <Download className="h-4 w-4" />
                Download Report
              </Link>
            </div>
          )}
        </div>

        {/* Content */}
        {loading && (
          <div className="flex flex-col items-center justify-center py-24 text-gray-400">
            <Loader2 className="mb-3 h-8 w-8 animate-spin text-[#0f2444]" />
            <p className="text-sm">Loading abstract...</p>
          </div>
        )}

        {error && (
          <div className="flex items-start gap-3 rounded-xl bg-red-50 p-5 text-sm text-red-700 ring-1 ring-red-200">
            <AlertCircle className="mt-0.5 h-5 w-5 flex-shrink-0" />
            <div>
              <p className="font-semibold">Error loading abstract</p>
              <p className="mt-0.5">{error}</p>
              <button onClick={() => router.push('/dashboard')} className="btn-secondary mt-3 text-xs">
                Back to Dashboard
              </button>
            </div>
          </div>
        )}

        {!loading && !error && abstraction && (
          <>
            {(abstraction.status === 'pending' || abstraction.status === 'processing') && (
              <div className="mb-6 flex items-start gap-3 rounded-xl bg-blue-50 p-5 text-sm text-blue-700 ring-1 ring-blue-200">
                <Loader2 className="mt-0.5 h-5 w-5 flex-shrink-0 animate-spin" />
                <div>
                  <p className="font-semibold">
                    {abstraction.status === 'pending' ? 'Queued for processing...' : 'AI is extracting lease data...'}
                  </p>
                  <p className="mt-0.5 text-blue-600">This page will automatically update when extraction is complete.</p>
                </div>
              </div>
            )}

            {abstraction.status === 'error' && (
              <div className="flex items-start gap-3 rounded-xl bg-red-50 p-5 text-sm text-red-700 ring-1 ring-red-200">
                <AlertCircle className="mt-0.5 h-5 w-5 flex-shrink-0" />
                <div>
                  <p className="font-semibold">Extraction failed</p>
                  <p className="mt-0.5">{abstraction.error_message ?? 'An unknown error occurred.'}</p>
                  <Link href="/upload" className="btn-secondary mt-3 inline-flex text-xs">
                    <RefreshCw className="h-3.5 w-3.5" />
                    Try with another file
                  </Link>
                </div>
              </div>
            )}

            {abstraction.status === 'complete' && abstraction.extracted_json && (
              <LeaseAbstractView abstract={abstraction.extracted_json} />
            )}

            {abstraction.status === 'complete' && !abstraction.extracted_json && (
              <div className="flex items-start gap-3 rounded-xl bg-amber-50 p-5 text-sm text-amber-700 ring-1 ring-amber-200">
                <FileText className="mt-0.5 h-5 w-5 flex-shrink-0" />
                <p>Extraction completed but no data was returned. The PDF may not contain selectable text.</p>
              </div>
            )}
          </>
        )}
      </main>
    </div>
  )
}
