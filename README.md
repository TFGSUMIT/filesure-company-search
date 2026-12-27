# FileSure Company Search

A fast, client-side company records search application built for the FileSure take-home task. Designed for Chartered Accountants, lawyers, and business owners to find the right entity across **600 sample Indian companies** even with typos, abbreviations, or former names.

## Features

- **Search by current name, former name (`old_name`), or CIN** — tolerant to casing, extra whitespace, `(India)` parentheses, `Pvt Ltd` ↔ `Private Limited`, typos, and adjacent transpositions.
- **Deterministic 7-tier ranking hierarchy** (higher tiers always outrank lower tiers):
  1. Exact CIN / company number match (cached fast-path lookup)
  2. Exact current company name match
  3. Exact former/old company name match
  4. Strong current-name match (prefix, all-token, substring) or partial CIN match
  5. Strong former-name match
  6. Fuzzy current-name match (`Fuse.js` + bounded Damerau-Levenshtein)
  7. Fuzzy former-name match
- **Clear disambiguation on every card**: registered name (with matched-term highlighting), monospace CIN + one-click Copy button, Status pill (dot + label), State, Incorporated date (`22 Jul 2023`), Paid-up capital (`₹1.42 Cr` with exact `₹1,42,00,000` tooltip), and highlighted `Formerly known as` block when present.
- **Filters & recovery**: State and Status filters with removable active chips, clickable example searches for zero-instruction onboarding, **Show more** pagination (20 per page), keyboard shortcuts (`/` to focus, `Esc` to clear), and clear no-results recovery tips (including safe truncation for very long queries).
- **Responsive & accessible**: Works cleanly from `390px` mobile up to desktop with zero horizontal overflow, semantic HTML, ARIA live announcements, visible focus rings, and `prefers-reduced-motion` support.

## Quick Start

```bash
# Install dependencies
npm install

# Start local dev server (http://localhost:5173/)
npm run dev

# Type-check with TypeScript strict mode
npm run typecheck

# Run full 600-row CSV search test suite
npm test

# Production build (outputs to dist/)
npm run build
```

## Architecture

- `src/data/types.ts` — Raw CSV and typed `Company` / filter interfaces
- `src/data/loadCompanies.ts` — Fetches and parses `public/data/companies.csv` with Papa Parse, trims whitespace, normalizes blanks to `null`, derives sorted filter options
- `src/search/normalize.ts` — Case, whitespace, punctuation, `Pvt`/`Private`, `Ltd`/`Limited`, and conservative CIN normalization
- `src/search/rankCompanies.ts` — Pure deterministic 7-tier ranking engine with `WeakMap`-cached `Fuse.js` indexes, bounded Damerau-Levenshtein matching, and very-long-query safeguards
- `src/search/rankCompanies.test.ts` — 14 Vitest tests evaluated against all 600 real CSV rows
- `src/utils/format.ts` — Pure display formatters for incorporation dates, INR paid-up capital, and safe query previews
- `src/hooks/useCompanies.ts` — Data loading, memoized search composition, filter state, and pagination
- `src/app/App.tsx` & `src/app/app.css` — Responsive UI and design tokens

## Dataset

- Local static CSV at `public/data/companies.csv` (600 rows, 0 parse errors)
- Columns: `company_number`, `name`, `old_name`, `state`, `incorporated`, `status`, `paid_up_capital_inr`
- Audit details in [docs/DATA_AUDIT.md](docs/DATA_AUDIT.md)

## Verification

- See [docs/TEST_REPORT.md](docs/TEST_REPORT.md) for automated test results (14/14 passing, 0 type errors, 108ms build) and desktop/mobile browser checks.

## Live Demo & Repository

- **Live Site (GitHub Pages)**: https://tfgsumit.github.io/filesure-company-search/
- **GitHub Repository**: https://github.com/TFGSUMIT/filesure-company-search

## Deployment (GitHub Pages)

The app is deployed strictly via **GitHub Pages** using [.github/workflows/deploy.yml](.github/workflows/deploy.yml):
- Vite uses `base: './'` in `vite.config.ts` so assets and `./data/companies.csv` resolve cleanly under the `/filesure-company-search/` subpath.
- Every push to `main` automatically runs `npm ci`, `npm run typecheck`, `npm run build`, and deploys `./dist` to GitHub Pages.

## Submission Status

- See [SUBMISSION_CHECKLIST.md](SUBMISSION_CHECKLIST.md) and [VIDEO_CHECKLIST.md](VIDEO_CHECKLIST.md).
