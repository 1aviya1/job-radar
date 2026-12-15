// Saves one run of the "Job Radar – LinkedIn" task (LinkedIn's public job search, read in the browser on Aviya's computer).
// Usage: node tools/li-save.mjs <jobs.json>   (jobs.json: the array the task's browser code returned)
// 1) writes li-doc.json next to jobs.json: {at, jobs} — the task stores it in the private site's database (li/<date-time>)
// 2) merges the jobs into docs/linkedin.json (kept 30 days, each with the time it was first seen), commits and pushes it —
//    the public site loads that file. Run it from the root of a clone of 1aviya1/job-radar that can push.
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

// the repo is the clone this script runs from (cwd = its root): update docs/linkedin.json, commit and push
const git = args => execFileSync('git', args, { encoding: 'utf8' });
const merge = () => {
  let old = { jobs: [] };
  try { old = JSON.parse(fs.readFileSync('docs/linkedin.json', 'utf8')); } catch { }
  const m = new Map();
  for (const j of jobs) m.set(j.id, { ...j, f: now });
  for (const j of old.jobs || []) { if (!j || !j.id || now - (j.f || 0) > 30 * 864e5) continue; const n = m.get(j.id); if (n) n.f = j.f; else m.set(j.id, j); }
  const out = { at: now, jobs: [...m.values()].sort((a, b) => b.f - a.f) };
  fs.writeFileSync('docs/linkedin.json', JSON.stringify(out));
  return out;
};
let out;
for (let i = 0; i < 3; i++) {
  try { git(['pull', '-q', '--rebase', '--depth=5', 'origin', 'main']); } catch { }
  out = merge();
  git(['add', 'docs/linkedin.json']);
  try { git(['-c', 'user.name=job-radar-linkedin', '-c', 'user.email=noreply@anthropic.com', 'commit', '-q', '-m', `LinkedIn: ${jobs.length} jobs from the browser run`]); } catch { break; } // nothing changed
  try { git(['-c', 'push.negotiate=true', 'push', '-q', 'origin', 'HEAD:main']); break; }
  catch (e) { if (i === 2) throw e; git(['reset', '-q', '--hard', 'HEAD~1']); }
}
console.log(`saved ${jobs.length} jobs; linkedin.json now holds ${out.jobs.length}`);
