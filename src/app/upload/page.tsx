'use client'

export const dynamic = 'force-dynamic'

import { useState, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { useDropzone } from 'react-dropzone'
import Navbar from '@/components/layout/Navbar'
import {
  Upload,
  FileText,
  AlertCircle,
  CheckCircle2,
  Loader2,
  X,
} from 'lucide-react'

type Stage =
  | 'idle'
  | 'uploading'
  | 'extracting'
  | 'complete'
  | 'error'

const STAGE_MESSAGES: Record<Stage, string> = {
  idle: '',
  uploading: 'Uploading PDF to secure storage...',
  extracting: 'AI is reading and extracting lease data — this takes 30–90 seconds...',
  complete: 'Extraction complete! Redirecting...',
  error: '',
}

const STAGE_PROGRESS: Record<Stage, number> = {
  idle: 0,
  uploading: 20,
  extracting: 60,
  complete: 100,
  error: 0,
}

export default function UploadPage() {
  const [file, setFile] = useState<File | null>(null)
  const [stage, setStage] = useState<Stage>('idle')
  const [error, setError] = useState<string | null>(null)
  const router = useRouter()

  const onDrop = useCallback((accepted: File[], rejected: { file: File }[]) => {
    setError(null)
    if (rejected.length > 0) {
      setError('Please upload a valid PDF file (max 50MB).')
      return
    }
    if (accepted.length > 0) {
      setFile(accepted[0])
    }
  }, [])

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { 'application/pdf': ['.pdf'] },
    maxFiles: 1,
    maxSize: 50 * 1024 * 1024,
    disabled: stage !== 'idle',
  })

  const handleUpload = async () => {
    if (!file) return
    setError(null)
    setStage('uploading')

    try {
      // 1. Upload PDF
      const formData = new FormData()
      formData.append('file', file)

      const uploadRes = await fetch('/api/upload', {
        method: 'POST',
        body: formData,
      })

      if (!uploadRes.ok) {
        const data = await uploadRes.json()
        throw new Error(data.error || 'Upload failed')
      }

      const { abstractionId, storagePath } = await uploadRes.json()

      // 2. Extract
      setStage('extracting')

      const extractRes = await fetch('/api/extract', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ abstractionId, storagePath }),
      })

      if (!extractRes.ok) {
        const data = await extractRes.json()
        throw new Error(data.error || 'Extraction failed')
      }

      setStage('complete')
      setTimeout(() => router.push(`/abstract/${abstractionId}`), 1000)
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Something went wrong.')
      setStage('error')
    }
  }

  const isProcessing = stage === 'uploading' || stage === 'extracting'
  const progress = STAGE_PROGRESS[stage]

  return (
    <div className="flex min-h-screen flex-col bg-gray-50">
      <Navbar />

      <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-12">
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-[#0f2444]">New Lease Abstract</h1>
          <p className="mt-1 text-sm text-gray-500">
            Upload a PDF lease and AI will extract every key term automatically.
          </p>
        </div>

        {/* Dropzone */}
        <div
          {...getRootProps()}
          className={`relative cursor-pointer rounded-2xl border-2 border-dashed p-12 text-center transition-all ${
            isDragActive
              ? 'border-[#0f2444] bg-[#0f2444]/5'
              : file
              ? 'border-green-400 bg-green-50'
              : 'border-gray-300 bg-white hover:border-[#0f2444]/50 hover:bg-gray-50'
          } ${isProcessing || stage === 'complete' ? 'cursor-not-allowed opacity-60' : ''}`}
        >
          <input {...getInputProps()} />

          {file && !isProcessing && stage !== 'complete' ? (
            <div className="space-y-3">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-green-100">
                <FileText className="h-7 w-7 text-green-600" />
              </div>
              <div>
                <p className="font-semibold text-gray-900">{file.name}</p>
                <p className="text-sm text-gray-500">
                  {(file.size / (1024 * 1024)).toFixed(2)} MB · PDF
                </p>
              </div>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation()
                  setFile(null)
                  setError(null)
                }}
                className="inline-flex items-center gap-1 rounded-full bg-gray-100 px-3 py-1 text-xs text-gray-600 hover:bg-gray-200"
              >
                <X className="h-3 w-3" />
                Remove
              </button>
            </div>
          ) : isProcessing || stage === 'complete' ? (
            <div className="space-y-4">
              {stage === 'complete' ? (
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-green-100">
                  <CheckCircle2 className="h-7 w-7 text-green-600" />
                </div>
              ) : (
                <div className="mx-auto flex h-14 w-14 items-center justify-center">
                  <Loader2 className="h-10 w-10 animate-spin text-[#0f2444]" />
                </div>
              )}
              <div>
                <p className="font-semibold text-gray-900">
                  {STAGE_MESSAGES[stage]}
                </p>
                {stage === 'extracting' && (
                  <p className="mt-1 text-xs text-gray-500">
                    Claude AI is reading every page of your lease document...
                  </p>
                )}
              </div>
              {/* Progress bar */}
              <div className="mx-auto h-1.5 w-64 overflow-hidden rounded-full bg-gray-200">
                <div
                  className="h-full rounded-full bg-[#c9a84c] transition-all duration-700"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#0f2444]/8">
                <Upload className="h-7 w-7 text-[#0f2444]" />
              </div>
              <div>
                <p className="font-semibold text-gray-900">
                  {isDragActive ? 'Drop your PDF here' : 'Drag & drop your lease PDF'}
                </p>
                <p className="mt-1 text-sm text-gray-500">
                  or{' '}
                  <span className="text-[#0f2444] underline underline-offset-2">
                    browse to choose a file
                  </span>
                </p>
              </div>
              <p className="text-xs text-gray-400">PDF only · Max 50MB</p>
            </div>
          )}
        </div>

        {/* Error */}
        {error && (
          <div className="mt-4 flex items-start gap-2.5 rounded-lg bg-red-50 p-4 text-sm text-red-700 ring-1 ring-red-200">
            <AlertCircle className="mt-0.5 h-4 w-4 flex-shrink-0" />
            <div>
              <p className="font-semibold">Extraction failed</p>
              <p className="mt-0.5">{error}</p>
            </div>
          </div>
        )}

        {/* Action button */}
        {file && stage === 'idle' && (
          <button onClick={handleUpload} className="btn-primary mt-6 w-full justify-center py-3 text-base">
            <Zap className="h-4 w-4" />
            Extract Lease Data
          </button>
        )}

        {(stage === 'error') && (
          <button
            onClick={() => { setFile(null); setStage('idle'); setError(null) }}
            className="btn-secondary mt-4 w-full justify-center"
          >
            Try again with a different file
          </button>
        )}

        {/* Tips */}
        {stage === 'idle' && !file && (
          <div className="mt-8 rounded-xl bg-[#0f2444]/4 p-5">
            <h3 className="mb-3 text-sm font-semibold text-[#0f2444]">Tips for best results</h3>
            <ul className="space-y-2 text-sm text-gray-600">
              <li className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-4 w-4 flex-shrink-0 text-[#c9a84c]" />
                Use the original PDF, not a scan, if possible — text-based PDFs extract much more accurately.
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-4 w-4 flex-shrink-0 text-[#c9a84c]" />
                Include all exhibits and addenda in a single PDF for complete extraction.
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-4 w-4 flex-shrink-0 text-[#c9a84c]" />
                Fields with low confidence will be flagged for your review — always verify critical terms.
              </li>
            </ul>
          </div>
        )}
      </main>
    </div>
  )
}

// Need to import Zap for the button
function Zap({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
    </svg>
  )
}
