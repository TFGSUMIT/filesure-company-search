# OpenCode Master Prompt --- FileSure Company Search Internship Project

> **Purpose:** Build, test, polish, and prepare a production-quality
> static company-search application for the FileSure take-home
> internship task.
>
> **How to use:** Open the project folder in OpenCode, attach/read this
> entire file, and ask OpenCode to execute it. The agent must inspect
> the repository and dataset first, then implement the project in
> verified phases. Do not skip tests or claim a check passed unless it
> was actually run.

------------------------------------------------------------------------

## 1. Role and operating standard

Act as a **senior frontend engineer, search/relevance engineer, product
designer, accessibility reviewer, and QA engineer** working on a product
that could plausibly ship on `filesure.in`.

This is an internship evaluation. The result must demonstrate sound
engineering judgement, careful handling of messy data, clear search
relevance, polished interaction design, responsive behaviour, and the
ability to verify AI-generated work.

Work autonomously, but do not make silent assumptions about the dataset
or existing repository. Inspect first, state important findings, and
then proceed.

### Non-negotiable engineering rules

1.  **Do not promise zero errors.** Instead, reduce risk through
    validation, automated tests, manual browser checks, production
    builds, and a final evidence-based audit.
2.  Never invent dataset fields, company records, CINs, aliases,
    statuses, states, or counts. Derive them from the supplied CSV.
3.  Do not silently discard malformed rows. Report how many rows were
    loaded, skipped, or flagged, and why. Preserve valid rows.
4.  Do not use a backend, paid service, API key, database, or
    server-side search unless the existing project genuinely requires
    one. The dataset contains only about 600 records; a static
    client-side app is appropriate.
5.  Do not expose secrets, tokens, local machine paths, or private
    information in the repository.
6.  Do not fabricate test results, deployment URLs, GitHub URLs, AI chat
    exports, or video links.
7.  Keep the implementation understandable. Avoid unnecessary
    abstractions, excessive dependencies, and over-engineering.
8.  Do not stop after writing a plan. Implement the application, run the
    checks, fix failures, and prepare deployment instructions.
9.  Make changes in small, inspectable phases. After each phase,
    summarize files changed, commands run, results, and unresolved
    risks.
10. If a command fails, diagnose and fix it. Do not hide the failure or
    continue as if it succeeded.

------------------------------------------------------------------------

## 2. Product brief

Build a responsive company-search page over the official take-home
dataset of approximately 600 fictional Indian companies.

The user audience is: - Chartered Accountants (CAs) - Lawyers and
compliance professionals - Business owners - People checking company
identity and registration information

The product should feel credible, calm, precise, and professional. It
should resemble a serious Indian corporate-records research tool---not a
generic startup landing page, admin dashboard, or flashy AI demo.

### Required user capabilities

The page must allow users to:

-   Search by current company name.
-   Search by former/old company name.
-   Search by company number / CIN or the equivalent identifier actually
    present in the CSV.
-   Find a company despite common spelling mistakes and minor
    typographical errors.
-   Distinguish companies with similar names using useful identifying
    details.
-   Filter by state.
-   Filter by company status.
-   Combine search and filters.
-   Clear the search and filters easily.
-   Understand when no results match and what to try next.
-   Use the application comfortably on mobile and desktop.

### Product principles

-   **Identity before similarity:** an exact company identifier must
    outrank a fuzzy name resemblance.
-   **Explainable results:** show why a result matched where useful
    (e.g. "Exact company number", "Former name", "Close spelling
    match").
-   **No false certainty:** fuzzy matches must not be presented as exact
    matches.
-   **Fast and predictable:** for 600 records, search should feel
    immediate without a loading spinner on every keystroke.
-   **Progressive disclosure:** show the key identifying details first;
    keep secondary information visually quieter.
-   **Useful empty states:** explain what the user can change, not
    merely "No results".
-   **Honest data provenance:** make clear that this is the supplied
    take-home sample dataset, not a live MCA lookup service.

------------------------------------------------------------------------

## 3. Source data and initial inspection

The source CSV is:

`https://careers.filesure.in/public/data/companies.csv`

### First action: inspect before coding

1.  Inspect the current working directory and repository state.
2.  Locate the CSV if it is already present.
3.  If it is not present, download it from the URL above using an
    available command-line tool. If network access is blocked, ask the
    user to place the CSV in the project and state the exact expected
    location. Do not create fake substitute data.
4.  Read the CSV header and inspect representative rows, including rows
    with blank or unusual values.
5.  Determine:
    -   Exact column names and meanings.
    -   Which field is the current company name.
    -   Whether old/former names exist and how they are represented.
    -   Which field is the company number / CIN.
    -   Which fields represent state and status.
    -   Whether there are duplicate identifiers or duplicate names.
    -   Whether there are empty, malformed, or inconsistent values.
    -   Actual number of rows and unique values for filter fields.
6.  Record findings in `docs/DATA_AUDIT.md`.
7.  Do not rename or reinterpret columns without documenting the
    mapping.

### Data handling requirements

-   Parse CSV robustly, including quoted commas, escaped quotes, and
    Unicode.
-   Preserve the original CSV in a clearly named data directory, for
    example `public/data/companies.csv`.
-   Do not manually copy the 600 rows into source code.
-   Create a typed normalization/mapping layer between raw CSV records
    and the UI.
-   Trim surrounding whitespace for matching and display, while
    preserving the original source file.
-   Treat missing values as missing---not as strings such as
    `"undefined"` or `"null"`.
-   Normalize state/status values for filters while retaining readable
    display labels.
-   Handle duplicate and malformed records deterministically.
-   Do not assume all company numbers have identical formatting until
    the dataset confirms it.
-   Keep the source dataset local and static; do not send queries or
    records to third-party services.

------------------------------------------------------------------------

## 4. Recommended technical architecture

Use this stack unless the repository already contains a sound
equivalent:

-   **Vite**
-   **React**
-   **TypeScript** with strict type checking
-   **CSS Modules or a small, organized plain-CSS design system**
-   **Papa Parse** (or another small, reputable CSV parser) for CSV
    parsing
-   **Fuse.js** for fuzzy matching, only if its behaviour is configured
    and tested
-   **Vitest** for unit tests
-   **React Testing Library** for key interaction tests
-   **Playwright** for browser-level smoke tests if the environment
    supports it

Use the package manager already established by the repository. If
starting from an empty directory, use npm and commit the lockfile.

Do not add a large UI framework just to create a few controls. Avoid
heavyweight animation libraries. Use CSS transitions sparingly and
respect reduced-motion preferences.

### Suggested project structure

Adapt this to the repository rather than blindly creating duplicate
structures:

``` text
filesure-company-search/
├── public/
│   └── data/
│       └── companies.csv
├── src/
│   ├── app/
│   │   ├── App.tsx
│   │   └── app.css
│   ├── components/
│   │   ├── SearchBar.tsx
│   │   ├── FilterPanel.tsx
│   │   ├── ResultsSummary.tsx
│   │   ├── CompanyResultCard.tsx
│   │   ├── EmptyState.tsx
│   │   └── DataStatus.tsx
│   ├── data/
│   │   ├── loadCompanies.ts
│   │   ├── mapCompany.ts
│   │   └── types.ts
│   ├── search/
│   │   ├── normalize.ts
│   │   ├── rankCompanies.ts
│   │   └── searchCompanies.ts
│   ├── hooks/
│   │   └── useCompanies.ts
│   ├── styles/
│   │   ├── tokens.css
│   │   └── global.css
│   └── main.tsx
├── tests/
│   ├── fixtures/
│   ├── normalize.test.ts
│   ├── search.test.ts
│   ├── filters.test.ts
│   └── app.test.tsx
├── docs/
│   ├── DATA_AUDIT.md
│   ├── SEARCH_DESIGN.md
│   ├── TEST_REPORT.md
│   └── DEPLOYMENT.md
├── ai-chats/
│   └── README.md
├── README.md
├── package.json
├── package-lock.json
└── ...
```

The exact structure may vary if the existing repository has a better
convention. Keep responsibilities separated: data loading,
normalization, ranking, filters, and presentation should not all live in
one component.

------------------------------------------------------------------------

## 5. Search and ranking specification

This is the most important functional requirement. Implement search as a
deterministic, testable module independent of React.

### 5.1 Query normalization

Implement a normalization function that:

-   Trims leading/trailing whitespace.
-   Converts text to a consistent case for comparison.
-   Normalizes repeated whitespace.
-   Handles common punctuation differences.
-   Compares company names without being confused by harmless
    punctuation or spacing.
-   Normalizes company identifiers conservatively (e.g. whitespace and
    harmless separators only when justified by the actual identifier
    format).
-   Does not remove meaningful letters or digits from identifiers.
-   Handles Unicode safely.
-   Returns an empty normalized query for whitespace-only input.

Keep display text unchanged except for safe trimming. Never display
normalized text in place of the source name.

### 5.2 Ranking priority

Use this ranking hierarchy. Higher-priority categories must always
outrank lower-priority categories, even if a fuzzy score from a lower
category looks numerically stronger.

1.  **Exact company number / CIN match**
2.  **Exact current company name match**
3.  **Exact former/old company name match**
4.  **Strong normalized current-name match** (e.g. prefix or token-level
    match)
5.  **Strong normalized former-name match**
6.  **Fuzzy current-name match**
7.  **Fuzzy former-name match**

Within a category, sort by a documented relevance score, then use a
stable tie-breaker (such as company name and identifier). Do not let
result order randomly change between renders.

If the dataset has no former-name field, state that old-name search is
unsupported by the source data; do not invent aliases.

### 5.3 Matching behaviour

Support:

-   Exact match.
-   Case-insensitive match.
-   Leading/trailing and repeated whitespace.
-   Punctuation variation where harmless.
-   Partial company-name search.
-   Multi-word queries.
-   Minor spelling mistakes, missing characters, extra characters, and
    transpositions.
-   Company-number lookup.

Avoid overly permissive matching that returns unrelated companies. For
short queries, especially 1--2 characters, do not show a large list of
weak fuzzy matches. Prefer exact/prefix results or ask for more
characters.

Use Fuse.js only as a candidate-generation/ranking aid. Add a
deterministic priority tier outside Fuse.js so the required hierarchy
cannot be violated. Configure thresholds conservatively and verify them
against the actual dataset.

### 5.4 Search result limits and performance

-   Search locally in memory after the CSV has loaded.
-   Avoid reparsing the CSV on each keystroke.
-   Debounce only if profiling shows it is needed; 600 records should
    generally be fast without noticeable debounce.
-   Use memoization where it actually prevents repeated work.
-   Set a sensible initial result limit (e.g. 20) with a clear "show
    more" interaction if needed.
-   Display the total number of matches, not just the number currently
    rendered.
-   Ensure filters are applied consistently with the search.
-   Avoid rendering hundreds of cards unnecessarily.

### 5.5 Match explanation

Where possible, show a small, restrained match indicator such as: -
Exact company number - Exact company name - Former name - Close spelling
match

Do not claim an exact match when the result came from fuzzy matching.
Match labels must be generated from the actual matching path.

### 5.6 Search test cases

Create deterministic tests for:

-   Exact company identifier.
-   Exact current company name.
-   Exact former name, if available.
-   Case differences.
-   Leading/trailing spaces.
-   Repeated spaces.
-   Punctuation variation.
-   Partial query.
-   One-character typo.
-   Transposed characters.
-   Empty query.
-   Whitespace-only query.
-   Very short query.
-   Very long query.
-   No-result query.
-   Similar company names.
-   Same name with different identifiers.
-   Filter + search combination.
-   Stable ordering for equal relevance.

Use actual records from the supplied CSV for integration-level tests.
Use small synthetic fixtures only for isolated edge cases, and clearly
label them as test fixtures---not real companies.

------------------------------------------------------------------------

## 6. Filters and result information

### Filters

Build filters for:

-   State
-   Company status

Requirements:

-   Filter options must be derived from valid dataset values, not
    hardcoded.
-   Include an "All states" and "All statuses" option.
-   Handle missing state/status values honestly if they occur.
-   Filters must work together with search.
-   Show active filter state clearly.
-   Provide a one-action "Clear filters" or "Reset" control.
-   On mobile, filters must remain discoverable and usable without
    consuming the whole screen.

### Company result card

Use only fields actually present in the dataset. Prioritize the
information that helps a professional distinguish records:

1.  Current registered company name.
2.  Company number / CIN.
3.  Status.
4.  State / registered-office state, depending on the source field.
5.  Former name, if present and non-empty.
6.  Other useful fields only if present and clearly meaningful.

Visual hierarchy: - Company name is the strongest element. - Identifier
is easy to locate and copy. - Status is a restrained badge. - State and
former name are secondary metadata. - Avoid dense tables that become
unusable on phones.

If a field is missing, omit it or show a clear "Not available" only
where that absence matters. Never render blank labels or misleading
placeholders.

------------------------------------------------------------------------

## 7. UI/UX and visual direction

### Desired visual identity

Design a polished, restrained professional interface suitable for a
corporate-records platform.

Suggested direction: - Warm off-white or very light neutral page
background. - White content surfaces. - Deep navy / charcoal text. - One
restrained blue or teal accent. - Subtle borders and low-elevation
shadows. - Clear typography with strong legibility. - Generous but
efficient spacing. - Consistent radius and spacing tokens. - Avoid
excessive gradients, glassmorphism, neon colours, oversized
illustrations, and decorative animations.

Use a system font stack or a reliable, performant font strategy. Do not
make the page depend on a remote font request to remain usable.

### Page structure

1.  **Top navigation/header**
    -   FileSure wordmark text treatment (do not invent or copy an
        official logo asset).
    -   Small descriptor such as "Company records search".
    -   Keep navigation minimal; do not add fake links or features.
2.  **Search introduction**
    -   Clear heading that says what users can search.
    -   One concise supporting line mentioning company name, former
        name, or company number.
    -   Search field as the primary visual focus.
3.  **Filters**
    -   State and status controls near the search/results area.
    -   Clear active selections.
4.  **Results summary**
    -   Number of matching companies.
    -   Query context where useful.
    -   Sort order should be relevance-first and understandable.
5.  **Results**
    -   Clean company cards/list rows with the identifying fields.
    -   Match-type indicator when useful.
    -   Copy identifier interaction with accessible feedback.
6.  **Footer/data note**
    -   Clearly say this page searches the supplied sample dataset.
    -   Explicitly clarify that results are not a live MCA verification
        or legal opinion.
    -   Do not imply affiliation, endorsement, or live access to MCA
        systems.

### Required interface states

Implement and visually verify all of these:

**A. Initial state** - Helpful prompt before a query is entered. -
Explain what can be searched. - Do not show a blank white page or an
arbitrary list of all companies by default unless there is a strong
product reason.

**B. Search in progress / data loading** - Show a subtle loading state
only while the CSV is actually loading. - Do not simulate loading
delays.

**C. Results state** - Show count, cards, match reason, and active
filters. - Keep layout stable while results change.

**D. No results** - Use clear language such as "No companies found". -
Echo the query safely. - Suggest practical next steps: check spelling,
try a shorter name, search by company number, or clear one filter. -
Provide a reset action. - Do not display fake "Did you mean" suggestions
unless they are computed from actual dataset entries and are
demonstrably useful.

**E. Invalid/unavailable data** - If CSV loading fails, show a clear
error state and a retry action if retry is feasible. - Do not crash the
entire application. - Do not show a false zero-results state when the
dataset failed to load.

**F. Very long query** - Accept long input without layout overflow or
crash. - Keep the search field usable on mobile. - Avoid echoing
unbounded text into large UI areas; truncate visually while retaining
the actual query for search. - Do not impose an arbitrary tiny input
limit. If a defensive limit is used, communicate it clearly and test it.

**G. Empty filters / reset** - Clear all filters and query
predictably. - Avoid stale result counts or stale match labels.

**H. Clipboard** - Copy company identifier where available. - Use the
Clipboard API only when available and handle permission/failure
gracefully. - Provide accessible success/failure feedback; do not claim
it copied if the operation failed.

### Responsive behaviour

Test at minimum: - 360px wide mobile. - 390px wide mobile. - 768px
tablet. - 1280px desktop. - 1440px desktop.

On mobile: - No horizontal page overflow. - Search input and controls
fit the viewport. - Filters can wrap or stack cleanly. - Cards use a
single-column layout. - Buttons have comfortable touch targets. -
Metadata wraps safely. - Header remains compact. - No hover-only
functionality.

### Accessibility

-   Semantic landmarks and heading order.
-   Proper labels for search and filters.
-   Keyboard-operable controls.
-   Visible focus indicators.
-   Sufficient colour contrast.
-   Status is not communicated by colour alone.
-   Accessible copy-button names and feedback.
-   Announce meaningful result-count changes using an appropriate live
    region without making every keystroke excessively verbose.
-   Respect `prefers-reduced-motion`.
-   Do not use clickable `div` elements when a button or link is
    appropriate.

------------------------------------------------------------------------

## 8. Build phases --- execute in order

Do not jump directly to visual polish. Complete and verify each phase.

### Phase 0 --- Repository and dataset reconnaissance

-   Inspect repository files, package manager, existing code, and Git
    status.
-   Locate/download and inspect the CSV.
-   Write `docs/DATA_AUDIT.md`.
-   Identify missing/ambiguous columns and any assumptions.
-   Present a concise implementation plan.
-   Then proceed without waiting for approval unless a genuine blocker
    exists.

**Exit criteria:** dataset schema is understood; repository state is
known; no fabricated assumptions.

### Phase 1 --- Data layer

-   Set up or adapt the project.
-   Implement typed company records.
-   Implement CSV loading and parsing.
-   Add robust error and malformed-row handling.
-   Normalize/map source columns.
-   Derive filter options from data.
-   Add tests for parsing and mapping.

**Exit criteria:** the app can load the real CSV and expose correctly
mapped company records; data tests pass.

### Phase 2 --- Search engine

-   Implement normalization.
-   Implement deterministic priority tiers.
-   Integrate fuzzy matching carefully.
-   Implement stable sorting and result limits.
-   Implement filters as a separate composable operation.
-   Add unit tests for the cases in Section 5.6.
-   Verify search against real dataset examples.

**Exit criteria:** ranking rules are demonstrated by tests; exact
identifier matches always outrank name/fuzzy matches; filters compose
correctly.

### Phase 3 --- Functional interface

-   Build the search page and components.
-   Connect the real data layer and search engine.
-   Implement search, filters, reset, result count, result cards, and
    match labels.
-   Implement loading, error, initial, no-result, and long-query states.
-   Implement copy-identifier behaviour with failure handling.

**Exit criteria:** all required user flows work against the supplied
CSV.

### Phase 4 --- Visual design and responsive polish

-   Apply design tokens and coherent typography.
-   Refine spacing, borders, surfaces, buttons, inputs, badges, and
    focus states.
-   Verify mobile/tablet/desktop layouts.
-   Check long company names, long identifiers, missing metadata, and
    similar names.
-   Remove unnecessary decoration and visual noise.

**Exit criteria:** the page is visually coherent and usable at all
target widths, with no horizontal overflow.

### Phase 5 --- QA and defect fixing

Run, at minimum:

-   TypeScript type check.
-   Lint check, if configured.
-   Unit tests.
-   Component tests.
-   Production build.
-   Browser smoke tests, if Playwright is available.
-   Manual checks for every UI state.
-   Responsive checks at target widths.
-   Browser console inspection.
-   Network inspection to confirm the CSV loads correctly and there are
    no unexpected third-party requests.

Fix all reproducible defects. If a check cannot run because a
tool/browser is unavailable, document that exact limitation instead of
claiming success.

**Exit criteria:** all available checks pass; known limitations are
recorded.

### Phase 6 --- Deployment preparation

Prepare the project for a free static host.

Preferred options: - Vercel - Netlify - GitHub Pages

Choose the simplest reliable option based on the repository and the
user's available accounts. Do not deploy using credentials you do not
have.

Requirements: - Ensure the production build works. - Ensure the CSV path
works in production (including any base path required by GitHub
Pages). - Ensure client-side routing, if used, does not break refreshes.
Prefer no router if the app is a single page. - Add deployment
instructions to `docs/DEPLOYMENT.md`. - Add a complete `README.md` with
setup, development, test, build, dataset, architecture, and deployment
instructions. - Do not claim the site is live until the host confirms
deployment and the public URL has been opened and tested.

**Exit criteria:** deployment configuration and instructions are ready;
if credentials are available and the user authorizes deployment, deploy
and verify the public URL.

### Phase 7 --- Final handover audit

Create `docs/TEST_REPORT.md` with: - Environment and tool versions. -
Commands executed. - Pass/fail results. - Browser/device widths
checked. - Search scenarios checked. - Known limitations. - Any checks
not performed and why.

Review the repository for: - Unused files and dependencies. - Debug logs
and temporary files. - Secrets and local absolute paths. - Fake sample
data accidentally included. - Broken asset/data paths. - Misleading
product claims. - Accessibility regressions. - Uncommitted or ignored
required files.

Provide a final handover summary with: - Implemented features. -
Architecture and key decisions. - Search ranking explanation. - Actual
test/build results. - Remaining risks or limitations. - Exact local run
commands. - Deployment status and verified public URL, if deployed. -
GitHub push status and repository URL, if pushed.

------------------------------------------------------------------------

## 9. Testing and acceptance checklist

The task is not complete until each applicable item has been verified.

### Functional acceptance

-   [ ] Real CSV is loaded; no fake company list is used.
-   [ ] Search works by current company name.
-   [ ] Search works by former name if the dataset contains it.
-   [ ] Search works by company number/CIN.
-   [ ] Exact identifier outranks exact name and fuzzy results.
-   [ ] Exact current name outranks former-name and fuzzy results.
-   [ ] Minor spelling errors return sensible candidates.
-   [ ] Short queries do not produce noisy fuzzy results.
-   [ ] State filter works.
-   [ ] Status filter works.
-   [ ] Search and filters compose correctly.
-   [ ] Reset clears the intended state.
-   [ ] Result count is accurate.
-   [ ] Similar company names are distinguishable.
-   [ ] Empty, no-result, loading, error, and long-query states work.
-   [ ] Copy identifier works or reports failure honestly.

### Design acceptance

-   [ ] First-time user understands what to enter.
-   [ ] Search is visually prominent.
-   [ ] Company name and identifier are easy to scan.
-   [ ] Status and state are visible but not visually dominant.
-   [ ] Typography, spacing, and colours are consistent.
-   [ ] No unnecessary dashboard clutter.
-   [ ] No broken layout on phone.
-   [ ] No horizontal overflow at target widths.
-   [ ] Keyboard focus is visible.
-   [ ] Reduced-motion preference is respected.

### Engineering acceptance

-   [ ] TypeScript strict checks pass.
-   [ ] Tests pass.
-   [ ] Production build passes.
-   [ ] CSV parsing handles quoted fields and Unicode.
-   [ ] Search engine is independently testable.
-   [ ] No API keys or secrets are committed.
-   [ ] No false claims about live MCA data.
-   [ ] README and documentation are accurate.
-   [ ] Deployment is verified if marked live.

------------------------------------------------------------------------

## 10. GitHub, AI chat evidence, and submission requirements

The FileSure task explicitly requires a public repository, full AI chat
records, a live page, and a project walkthrough video. Treat these as
deliverables, not optional extras.

### Repository

-   Create or use a Git repository.
-   Use meaningful commits where possible.
-   Push all project source, tests, docs, and required assets to a
    **public GitHub repository**.
-   Include the actual CSV if permitted by the task and repository size;
    it is a small supplied dataset. If there is a reason not to commit
    it, document exactly how the evaluator can run the project with the
    source CSV.
-   Verify the public repository URL in a signed-out/private browser
    session if possible.
-   Do not claim pushed until `git push` succeeds.

### AI chat exports

The task requires **unedited, complete AI conversation exports**. This
is evidence of the actual process.

-   Create an `ai-chats/` directory.
-   Export the actual OpenCode conversation/session history using the
    available OpenCode export/history mechanism.
-   If ChatGPT or Claude was also used, export those actual
    conversations with a suitable chat-export tool.
-   Preserve the user's prompts and AI responses in full.
-   Do not reconstruct, summarize, edit, or ask an AI model to recreate
    the conversation.
-   Open each exported Markdown file and verify that both user and
    assistant messages are present and complete.
-   Add a short `ai-chats/README.md` explaining which tools were used
    and how the exports were produced.
-   If the current tool cannot export its own conversation history,
    state that limitation and give the user the exact manual export
    steps. Never fabricate chat logs.
-   Add actual share links to the submission notes only after they exist
    and have been checked.

### Five-minute walkthrough video

Do not write a word-for-word script for the user. Prepare a short list
of demonstration checkpoints in `docs/VIDEO_CHECKLIST.md`:

1.  Open the live page and explain its purpose in the user's own words.
2.  Demonstrate an exact company-number search.
3.  Demonstrate a name search with a spelling mistake.
4.  Demonstrate former-name search if supported by the CSV.
5.  Show state and status filters working together.
6.  Show a useful no-results state and how the interface suggests
    recovery.
7.  Explain one key architecture/ranking decision.
8.  Show one genuine AI-generated mistake or weak first attempt from the
    actual development process, explain how it was detected, and show
    the correction.
9.  Briefly show the code/tests and the actual test/build results.

The user must speak naturally and explain what they understand. Do not
fabricate an AI mistake or claim the AI made a specific error unless it
genuinely happened in the conversation or code history.

### Final submission checklist

Create `docs/SUBMISSION_CHECKLIST.md` containing: - \[ \] Public live
URL tested without sign-in. - \[ \] Public GitHub repository URL
tested. - \[ \] Full, unedited AI chats exported as Markdown under
`ai-chats/`. - \[ \] AI chat files checked for complete user messages
and assistant responses. - \[ \] Chat share links collected where
available. - \[ \] Walkthrough video recorded with screen and camera. -
\[ \] Video uploaded and share permissions checked. - \[ \] All required
links and files submitted through FileSure's "Send your work" page. - \[
\] Deadline checked against the current official instructions.

Do not mark any item complete until the user has actually done it or the
result has been verified.

------------------------------------------------------------------------

## 11. Interaction protocol for OpenCode

At the beginning:

1.  State the repository path and whether it is empty or already
    contains a project.
2.  State whether the CSV was found/downloaded and summarize its actual
    columns and row count.
3.  List the key implementation decisions and any data ambiguities.
4.  Begin Phase 0 and continue through all phases.

During implementation:

-   Work phase by phase.
-   Before large changes, explain the intended change briefly.
-   After each phase, report what changed and which commands/tests were
    run.
-   Inspect generated code rather than trusting it.
-   Prefer targeted edits over rewriting working files.
-   If a design or library choice is weak, explain why and choose a
    better one.
-   Do not ask the user to approve routine implementation details. Ask
    only when blocked by missing access, ambiguous source data that
    changes behaviour, or a destructive action.
-   Never overwrite unrelated user work.
-   Do not delete existing files without understanding their purpose.

At the end:

-   Run the complete available verification suite again after the final
    code change.
-   Provide exact commands to run locally.
-   State what has and has not been verified.
-   List any remaining manual tasks for the user.
-   Do not say "production-ready", "error-free", "deployed", "pushed",
    or "verified" unless the evidence supports that exact claim.

------------------------------------------------------------------------

## 12. Final instruction

Build the strongest credible submission possible within the take-home
scope. Prioritize correct data handling and search relevance first, then
a polished professional experience, then documentation and deployment.

**Start by inspecting the repository and the real CSV. Do not begin by
generating a generic template or inventing company data. Execute the
phases in order, test continuously, fix defects, and finish with an
evidence-based handover.**
