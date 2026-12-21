# Job Radar Israel

**Live site: https://1aviya1.github.io/job-radar/** — every Israeli tech job for program, project, delivery, release and operations roles in one place, refreshed nightly. Upload your CV and target titles to get a fit score per job (sign-in optional).

Built by Aviya, without a software-development background, together with Claude.

## How it works (GitHub edition)

Every night GitHub Actions scans the careers sites of ~770 Israeli tech companies (Greenhouse, Lever, Ashby,
Comeet, Workday, SmartRecruiters, Eightfold, Jobvite, JazzHR, HiBob, Getro VC boards…) plus the techmap feed,
and keeps the Center/Sharon jobs whose title matches `config.json`.

- Careers pages that load jobs with JavaScript, block plain requests (Workday, HiBob) or list jobs without a hiring system
  are read in a real browser (Playwright, installed by the workflow). Companies with no source are retried weekly.
- `scan.mjs` — the scanner (`node scan.mjs`; `LIMIT=20 node scan.mjs` scans only the first 20 companies).
- `src/` — company list and source readers (shared with the older Cloudflare version).
- `config.json` — target titles, search words, region (`center`, `center+` = Center + rest of Israel, `all`).
- `.github/workflows/scan.yml` — runs daily at 00:17 UTC; Actions → "Daily job scan" → Run workflow for a manual run.
- `data/` — written by each run: `jobs.json` (all current jobs), `new.json` (first seen in the last 36 h),
  `changes.json` (added/removed per run, last 30 runs), `status.json` (per-company source and errors), `state.json` (memory).
- `site/index.html` — the Claude artifact page ("Job Radar") that shows the jobs.

Each morning a Claude scheduled task reads `data/changes.json`, copies the changes into the artifact's
database, checks the new jobs against the CV and the applications sheet, and sends a short summary.

To add a company: add a line `Name|https://careers-page|hint` at the END of `COMPANIES_TXT` in
`src/companies.js` (the hint is optional, e.g. `gh:slug`, `lv:slug`, `cm:slug/UID`, `wd:host/tenant/site`).
