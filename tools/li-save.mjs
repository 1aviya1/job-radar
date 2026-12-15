// Saves one run of the "Job Radar – LinkedIn" task (LinkedIn's public job search, read in the browser on Aviya's computer).
// Usage: node tools/li-save.mjs <jobs.json>   (jobs.json: the array the task's browser code returned)
// 1) writes li-doc.json next to jobs.json: {at, jobs} — the task stores it in the private site's database (li/<date-time>)
// 2) merges the jobs into docs/linkedin.json in the GitHub repo (kept 30 days, each with the time it was first seen)
//    with `gh api` — the public site loads that file. Needs gh with push access to 1aviya1/job-radar.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const file = process.argv[2];
if (!file) { console.error('usage: node tools/li-save.mjs <jobs.json>'); process.exit(1); }
let jobs = JSON.parse(fs.readFileSync(file, 'utf8'));
if (!Array.isArray(jobs)) jobs = jobs.jobs || [];
jobs = jobs.filter(j => j && /^li:\d+$/.test(j.id) && j.t).map(j => ({ id: j.id, t: String(j.t).slice(0, 200), c: String(j.c || '').slice(0, 100), l: String(j.l || '').slice(0, 120), u: String(j.u || ''), p: String(j.p || '') }));
const now = Date.now();
fs.writeFileSync(path.join(path.dirname(path.resolve(file)), 'li-doc.json'), JSON.stringify({ at: now, jobs }));

const REPO = 'repos/1aviya1/job-radar/contents/docs/linkedin.json';
const gh = args => execFileSync('gh', ['api', ...args], { encoding: 'utf8', maxBuffer: 20 << 20 });
let sha = '', old = { jobs: [] };
try { const r = JSON.parse(gh([REPO])); sha = r.sha; old = JSON.parse(Buffer.from(r.content, 'base64').toString('utf8')); } catch { }
const m = new Map();
for (const j of jobs) m.set(j.id, { ...j, f: now });
for (const j of old.jobs || []) { if (!j || !j.id || now - (j.f || 0) > 30 * 864e5) continue; const n = m.get(j.id); if (n) n.f = j.f; else m.set(j.id, j); }
const out = { at: now, jobs: [...m.values()].sort((a, b) => b.f - a.f) };
const body = { message: `LinkedIn: ${jobs.length} jobs from the browser run`, content: Buffer.from(JSON.stringify(out)).toString('base64'), ...(sha ? { sha } : {}) };
const tmp = path.join(path.dirname(path.resolve(file)), 'li-put.json');
fs.writeFileSync(tmp, JSON.stringify(body));
gh(['-X', 'PUT', REPO, '--input', tmp]);
console.log(`saved ${jobs.length} jobs; linkedin.json now holds ${out.jobs.length}`);
