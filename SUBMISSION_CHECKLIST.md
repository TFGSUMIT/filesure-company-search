# Submission Checklist — FileSure Company Search

## App & Code (Ready)

- [x] Search by current name, former name (`old_name`), or CIN — including typos, transpositions, `Pvt Ltd` ↔ `Private Limited`, and `(India)` parentheses
- [x] Disambiguation details on every card: CIN (with Copy button), Status (dot + text), State, Incorporated date, Paid-up capital (₹ Cr / L + full tooltip), and Former name
- [x] State & Status filters with removable active chips and Clear all action
- [x] Empty browse state with clickable example searches & Show more pagination (20/page)
- [x] Clear no-results state with recovery tips and safe handling of very long inputs (250–2,000+ chars)
- [x] Responsive verified at Desktop (`1280×800`) and Mobile (`390×844`) with zero horizontal overflow
- [x] `npm run typecheck` passed (0 errors)
- [x] `npm test` passed (14/14 tests against full 600-row CSV)
- [x] `npm run build` passed (`dist/` ready for static hosting)
- [x] `docs/DATA_AUDIT.md` and `docs/TEST_REPORT.md` present

## Required Before Sending (Action Needed by You)

- [ ] **Git & GitHub repository**: Initialize git (`git init`), commit, authenticate (`gh auth login`), and push to a **public** GitHub repo
- [ ] **Live public URL**: Deploy to Vercel, Netlify, or GitHub Pages and verify it opens without signing in (on both laptop and phone)
- [ ] **Unedited AI chat exports**: Export **every** real AI conversation as Markdown (`.md`) into `ai-chats/` (check each file shows your full messages — do **not** ask AI to rewrite or summarize the chat) and save share links if available
- [ ] **Walkthrough video (5–10 min)**: Record screen + camera unscripted (no reading a script), covering what you built, tracing one search from input to result, key decisions, how you steered the AI, one real AI mistake and how you fixed it
- [ ] **Final submission**: Paste live URL, GitHub repo URL, video link, and AI chat links/files on FileSure's submission page
