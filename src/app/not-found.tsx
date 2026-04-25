import Link from 'next/link'
import { FileText, ArrowLeft } from 'lucide-react'

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-gray-50 px-4 text-center">
      <div className="mb-6 flex h-16 w-16 items-center justify-center rounded-full bg-[#0f2444]/8">
        <FileText className="h-8 w-8 text-[#0f2444]/40" />
      </div>
      <h1 className="text-3xl font-extrabold text-[#0f2444]">404</h1>
      <p className="mt-2 text-gray-500">This page could not be found.</p>
      <Link href="/" className="btn-primary mt-6 gap-2">
        <ArrowLeft className="h-4 w-4" />
        Back to home
      </Link>
    </div>
  )
}
