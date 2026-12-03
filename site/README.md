# Job Radar sites

Two sites, one source:

| | Where | Data | Personal data |
|---|---|---|---|
| Private (owner) | claude.ai artifact CUwV5uPFRofKWyBW8ToeqY | claude.ai db + asset | owner's db |
| Public (anyone with the link) | https://1aviya1.github.io/job-radar/ (`/docs`) | all.json, meta.json, community.json | per-user Firebase login |

- **`site/index.html` is the master.** Change the site here only.
- `node site/build-web.mjs` generates `docs/` (the public site); the scan workflow runs it after every scan.
- Community list: refreshed by the scheduled tasks ("סיכום משרות מ-Job Radar" daily, "Job Radar – סריקה עכשיו" on demand), which write the private artifact's db and `docs/community.json`.
- To ship a code change: edit `site/index.html` → publish it to the private artifact (keep its capabilities) → push (the workflow/`build-web.mjs` rebuilds `docs/`).

## Standalone website with sign-in (GitHub Pages + Firebase)

Built by `node site/build-web.mjs` into `/docs` (the scan workflow runs it after every scan, so jobs and meta stay fresh).

One-time setup:
1. **Firebase** (console.firebase.google.com, free Spark plan): create a project → Build → Authentication → enable **Google**; Authentication → Settings → Authorized domains → add `1aviya1.github.io`. Build → Firestore Database → create (production mode) → Rules → paste `site/firestore.rules` → Publish. Project settings → Your apps → add a **Web app** → copy the config object into `docs/config.js` (`window.JR_FIREBASE = {...}`).
2. **GitHub Pages**: the repo must be public (or your plan must allow Pages on private repos). Settings → Pages → Source: Deploy from a branch → `main` / `/docs`. The site is then at https://1aviya1.github.io/job-radar/.
3. The community list (`docs/community.json`) is refreshed by the daily summary task.

Without a Firebase config the page still works; each visitor's profile stays in their own browser.
