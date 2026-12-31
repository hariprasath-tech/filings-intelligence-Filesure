# FileSure — A Company's Story

A public single-page web app that turns the filings of a made-up Indian company (**Tarangini Packaging Private Limited**) into a plain-English financial story for business owners, CAs, and lawyers.

## Stack
- **Frontend**: React 19, Vite, Tailwind CSS v4, Recharts (lazy-loaded), Vitest + Testing Library
- **Backend**: Node.js, Express, Mongoose, MongoDB Atlas, Helmet, CORS, `express-rate-limit`, Vitest + Supertest

## How to Run Locally

### 1. Backend
```powershell
cd backend
Copy-Item .env.example .env   # set MONGODB_URI and CLIENT_URL (optional: LLM_API_KEY, LLM_BASE_URL, LLM_MODEL)
npm.cmd install
npm.cmd run seed              # idempotent upsert into MongoDB Atlas
npm.cmd run dev               # starts Express on http://localhost:5000
npm.cmd test                  # runs Vitest + Supertest suite
```

### 2. Frontend
```powershell
cd frontend
npm.cmd install
npm.cmd run dev               # starts Vite dev server (proxies /api to http://localhost:5000)
npm.cmd test                  # runs Vitest + Testing Library suite
npm.cmd run build             # builds production bundle into dist/
```

## API Endpoints
- `GET /api/health` — Returns `{ api, db }` (`200` when MongoDB is connected, `503` when disconnected).
- `GET /api/story` — Returns the processed story for the seeded company (`company`, `summary`, `summaryPoints`, `years`, `issues`, `rawFilings`).
- `POST /api/analyze` — Validates and analyzes an uploaded JSON filing in memory (never saved to the database; 1 MB body limit, rate-limited).
- `POST /api/ask` — Accepts `{ question, payload? }` (max 500-char question, rate-limited) and returns `{ answer, mode }`. Uses an OpenAI-compatible chat API when `LLM_API_KEY` is set, or falls back to `"basic"` mode grounded strictly in the processed story.

## Design Decisions
- **Public access**: `/` is public with no login gate.
- **Resilient fallback**: If `GET /api/story` fails or takes over 4 seconds, the frontend displays `frontend/src/data/story.snapshot.json` (saved from the real API) with a `"Saved copy"` badge.
- **No invented data**: `CIN` and `Status` are not present in `backend/data/filings.json`, so both display `"Not available"`.
- **Consistent units without altering raw data**: Monetary figures are converted to `lakhs` (`₹ lakh` / `₹ crore` display) for charts and comparisons while preserving original values and units in `Raw filings vs the story`.
- **Lazy-loaded chart**: `FinancialChart` (Recharts) is loaded with `React.lazy` and `Suspense` to keep the initial bundle smaller.

## Data Problems Found (7) & Contextual Notes (2)
`detectIssues()` returns **7** data problems for `backend/data/filings.json`:

1. **Non-standard date format on S1081 (`2018-19`)**: Filing `S1081` used `"29/10/2019"` (`DD/MM/YYYY`) instead of `YYYY-MM-DD`. Parsed `DD/MM/YYYY` safely for sorting without changing the stored record.
2. **Duplicate filing ID (`S1081`, `2018-19`)**: Filing `S1081` (`Accounts`) appears more than once for `2018-19`. Counted only once so the year's figures are not doubled.
3. **Mixed monetary units across filings (All years)**: `Accounts` filings use multiple units (`rupees`, `lakhs`, `crores`). Converted all `Accounts` figures to `lakhs` (`1840000 rupees → 18.4 lakhs`; `6.38 crores → 638 lakhs`) for one consistent unit while keeping original values visible.
4. **Revised accounts filed for `2021-22` (`S1166` vs `S1171`)**: `S1166` (`27 Oct 2022`) was replaced by revised filing `S1171` (`15 Dec 2022`). Used the later revised filing (`S1171`: `412.9` / `29.8` lakhs) and noted the revision in the timeline.
5. **Missing accounts for `2020-21`**: No `Accounts` filing was found for `2020-21`. Shown as `"Not available"` with a gap on the chart rather than `0`, and left out of comparisons.
6. **Loan repayment dated before loan registration (`2019-20`)**: `S1190` (`Loan repaid` on `30 Jun 2019`) is dated earlier than `S1102` (`Loan registered` on `20 Jan 2020`). Because ID `S1190` suggests a later filing than `S1102`, the date may be wrong. Kept both dates as filed without correcting them, and sorted the timeline by date.
7. **Unusual revenue drop in `2023-24` (`S1239`)**: `S1239` reports `8.91 lakhs` vs `638 lakhs` in `2022-23` (< 20%). As a side effect, `2024-25` (`1124.6 lakhs`) appears as a sharp jump when compared with `2023-24`. Shown as reported and marked **Unreliable**, so it is left out of year-over-year comparisons.

`detectNotes()` adds **2** informational notes (not counted as problems):
- **Revenue jump in `2017-18` follows partial first year**: `2017-18` (`96.4 lakhs`) follows a first year (`2016-17`: `18.4 lakhs`) that started on `11 Jul 2016`.
- **Annual return coverage**: Annual returns appear only for `2016-17`, `2017-18`, and `2022-23` in this data.
