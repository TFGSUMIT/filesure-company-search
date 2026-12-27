import Papa from 'papaparse'
import type { RawCompanyRecord, Company, FilterOption } from './types'

const CSV_PATH = `${import.meta.env.BASE_URL}data/companies.csv`

/**
 * Normalize a raw CSV cell into a trimmed string or null.
 * Treats empty/whitespace-only cells and literal "null"/"undefined" strings as null.
 */
function cleanOptionalField(value: string | null | undefined): string | null {
  if (value === undefined || value === null) return null
  const trimmed = value.trim()
  if (!trimmed) return null
  return trimmed
}

/**
 * Load and parse the CSV file, returning typed Company records.
 *
 * - Preserves the original source file content.
 * - Trims whitespace from field values.
 * - Reports parsing warnings and malformed rows.
 * - Treats missing values as null (never "undefined" or "null" strings).
 */
export async function loadCompanyRecords(): Promise<Company[]> {
  const response = await fetch(CSV_PATH)
  if (!response.ok) {
    throw new Error(`Failed to load CSV from ${CSV_PATH}: ${response.status} ${response.statusText}`)
  }
  const csvText = await response.text()

  const parseResult = Papa.parse<RawCompanyRecord>(csvText, {
    header: true,
    dynamicTyping: false,
    skipEmptyLines: true,
    quoteChar: '"',
  })

  if (parseResult.errors.length > 0) {
    console.warn(
      `[loadCompanies] CSV parse warnings: ${parseResult.errors.length}`,
      parseResult.errors,
    )
  }

  const companies: Company[] = []

  parseResult.data.forEach((row, index) => {
    const companyNumber = (row.company_number ?? '').trim()
    const currentName = (row.name ?? '').trim()
    const oldName = cleanOptionalField(row.old_name)
    const state = cleanOptionalField(row.state)
    const incorporated = cleanOptionalField(row.incorporated)
    const status = cleanOptionalField(row.status)
    const paidUpCapitalInr = cleanOptionalField(row.paid_up_capital_inr)

    if (!companyNumber && !currentName) {
      console.warn(`[loadCompanies] Skipping malformed row ${index}: no company number or name`, row)
      return
    }

    companies.push({
      id: companyNumber || `no-id-${index}`,
      companyNumber,
      currentName,
      oldName,
      state,
      incorporated,
      status,
      paidUpCapitalInr,
    })
  })

  return companies
}

/**
 * Derive sorted filter options (state and status) from the loaded company records.
 * Does NOT prepend an "All" option — the UI renders the default empty option.
 */
export function deriveFilterOptions(companies: Company[]): {
  states: FilterOption[]
  statuses: FilterOption[]
} {
  const stateSet = new Set<string>()
  const statusSet = new Set<string>()

  for (const c of companies) {
    if (c.state) stateSet.add(c.state)
    if (c.status) statusSet.add(c.status)
  }

  const states: FilterOption[] = Array.from(stateSet)
    .sort((a, b) => a.localeCompare(b))
    .map(val => ({ label: val, value: val }))

  const statuses: FilterOption[] = Array.from(statusSet)
    .sort((a, b) => a.localeCompare(b))
    .map(val => ({ label: val, value: val }))

  return { states, statuses }
}
