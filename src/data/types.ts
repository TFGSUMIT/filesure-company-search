/**
 * Raw record shape from the CSV file.
 * Mapped fields are derived from the column names in companies.csv.
 */
export interface RawCompanyRecord {
  company_number: string
  name: string
  old_name: string | null
  state: string | null
  incorporated: string | null
  status: string | null
  paid_up_capital_inr: string | null
}

/** Normalized/company record used by the search engine and UI. */
export interface Company {
  id: string
  companyNumber: string
  currentName: string
  oldName: string | null
  state: string | null
  incorporated: string | null
  status: string | null
  paidUpCapitalInr: string | null
}

/** Filter option derived from dataset values. */
export type FilterOption = { label: string; value: string }

/** Filter state for state and status filters. */
export interface CompanyFilters {
  state: string
  status: string
}