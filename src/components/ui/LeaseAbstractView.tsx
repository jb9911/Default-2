import {
  Users,
  Building2,
  Calendar,
  DollarSign,
  Wrench,
  Gift,
  RefreshCw,
  ArrowLeftRight,
  Star,
  Clock,
  FileText,
} from 'lucide-react'
import { LeaseAbstract } from '@/types'
import { formatCurrency, formatDate, formatNumber } from '@/lib/utils'
import SectionCard from './SectionCard'
import AbstractField from './AbstractField'

interface Props {
  abstract: LeaseAbstract
}

export default function LeaseAbstractView({ abstract }: Props) {
  const cn = abstract.confidence_notes ?? {}

  const isFlagged = (path: string) => !!cn[path]
  const flagReason = (path: string) => cn[path] ?? undefined

  return (
    <div className="space-y-5">
      {/* Parties */}
      <SectionCard title="Parties" icon={Users}>
        <div className="grid gap-4 sm:grid-cols-3">
          <AbstractField
            label="Landlord"
            value={abstract.parties.landlord_name}
            flagged={isFlagged('parties.landlord_name')}
            flagReason={flagReason('parties.landlord_name')}
          />
          <AbstractField
            label="Tenant"
            value={abstract.parties.tenant_name}
            flagged={isFlagged('parties.tenant_name')}
            flagReason={flagReason('parties.tenant_name')}
          />
          <AbstractField
            label="Guarantor"
            value={abstract.parties.guarantor}
            flagged={isFlagged('parties.guarantor')}
            flagReason={flagReason('parties.guarantor')}
          />
        </div>
      </SectionCard>

      {/* Premises */}
      <SectionCard title="Premises" icon={Building2}>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <AbstractField
            label="Address"
            value={abstract.premises.address}
            flagged={isFlagged('premises.address')}
            flagReason={flagReason('premises.address')}
            className="sm:col-span-2 lg:col-span-1"
          />
          <AbstractField
            label="Suite"
            value={abstract.premises.suite}
            flagged={isFlagged('premises.suite')}
            flagReason={flagReason('premises.suite')}
          />
          <AbstractField
            label="Floor"
            value={abstract.premises.floor}
            flagged={isFlagged('premises.floor')}
            flagReason={flagReason('premises.floor')}
          />
          <AbstractField
            label="Rentable SF"
            value={abstract.premises.rsf != null ? `${formatNumber(abstract.premises.rsf)} SF` : null}
            flagged={isFlagged('premises.rsf')}
            flagReason={flagReason('premises.rsf')}
          />
          <AbstractField
            label="Usable SF"
            value={abstract.premises.usf != null ? `${formatNumber(abstract.premises.usf)} SF` : null}
            flagged={isFlagged('premises.usf')}
            flagReason={flagReason('premises.usf')}
          />
          <AbstractField
            label="Lease Type"
            value={abstract.premises.lease_type}
            flagged={isFlagged('premises.lease_type')}
            flagReason={flagReason('premises.lease_type')}
          />
        </div>
      </SectionCard>

      {/* Term */}
      <SectionCard title="Lease Term" icon={Calendar}>
        <div className="grid gap-4 sm:grid-cols-3">
          <AbstractField
            label="Commencement Date"
            value={formatDate(abstract.term.commencement_date)}
            flagged={isFlagged('term.commencement_date')}
            flagReason={flagReason('term.commencement_date')}
          />
          <AbstractField
            label="Expiration Date"
            value={formatDate(abstract.term.expiration_date)}
            flagged={isFlagged('term.expiration_date')}
            flagReason={flagReason('term.expiration_date')}
          />
          <AbstractField
            label="Term Length"
            value={abstract.term.term_months != null ? `${abstract.term.term_months} months` : null}
            flagged={isFlagged('term.term_months')}
            flagReason={flagReason('term.term_months')}
          />
        </div>
      </SectionCard>

      {/* Rent */}
      <SectionCard title="Base Rent" icon={DollarSign}>
        <div className="mb-5 grid gap-4 sm:grid-cols-2">
          <AbstractField
            label="Escalation Type"
            value={abstract.rent.escalation_type}
            flagged={isFlagged('rent.escalation_type')}
            flagReason={flagReason('rent.escalation_type')}
          />
          <AbstractField
            label="Escalation Rate"
            value={abstract.rent.escalation_rate != null ? `${abstract.rent.escalation_rate}%` : null}
            flagged={isFlagged('rent.escalation_rate')}
            flagReason={flagReason('rent.escalation_rate')}
          />
        </div>

        {abstract.rent.schedule.length > 0 && (
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100">
                  <th className="pb-2 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">
                    Period
                  </th>
                  <th className="pb-2 text-right text-xs font-semibold uppercase tracking-wide text-gray-500">
                    Monthly Rent
                  </th>
                  <th className="pb-2 text-right text-xs font-semibold uppercase tracking-wide text-gray-500">
                    Annual Rent
                  </th>
                  <th className="pb-2 text-right text-xs font-semibold uppercase tracking-wide text-gray-500">
                    PSF
                  </th>
                </tr>
              </thead>
              <tbody>
                {abstract.rent.schedule.map((row, i) => (
                  <tr key={i} className="border-b border-gray-50 last:border-0">
                    <td className="py-2 font-medium text-gray-900">{row.period || `Period ${i + 1}`}</td>
                    <td className="py-2 text-right text-gray-700">
                      {formatCurrency(row.monthly_base_rent)}
                    </td>
                    <td className="py-2 text-right text-gray-700">
                      {formatCurrency(row.annual_base_rent)}
                    </td>
                    <td className="py-2 text-right text-gray-700">
                      {row.psf != null ? `$${row.psf.toFixed(2)}` : 'N/A'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {abstract.rent.schedule.length === 0 && (
          <p className="text-sm italic text-gray-400">No rent schedule found in document.</p>
        )}
      </SectionCard>

      {/* Operating Expenses */}
      <SectionCard title="Operating Expenses" icon={Wrench}>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <AbstractField
            label="Structure"
            value={abstract.operating_expenses.expense_structure}
            flagged={isFlagged('operating_expenses.expense_structure')}
            flagReason={flagReason('operating_expenses.expense_structure')}
          />
          <AbstractField
            label="Base Year"
            value={abstract.operating_expenses.base_year}
            flagged={isFlagged('operating_expenses.base_year')}
            flagReason={flagReason('operating_expenses.base_year')}
          />
          <AbstractField
            label="CAP %"
            value={
              abstract.operating_expenses.cap_percentage != null
                ? `${abstract.operating_expenses.cap_percentage}%`
                : null
            }
            flagged={isFlagged('operating_expenses.cap_percentage')}
            flagReason={flagReason('operating_expenses.cap_percentage')}
          />
          <AbstractField
            label="Est. NNN PSF"
            value={
              abstract.operating_expenses.estimated_nnn_psf != null
                ? `$${abstract.operating_expenses.estimated_nnn_psf.toFixed(2)}/SF`
                : null
            }
            flagged={isFlagged('operating_expenses.estimated_nnn_psf')}
            flagReason={flagReason('operating_expenses.estimated_nnn_psf')}
          />
        </div>
      </SectionCard>

      {/* TI Allowance */}
      <SectionCard title="TI Allowance" icon={Gift}>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <AbstractField
            label="Total Amount"
            value={formatCurrency(abstract.ti_allowance.amount)}
            flagged={isFlagged('ti_allowance.amount')}
            flagReason={flagReason('ti_allowance.amount')}
          />
          <AbstractField
            label="Per SF"
            value={
              abstract.ti_allowance.per_sf != null
                ? `$${abstract.ti_allowance.per_sf.toFixed(2)}/SF`
                : null
            }
            flagged={isFlagged('ti_allowance.per_sf')}
            flagReason={flagReason('ti_allowance.per_sf')}
          />
          <AbstractField
            label="Deadline"
            value={abstract.ti_allowance.deadline}
            flagged={isFlagged('ti_allowance.deadline')}
            flagReason={flagReason('ti_allowance.deadline')}
          />
          <AbstractField
            label="Conditions"
            value={abstract.ti_allowance.conditions}
            flagged={isFlagged('ti_allowance.conditions')}
            flagReason={flagReason('ti_allowance.conditions')}
          />
        </div>
      </SectionCard>

      {/* Options */}
      <SectionCard title="Options" icon={RefreshCw}>
        <div className="space-y-5">
          {abstract.options.renewal_options.length > 0 ? (
            <div>
              <p className="field-label mb-3">Renewal Options</p>
              <div className="space-y-3">
                {abstract.options.renewal_options.map((opt, i) => (
                  <div key={i} className="rounded-lg border border-gray-100 bg-gray-50 p-3">
                    <div className="grid gap-3 sm:grid-cols-3">
                      <div>
                        <p className="field-label">Count</p>
                        <p className="field-value">{opt.count} option{opt.count !== 1 ? 's' : ''}</p>
                      </div>
                      <div>
                        <p className="field-label">Notice Deadline</p>
                        <p className="field-value">
                          {opt.notice_deadline_months != null
                            ? `${opt.notice_deadline_months} months prior`
                            : 'N/A'}
                        </p>
                      </div>
                      <div>
                        <p className="field-label">Rent Formula</p>
                        <p className="field-value">{opt.rent_formula ?? 'N/A'}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <p className="text-sm italic text-gray-400">No renewal options found.</p>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <AbstractField
              label="Expansion Option"
              value={abstract.options.expansion_option}
              flagged={isFlagged('options.expansion_option')}
              flagReason={flagReason('options.expansion_option')}
            />
            <AbstractField
              label="Termination Option"
              value={abstract.options.termination_option}
              flagged={isFlagged('options.termination_option')}
              flagReason={flagReason('options.termination_option')}
            />
          </div>
        </div>
      </SectionCard>

      {/* Assignment */}
      <SectionCard title="Assignment & Subletting" icon={ArrowLeftRight}>
        <div className="grid gap-4 sm:grid-cols-3">
          <AbstractField
            label="Subletting Allowed"
            value={abstract.assignment.subletting_allowed}
            flagged={isFlagged('assignment.subletting_allowed')}
            flagReason={flagReason('assignment.subletting_allowed')}
          />
          <AbstractField
            label="Landlord Consent Required"
            value={abstract.assignment.landlord_consent_required}
            flagged={isFlagged('assignment.landlord_consent_required')}
            flagReason={flagReason('assignment.landlord_consent_required')}
          />
          <AbstractField
            label="Recapture Right"
            value={abstract.assignment.recapture_right}
            flagged={isFlagged('assignment.recapture_right')}
            flagReason={flagReason('assignment.recapture_right')}
          />
        </div>
      </SectionCard>

      {/* ROFO / ROFR */}
      <SectionCard title="ROFO / ROFR" icon={Star}>
        <div className="grid gap-4 sm:grid-cols-2">
          <AbstractField
            label="Exists"
            value={abstract.rofo_rofr.exists}
            flagged={isFlagged('rofo_rofr.exists')}
            flagReason={flagReason('rofo_rofr.exists')}
          />
          <AbstractField
            label="Description"
            value={abstract.rofo_rofr.description}
            flagged={isFlagged('rofo_rofr.description')}
            flagReason={flagReason('rofo_rofr.description')}
          />
        </div>
      </SectionCard>

      {/* Key Dates */}
      <SectionCard title="Key Dates" icon={Clock}>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <AbstractField
            label="Rent Commencement"
            value={formatDate(abstract.key_dates.rent_commencement)}
            flagged={isFlagged('key_dates.rent_commencement')}
            flagReason={flagReason('key_dates.rent_commencement')}
          />
          <AbstractField
            label="First Escalation"
            value={formatDate(abstract.key_dates.first_escalation)}
            flagged={isFlagged('key_dates.first_escalation')}
            flagReason={flagReason('key_dates.first_escalation')}
          />
          <div className="sm:col-span-2 lg:col-span-1">
            <p className="field-label">Option Notice Deadlines</p>
            {abstract.key_dates.option_notice_deadlines.length > 0 ? (
              <ul className="mt-1 space-y-1">
                {abstract.key_dates.option_notice_deadlines.map((d, i) => (
                  <li key={i} className="field-value">
                    {formatDate(d) === d ? d : formatDate(d)}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-1 text-sm italic text-gray-400">N/A</p>
            )}
          </div>
        </div>
      </SectionCard>

      {/* Special Provisions */}
      <SectionCard title="Special Provisions" icon={FileText}>
        <div className="grid gap-4 sm:grid-cols-2">
          <AbstractField
            label="Free Rent Period"
            value={abstract.special_provisions.free_rent_period}
            flagged={isFlagged('special_provisions.free_rent_period')}
            flagReason={flagReason('special_provisions.free_rent_period')}
          />
          <AbstractField
            label="Parking Ratio"
            value={abstract.special_provisions.parking_ratio}
            flagged={isFlagged('special_provisions.parking_ratio')}
            flagReason={flagReason('special_provisions.parking_ratio')}
          />
          <AbstractField
            label="Signage Rights"
            value={abstract.special_provisions.signage_rights}
            flagged={isFlagged('special_provisions.signage_rights')}
            flagReason={flagReason('special_provisions.signage_rights')}
          />
          <AbstractField
            label="Exclusivity"
            value={abstract.special_provisions.exclusivity}
            flagged={isFlagged('special_provisions.exclusivity')}
            flagReason={flagReason('special_provisions.exclusivity')}
          />
        </div>
      </SectionCard>

      {/* Confidence notes summary */}
      {Object.keys(cn).length > 0 && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-5">
          <div className="mb-3 flex items-center gap-2">
            <span className="text-lg">⚠</span>
            <h3 className="font-bold text-amber-800">Review Recommended</h3>
          </div>
          <p className="mb-3 text-sm text-amber-700">
            The following fields had low confidence during extraction. Please verify these against the original document.
          </p>
          <ul className="space-y-1.5">
            {Object.entries(cn).map(([path, reason]) => (
              <li key={path} className="flex items-start gap-2 text-sm text-amber-800">
                <span className="mt-1 h-1.5 w-1.5 flex-shrink-0 rounded-full bg-amber-500" />
                <span>
                  <strong>{path.replace(/_/g, ' ')}</strong>: {reason}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}
