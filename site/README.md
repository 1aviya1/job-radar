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
