# Job Radar sites

Two claude.ai artifacts, one source:

| | Artifact | Data | Personal data |
|---|---|---|---|
| Private (owner) | CUwV5uPFRofKWyBW8ToeqY | claude.ai db + asset | owner's db |
| Public (anyone with the link) | Y7t7zAuMt2EEcXHg9WAFs1 | files next to the page: all.json, meta.json, community.json | each visitor's browser |

- **`site/index.html` is the master.** Change the site here only.
- `node site/build-public.mjs` generates `site/public/index.html` (the public page) from the master; it fails loudly if the master changed in a way the build no longer matches.
- Data (jobs, community list) reaches both sites from the two scheduled tasks ("סיכום משרות מ-Job Radar" daily, "Job Radar – סריקה עכשיו" on demand) after each scan.
- To ship a code change: edit `site/index.html` → run the build → publish `site/index.html` to the private artifact (keep its capabilities) and `site/public/index.html` to the public one (with the three data files, no capabilities).

## Standalone website with sign-in (GitHub Pages + Firebase)

Built by `node site/build-web.mjs` into `/docs` (the scan workflow runs it after every scan, so jobs and meta stay fresh).

One-time setup:
1. **Firebase** (console.firebase.google.com, free Spark plan): create a project → Build → Authentication → enable **Google**; Authentication → Settings → Authorized domains → add `1aviya1.github.io`. Build → Firestore Database → create (production mode) → Rules → paste `site/firestore.rules` → Publish. Project settings → Your apps → add a **Web app** → copy the config object into `docs/config.js` (`window.JR_FIREBASE = {...}`).
2. **GitHub Pages**: the repo must be public (or your plan must allow Pages on private repos). Settings → Pages → Source: Deploy from a branch → `main` / `/docs`. The site is then at https://1aviya1.github.io/job-radar/.
3. The community list (`docs/community.json`) is refreshed by the daily summary task.

Without a Firebase config the page still works; each visitor's profile stays in their own browser.
