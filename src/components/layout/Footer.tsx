import Link from 'next/link'
import { FileText } from 'lucide-react'

export default function Footer() {
  return (
    <footer className="border-t border-gray-100 bg-white">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="flex flex-col items-center justify-between gap-4 sm:flex-row">
          <Link href="/" className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-md bg-[#0f2444]">
              <FileText className="h-3.5 w-3.5 text-[#c9a84c]" />
            </div>
            <span className="text-sm font-bold text-[#0f2444]">AbstractAI</span>
          </Link>
          <p className="text-xs text-gray-500">
            © {new Date().getFullYear()} AbstractAI. AI-powered lease abstraction for CRE professionals.
          </p>
          <div className="flex gap-4">
            <Link href="/" className="text-xs text-gray-500 hover:text-gray-900">
              Privacy
            </Link>
            <Link href="/" className="text-xs text-gray-500 hover:text-gray-900">
              Terms
            </Link>
          </div>
        </div>
      </div>
    </footer>
  )
}
