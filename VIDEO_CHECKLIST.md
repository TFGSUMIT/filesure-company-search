# Video Walkthrough Checklist - FileSure Company Search

## Demonstration Checkpoints

1. **Open the live page and explain its purpose in the user's own words**
   - The page is a company records search tool for Chartered Accountants, lawyers, compliance professionals, and business owners
   - Searches the supplied sample dataset of ~600 fictional Indian companies
   - Not a live MCA verification or legal opinion service

2. **Demonstrate an exact company-number search**
   - Search by CIN/company number (e.g., "U63241UP2023PTC100000")
   - Exact company number always ranks first in results
   - Company name, CIN, status, and state displayed in card
   - Copy identifier functionality works

3. **Demonstrate a name search with a spelling mistake**
   - Search with minor typo (e.g., "Chandika Textiels" → "Chandika Textiles")
   - Fuzzy matching returns sensible candidates
   - Match label indicates "Fuzzy name match"
   - Exact matches still outrank fuzzy results

4. **Demonstrate former-name search if supported by the CSV**
   - Some companies have old_name values (e.g., "Everline Foods Pvt Ltd" as old_name)
   - Searching by former name returns those companies in the correct priority tier (3rd)
   - If no old_name present, search states former-name search is unsupported

5. **Show state and status filters working together**
   - State filter (e.g., select "Maharashtra") narrows results
   - Status filter (e.g., select "Active") further narrows
   - "All states"/"All statuses" option resets filter
   - Filters compose correctly with search queries

6. **Show a useful no-results state and how the interface suggests recovery**
   - Search for a non-existent company
   - Clear "No companies found" message with suggestions
   - Check spelling, try shorter name, search by company number, clear filters
   - Reset action clears all state predictably

7. **Explain one key architecture/ranking decision**
   - The ranking hierarchy is deterministic and tested
   - Exact CIN match always outranks exact name, which outranks fuzzy
   - Priority tiers (1-7) cannot be violated by fuzzy scores
   - Stable tie-breakers (company name, then company number) ensure consistent ordering

8. **Show one genuine AI-generated mistake or weak first attempt from the actual development process, explain how it was detected, and show the correction**
   - Example: Initial JSX syntax error with unclosed fragments (`}})` causing build failure)
   - Detected by Vite build error: `[PARSE_ERROR] Expected `}` but found `)``
   - Fixed by restructuring the conditional rendering in App.tsx
   - Another example: Duplicate `const overlap` variable declaration in rankCompanies.ts
   - Detected by build error: `[PARSE_ERROR] Identifier `overlap` has already been declared`
   - Fixed by renaming second declaration to `overlap2`

9. **Briefly show the code/tests and the actual test/build results**
   - TypeScript type check passes (`npx tsc --noEmit`)
   - Production build passes (`npx vite build --bypass-lock`)
   - Unit tests for normalization and ranking logic
   - Search engine is independently testable (pure functions, no React dependency)