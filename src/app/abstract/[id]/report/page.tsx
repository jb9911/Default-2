'use client'

export const dynamic = 'force-dynamic'

import { useEffect, useState } from 'react'
import { useParams } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { Abstraction } from '@/types'
import { formatCurrency, formatDate, formatNumber } from '@/lib/utils'
import { FileText, Printer } from 'lucide-react'

export default function ReportPage() {
  const params = useParams()
  const id = params.id as string
  const [abstraction, setAbstraction] = useState<Abstraction | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetch = async () => {
      const supabase = createClient()
      const { data } = await supabase
        .from('abstractions')
        .select('*')
        .eq('id', id)
        .single()
      setAbstraction(data as Abstraction)
      setLoading(false)
    }
    fetch()
  }, [id])

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center text-gray-400">
        Loading report...
      </div>
    )
  }

  if (!abstraction || !abstraction.extracted_json) {
    return (
      <div className="flex min-h-screen items-center justify-center text-red-500">
        Report not available.
      </div>
    )
  }

  const abs = abstraction.extracted_json
  const cn = abs.confidence_notes ?? {}
  const title = abs.premises?.address
    ? `${abs.premises.address}${abs.premises.suite ? ` — Suite ${abs.premises.suite}` : ''}`
    : abstraction.file_name

  return (
    <div className="min-h-screen bg-white">
      {/* Print controls - hidden on print */}
      <div className="no-print sticky top-0 z-10 flex items-center justify-between border-b border-gray-200 bg-gray-50 px-6 py-3">
        <div className="flex items-center gap-2">
          <FileText className="h-4 w-4 text-[#0f2444]" />
          <span className="text-sm font-medium text-[#0f2444]">Lease Abstract Report</span>
        </div>
        <button
          onClick={() => window.print()}
          className="btn-primary gap-2 py-2"
        >
          <Printer className="h-4 w-4" />
          Print / Save as PDF
        </button>
      </div>

      {/* Report content */}
      <div className="mx-auto max-w-4xl px-8 py-10 print:px-6 print:py-8">
        {/* Report Header */}
        <div className="mb-8 border-b-2 border-[#0f2444] pb-6">
          <div className="flex items-start justify-between">
            <div>
              <div className="mb-1 flex items-center gap-2">
                <div className="flex h-7 w-7 items-center justify-center rounded bg-[#0f2444]">
                  <FileText className="h-4 w-4 text-[#c9a84c]" />
                </div>
                <span className="text-sm font-bold uppercase tracking-widest text-[#0f2444]">AbstractAI</span>
              </div>
              <h1 className="mt-2 text-2xl font-extrabold text-[#0f2444]">Lease Abstract</h1>
              <p className="mt-1 text-base font-medium text-gray-700">{title}</p>
            </div>
            <div className="text-right text-xs text-gray-500">
              <p>Generated {new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}</p>
              <p className="mt-0.5">Source: {abstraction.file_name}</p>
              {Object.keys(cn).length > 0 && (
                <p className="mt-1 font-medium text-amber-600">
                  ⚠ {Object.keys(cn).length} field{Object.keys(cn).length !== 1 ? 's' : ''} flagged for review
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Sections */}
        <ReportSection title="PARTIES">
          <ReportGrid>
            <ReportField label="Landlord" value={abs.parties.landlord_name} flagged={!!cn['parties.landlord_name']} />
            <ReportField label="Tenant" value={abs.parties.tenant_name} flagged={!!cn['parties.tenant_name']} />
            <ReportField label="Guarantor" value={abs.parties.guarantor} flagged={!!cn['parties.guarantor']} />
          </ReportGrid>
        </ReportSection>

        <ReportSection title="PREMISES">
          <ReportGrid>
            <ReportField label="Address" value={abs.premises.address} className="col-span-2" />
            <ReportField label="Suite" value={abs.premises.suite} />
            <ReportField label="Floor" value={abs.premises.floor} />
            <ReportField label="Rentable SF" value={abs.premises.rsf != null ? `${formatNumber(abs.premises.rsf)} SF` : null} />
            <ReportField label="Usable SF" value={abs.premises.usf != null ? `${formatNumber(abs.premises.usf)} SF` : null} />
            <ReportField label="Lease Type" value={abs.premises.lease_type} />
          </ReportGrid>
        </ReportSection>

        <ReportSection title="LEASE TERM">
          <ReportGrid>
            <ReportField label="Commencement Date" value={formatDate(abs.term.commencement_date)} />
            <ReportField label="Expiration Date" value={formatDate(abs.term.expiration_date)} />
            <ReportField label="Term Length" value={abs.term.term_months != null ? `${abs.term.term_months} months` : null} />
          </ReportGrid>
        </ReportSection>

        <ReportSection title="BASE RENT">
          <ReportGrid>
            <ReportField label="Escalation Type" value={abs.rent.escalation_type} />
            <ReportField label="Escalation Rate" value={abs.rent.escalation_rate != null ? `${abs.rent.escalation_rate}%` : null} />
          </ReportGrid>
          {abs.rent.schedule.length > 0 && (
            <table className="mt-4 min-w-full border-collapse text-sm">
              <thead>
                <tr className="border-b border-gray-300 bg-gray-50">
                  <th className="py-2 pl-2 text-left text-xs font-semibold uppercase text-gray-600">Period</th>
                  <th className="py-2 text-right text-xs font-semibold uppercase text-gray-600">Monthly Rent</th>
                  <th className="py-2 text-right text-xs font-semibold uppercase text-gray-600">Annual Rent</th>
                  <th className="py-2 pr-2 text-right text-xs font-semibold uppercase text-gray-600">PSF</th>
                </tr>
              </thead>
              <tbody>
                {abs.rent.schedule.map((row, i) => (
                  <tr key={i} className="border-b border-gray-100">
                    <td className="py-1.5 pl-2 font-medium text-gray-800">{row.period}</td>
                    <td className="py-1.5 text-right text-gray-700">{formatCurrency(row.monthly_base_rent)}</td>
                    <td className="py-1.5 text-right text-gray-700">{formatCurrency(row.annual_base_rent)}</td>
                    <td className="py-1.5 pr-2 text-right text-gray-700">{row.psf != null ? `$${row.psf.toFixed(2)}` : 'N/A'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </ReportSection>

        <ReportSection title="OPERATING EXPENSES">
          <ReportGrid>
            <ReportField label="Structure" value={abs.operating_expenses.expense_structure} />
            <ReportField label="Base Year" value={abs.operating_expenses.base_year} />
            <ReportField label="CAP %" value={abs.operating_expenses.cap_percentage != null ? `${abs.operating_expenses.cap_percentage}%` : null} />
            <ReportField label="Est. NNN PSF" value={abs.operating_expenses.estimated_nnn_psf != null ? `$${abs.operating_expenses.estimated_nnn_psf.toFixed(2)}/SF` : null} />
          </ReportGrid>
        </ReportSection>

        <ReportSection title="TI ALLOWANCE">
          <ReportGrid>
            <ReportField label="Total Amount" value={formatCurrency(abs.ti_allowance.amount)} />
            <ReportField label="Per SF" value={abs.ti_allowance.per_sf != null ? `$${abs.ti_allowance.per_sf.toFixed(2)}/SF` : null} />
            <ReportField label="Deadline" value={abs.ti_allowance.deadline} />
            <ReportField label="Conditions" value={abs.ti_allowance.conditions} className="col-span-2" />
          </ReportGrid>
        </ReportSection>

        <ReportSection title="OPTIONS">
          {abs.options.renewal_options.length > 0 && (
            <div className="mb-3">
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-500">Renewal Options</p>
              {abs.options.renewal_options.map((opt, i) => (
                <div key={i} className="mb-2 rounded border border-gray-200 p-2.5 text-sm">
                  <span className="font-medium">{opt.count} option{opt.count !== 1 ? 's' : ''}</span>
                  {opt.notice_deadline_months && ` · ${opt.notice_deadline_months} months notice`}
                  {opt.rent_formula && ` · ${opt.rent_formula}`}
                </div>
              ))}
            </div>
          )}
          <ReportGrid>
            <ReportField label="Expansion Option" value={abs.options.expansion_option} />
            <ReportField label="Termination Option" value={abs.options.termination_option} />
          </ReportGrid>
        </ReportSection>

        <ReportSection title="ASSIGNMENT & SUBLETTING">
          <ReportGrid>
            <ReportField label="Subletting Allowed" value={abs.assignment.subletting_allowed === null ? null : abs.assignment.subletting_allowed ? 'Yes' : 'No'} />
            <ReportField label="Landlord Consent Required" value={abs.assignment.landlord_consent_required === null ? null : abs.assignment.landlord_consent_required ? 'Yes' : 'No'} />
            <ReportField label="Recapture Right" value={abs.assignment.recapture_right === null ? null : abs.assignment.recapture_right ? 'Yes' : 'No'} />
          </ReportGrid>
        </ReportSection>

        <ReportSection title="ROFO / ROFR">
          <ReportGrid>
            <ReportField label="Exists" value={abs.rofo_rofr.exists === null ? null : abs.rofo_rofr.exists ? 'Yes' : 'No'} />
            <ReportField label="Description" value={abs.rofo_rofr.description} className="col-span-2" />
          </ReportGrid>
        </ReportSection>

        <ReportSection title="KEY DATES">
          <ReportGrid>
            <ReportField label="Rent Commencement" value={formatDate(abs.key_dates.rent_commencement)} />
            <ReportField label="First Escalation" value={formatDate(abs.key_dates.first_escalation)} />
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Option Notice Deadlines</p>
              <p className="mt-1 text-sm text-gray-800">
                {abs.key_dates.option_notice_deadlines.length > 0
                  ? abs.key_dates.option_notice_deadlines.join(' · ')
                  : 'N/A'}
              </p>
            </div>
          </ReportGrid>
        </ReportSection>

        <ReportSection title="SPECIAL PROVISIONS">
          <ReportGrid>
            <ReportField label="Free Rent Period" value={abs.special_provisions.free_rent_period} />
            <ReportField label="Parking Ratio" value={abs.special_provisions.parking_ratio} />
            <ReportField label="Signage Rights" value={abs.special_provisions.signage_rights} />
            <ReportField label="Exclusivity" value={abs.special_provisions.exclusivity} />
          </ReportGrid>
        </ReportSection>

        {/* Review flags */}
        {Object.keys(cn).length > 0 && (
          <div className="mt-6 rounded border border-amber-300 bg-amber-50 p-4">
            <p className="mb-2 font-bold text-amber-800">⚠ Fields Flagged for Review</p>
            <ul className="space-y-1 text-sm text-amber-800">
              {Object.entries(cn).map(([path, reason]) => (
                <li key={path}>
                  • <strong>{path.replace(/_/g, ' ')}</strong>: {reason}
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Footer */}
        <div className="mt-10 border-t border-gray-200 pt-4 text-center text-xs text-gray-400">
          <p>
            Generated by AbstractAI · AI-powered lease abstraction ·{' '}
            <em>Always verify extracted data against original lease document.</em>
          </p>
        </div>
      </div>
    </div>
  )
}

function ReportSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mb-6 print-break-avoid">
      <h2 className="mb-3 border-b border-gray-200 pb-1.5 text-xs font-bold uppercase tracking-widest text-[#0f2444]">
        {title}
      </h2>
      {children}
    </div>
  )
}

function ReportGrid({ children }: { children: React.ReactNode }) {
  return <div className="grid grid-cols-3 gap-x-6 gap-y-4">{children}</div>
}

function ReportField({
  label,
  value,
  flagged,
  className,
}: {
  label: string
  value: string | number | null | undefined
  flagged?: boolean
  className?: string
}) {
  return (
    <div className={className}>
      <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">{label}</p>
      <p className={`mt-0.5 text-sm ${!value ? 'italic text-gray-400' : 'text-gray-900'}`}>
        {value ?? 'N/A'}
        {flagged && <span className="ml-1 text-amber-500">⚠</span>}
      </p>
    </div>
  )
}
