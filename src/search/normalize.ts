/**
 * Query and dataset normalization for company search matching.
 *
 * Rules:
 * - Never mutates display text stored on Company records.
 * - Handles case differences, repeated whitespace, and harmless punctuation
 *   such as parentheses around "(India)", periods in "Pvt. Ltd.", commas, hyphens.
 * - Expands common Indian corporate suffixes canonically (pvt <-> private,
 *   ltd <-> limited) so queries like "Everline Foods Private Limited" match
 *   former names recorded as "Everline Foods Pvt Ltd" and vice versa.
 * - Normalizes company identifiers (CIN) conservatively: uppercases and removes
 *   only whitespace and harmless separators (-, _), preserving every letter/digit.
 */

const CANONICAL_TOKEN_MAP: Record<string, string> = {
  pvt: 'private',
  ltd: 'limited',
  co: 'company',
  corp: 'corporation',
  inc: 'incorporated',
}

/**
 * Normalize a company name or text query for case- and punctuation-insensitive comparison.
 */
export function normalizeQuery(query: string): string {
  if (!query) return ''

  const result = query
    .normalize('NFKC')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[().,;:/\-_'"`]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()

  return result
}

/**
 * Normalize a company name from the dataset using the same rules as query normalization.
 */
export function normalizeCompanyName(name: string): string {
  return normalizeQuery(name)
}

/**
 * Canonically normalize a company name or query by also expanding common
 * Indian legal-entity abbreviations (e.g. "pvt" -> "private", "ltd" -> "limited").
 */
export function canonicalizeName(text: string): string {
  const normalized = normalizeQuery(text)
  if (!normalized) return ''

  return normalized
    .split(' ')
    .map(token => CANONICAL_TOKEN_MAP[token] ?? token)
    .join(' ')
}

/**
 * Split normalized/canonical text into non-empty tokens.
 */
export function tokenize(text: string): string[] {
  if (!text) return []
  return text.split(' ').filter(Boolean)
}

/**
 * Normalize a company number / CIN conservatively.
 * - Uppercases for case-insensitive matching.
 * - Strips only whitespace and harmless separators (- and _).
 * - Preserves all alphanumeric characters.
 */
export function normalizeCompanyIdentifier(id: string): string {
  if (!id) return ''

  return id
    .normalize('NFKC')
    .replace(/[\s\-_]+/g, '')
    .toUpperCase()
}
