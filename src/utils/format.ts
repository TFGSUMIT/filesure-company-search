/**
 * Pure formatting helpers for displaying Indian company metadata cleanly.
 * Original raw values on Company records are never mutated.
 */

const MONTH_NAMES = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
] as const

/**
 * Format an ISO date string (YYYY-MM-DD) into a concise human-readable form
 * such as "22 Jul 2023". Returns "Not available" for missing values, or the
 * trimmed original string if it does not match YYYY-MM-DD.
 */
export function formatIncorporatedDate(raw: string | null): string {
  if (!raw) return 'Not available'
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(raw.trim())
  if (!match) return raw.trim()

  const year = match[1]!
  const monthIdx = Number(match[2]) - 1
  const day = Number(match[3])
  const month = MONTH_NAMES[monthIdx]
  if (!month || day < 1 || day > 31) return raw.trim()

  return `${day} ${month} ${year}`
}

/**
 * Format paid-up capital in INR using Indian shorthand (Crores / Lakhs).
 * Examples:
 * - "14200000" -> "₹1.42 Cr"
 * - "600000"   -> "₹6.00 L"
 * - "45000"    -> "₹45,000"
 */
export function formatCapitalShort(raw: string | null): string {
  if (!raw) return 'Not available'
  const cleaned = raw.replace(/,/g, '').trim()
  const amount = Number(cleaned)
  if (!Number.isFinite(amount) || amount < 0) return raw.trim()

  if (amount >= 10_000_000) {
    return `₹${(amount / 10_000_000).toFixed(2)} Cr`
  }
  if (amount >= 100_000) {
    return `₹${(amount / 100_000).toFixed(2)} L`
  }
  return `₹${amount.toLocaleString('en-IN')}`
}

/**
 * Format paid-up capital in full Indian rupee grouping for tooltips / accessibility.
 * Example: "14200000" -> "₹1,42,00,000"
 */
export function formatCapitalFull(raw: string | null): string {
  if (!raw) return 'Not available'
  const cleaned = raw.replace(/,/g, '').trim()
  const amount = Number(cleaned)
  if (!Number.isFinite(amount) || amount < 0) return raw.trim()
  return `₹${amount.toLocaleString('en-IN')}`
}

/**
 * Truncate very long user queries safely for display in no-results messages
 * without breaking layout.
 */
export function truncateQueryPreview(query: string, maxLength = 80): {
  text: string
  truncated: boolean
} {
  const trimmed = query.trim()
  if (trimmed.length <= maxLength) {
    return { text: trimmed, truncated: false }
  }
  return {
    text: `${trimmed.slice(0, maxLength)}…`,
    truncated: true,
  }
}
