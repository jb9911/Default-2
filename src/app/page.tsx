import Link from 'next/link'
import Navbar from '@/components/layout/Navbar'
import Footer from '@/components/layout/Footer'
import {
  Zap,
  Shield,
  Download,
  CheckCircle2,
  ArrowRight,
  Building2,
  Clock,
  BarChart3,
} from 'lucide-react'

const features = [
  {
    icon: Zap,
    title: 'Extract in Seconds',
    description:
      'Upload any commercial lease PDF and get a fully structured abstract in under 60 seconds — no manual data entry required.',
  },
  {
    icon: Shield,
    title: 'All Critical Fields',
    description:
      'Parties, rent schedules, TI allowances, options, operating expenses, key dates, assignment rights, and 30+ more fields extracted automatically.',
  },
  {
    icon: BarChart3,
    title: 'Confidence Flagging',
    description:
      'Any field where the AI has low confidence is automatically flagged for review, so you never miss an ambiguous clause.',
  },
  {
    icon: Download,
    title: 'Downloadable Reports',
    description:
      'Export clean, branded PDF abstracts ready for investor packages, deal memos, or internal records in one click.',
  },
  {
    icon: Building2,
    title: 'Deal History Dashboard',
    description:
      'Every abstraction is saved to your account. Search, review, and share past deals from a single organized dashboard.',
  },
  {
    icon: Clock,
    title: 'Save 2–4 Hours Per Lease',
    description:
      'What used to take a paralegal or analyst hours now takes minutes. Focus on deals, not data entry.',
  },
]

const extractedFields = [
  'Landlord & Tenant',
  'Premises Address & Suite',
  'RSF / USF',
  'Lease Type (NNN/Gross)',
  'Commencement & Expiration',
  'Full Rent Schedule',
  'Escalation Rate & Type',
  'Operating Expenses',
  'Base Year & CAM Cap',
  'TI Allowance',
  'Renewal Options',
  'Expansion Options',
  'Termination Option',
  'Subletting Rights',
  'ROFO / ROFR',
  'Free Rent Period',
  'Key Notice Dates',
  'Parking Ratio',
  'Signage Rights',
  'Exclusivity Clause',
]

export default function HomePage() {
  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />

      {/* Hero */}
      <section className="relative overflow-hidden bg-[#0f2444] px-4 py-20 sm:py-28 lg:py-36">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-10"
          style={{
            backgroundImage:
              'radial-gradient(circle at 20% 50%, #c9a84c 0%, transparent 50%), radial-gradient(circle at 80% 20%, #1a3a6b 0%, transparent 50%)',
          }}
        />
        <div className="relative mx-auto max-w-4xl text-center">
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-[#c9a84c]/30 bg-[#c9a84c]/10 px-4 py-1.5">
            <Zap className="h-3.5 w-3.5 text-[#c9a84c]" />
            <span className="text-xs font-semibold uppercase tracking-wide text-[#c9a84c]">
              Powered by Claude AI
            </span>
          </div>
          <h1 className="text-4xl font-extrabold leading-tight tracking-tight text-white sm:text-5xl lg:text-6xl">
            Lease abstraction in{' '}
            <span className="text-[#c9a84c]">seconds, not hours</span>
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-lg leading-relaxed text-blue-100/80">
            Upload any commercial real estate lease PDF and AbstractAI instantly
            extracts every critical term — rent schedule, options, TI, key dates,
            and 30+ more fields. Free forever.
          </p>
          <div className="mt-10 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link href="/login" className="btn-gold px-8 py-3 text-base">
              Get started free
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="#features"
              className="rounded-lg px-8 py-3 text-base font-semibold text-blue-100/80 transition-colors hover:text-white"
            >
              See how it works
            </Link>
          </div>
          <p className="mt-4 text-xs text-blue-200/50">
            No credit card required · PDF up to 50MB · Results in &lt;60 seconds
          </p>
        </div>
      </section>

      {/* Sample abstract preview */}
      <section className="border-b border-gray-100 bg-gray-50 px-4 py-14">
        <div className="mx-auto max-w-5xl">
          <p className="mb-6 text-center text-xs font-semibold uppercase tracking-widest text-gray-400">
            Sample output
          </p>
          <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-xl">
            {/* Mock browser chrome */}
            <div className="flex items-center gap-2 border-b border-gray-100 bg-gray-50 px-4 py-3">
              <div className="h-3 w-3 rounded-full bg-red-400" />
              <div className="h-3 w-3 rounded-full bg-yellow-400" />
              <div className="h-3 w-3 rounded-full bg-green-400" />
              <div className="ml-3 flex-1 rounded-md bg-gray-200 px-3 py-1 text-xs text-gray-500">
                abstractai.com/abstract/abc123
              </div>
            </div>
            {/* Mock abstract */}
            <div className="p-6">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h3 className="font-bold text-[#0f2444]">
                    123 Main Street, Suite 400 — Lease Abstract
                  </h3>
                  <p className="text-xs text-gray-500">Extracted on Apr 25, 2026 · 47 fields found</p>
                </div>
                <span className="rounded-full bg-green-50 px-3 py-1 text-xs font-semibold text-green-700 ring-1 ring-green-200">
                  Complete
                </span>
              </div>
              <div className="grid gap-4 sm:grid-cols-3">
                {[
                  { label: 'Tenant', value: 'Acme Corp, Inc.' },
                  { label: 'Landlord', value: 'Harbor Equity LLC' },
                  { label: 'Lease Type', value: 'NNN' },
                  { label: 'Commencement', value: 'January 1, 2024' },
                  { label: 'Expiration', value: 'December 31, 2033' },
                  { label: 'RSF', value: '12,500 SF' },
                  { label: 'Base Rent (Y1)', value: '$35,000 / mo' },
                  { label: 'Annual Escalation', value: '3.0%' },
                  { label: 'TI Allowance', value: '$50 / SF' },
                ].map(({ label, value }) => (
                  <div key={label} className="rounded-lg bg-gray-50 p-3">
                    <p className="field-label">{label}</p>
                    <p className="field-value">{value}</p>
                  </div>
                ))}
              </div>
              <div className="mt-3 flex items-center gap-2">
                <span className="review-badge">
                  ⚠ Review Recommended
                </span>
                <span className="text-xs text-gray-500">
                  Guarantor field — low confidence, verify in Section 12.4
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="px-4 py-20">
        <div className="mx-auto max-w-6xl">
          <div className="mb-14 text-center">
            <h2 className="text-3xl font-extrabold tracking-tight text-[#0f2444] sm:text-4xl">
              Everything you need to abstract faster
            </h2>
            <p className="mt-3 text-gray-500">
              Built for brokers, analysts, attorneys, and asset managers.
            </p>
          </div>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {features.map(({ icon: Icon, title, description }) => (
              <div key={title} className="card group transition-shadow hover:shadow-md">
                <div className="mb-4 inline-flex h-10 w-10 items-center justify-center rounded-lg bg-[#0f2444]/5 transition-colors group-hover:bg-[#0f2444]/10">
                  <Icon className="h-5 w-5 text-[#0f2444]" />
                </div>
                <h3 className="mb-2 font-bold text-gray-900">{title}</h3>
                <p className="text-sm leading-relaxed text-gray-500">{description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Fields extracted */}
      <section className="bg-[#0f2444] px-4 py-16">
        <div className="mx-auto max-w-5xl text-center">
          <h2 className="mb-2 text-2xl font-bold text-white sm:text-3xl">
            30+ fields extracted automatically
          </h2>
          <p className="mb-10 text-blue-200/60">
            Every critical clause, date, and dollar figure — in one structured report.
          </p>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
            {extractedFields.map((field) => (
              <div
                key={field}
                className="flex items-center gap-2 rounded-lg bg-white/5 px-3 py-2.5 text-sm text-blue-100"
              >
                <CheckCircle2 className="h-3.5 w-3.5 flex-shrink-0 text-[#c9a84c]" />
                {field}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="px-4 py-20">
        <div className="mx-auto max-w-4xl">
          <div className="mb-14 text-center">
            <h2 className="text-3xl font-extrabold tracking-tight text-[#0f2444] sm:text-4xl">
              Three steps to a complete abstract
            </h2>
          </div>
          <div className="grid gap-8 md:grid-cols-3">
            {[
              {
                step: '01',
                title: 'Upload your lease',
                description:
                  'Drag and drop any PDF lease up to 50MB. Works with scanned docs, digital leases, and everything in between.',
              },
              {
                step: '02',
                title: 'AI extracts the data',
                description:
                  'Claude AI reads every page, identifies key clauses, and structures the data into 30+ labeled fields.',
              },
              {
                step: '03',
                title: 'Download your abstract',
                description:
                  'Review the organized abstract online and download a clean PDF report — ready to share or file.',
              },
            ].map(({ step, title, description }) => (
              <div key={step} className="text-center">
                <div className="mb-4 inline-flex h-14 w-14 items-center justify-center rounded-full bg-[#0f2444] text-xl font-black text-[#c9a84c]">
                  {step}
                </div>
                <h3 className="mb-2 font-bold text-gray-900">{title}</h3>
                <p className="text-sm leading-relaxed text-gray-500">{description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="bg-gradient-to-br from-[#0f2444] to-[#1a3a6b] px-4 py-16">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-3xl font-extrabold text-white sm:text-4xl">
            Start abstracting for free
          </h2>
          <p className="mt-3 text-blue-200/70">
            No credit card. No setup fees. Just upload and go.
          </p>
          <Link href="/login" className="btn-gold mt-8 inline-flex px-10 py-3.5 text-base">
            Create your free account
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>

      <Footer />
    </div>
  )
}
