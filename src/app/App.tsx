import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useCompanies } from '../hooks/useCompanies'
import type { MatchKind } from '../search/rankCompanies'
import {
  formatCapitalFull,
  formatCapitalShort,
  formatIncorporatedDate,
  truncateQueryPreview,
} from '../utils/format'
import './app.css'

const EXAMPLE_SEARCHES: Array<{ label: string; query: string; hint: string }> = [
  { label: 'U63241UP2023PTC100000', query: 'U63241UP2023PTC100000', hint: 'Exact CIN' },
  { label: 'Everline Foods Pvt Ltd', query: 'Everline Foods Pvt Ltd', hint: 'Former name' },
  { label: 'chandka textils', query: 'chandka textils', hint: 'Spelling mistake' },
  { label: 'Chandika Textiles Private Limited', query: 'Chandika Textiles Private Limited', hint: 'Similar names' },
  { label: 'Girnar Infra India Limited', query: 'Girnar Infra India Limited', hint: 'Name with (India)' },
]

function getStatusKey(status: string | null): string {
  if (!status) return 'unknown'
  const lower = status.toLowerCase()
  if (lower.includes('active')) return 'active'
  if (lower.includes('strike')) return 'strike'
  if (lower.includes('amalg')) return 'amalg'
  if (lower.includes('liquid')) return 'liquid'
  return 'default'
}

function getTierBadgeVariant(matchKind: MatchKind): string {
  switch (matchKind) {
    case 'exact_cin':
      return 'cin'
    case 'exact_name':
      return 'exact'
    case 'exact_old_name':
    case 'old_name_strong':
    case 'old_name_fuzzy':
      return 'former'
    case 'cin_partial':
    case 'name_strong':
      return 'strong'
    case 'name_fuzzy':
      return 'fuzzy'
    default:
      return 'none'
  }
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

/**
 * Highlight matched query terms inside display text without mutating it.
 */
function renderHighlightedText(text: string, rawQuery: string): React.ReactNode {
  const cleaned = rawQuery.trim()
  if (!cleaned || cleaned.length > 96) return text

  const terms = Array.from(
    new Set(
      cleaned
        .split(/[\s().,;:/\-_'"]+/)
        .map(t => t.trim())
        .filter(t => t.length >= 2),
    ),
  )
    .sort((a, b) => b.length - a.length)
    .slice(0, 8)

  if (terms.length === 0) return text

  const pattern = new RegExp(`(${terms.map(escapeRegExp).join('|')})`, 'gi')
  const parts = text.split(pattern)
  if (parts.length <= 1) return text

  return parts.map((part, idx) =>
    idx % 2 === 1 ? (
      <mark key={idx} className="highlight">
        {part}
      </mark>
    ) : (
      part
    ),
  )
}

const App: React.FC = () => {
  const {
    companies,
    filters,
    setStateFilter,
    setStatusFilter,
    clearFilters,
    query,
    setQuery,
    rankedResults,
    totalMatches,
    hasMore,
    showMore,
    filterOptions,
    hasActiveFilters,
    isLoading,
    error,
  } = useCompanies()

  const [copiedId, setCopiedId] = useState<string | null>(null)
  const searchInputRef = useRef<HTMLInputElement>(null)

  // Keyboard shortcuts: "/" focuses search, "Escape" clears query when focused
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === '/' && document.activeElement !== searchInputRef.current) {
        const tag = (document.activeElement?.tagName || '').toLowerCase()
        if (tag !== 'input' && tag !== 'textarea' && tag !== 'select') {
          e.preventDefault()
          searchInputRef.current?.focus()
        }
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  const handleCopyIdentifier = useCallback((companyNumber: string | null) => {
    if (!companyNumber) return

    const markCopied = () => {
      setCopiedId(companyNumber)
      window.setTimeout(() => {
        setCopiedId(prev => (prev === companyNumber ? null : prev))
      }, 1600)
    }

    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard
        .writeText(companyNumber)
        .then(markCopied)
        .catch(() => {
          const textarea = document.createElement('textarea')
          textarea.value = companyNumber
          document.body.appendChild(textarea)
          textarea.select()
          try {
            document.execCommand('copy')
            markCopied()
          } catch {
            // ignored
          }
          document.body.removeChild(textarea)
        })
    } else {
      const textarea = document.createElement('textarea')
      textarea.value = companyNumber
      document.body.appendChild(textarea)
      textarea.select()
      try {
        document.execCommand('copy')
        markCopied()
      } catch {
        // ignored
      }
      document.body.removeChild(textarea)
    }
  }, [])

  const handleExampleClick = useCallback(
    (exampleQuery: string) => {
      setStateFilter('')
      setStatusFilter('')
      setQuery(exampleQuery)
      searchInputRef.current?.focus()
    },
    [setQuery, setStateFilter, setStatusFilter],
  )

  const matchNoun = totalMatches === 1 ? 'company' : 'companies'
  const queryPreview = useMemo(() => truncateQueryPreview(query, 80), [query])

  return (
    <div className="page-shell">
      {/* Top brand bar */}
      <header className="site-header">
        <div className="container header-inner">
          <div className="brand">
            <div className="brand-mark" aria-hidden="true">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                <rect x="3" y="3" width="18" height="18" rx="4" fill="currentColor" fillOpacity="0.12" />
                <path
                  d="M8 7h8M8 12h6M8 17h4"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                />
              </svg>
            </div>
            <div className="brand-text">
              <h1>
                FileSure <span className="brand-divider" aria-hidden="true">/</span>{' '}
                <span className="brand-sub">Company Search</span>
              </h1>
              <p className="subtitle">
                Find Indian companies by current name, former name, or CIN — even with spelling mistakes.
              </p>
            </div>
          </div>

          <div className="scope-pill" title="Searches the supplied offline CSV sample dataset">
            <span className="scope-dot" aria-hidden="true" />
            <span>{companies.length > 0 ? `${companies.length} sample records` : 'Sample dataset'}</span>
          </div>
        </div>
      </header>

      <main className="container main-content">
        {/* Search & filter panel */}
        <section className="search-panel" aria-label="Search and filter companies">
          <div className="search-bar-wrap">
            <svg
              className="search-icon"
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              aria-hidden="true"
            >
              <circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="2" />
              <path d="M16.5 16.5L21 21" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>

            <input
              ref={searchInputRef}
              type="search"
              placeholder="Search name, former name, or CIN…"
              value={query}
              onChange={e => setQuery(e.target.value)}
              onKeyDown={e => {
                if (e.key === 'Escape' && query) {
                  setQuery('')
                }
              }}
              disabled={isLoading}
              className="search-input"
              aria-label="Search company records"
              autoComplete="off"
              spellCheck={false}
            />

            {!query && <kbd className="shortcut-hint" aria-hidden="true">/</kbd>}

            {query && (
              <button
                type="button"
                className="clear-input-btn"
                onClick={() => {
                  setQuery('')
                  searchInputRef.current?.focus()
                }}
                aria-label="Clear search query"
                title="Clear search"
              >
                ×
              </button>
            )}
          </div>

          {/* Example quick searches */}
          <div className="examples-row">
            <span className="examples-label">Try:</span>
            <div className="examples-list">
              {EXAMPLE_SEARCHES.map(example => (
                <button
                  key={example.query}
                  type="button"
                  className="example-chip"
                  onClick={() => handleExampleClick(example.query)}
                  title={`${example.hint}: ${example.query}`}
                >
                  <span className="example-chip-text">{example.label}</span>
                  <span className="example-chip-hint">{example.hint}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Filters */}
          {(filterOptions.states.length > 0 || filterOptions.statuses.length > 0) && (
            <div className="filters-row">
              <div className="filters-controls">
                <label className="filter-field">
                  <span className="filter-label">State</span>
                  <select
                    className="filter-select"
                    value={filters.state}
                    onChange={e => setStateFilter(e.target.value)}
                    aria-label="Filter by state"
                  >
                    <option value="">All states</option>
                    {filterOptions.states.map(opt => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="filter-field">
                  <span className="filter-label">Status</span>
                  <select
                    className="filter-select"
                    value={filters.status}
                    onChange={e => setStatusFilter(e.target.value)}
                    aria-label="Filter by status"
                  >
                    <option value="">All statuses</option>
                    {filterOptions.statuses.map(opt => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              {hasActiveFilters && (
                <button
                  type="button"
                  className="clear-filters-btn"
                  onClick={clearFilters}
                  aria-label="Clear search and filters"
                >
                  Clear all
                </button>
              )}
            </div>
          )}

          {/* Active filter chips */}
          {(filters.state || filters.status) && (
            <div className="active-chips" aria-label="Active filters">
              {filters.state && (
                <button
                  type="button"
                  className="active-chip"
                  onClick={() => setStateFilter('')}
                  aria-label={`Remove state filter ${filters.state}`}
                >
                  <span>State: {filters.state}</span>
                  <span aria-hidden="true">×</span>
                </button>
              )}
              {filters.status && (
                <button
                  type="button"
                  className="active-chip"
                  onClick={() => setStatusFilter('')}
                  aria-label={`Remove status filter ${filters.status}`}
                >
                  <span>Status: {filters.status}</span>
                  <span aria-hidden="true">×</span>
                </button>
              )}
            </div>
          )}
        </section>

        {/* Results section */}
        <section className="results-section" aria-label="Search results">
          {error ? (
            <div className="state-card error-card" role="alert">
              <h2>Unable to load company dataset</h2>
              <p>{error}</p>
              <button
                type="button"
                className="primary-btn"
                onClick={() => window.location.reload()}
              >
                Reload page
              </button>
            </div>
          ) : isLoading ? (
            <>
              <div className="results-summary">
                <span className="match-count">Loading company records…</span>
              </div>
              <div className="results-grid" aria-hidden="true">
                {Array.from({ length: 6 }).map((_, i) => (
                  <div key={i} className="company-card skeleton-card">
                    <div className="skeleton skeleton-title" />
                    <div className="skeleton skeleton-line" />
                    <div className="skeleton skeleton-meta" />
                  </div>
                ))}
              </div>
            </>
          ) : (
            <>
              <div className="results-summary" aria-live="polite">
                <p className="match-count">
                  {totalMatches > 0 ? (
                    <>
                      <strong>
                        {totalMatches} {matchNoun}
                      </strong>{' '}
                      {query.trim() ? 'matching your search' : 'in sample dataset'}
                      {hasMore ? (
                        <span className="showing-note"> · Showing {rankedResults.length}</span>
                      ) : null}
                    </>
                  ) : (
                    <strong>No companies found</strong>
                  )}
                </p>

                {!query.trim() && totalMatches > 0 && (
                  <span className="sort-note">Sorted A–Z by registered name</span>
                )}
              </div>

              {totalMatches > 0 ? (
                <>
                  <div className="results-grid">
                    {rankedResults.map(({ company, matchKind, matchLabel }) => {
                      const statusKey = getStatusKey(company.status)
                      const isFormerMatch =
                        matchKind === 'exact_old_name' ||
                        matchKind === 'old_name_strong' ||
                        matchKind === 'old_name_fuzzy'
                      const badgeVariant = getTierBadgeVariant(matchKind)

                      return (
                        <article
                          key={company.id}
                          className={`company-card${isFormerMatch ? ' card-former-match' : ''}`}
                          aria-label={`${company.currentName}, CIN ${company.companyNumber}, ${company.status || 'Unknown status'}, ${company.state || 'Unknown state'}`}
                        >
                          <div className="card-top">
                            <div className="card-top-badges">
                              {matchLabel ? (
                                <span className={`match-badge match-${badgeVariant}`}>
                                  {matchLabel}
                                </span>
                              ) : (
                                <span className="record-label">Registered entity</span>
                              )}
                              <span className={`status-badge status-${statusKey}`}>
                                <span className="status-dot" aria-hidden="true" />
                                {company.status ?? 'Unknown'}
                              </span>
                            </div>

                            <h2 className="company-name">
                              {renderHighlightedText(company.currentName, query)}
                            </h2>

                            <div className="company-cin-row">
                              <code className="cin-code">
                                {renderHighlightedText(company.companyNumber, query)}
                              </code>
                              <button
                                type="button"
                                className={`copy-btn${copiedId === company.companyNumber ? ' is-copied' : ''}`}
                                onClick={() => handleCopyIdentifier(company.companyNumber)}
                                aria-label={`Copy company number ${company.companyNumber}`}
                                title={`Copy ${company.companyNumber}`}
                              >
                                {copiedId === company.companyNumber ? 'Copied' : 'Copy'}
                              </button>
                            </div>
                          </div>

                          {/* Structured metadata to tell similar companies apart */}
                          <dl className="meta-grid">
                            <div className="meta-item">
                              <dt>State</dt>
                              <dd>{company.state ?? 'Not available'}</dd>
                            </div>
                            <div className="meta-item">
                              <dt>Incorporated</dt>
                              <dd className="tabular">{formatIncorporatedDate(company.incorporated)}</dd>
                            </div>
                            <div className="meta-item">
                              <dt>Paid-up capital</dt>
                              <dd
                                className="tabular"
                                title={formatCapitalFull(company.paidUpCapitalInr)}
                              >
                                {formatCapitalShort(company.paidUpCapitalInr)}
                              </dd>
                            </div>
                          </dl>

                          {company.oldName && (
                            <div className={`former-name${isFormerMatch ? ' former-name-hit' : ''}`}>
                              <span className="former-label">Formerly known as</span>
                              <span className="former-value">
                                {renderHighlightedText(company.oldName, query)}
                              </span>
                            </div>
                          )}
                        </article>
                      )
                    })}
                  </div>

                  {hasMore && (
                    <div className="show-more-wrapper">
                      <button type="button" className="show-more-btn" onClick={showMore}>
                        Show more ({totalMatches - rankedResults.length} remaining)
                      </button>
                    </div>
                  )}
                </>
              ) : (
                <div className="state-card no-results">
                  <div className="no-results-icon" aria-hidden="true">
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                      <circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="2" />
                      <path
                        d="M16.5 16.5L21 21M8.5 11h5"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                      />
                    </svg>
                  </div>
                  <h2>
                    No companies match{' '}
                    {query.trim() ? (
                      <span className="query-echo">&ldquo;{queryPreview.text}&rdquo;</span>
                    ) : (
                      'the selected filters'
                    )}
                  </h2>
                  {queryPreview.truncated && (
                    <p className="long-query-note">
                      That query is {query.trim().length.toLocaleString()} characters long — try entering just the company name or CIN.
                    </p>
                  )}
                  <ul className="recovery-tips">
                    <li>Check the spelling or enter fewer words from the company name.</li>
                    <li>Search by the company’s former name (if it changed names).</li>
                    <li>Paste the 21-character company number (CIN), or its last 6 digits.</li>
                    {(filters.state || filters.status) && (
                      <li>Remove the state or status filter to broaden the search.</li>
                    )}
                  </ul>
                  <div className="recovery-actions">
                    {hasActiveFilters && (
                      <button type="button" className="primary-btn" onClick={clearFilters}>
                        Clear all filters
                      </button>
                    )}
                    <button
                      type="button"
                      className="secondary-btn"
                      onClick={() => handleExampleClick('Chandika Textiles Private Limited')}
                    >
                      Try an example
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </section>
      </main>

      <footer className="site-footer">
        <div className="container footer-inner">
          <p>
            Sample dataset of <strong>{companies.length || 600}</strong> fictional Indian companies
            stored locally in this app.
          </p>
          <p className="footer-disclaimer">
            Demonstration tool only — not a live MCA verification or legal opinion.
          </p>
        </div>
      </footer>
    </div>
  )
}

export default App
