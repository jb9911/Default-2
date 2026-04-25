export interface RentPeriod {
  period: string
  monthly_base_rent: number | null
  annual_base_rent: number | null
  psf: number | null
}

export interface RenewalOption {
  count: number
  notice_deadline_months: number | null
  rent_formula: string | null
}

export interface LeaseAbstract {
  confidence_notes?: Record<string, string>
  parties: {
    landlord_name: string | null
    tenant_name: string | null
    guarantor: string | null
  }
  premises: {
    address: string | null
    suite: string | null
    floor: string | null
    rsf: number | null
    usf: number | null
    lease_type: string | null
  }
  term: {
    commencement_date: string | null
    expiration_date: string | null
    term_months: number | null
  }
  rent: {
    schedule: RentPeriod[]
    escalation_type: string | null
    escalation_rate: number | null
  }
  operating_expenses: {
    expense_structure: string | null
    base_year: number | null
    cap_percentage: number | null
    estimated_nnn_psf: number | null
  }
  ti_allowance: {
    amount: number | null
    per_sf: number | null
    deadline: string | null
    conditions: string | null
  }
  options: {
    renewal_options: RenewalOption[]
    expansion_option: string | null
    termination_option: string | null
  }
  assignment: {
    subletting_allowed: boolean | null
    landlord_consent_required: boolean | null
    recapture_right: boolean | null
  }
  rofo_rofr: {
    exists: boolean | null
    description: string | null
  }
  key_dates: {
    rent_commencement: string | null
    first_escalation: string | null
    option_notice_deadlines: string[]
  }
  special_provisions: {
    free_rent_period: string | null
    parking_ratio: string | null
    signage_rights: string | null
    exclusivity: string | null
  }
}

export interface Abstraction {
  id: string
  user_id: string
  created_at: string
  file_name: string
  file_url: string | null
  raw_text: string | null
  extracted_json: LeaseAbstract | null
  status: 'pending' | 'processing' | 'complete' | 'error'
  error_message?: string | null
}
