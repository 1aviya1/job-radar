# Job Radar sites

Two sites, one source:

| | Where | Data | Personal data |
|---|---|---|---|
| Private (owner) | claude.ai artifact CUwV5uPFRofKWyBW8ToeqY | claude.ai db + asset | owner's db |
| Public (anyone with the link) | https://1aviya1.github.io/job-radar/ (`/docs`) | all.json, meta.json | per-user Firebase login |

- **`site/index.html` is the master.** Change the site here only.
- **No personal sheet IDs in this repo (it is public).** `site/index.html` holds the placeholder `__TRACKING_SHEET_ID__`. When publishing it to Aviya's private artifact, put her applications-sheet ID in place of the placeholder in the published copy only (the ID is in her scheduled tasks' prompts); never commit the real ID. The community sheet is not read live (the list comes from the artifact's db, refreshed by the scheduled tasks).
- `node site/build-web.mjs` generates `docs/` (the public site); the scan workflow runs it after every scan.
- Community list: refreshed by the scheduled tasks ("סיכום משרות מ-Job Radar" daily, "Job Radar – סריקה עכשיו" on demand), which write the private artifact's db only. The list is private: it is never published to `docs/` (the public site).
- To ship a code change: edit `site/index.html` → publish it to the private artifact (keep its capabilities) → push (the workflow/`build-web.mjs` rebuilds `docs/`).

## Standalone website with sign-in (GitHub Pages + Firebase)

Built by `node site/build-web.mjs` into `/docs` (the scan workflow runs it after every scan, so jobs and meta stay fresh).

One-time setup:
1. **Firebase** (console.firebase.google.com, free Spark plan): create a project → Build → Authentication → enable **Google**; Authentication → Settings → Authorized domains → add `1aviya1.github.io`. Build → Firestore Database → create (production mode) → Rules → paste `site/firestore.rules` → Publish. Project settings → Your apps → add a **Web app** → copy the config object into `docs/config.js` (`window.JR_FIREBASE = {...}`).
2. **GitHub Pages**: the repo must be public (or your plan must allow Pages on private repos). Settings → Pages → Source: Deploy from a branch → `main` / `/docs`. The site is then at https://1aviya1.github.io/job-radar/.
3. The community list is not part of the public site (it stays on Aviya's private artifact).

Without a Firebase config the page still works; each visitor's profile stays in their own browser.

## Applications tracking sheet on the public site (added 2026-12-14)
`site/web-sheet.js` (inlined by build-web.mjs). Tab "מעקב הגשות" for every signed-in user:
- "יש לי קובץ מעקב": Google Picker → the user's own Google Sheet, read only. Columns are found by header name (Hebrew or English, header row within the first 5 rows) by `parseRows` in index.html.
- "צרו לי קובץ מעקב": creates the template sheet in the site language (English "Job Applications – Job Radar" / Hebrew "מעקב הגשות – Job Radar", remembered as S.lang) in the user's Drive (status dropdown, colours); "הגשתי" on a job then appends a row to it (never to a picked sheet).
- Google scope: drive.file only (no unverified-app warning). Rows cached in Firestore users/<uid>/docs/sheet. Token lasts ~1 h (sessionStorage); "רענון מהגיליון" asks again.
- One-time Google Cloud setup (project job-radar-5da23): enable Google Sheets API and Google Picker API; if the browser API key has API restrictions, allow both.
- The private artifact is unaffected (the hooks do nothing without window.jrSheet).
