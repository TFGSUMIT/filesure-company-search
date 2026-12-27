/**
 * React hook for managing company search state.
 *
 * Responsibilities:
 * - Load companies from CSV once on mount.
 * - Derive filter options from the dataset.
 * - Run deterministic search + filter composition once per change.
 * - Manage pagination (20 results initially, expandable with "Show more").
 */
import { useEffect, useState, useCallback, useMemo } from 'react'
import { loadCompanyRecords, deriveFilterOptions } from '../data/loadCompanies'
import { searchCompanies, type RankedCompany } from '../search/rankCompanies'
import type { Company, CompanyFilters, FilterOption } from '../data/types'

export interface UseCompaniesReturn {
  companies: Company[]
  filters: CompanyFilters
  setStateFilter: (value: string) => void
  setStatusFilter: (value: string) => void
  clearFilters: () => void
  query: string
  setQuery: (value: string) => void
  results: Company[]
  rankedResults: RankedCompany[]
  normalizedQuery: string
  totalMatches: number
  hasMore: boolean
  showMore: () => void
  filterOptions: {
    states: FilterOption[]
    statuses: FilterOption[]
  }
  hasActiveFilters: boolean
  isLoading: boolean
  error: string | null
}

const initialFilters: CompanyFilters = {
  state: '',
  status: '',
}

const PAGE_SIZE = 20

export function useCompanies(): UseCompaniesReturn {
  const [companies, setCompanies] = useState<Company[]>([])
  const [filters, setFilters] = useState<CompanyFilters>(initialFilters)
  const [query, setQueryState] = useState('')
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const filterOptions = useMemo(() => deriveFilterOptions(companies), [companies])

  useEffect(() => {
    let cancelled = false

    loadCompanyRecords()
      .then(loadedCompanies => {
        if (!cancelled) {
          setCompanies(loadedCompanies)
        }
      })
      .catch(err => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Failed to load company dataset')
          console.error('[useCompanies] Failed to load CSV:', err)
        }
      })
      .finally(() => {
        if (!cancelled) {
          setIsLoading(false)
        }
      })

    return () => {
      cancelled = true
    }
  }, [])

  // Compute filtered + ranked results once per change
  const searchResult = useMemo(() => {
    if (isLoading) {
      return {
        companies: [] as Company[],
        ranked: [] as RankedCompany[],
        totalMatches: 0,
        normalizedQuery: '',
        query,
      }
    }
    return searchCompanies(companies, query, filters)
  }, [companies, query, filters, isLoading])

  const rankedResults = useMemo(
    () => searchResult.ranked.slice(0, visibleCount),
    [searchResult.ranked, visibleCount],
  )

  const results = useMemo(
    () => rankedResults.map(r => r.company),
    [rankedResults],
  )

  const hasMore = searchResult.totalMatches > rankedResults.length
  const hasActiveFilters = Boolean(query.trim() || filters.state || filters.status)

  const setQuery = useCallback((value: string) => {
    setQueryState(value)
    setVisibleCount(PAGE_SIZE)
  }, [])

  const setStateFilter = useCallback((value: string) => {
    setFilters(prev => ({ ...prev, state: value }))
    setVisibleCount(PAGE_SIZE)
  }, [])

  const setStatusFilter = useCallback((value: string) => {
    setFilters(prev => ({ ...prev, status: value }))
    setVisibleCount(PAGE_SIZE)
  }, [])

  const clearFilters = useCallback(() => {
    setFilters(initialFilters)
    setQueryState('')
    setVisibleCount(PAGE_SIZE)
  }, [])

  const showMore = useCallback(() => {
    setVisibleCount(prev => prev + PAGE_SIZE)
  }, [])

  return {
    companies,
    filters,
    setStateFilter,
    setStatusFilter,
    clearFilters,
    query,
    setQuery,
    results,
    rankedResults,
    normalizedQuery: searchResult.normalizedQuery,
    totalMatches: searchResult.totalMatches,
    hasMore,
    showMore,
    filterOptions,
    hasActiveFilters,
    isLoading,
    error,
  }
}
