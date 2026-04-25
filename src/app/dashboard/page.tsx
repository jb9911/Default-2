'use client'

export const dynamic = 'force-dynamic'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import Navbar from '@/components/layout/Navbar'
import {
  Plus,
  FileText,
  ChevronRight,
  Loader2,
  AlertCircle,
  Building2,
  Clock,
  CheckCircle2,
  XCircle,
  RefreshCw,
} from 'lucide-react'
import { Abstraction } from '@/types'

function StatusBadge({ status }: { status: Abstraction['status'] }) {
  const map = {
    pending: {
      label: 'Queued',
      cls: 'bg-gray-50 text-gray-600 ring-gray-200',
      icon: Clock,
    },
    processing: {
      label: 'Processing',
      cls: 'bg-blue-50 text-blue-700 ring-blue-200',
      icon: Loader2,
    },
    complete: {
      label: 'Complete',
      cls: 'bg-green-50 text-green-700 ring-green-200',
      icon: CheckCircle2,
    },
    error: {
      label: 'Failed',
      cls: 'bg-red-50 text-red-700 ring-red-200',
      icon: XCircle,
    },
  }

  const { label, cls, icon: Icon } = map[status] ?? map.pending

  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ${cls}`}>
      <Icon className={`h-3.5 w-3.5 ${status === 'processing' ? 'animate-spin' : ''}`} />
      {label}
    </span>
  )
}

export default function DashboardPage() {
  const [abstractions, setAbstractions] = useState<Abstraction[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [userName, setUserName] = useState<string | null>(null)

  useEffect(() => {
    const supabase = createClient()

    const loadData = async () => {
      const { data: { user } } = await supabase.auth.getUser()
      if (user) {
        setUserName(user.email?.split('@')[0] ?? null)
      }

      const { data, error: fetchError } = await supabase
        .from('abstractions')
        .select('id, created_at, file_name, file_url, status, error_message, extracted_json')
        .order('created_at', { ascending: false })
        .limit(100)

      if (fetchError) {
        setError(fetchError.message)
      } else {
        setAbstractions((data as Abstraction[]) ?? [])
      }
      setLoading(false)
    }

    loadData()

    // Real-time subscription for status updates
    const channel = supabase
      .channel('abstractions-changes')
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'abstractions' },
        (payload) => {
          setAbstractions((prev) =>
            prev.map((a) =>
              a.id === payload.new.id ? ({ ...a, ...payload.new } as Abstraction) : a
            )
          )
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [])

  const stats = {
    total: abstractions.length,
    complete: abstractions.filter((a) => a.status === 'complete').length,
    processing: abstractions.filter(
      (a) => a.status === 'processing' || a.status === 'pending'
    ).length,
  }

  return (
    <div className="flex min-h-screen flex-col bg-gray-50">
      <Navbar />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">
        {/* Header */}
        <div className="mb-8 flex items-start justify-between">
          <div>
            <h1 className="text-2xl font-bold text-[#0f2444]">
              {userName ? `Welcome back, ${userName}` : 'Dashboard'}
            </h1>
            <p className="mt-1 text-sm text-gray-500">
              All your lease abstractions in one place.
            </p>
          </div>
          <Link href="/upload" className="btn-primary gap-2">
            <Plus className="h-4 w-4" />
            New Abstract
          </Link>
        </div>

        {/* Stats */}
        <div className="mb-8 grid gap-4 sm:grid-cols-3">
          <div className="card">
            <p className="field-label">Total Abstractions</p>
            <p className="mt-1 text-3xl font-extrabold text-[#0f2444]">{stats.total}</p>
          </div>
          <div className="card">
            <p className="field-label">Completed</p>
            <p className="mt-1 text-3xl font-extrabold text-green-600">{stats.complete}</p>
          </div>
          <div className="card">
            <p className="field-label">In Progress</p>
            <p className="mt-1 text-3xl font-extrabold text-blue-600">{stats.processing}</p>
          </div>
        </div>

        {/* Abstractions list */}
        {loading && (
          <div className="flex items-center justify-center py-20 text-gray-400">
            <Loader2 className="mr-2 h-5 w-5 animate-spin" />
            Loading your abstractions...
          </div>
        )}

        {error && (
          <div className="flex items-start gap-3 rounded-xl bg-red-50 p-4 text-sm text-red-700 ring-1 ring-red-200">
            <AlertCircle className="mt-0.5 h-4 w-4 flex-shrink-0" />
            {error}
          </div>
        )}

        {!loading && !error && abstractions.length === 0 && (
          <div className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-gray-200 bg-white py-20 text-center">
            <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-[#0f2444]/5">
              <FileText className="h-8 w-8 text-[#0f2444]/30" />
            </div>
            <h3 className="font-semibold text-gray-700">No abstractions yet</h3>
            <p className="mt-1 text-sm text-gray-500">
              Upload your first lease to get started.
            </p>
            <Link href="/upload" className="btn-primary mt-5 gap-2">
              <Plus className="h-4 w-4" />
              Upload a Lease
            </Link>
          </div>
        )}

        {!loading && !error && abstractions.length > 0 && (
          <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
            <div className="border-b border-gray-100 px-5 py-3.5">
              <h2 className="text-sm font-semibold text-gray-700">
                {abstractions.length} abstraction{abstractions.length !== 1 ? 's' : ''}
              </h2>
            </div>
            <ul className="divide-y divide-gray-50">
              {abstractions.map((a) => {
                const address = a.extracted_json?.premises?.address
                const tenant = a.extracted_json?.parties?.tenant_name
                const flagCount = a.extracted_json?.confidence_notes
                  ? Object.keys(a.extracted_json.confidence_notes).length
                  : 0

                return (
                  <li key={a.id}>
                    <Link
                      href={`/abstract/${a.id}`}
                      className="flex items-center gap-4 px-5 py-4 transition-colors hover:bg-gray-50"
                    >
                      <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-lg bg-[#0f2444]/5">
                        <Building2 className="h-5 w-5 text-[#0f2444]/60" />
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <p className="truncate font-medium text-gray-900">
                            {address ?? a.file_name}
                          </p>
                          <StatusBadge status={a.status} />
                          {flagCount > 0 && (
                            <span className="rounded-full bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-600 ring-1 ring-amber-200">
                              ⚠ {flagCount} flagged
                            </span>
                          )}
                        </div>
                        <div className="mt-0.5 flex items-center gap-3 text-xs text-gray-500">
                          {tenant && <span>{tenant}</span>}
                          {tenant && <span>·</span>}
                          <span className="flex items-center gap-1">
                            <Clock className="h-3 w-3" />
                            {new Date(a.created_at).toLocaleDateString('en-US', {
                              month: 'short',
                              day: 'numeric',
                              year: 'numeric',
                            })}
                          </span>
                          {a.status === 'error' && a.error_message && (
                            <>
                              <span>·</span>
                              <span className="text-red-500 truncate max-w-xs">
                                {a.error_message}
                              </span>
                            </>
                          )}
                        </div>
                      </div>

                      <div className="flex flex-shrink-0 items-center gap-3">
                        {a.status === 'complete' && (
                          <span className="hidden text-xs text-gray-400 sm:block">View abstract</span>
                        )}
                        {a.status === 'error' && (
                          <Link
                            href="/upload"
                            onClick={(e) => e.stopPropagation()}
                            className="flex items-center gap-1 text-xs text-red-500 hover:underline"
                          >
                            <RefreshCw className="h-3 w-3" />
                            Retry
                          </Link>
                        )}
                        <ChevronRight className="h-4 w-4 text-gray-300" />
                      </div>
                    </Link>
                  </li>
                )
              })}
            </ul>
          </div>
        )}
      </main>
    </div>
  )
}
