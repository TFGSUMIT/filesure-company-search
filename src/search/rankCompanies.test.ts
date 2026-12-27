import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import Papa from 'papaparse'
import { describe, it, expect, beforeAll } from 'vitest'
import type { Company, RawCompanyRecord } from '../data/types'
import { searchCompanies } from './rankCompanies'
import {
  formatCapitalFull,
  formatCapitalShort,
  formatIncorporatedDate,
  truncateQueryPreview,
} from '../utils/format'

let companies: Company[] = []

function loadDataset(): Company[] {
  const csvPath = resolve(process.cwd(), 'public/data/companies.csv')
  const csvText = readFileSync(csvPath, 'utf8')
  const parsed = Papa.parse<RawCompanyRecord>(csvText, {
    header: true,
    dynamicTyping: false,
    skipEmptyLines: true,
  })
  expect(parsed.errors).toHaveLength(0)

  return parsed.data.map(row => ({
    id: row.company_number.trim(),
    companyNumber: row.company_number.trim(),
    currentName: row.name.trim(),
    oldName: row.old_name && row.old_name.trim() ? row.old_name.trim() : null,
    state: row.state && row.state.trim() ? row.state.trim() : null,
    incorporated: row.incorporated && row.incorporated.trim() ? row.incorporated.trim() : null,
    status: row.status && row.status.trim() ? row.status.trim() : null,
    paidUpCapitalInr:
      row.paid_up_capital_inr && row.paid_up_capital_inr.trim()
        ? row.paid_up_capital_inr.trim()
        : null,
  }))
}

beforeAll(() => {
  companies = loadDataset()
})

describe('searchCompanies evaluated against full 600-row companies.csv', () => {
  it('loads exactly 600 company records', () => {
    expect(companies).toHaveLength(600)
  })

  it('returns all 600 rows deterministically for empty or whitespace queries', () => {
    const empty = searchCompanies(companies, '')
    const spaces = searchCompanies(companies, '    ')
    expect(empty.totalMatches).toBe(600)
    expect(spaces.totalMatches).toBe(600)
    expect(empty.ranked[0]?.matchKind).toBe('browse')
    expect(empty.companies.map(c => c.companyNumber)).toEqual(
      spaces.companies.map(c => c.companyNumber),
    )
    // Sorted alphabetically by currentName, then companyNumber
    for (let i = 1; i < empty.companies.length; i++) {
      const prev = empty.companies[i - 1]!
      const curr = empty.companies[i]!
      const cmp = prev.currentName.localeCompare(curr.currentName)
      expect(cmp <= 0).toBe(true)
      if (cmp === 0) {
        expect(prev.companyNumber.localeCompare(curr.companyNumber)).toBeLessThanOrEqual(0)
      }
    }
  })

  it('ranks EVERY single exact CIN #1 (Tier 1) — verbatim, lowercase, spaced, hyphenated', () => {
    for (const target of companies) {
      const exact = searchCompanies(companies, target.companyNumber)
      expect(exact.ranked[0]?.company.companyNumber).toBe(target.companyNumber)
      expect(exact.ranked[0]?.tier).toBe(1)
      expect(exact.ranked[0]?.matchKind).toBe('exact_cin')

      const lower = searchCompanies(companies, `  ${target.companyNumber.toLowerCase()}  `)
      expect(lower.ranked[0]?.company.companyNumber).toBe(target.companyNumber)
      expect(lower.ranked[0]?.tier).toBe(1)
    }

    const sample = companies[0]!
    const spaced = searchCompanies(
      companies,
      `${sample.companyNumber.slice(0, 6)} ${sample.companyNumber.slice(6, 12)}-${sample.companyNumber.slice(12)}`,
    )
    expect(spaced.ranked[0]?.company.companyNumber).toBe(sample.companyNumber)
    expect(spaced.ranked[0]?.tier).toBe(1)
  })

  it('matches EVERY single exact current company name in Tier 2 (including without parentheses)', () => {
    for (const target of companies) {
      const exact = searchCompanies(companies, target.currentName)
      const exactHit = exact.ranked.find(r => r.company.companyNumber === target.companyNumber)
      expect(exactHit).toBeDefined()
      expect(exactHit?.tier).toBe(2)

      // Strip parentheses like "(India)" -> "India"
      const withoutParens = target.currentName.replace(/[()]/g, '')
      if (withoutParens !== target.currentName) {
        const res = searchCompanies(companies, withoutParens)
        const hit = res.ranked.find(r => r.company.companyNumber === target.companyNumber)
        expect(hit?.tier).toBe(2)
      }
    }
  })

  it('matches EVERY single former/old company name in Tier 3 (and expands Pvt Ltd <-> Private Limited)', () => {
    const withOld = companies.filter(c => c.oldName !== null)
    expect(withOld.length).toBeGreaterThan(0)

    for (const target of withOld) {
      const oldName = target.oldName!
      const exact = searchCompanies(companies, oldName)
      const hit = exact.ranked.find(r => r.company.companyNumber === target.companyNumber)
      expect(hit, `Expected old_name "${oldName}" to find ${target.companyNumber}`).toBeDefined()
      expect(hit?.tier).toBe(3)

      // Also test expanded form when old_name uses "Pvt Ltd"
      if (/\bpvt\b/i.test(oldName)) {
        const expanded = oldName.replace(/\bpvt\b/gi, 'Private').replace(/\bltd\b/gi, 'Limited')
        const expRes = searchCompanies(companies, expanded)
        const expHit = expRes.ranked.find(r => r.company.companyNumber === target.companyNumber)
        expect(expHit, `Expected expanded "${expanded}" to find ${target.companyNumber}`).toBeDefined()
        expect(expHit?.tier).toBe(3)

        // Punctuated "Pvt. Ltd."
        const dotted = oldName.replace(/\bpvt\b/gi, 'Pvt.').replace(/\bltd\b/gi, 'Ltd.')
        const dotRes = searchCompanies(companies, dotted)
        const dotHit = dotRes.ranked.find(r => r.company.companyNumber === target.companyNumber)
        expect(dotHit?.tier).toBe(3)
      }
    }
  })

  it('enforces Tier 2 (exact current name) above Tier 3 (exact old name)', () => {
    const res = searchCompanies(companies, 'Udayan Healthcare Limited')
    const firstCurrentIdx = res.ranked.findIndex(r => r.tier === 2)
    const firstOldIdx = res.ranked.findIndex(r => r.tier === 3)
    expect(firstCurrentIdx).toBeGreaterThanOrEqual(0)
    expect(firstOldIdx).toBeGreaterThan(firstCurrentIdx)
    // Verify the company with old_name "Udayan Healthcare Limited" is in Tier 3
    const vasundhra = res.ranked.find(r => r.company.companyNumber === 'U86586MH2014PLC102740')
    expect(vasundhra?.tier).toBe(3)
    expect(vasundhra?.matchKind).toBe('exact_old_name')
  })

  it('handles partial CIN queries cleanly', () => {
    const suffix = searchCompanies(companies, '100000')
    expect(suffix.ranked[0]?.company.companyNumber).toBe('U63241UP2023PTC100000')
    expect(suffix.ranked[0]?.matchKind).toBe('cin_partial')

    const prefix = searchCompanies(companies, 'U63241UP2023')
    expect(prefix.ranked[0]?.company.companyNumber).toBe('U63241UP2023PTC100000')
    expect(prefix.ranked[0]?.tier).toBe(4)
  })

  it('handles out-of-order multi-token and prefix queries', () => {
    const ordered = searchCompanies(companies, 'bluepeak infra')
    const reversed = searchCompanies(companies, 'infra bluepeak')

    expect(ordered.totalMatches).toBeGreaterThan(0)
    expect(reversed.totalMatches).toBeGreaterThan(0)
    expect(
      ordered.companies.some(c => c.companyNumber === 'U26441RJ1988PLC100137'),
    ).toBe(true)
    expect(
      reversed.companies.some(c => c.companyNumber === 'U26441RJ1988PLC100137'),
    ).toBe(true)
  })

  it('achieves high recall for real-world typos and transpositions across all 600 rows', () => {
    // 1. Named real-world typo queries
    const cases: Array<{ query: string; expectedSubstring: string }> = [
      { query: 'chandka textils', expectedSubstring: 'Chandika Textiles' },
      { query: 'cahndika', expectedSubstring: 'Chandika' },
      { query: 'blupak infra', expectedSubstring: 'Bluepeak Infra' },
      { query: 'blupeek', expectedSubstring: 'Bluepeak' },
      { query: 'harborly elctricals', expectedSubstring: 'Harbourly Electricals' },
      { query: 'everline fods', expectedSubstring: 'Everline Foods' },
      { query: 'sahyadrya', expectedSubstring: 'Sahyadriya' },
      { query: 'vasundra chemcals', expectedSubstring: 'Vasundhra Chemicals' },
      { query: 'kaverya tradng', expectedSubstring: 'Kaveriya Trading' },
      { query: 'indrayni', expectedSubstring: 'Indrayani' },
      { query: 'zephyrs', expectedSubstring: 'Zephyrus' },
    ]

    for (const { query, expectedSubstring } of cases) {
      const res = searchCompanies(companies, query)
      expect(res.totalMatches, `Expected typo query "${query}" to return matches`).toBeGreaterThan(0)
      expect(
        res.companies[0]?.currentName.includes(expectedSubstring) ||
          res.companies[0]?.oldName?.includes(expectedSubstring),
        `Expected top result for "${query}" to match "${expectedSubstring}", got "${res.companies[0]?.currentName}"`,
      ).toBe(true)
    }

    // 2. Systematic single-character deletion & adjacent-transposition benchmark on ALL 600 rows
    let deletionHits = 0
    let transpositionHits = 0

    for (const target of companies) {
      const brand = target.currentName.split(' ')[0]!
      // Delete 2nd character
      const deleted = brand.slice(0, 1) + brand.slice(2)
      const delRes = searchCompanies(companies, deleted)
      if (delRes.companies.some(c => c.currentName.startsWith(brand))) deletionHits++

      // Transpose chars at index 1 and 2
      const transposed = brand[0]! + brand[2]! + brand[1]! + brand.slice(3)
      const transRes = searchCompanies(companies, transposed)
      if (transRes.companies.some(c => c.currentName.startsWith(brand))) transpositionHits++
    }

    expect(deletionHits).toBe(600)
    expect(transpositionHits).toBe(600)
  }, 20000)

  it('returns 0 results for unrelated / gibberish queries', () => {
    const noise = ['zzzzzzzzz', 'xyznonexistent999', '1234567890', 'qwertyuiop', '@@@@@']
    for (const q of noise) {
      const res = searchCompanies(companies, q)
      expect(res.totalMatches, `Expected 0 results for "${q}"`).toBe(0)
      expect(res.companies).toEqual([])
    }
  })

  it('applies state and status filters strictly (including excluding nulls)', () => {
    const res = searchCompanies(companies, 'Chandika Textiles', {
      state: 'Karnataka',
      status: 'Active',
    })
    expect(res.totalMatches).toBeGreaterThan(0)
    for (const c of res.companies) {
      expect(c.state).toBe('Karnataka')
      expect(c.status).toBe('Active')
    }

    // Null state must be excluded when state filter is active
    const withNull: Company[] = [
      ...companies.slice(0, 5),
      {
        id: 'NULL-STATE-1',
        companyNumber: 'U00000XX2020PTC000001',
        currentName: 'Chandika Textiles Null State',
        oldName: null,
        state: null,
        incorporated: null,
        status: null,
        paidUpCapitalInr: null,
      },
    ]
    const filtered = searchCompanies(withNull, 'Chandika', { state: 'Karnataka' })
    expect(filtered.companies.some(c => c.id === 'NULL-STATE-1')).toBe(false)
  })

  it('maintains strictly non-decreasing tier order for every query', () => {
    const queries = [
      'U63241UP2023PTC100000',
      'Udayan Healthcare Limited',
      'Everline Foods Pvt Ltd',
      'Bluepeak',
      'cahndika',
      'textiles',
    ]
    for (const q of queries) {
      const res = searchCompanies(companies, q)
      for (let i = 1; i < res.ranked.length; i++) {
        expect(res.ranked[i]!.tier).toBeGreaterThanOrEqual(res.ranked[i - 1]!.tier)
      }
    }
  })

  it('handles very long and special-character inputs safely and quickly', () => {
    const start = performance.now()
    const longWord = 'a'.repeat(2000)
    const longPhrase = 'Chandika Textiles '.repeat(60)
    const specialInputs = [
      longWord,
      longPhrase,
      '<script>alert(1)</script>',
      "' OR 1=1 --",
      '().,;:/-_\'"`',
    ]

    for (const q of specialInputs) {
      const res = searchCompanies(companies, q)
      expect(Array.isArray(res.companies)).toBe(true)
    }

    expect(searchCompanies(companies, longWord).totalMatches).toBe(0)
    expect(searchCompanies(companies, '<script>alert(1)</script>').totalMatches).toBe(0)
    expect(performance.now() - start).toBeLessThan(250)
  })

  it('formats company metadata cleanly for disambiguation', () => {
    expect(formatIncorporatedDate('2023-07-22')).toBe('22 Jul 2023')
    expect(formatIncorporatedDate(null)).toBe('Not available')
    expect(formatCapitalShort('14200000')).toBe('₹1.42 Cr')
    expect(formatCapitalShort('600000')).toBe('₹6.00 L')
    expect(formatCapitalShort('45000')).toBe('₹45,000')
    expect(formatCapitalShort(null)).toBe('Not available')
    expect(formatCapitalFull('14200000')).toBe('₹1,42,00,000')
    expect(truncateQueryPreview('a'.repeat(120), 80)).toEqual({
      text: `${'a'.repeat(80)}…`,
      truncated: true,
    })
  })
})
