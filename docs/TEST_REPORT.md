# Test Report — FileSure Company Search

**Environment:** Windows, Node.js, Vite `8.4.6`, TypeScript `7.1.2`, Vitest `5.1.2`  
**Dataset:** `public/data/companies.csv` (600 data rows, 0 CSV parse errors)

## Automated Checks

| Command | Result | Details |
| --- | --- | --- |
| `npm run typecheck` (`tsc --noEmit`) | **PASS** | 0 errors across `src/**/*.ts`, `src/**/*.tsx`, and `vite.config.ts` |
| `npm test` (`vitest run`) | **PASS** | 14/14 tests passed in `src/search/rankCompanies.test.ts` |
| `npm run build` (`vite build`) | **PASS** | Built cleanly in 108ms (`dist/index.html`, CSS 3.37 kB gzip, JS 91.02 kB gzip) |

## Search Engine Verification Coverage (`src/search/rankCompanies.test.ts`)

- **600/600 exact CIN matches**: verbatim, lowercase with spaces, and hyphenated formats all rank #1 in Tier 1 (`exact_cin`) via cached lookup (~13ms total).
- **600/600 exact current names**: matched in Tier 2 (`exact_name`), including stripping `(India)` parentheses.
- **90/90 former (`old_name`) matches**: matched in Tier 3 (`exact_old_name`), including `Pvt Ltd` ↔ `Private Limited` and `Pvt. Ltd.` normalization.
- **Tier collision check**: `Udayan Healthcare Limited` ranks Tier 2 (current entities) strictly above Tier 3 (`Vasundhra Packaging Limited`, former name `Udayan Healthcare Limited`).
- **Partial CIN**: `100000` and `U63241UP2023` surface `U63241UP2023PTC100000` cleanly.
- **Out-of-order multi-token**: `bluepeak infra` and `infra bluepeak` both surface the matching entities.
- **Typo & transposition benchmark across all 600 rows**: 600/600 single-character deletions and 600/600 adjacent transpositions found, plus real-world queries (`chandka textils`, `blupak infra`, `harborly elctricals`, `everline fods`, `vasundra chemcals`, `kaverya tradng`, `indrayni`, `zephyrs`).
- **Gibberish / noise exclusion**: `zzzzzzzzz`, `xyznonexistent999`, `1234567890`, `qwertyuiop`, `@@@@@` return 0 results.
- **Very long & special-character inputs**: 2,000-character words, repeated phrases, HTML/SQL strings complete in <250ms with zero crashes.
- **Strict filtering**: State and status filters compose correctly and exclude `null`/missing values.
- **Metadata formatters**: Verified Indian capital shorthand (`₹1.42 Cr`, `₹6.00 L`, `₹45,000`), full grouping (`₹1,42,00,000`), incorporation dates (`22 Jul 2023`), and query truncation.

## Browser Verification (`http://localhost:5173/`)

| Viewport | Scenario | Result |
| --- | --- | --- |
| Desktop `1280×800` | Initial load (600 records, 20 shown, filters, example chips) | **PASS**, 0 console errors |
| Desktop `1280×800` | Similar names (`Chandika Textiles Private Limited`) — 5 cards clearly distinguished by CIN, State, Status, Incorporated, Paid-up capital | **PASS** |
| Desktop `1280×800` | Former name (`Everline Foods Pvt Ltd`) — highlighted `Formerly known as` block & `EXACT FORMER NAME MATCH` badge | **PASS** |
| Desktop `1280×800` | Very long input (250 chars) — truncated echo, length warning, recovery tips, 0 horizontal overflow | **PASS** |
| Desktop `1280×800` | Combined filters (`Karnataka` + `Active` → 35 companies) + removable active chips | **PASS** |
| Mobile `390×844` | Full browse & stacked filter/card layout | **PASS**, 0 horizontal overflow |

## Remaining Manual Steps Before Submission

- Initialize Git repo, authenticate `gh auth login`, and push to a public GitHub repository.
- Deploy `dist/` to a public free host (Vercel, Netlify, or GitHub Pages) and verify signed-out access.
- Export **unedited** full AI chat histories as `.md` files into `ai-chats/`.
- Record and upload a 5–10 minute unscripted screen + camera walkthrough video.
