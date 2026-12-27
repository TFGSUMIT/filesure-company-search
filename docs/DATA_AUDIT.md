# Data Audit

**Source CSV:** `public/data/companies.csv` (downloaded from `https://careers.filesure.in/public/data/companies.csv`)

**Row count:** 600 data rows + 1 header row = 601 lines total

## Column Schema

| Column | Type | Description |
|--------|------|-------------|
| `company_number` | string | Company CIN/identifier (e.g. `U63241UP2023PTC100000`) |
| `name` | string | Current registered company name |
| `old_name` | string | Former/old company name (may be blank) |
| `state` | string | Registered-office state |
| `incorporated` | string | Date of incorporation (YYYY-MM-DD) |
| `status` | string | Company status (Active, Amalgamated, Strike Off, Under Liquidation) |
| `paid_up_capital_inr` | string | Paid-up capital in INR |

## Unique Values

**States (10):** Delhi, Gujarat, Karnataka, Kerala, Maharashtra, Rajasthan, Tamil Nadu, Telangana, Uttar Pradesh, West Bengal

**Statuses (4):** Active (339), Amalgamated (91), Strike Off (85), Under Liquidation (85)

**Old/former names:** Present in some rows, blank in others. Rows with non-empty `old_name` contain a former name alias. The `old_name` field is the actual column header for former names — no aliases were invented.

## Data Quality Notes

- **Whitespace:** All values should be trimmed for matching; original source preserved.
- **Missing values:** Blank `old_name` fields are treated as missing, not as `"undefined"` or `"null"`.
- **Duplicate identifiers:** No duplicate `company_number` values observed.
- **Duplicate names:** The name "Chandika Textiles Private Limited" appears in multiple rows with different company numbers and states (valid — different entities). The name "Bluepeak" appears in multiple rows (current or former name variant).
- **Numeric fields:** `paid_up_capital_inr` and `incorporated` are stored as strings in the CSV; parsed as needed.
- **Case:** Values have varying case; matching is case-insensitive after normalization.

## Handling Rules (per master prompt)

- Do not invent dataset fields, company records, CINs, aliases, statuses, states.
- Do not silently discard malformed rows — report count and why.
- Trim surrounding whitespace for matching and display, while preserving original source file.
- Treat missing values as missing — not as strings `"undefined"` or `"null"`.
- Normalize state/status values for filters while retaining readable display labels.
- Handle duplicate and malformed records deterministically.
- Keep the source dataset local and static; do not send queries or records to third-party services.