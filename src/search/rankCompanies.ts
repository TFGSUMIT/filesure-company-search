/**
 * Deterministic 7-tier company search and ranking engine.
 *
 * Priority hierarchy (higher tier always outranks lower tier, regardless of fuzzy score):
 * 1. Exact company number / CIN match (case-insensitive, separator-tolerant)
 * 2. Exact current company name match (strict or canonical Pvt/Private, Ltd/Limited)
 * 3. Exact former/old company name match (strict or canonical)
 * 4. Strong normalized current-name match (prefix, token, substring) or partial CIN match
 * 5. Strong normalized former-name match (prefix, token, substring)
 * 6. Fuzzy current-name match (Fuse.js + bounded Damerau-Levenshtein token check)
 * 7. Fuzzy former-name match (Fuse.js + bounded Damerau-Levenshtein token check)
 *
 * Non-matching records are excluded when a query is non-empty.
 * Within each tier, results sort by relevance score (desc), then currentName (asc),
 * then companyNumber (asc) for 100% deterministic ordering.
 */

import Fuse from 'fuse.js'
import type { Company } from '../data/types'
import {
  normalizeQuery,
  normalizeCompanyName,
  canonicalizeName,
  tokenize,
  normalizeCompanyIdentifier,
} from './normalize'

export type MatchTier = 1 | 2 | 3 | 4 | 5 | 6 | 7

export type MatchKind =
  | 'browse'
  | 'exact_cin'
  | 'exact_name'
  | 'exact_old_name'
  | 'cin_partial'
  | 'name_strong'
  | 'old_name_strong'
  | 'name_fuzzy'
  | 'old_name_fuzzy'

export interface RankedCompany {
  company: Company
  tier: MatchTier | 0
  matchKind: MatchKind
  matchLabel: string
  score: number
}

export interface SearchResult {
  companies: Company[]
  ranked: RankedCompany[]
  totalMatches: number
  normalizedQuery: string
  query: string
}

interface PreparedCompany {
  company: Company
  normalizedId: string
  strictName: string
  canonicalName: string
  nameTokens: string[]
  strictOldName: string | null
  canonicalOldName: string | null
  oldNameTokens: string[]
}

interface SearchIndex {
  prepared: PreparedCompany[]
  byId: Map<string, PreparedCompany>
  byCin: Map<string, PreparedCompany>
  nameFuse: Fuse<PreparedCompany>
  oldNameFuse: Fuse<PreparedCompany> | null
}

const indexCache = new WeakMap<Company[], SearchIndex>()

function getSearchIndex(companies: Company[]): SearchIndex {
  const cached = indexCache.get(companies)
  if (cached && cached.prepared.length === companies.length) {
    return cached
  }

  const prepared = companies.map(prepareCompany)
  const byId = new Map<string, PreparedCompany>()
  const byCin = new Map<string, PreparedCompany>()
  const withOldName: PreparedCompany[] = []

  for (const item of prepared) {
    byId.set(item.company.id, item)
    if (item.normalizedId) byCin.set(item.normalizedId, item)
    if (item.canonicalOldName !== null) withOldName.push(item)
  }

  const fuseOptions = {
    includeScore: true,
    ignoreLocation: true,
    threshold: 0.38,
    minMatchCharLength: 2,
  }

  const nameFuse = new Fuse(prepared, {
    ...fuseOptions,
    keys: ['canonicalName'],
  })

  const oldNameFuse =
    withOldName.length > 0
      ? new Fuse(withOldName, {
          ...fuseOptions,
          keys: ['canonicalOldName'],
        })
      : null

  const index: SearchIndex = { prepared, byId, byCin, nameFuse, oldNameFuse }
  indexCache.set(companies, index)
  return index
}

const MATCH_LABELS: Record<MatchKind, string> = {
  browse: '',
  exact_cin: 'Exact CIN match',
  exact_name: 'Exact company name match',
  exact_old_name: 'Exact former name match',
  cin_partial: 'Partial CIN match',
  name_strong: 'Strong name match',
  old_name_strong: 'Former name match',
  name_fuzzy: 'Fuzzy name match',
  old_name_fuzzy: 'Fuzzy former name match',
}

/**
 * Compute optimal string alignment (Damerau-Levenshtein) edit distance.
 * Treats single-character insertions, deletions, substitutions, and adjacent
 * transpositions (e.g. "cahndika" <-> "chandika") each as cost 1.
 */
function damerauLevenshtein(a: string, b: string): number {
  const m = a.length
  const n = b.length
  if (m === 0) return n
  if (n === 0) return m

  const dp: number[][] = Array.from({ length: m + 1 }, () => new Array<number>(n + 1).fill(0))
  for (let i = 0; i <= m; i++) dp[i]![0] = i
  for (let j = 0; j <= n; j++) dp[0]![j] = j

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1
      let val = Math.min(
        dp[i - 1]![j]! + 1, // deletion
        dp[i]![j - 1]! + 1, // insertion
        dp[i - 1]![j - 1]! + cost, // substitution
      )
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        val = Math.min(val, dp[i - 2]![j - 2]! + 1) // transposition
      }
      dp[i]![j] = val
    }
  }

  return dp[m]![n]!
}

/**
 * Maximum allowed edit distance based on token length.
 * Tight enough to prevent unrelated false positives while catching real typos.
 */
function maxAllowedEdits(tokenLength: number): number {
  if (tokenLength <= 2) return 0
  if (tokenLength <= 4) return 1
  if (tokenLength <= 8) return 2
  return 3
}

/**
 * Score how well all query tokens match target name tokens (exact or prefix).
 * Returns null if any query token fails to match.
 */
function scoreStrongTokenMatch(queryTokens: string[], targetTokens: string[]): number | null {
  if (queryTokens.length === 0 || targetTokens.length === 0) return null

  let exactCount = 0
  let matchedPositionSum = 0
  const used = new Set<number>()

  for (const qt of queryTokens) {
    let bestIdx = -1
    let bestIsExact = false

    for (let i = 0; i < targetTokens.length; i++) {
      if (used.has(i)) continue
      const tt = targetTokens[i]!
      if (tt === qt) {
        bestIdx = i
        bestIsExact = true
        break
      }
      if (bestIdx === -1 && tt.startsWith(qt)) {
        bestIdx = i
      }
    }

    if (bestIdx === -1) return null
    used.add(bestIdx)
    if (bestIsExact) exactCount++
    matchedPositionSum += bestIdx
  }

  const exactRatio = exactCount / queryTokens.length
  const tokenCoverage = queryTokens.length / targetTokens.length
  const avgPosPenalty = matchedPositionSum / (queryTokens.length * Math.max(1, targetTokens.length))

  return 500 + exactRatio * 200 + tokenCoverage * 80 - avgPosPenalty * 30
}

/**
 * Score a strong normalized text match (prefix, substring, or all-token match).
 * Returns null if not a strong match.
 */
function scoreStrongTextMatch(
  canonicalQuery: string,
  queryTokens: string[],
  canonicalTarget: string,
  targetTokens: string[],
): number | null {
  if (!canonicalQuery || !canonicalTarget) return null

  // Prefix match (highest within strong tier)
  if (canonicalTarget.startsWith(canonicalQuery)) {
    const ratio = canonicalQuery.length / Math.max(1, canonicalTarget.length)
    return 900 + ratio * 90
  }

  // Exact word/prefix match for every query token
  const tokenScore = scoreStrongTokenMatch(queryTokens, targetTokens)
  if (tokenScore !== null) {
    // Boost contiguous phrase matches
    if (canonicalTarget.includes(canonicalQuery)) {
      const ratio = canonicalQuery.length / Math.max(1, canonicalTarget.length)
      return 800 + ratio * 90
    }
    return tokenScore
  }

  // Substring match for longer queries (e.g. middle fragment of a name)
  if (canonicalQuery.length >= 3 && canonicalTarget.includes(canonicalQuery)) {
    const ratio = canonicalQuery.length / Math.max(1, canonicalTarget.length)
    return 400 + ratio * 80
  }

  return null
}

const MAX_FUZZY_QUERY_LENGTH = 96
const MAX_FUZZY_TOKEN_LENGTH = 48
const MAX_FUZZY_TOKENS = 10

/**
 * Evaluate bounded fuzzy token matching between query tokens and target tokens.
 * Returns a similarity score in (0, 1] or null if any query token is too far off.
 */
function scoreFuzzyTokenMatch(queryTokens: string[], targetTokens: string[]): number | null {
  if (queryTokens.length === 0 || targetTokens.length === 0) return null
  if (queryTokens.length > MAX_FUZZY_TOKENS) return null

  let similaritySum = 0
  let totalQueryLen = 0
  const used = new Set<number>()

  for (const qt of queryTokens) {
    totalQueryLen += qt.length
    if (qt.length < 2 || qt.length > MAX_FUZZY_TOKEN_LENGTH) return null

    let bestSim = -1
    let bestIdx = -1
    const maxEdits = maxAllowedEdits(qt.length)

    for (let i = 0; i < targetTokens.length; i++) {
      if (used.has(i)) continue
      const tt = targetTokens[i]!

      // Exact or prefix match for one of the tokens in a multi-word typo query
      if (tt === qt) {
        bestSim = 1
        bestIdx = i
        break
      }
      if (tt.startsWith(qt)) {
        const sim = Math.max(0.85, qt.length / tt.length)
        if (sim > bestSim) {
          bestSim = sim
          bestIdx = i
        }
        continue
      }

      if (maxEdits === 0) continue

      // Check full token distance
      const dist = damerauLevenshtein(qt, tt)
      const denom = Math.max(qt.length, tt.length)
      if (dist <= maxEdits && dist / denom <= 0.45) {
        const sim = 1 - dist / denom
        if (sim > bestSim) {
          bestSim = sim
          bestIdx = i
        }
      } else if (qt.length >= 4 && tt.length > qt.length) {
        // Check typo against prefix of a longer token (e.g. "textil" vs "textiles", "electr" vs "electricals")
        const prefix = tt.slice(0, qt.length)
        const pDist = damerauLevenshtein(qt, prefix)
        if (pDist <= Math.min(maxEdits, 2) && pDist / qt.length <= 0.35) {
          const sim = (1 - pDist / qt.length) * 0.9
          if (sim > bestSim) {
            bestSim = sim
            bestIdx = i
          }
        }
      }
    }

    if (bestIdx === -1 || bestSim < 0.5) {
      return null
    }

    used.add(bestIdx)
    similaritySum += bestSim
  }

  // Require minimum total query length for fuzzy-only matching so 2-letter noise stays bounded
  if (totalQueryLen < 3) return null

  return similaritySum / queryTokens.length
}

/**
 * Determine if a query looks like a partial CIN / company number fragment.
 * Matches only when it contains digits (e.g. "100000", "PTC100", "U63241UP2023")
 * and is at least 3 characters long, or starts with "U" followed by digits.
 */
function isPartialCinMatch(normalizedId: string, normalizedQueryId: string): number | null {
  if (!normalizedId || normalizedQueryId.length < 3) return null
  if (!/\d/.test(normalizedQueryId)) return null
  if (!normalizedId.includes(normalizedQueryId)) return null

  if (normalizedId.startsWith(normalizedQueryId)) {
    return 750 + (normalizedQueryId.length / normalizedId.length) * 100
  }
  if (normalizedId.endsWith(normalizedQueryId)) {
    return 700 + (normalizedQueryId.length / normalizedId.length) * 100
  }
  return 600 + (normalizedQueryId.length / normalizedId.length) * 100
}

function prepareCompany(company: Company): PreparedCompany {
  const strictName = normalizeCompanyName(company.currentName)
  const canonicalName = canonicalizeName(company.currentName)
  const strictOldName = company.oldName ? normalizeCompanyName(company.oldName) : null
  const canonicalOldName = company.oldName ? canonicalizeName(company.oldName) : null

  return {
    company,
    normalizedId: normalizeCompanyIdentifier(company.companyNumber),
    strictName,
    canonicalName,
    nameTokens: tokenize(canonicalName),
    strictOldName,
    canonicalOldName,
    oldNameTokens: canonicalOldName ? tokenize(canonicalOldName) : [],
  }
}

/**
 * Deterministic comparator: tier asc, score desc, currentName asc, companyNumber asc.
 */
function compareRanked(a: RankedCompany, b: RankedCompany): number {
  if (a.tier !== b.tier) return a.tier < b.tier ? -1 : 1
  if (a.score !== b.score) return a.score > b.score ? -1 : 1
  const nameCmp = a.company.currentName.localeCompare(b.company.currentName)
  if (nameCmp !== 0) return nameCmp
  return a.company.companyNumber.localeCompare(b.company.companyNumber)
}

/**
 * Perform a complete deterministic search over the provided companies.
 * Returns ALL matching companies ranked by the 7-tier priority hierarchy.
 */
export function searchCompanies(
  companies: Company[],
  query: string,
  filters: { state?: string; status?: string } = {},
): SearchResult {
  const strictQuery = normalizeQuery(query)
  const canonicalQuery = canonicalizeName(query)
  const queryTokens = tokenize(canonicalQuery)
  const normalizedQueryId = normalizeCompanyIdentifier(query)

  // Step 1: Retrieve cached prepared records & Fuse.js indexes
  const index = getSearchIndex(companies)

  // Step 2: Apply state and status filters strictly.
  // If a filter is active, records with null/missing values do NOT match that filter.
  const hasFilters = Boolean(filters.state || filters.status)
  const filteredPrepared = hasFilters
    ? index.prepared.filter(({ company: c }) => {
        if (filters.state && c.state !== filters.state) return false
        if (filters.status && c.status !== filters.status) return false
        return true
      })
    : index.prepared

  // Step 3: Empty query — return filtered dataset sorted deterministically
  if (!strictQuery) {
    const browseRanked: RankedCompany[] = [...filteredPrepared]
      .sort((a, b) => {
        const nameCmp = a.company.currentName.localeCompare(b.company.currentName)
        if (nameCmp !== 0) return nameCmp
        return a.company.companyNumber.localeCompare(b.company.companyNumber)
      })
      .map(({ company }) => ({
        company,
        tier: 0,
        matchKind: 'browse',
        matchLabel: MATCH_LABELS.browse,
        score: 0,
      }))

    return {
      companies: browseRanked.map(r => r.company),
      ranked: browseRanked,
      totalMatches: browseRanked.length,
      normalizedQuery: '',
      query,
    }
  }

  // Fast path: if query is an exact CIN match in the dataset, return it immediately
  // without paying Fuse.js overhead (CIN exact match always outranks every other tier).
  const exactCinHit = normalizedQueryId ? index.byCin.get(normalizedQueryId) : undefined
  if (exactCinHit) {
    const matchesFilters =
      (!filters.state || exactCinHit.company.state === filters.state) &&
      (!filters.status || exactCinHit.company.status === filters.status)
    if (matchesFilters) {
      const only: RankedCompany = {
        company: exactCinHit.company,
        tier: 1,
        matchKind: 'exact_cin',
        matchLabel: MATCH_LABELS.exact_cin,
        score: 1000,
      }
      return {
        companies: [only.company],
        ranked: [only],
        totalMatches: 1,
        normalizedQuery: canonicalQuery,
        query,
      }
    }
  }

  // Step 4: Collect Fuse.js fuzzy candidates (lazily populated if needed for Tiers 6 & 7)
  let fuseNameScores: Map<string, number> | null = null
  let fuseOldNameScores: Map<string, number> | null = null

  const getFuseNameSim = (id: string): number | null => {
    if (canonicalQuery.length < 3 || canonicalQuery.length > MAX_FUZZY_QUERY_LENGTH) return null
    if (fuseNameScores === null) {
      fuseNameScores = new Map<string, number>()
      for (const hit of index.nameFuse.search(canonicalQuery)) {
        const sim = 1 - (hit.score ?? 1)
        if (sim > 0.45) {
          fuseNameScores.set(hit.item.company.id, sim)
        }
      }
    }
    return fuseNameScores.get(id) ?? null
  }

  const getFuseOldNameSim = (id: string): number | null => {
    if (canonicalQuery.length < 3 || canonicalQuery.length > MAX_FUZZY_QUERY_LENGTH || !index.oldNameFuse) {
      return null
    }
    if (fuseOldNameScores === null) {
      fuseOldNameScores = new Map<string, number>()
      for (const hit of index.oldNameFuse.search(canonicalQuery)) {
        const sim = 1 - (hit.score ?? 1)
        if (sim > 0.45) {
          fuseOldNameScores.set(hit.item.company.id, sim)
        }
      }
    }
    return fuseOldNameScores.get(id) ?? null
  }

  // Step 5: Classify each company into its highest matching priority tier
  const ranked: RankedCompany[] = []

  for (const item of filteredPrepared) {
    const { company } = item

    // Tier 1: Exact company number / CIN match
    if (item.normalizedId && normalizedQueryId && item.normalizedId === normalizedQueryId) {
      ranked.push({
        company,
        tier: 1,
        matchKind: 'exact_cin',
        matchLabel: MATCH_LABELS.exact_cin,
        score: 1000,
      })
      continue
    }

    // Tier 2: Exact current company name match (strict or canonical Pvt/Private, Ltd/Limited)
    if (item.canonicalName === canonicalQuery || item.strictName === strictQuery) {
      const exactRawBonus = item.strictName === strictQuery ? 50 : 0
      ranked.push({
        company,
        tier: 2,
        matchKind: 'exact_name',
        matchLabel: MATCH_LABELS.exact_name,
        score: 900 + exactRawBonus,
      })
      continue
    }

    // Tier 3: Exact former/old company name match (strict or canonical)
    if (
      item.canonicalOldName !== null &&
      (item.canonicalOldName === canonicalQuery || item.strictOldName === strictQuery)
    ) {
      const exactRawBonus = item.strictOldName === strictQuery ? 50 : 0
      ranked.push({
        company,
        tier: 3,
        matchKind: 'exact_old_name',
        matchLabel: MATCH_LABELS.exact_old_name,
        score: 800 + exactRawBonus,
      })
      continue
    }

    // Tier 4: Strong normalized current-name match OR partial CIN match
    const strongNameScore = scoreStrongTextMatch(
      canonicalQuery,
      queryTokens,
      item.canonicalName,
      item.nameTokens,
    )
    const partialCinScore = isPartialCinMatch(item.normalizedId, normalizedQueryId)

    if (strongNameScore !== null || partialCinScore !== null) {
      if (partialCinScore !== null && (strongNameScore === null || partialCinScore >= strongNameScore)) {
        ranked.push({
          company,
          tier: 4,
          matchKind: 'cin_partial',
          matchLabel: MATCH_LABELS.cin_partial,
          score: partialCinScore,
        })
      } else {
        ranked.push({
          company,
          tier: 4,
          matchKind: 'name_strong',
          matchLabel: MATCH_LABELS.name_strong,
          score: strongNameScore!,
        })
      }
      continue
    }

    // Tier 5: Strong normalized former-name match
    if (item.canonicalOldName !== null) {
      const strongOldScore = scoreStrongTextMatch(
        canonicalQuery,
        queryTokens,
        item.canonicalOldName,
        item.oldNameTokens,
      )
      if (strongOldScore !== null) {
        ranked.push({
          company,
          tier: 5,
          matchKind: 'old_name_strong',
          matchLabel: MATCH_LABELS.old_name_strong,
          score: strongOldScore,
        })
        continue
      }
    }

    // Tier 6: Fuzzy current-name match (bounded token edit-distance, boosted by Fuse.js score)
    const fuzzyNameTokenScore = scoreFuzzyTokenMatch(queryTokens, item.nameTokens)
    if (fuzzyNameTokenScore !== null) {
      const fuseNameSim = getFuseNameSim(company.id)
      const combined = fuseNameSim !== null ? fuzzyNameTokenScore * 0.7 + fuseNameSim * 0.3 : fuzzyNameTokenScore
      ranked.push({
        company,
        tier: 6,
        matchKind: 'name_fuzzy',
        matchLabel: MATCH_LABELS.name_fuzzy,
        score: Math.round(combined * 400),
      })
      continue
    }

    // Tier 7: Fuzzy former-name match
    if (item.canonicalOldName !== null) {
      const fuzzyOldTokenScore = scoreFuzzyTokenMatch(queryTokens, item.oldNameTokens)
      if (fuzzyOldTokenScore !== null) {
        const fuseOldSim = getFuseOldNameSim(company.id)
        const combined = fuseOldSim !== null ? fuzzyOldTokenScore * 0.7 + fuseOldSim * 0.3 : fuzzyOldTokenScore
        ranked.push({
          company,
          tier: 7,
          matchKind: 'old_name_fuzzy',
          matchLabel: MATCH_LABELS.old_name_fuzzy,
          score: Math.round(combined * 300),
        })
        continue
      }
    }

    // No match — excluded from results
  }

  // Step 6: Sort deterministically by priority tier, relevance score, name, CIN
  ranked.sort(compareRanked)

  return {
    companies: ranked.map(r => r.company),
    ranked,
    totalMatches: ranked.length,
    normalizedQuery: canonicalQuery,
    query,
  }
}
