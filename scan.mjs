// Job Radar — daily scan, run by GitHub Actions (.github/workflows/scan.yml) or locally: `node scan.mjs`
// Reads every company's careers source (Greenhouse, Lever, Comeet, Workday, …) and the techmap feed,
// keeps the Israeli jobs whose title matches config.json, and writes:
//   data/jobs.json    — all current matching jobs (what the site shows)
//   data/new.json     — jobs first seen in the last 36 hours (what the morning summary reads)
//   data/status.json  — one line per company: source, job counts, error
//   data/changes.json — jobs added / removed in each of the last 30 runs (the site is updated from this)
//   data/state.json   — memory between runs (each company's source, first-seen time of each job)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const DATA = path.join(ROOT, 'data');
const rd = (f, d) => { try { return JSON.parse(fs.readFileSync(path.join(DATA, f), 'utf8')); } catch { return d; } };
const wr = (f, v) => fs.writeFileSync(path.join(DATA, f), JSON.stringify(v, null, f === 'state.json' ? 0 : 1));

// The scanning code is shared with the Cloudflare version: concatenate it into one module.
const LIB = path.join(ROOT, '.lib.mjs');
fs.writeFileSync(LIB, ['companies', 'shared', 'loc', 'sources'].map(f => fs.readFileSync(path.join(ROOT, 'src', f + '.js'), 'utf8')).join('\n') +
  '\nexport { COMPANIES, SOURCES, Budget, discover, tryList, detectSources, locationMatch, titleWants, extractSkills, SKILL_RX };\n');
const L = await import(pathToFileURL(LIB).href);

const CFG = JSON.parse(fs.readFileSync(path.join(ROOT, 'config.json'), 'utf8'));
const PROF = { titles: CFG.titles, region: CFG.region || 'center+' };
const ctx = { profs: [PROF], queries: CFG.queries || CFG.titles.slice(0, 5).map(t => t.toLowerCase()), cy: { nb: {}, errors: 0 } };
const now = Date.now(), DAY = 864e5;
const state = rd('state.json', { companies: {}, tm: {} });
fs.mkdirSync(DATA, { recursive: true });

// bump when discovery code changes, so failed companies are searched again right away
const DETECT_VER = 5;
// ---------- companies ----------
async function scanOne(co) {
  const cs = state.companies[co.n] || { jobs: {} };
  const B = new L.Budget(80);
  // find the source again when: none yet (retry weekly), the hint changed, or it failed 3 runs in a row
  const verOk = cs.v === DETECT_VER;
  const nd = !cs.src ? (!verOk || !cs.tried || now - cs.tried > 7 * DAY || (cs.h || '') !== co.h) : ((cs.h || '') !== co.h || (cs.fails || 0) >= 3);
  if (!cs.src && !nd) return; // no source yet and not due for another search — keep last error
  let jobs;
  try {
    if (nd) {
      const log = [];
      const r = await L.discover(co, B, log, ctx);
      if (!r) { Object.assign(cs, { ok: false, src: null, tried: now, h: co.h, v: DETECT_VER, err: 'Source not found: ' + log.join(' ; ').slice(0, 900) }); state.companies[co.n] = cs; return; }
      cs.src = r.src; jobs = r.jobs; delete cs.tried; cs.v = DETECT_VER;
    } else jobs = await L.tryList(cs.src, B, ctx);
  } catch (e) { Object.assign(cs, { ok: false, err: String(e.message || e).slice(0, 200), fails: (cs.fails || 0) + 1 }); state.companies[co.n] = cs; return; }
  const S = L.SOURCES[cs.src.t];
  const firstScan = !cs.ok && !Object.keys(cs.jobs || {}).length;
  const old = cs.jobs || {}, out = {};
  let details = 8, il = 0;
  for (const j of jobs) {
    if (!j.title || !j.id) continue;
    const prev = old[j.id];
    if (prev && !L.locationMatch(j.loc)) j.loc = prev.l;
    const wanted = L.titleWants(j.title, PROF);
    let desc = j.desc;
    if (wanted && !prev && S.needsDetailForLoc && !L.locationMatch(j.loc) && S.detail) { try { desc = await S.detail(cs.src.a, j, B); } catch { } }
    const w = L.locationMatch(j.loc);
    if (!w) continue;
    il++;
    if (!wanted) continue; // only jobs that match the target titles are kept
    const pd = Date.parse(j.date || '');
    const f0 = firstScan ? Math.min(now, pd > 0 ? pd : now - 7 * DAY) : now; // a newly found company's old jobs aren't "new"
    const rec = { t: j.title, c: j.c ? String(j.c).slice(0, 60) : co.n, l: (j.loc || '').slice(0, 120), w, u: j.url, p: j.date || '', f: prev ? prev.f : f0 };
    if (prev && prev.k) { rec.k = prev.k; rec.y = prev.y; }
    else {
      if (desc === undefined && S.detail && details > 0) { details--; try { desc = await S.detail(cs.src.a, j, B); } catch { desc = ''; } }
      if (desc) { const x = L.extractSkills(j.title + '\n' + desc, L.SKILL_RX); rec.k = x.k; rec.y = x.y; }
    }
    out[String(j.id).slice(0, 160)] = rec;
  }
  Object.assign(cs, { jobs: out, ok: true, err: '', fails: 0, h: co.h, total: jobs.length, il, at: now });
  state.companies[co.n] = cs;
}

async function pool(items, n, fn) {
  let i = 0;
  await Promise.all(Array.from({ length: n }, async () => { while (i < items.length) { const k = i++; await fn(items[k], k); } }));
}

// ---------- techmap (a community feed of Israeli tech jobs) ----------
const TM_BASE = 'https://raw.githubusercontent.com/mluggy/techmap/main/jobs/';
const TM_FILES = ['admin', 'business', 'data-science', 'design', 'devops', 'finance', 'frontend', 'hardware', 'hr', 'legal', 'marketing', 'procurement-operations', 'product', 'project-management', 'qa', 'sales', 'security', 'software', 'support'];
function parseCSV(text) {
  const rows = []; let row = [], f = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (q) { if (ch === '"') { if (text[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += ch; }
    else if (ch === '"') q = true;
    else if (ch === ',') { row.push(f); f = ''; }
    else if (ch === '\n') { row.push(f); rows.push(row); row = []; f = ''; }
    else if (ch !== '\r') f += ch;
  }
  if (f || row.length) { row.push(f); rows.push(row); }
  return rows;
}
async function scanTechmap(file) {
  const r = await fetch(TM_BASE + file + '.csv', { signal: AbortSignal.timeout(30000) });
  if (!r.ok) throw new Error('techmap ' + file + ' HTTP ' + r.status);
  const rows = parseCSV((await r.text()).replace(/^﻿/, ''));
  const hdr = rows.shift() || [], ix = n => hdr.indexOf(n);
  const [ic, it, iy, iu, iupd] = ['company', 'title', 'city', 'url', 'updated'].map(ix);
  const old = (state.tm[file] || {}).jobs || {}, first = !Object.keys(old).length, out = {};
  for (const x of rows) {
    if (!x[it] || !x[iu] || !L.titleWants(x[it], PROF)) continue;
    const id = x[iu].split('?')[0].replace(/^https?:\/\/(www\.|il\.)?/, '').slice(0, 160);
    const prev = old[id];
    out[id] = { t: x[it], c: x[ic], l: x[iy], w: L.locationMatch(x[iy]) || 'il', u: x[iu].split('?')[0], p: x[iupd] || '', f: prev ? prev.f : first ? now - 7 * DAY : now };
  }
  state.tm[file] = { jobs: out, at: now };
}

// ---------- run ----------
const t0 = Date.now();
const LIST = process.env.LIMIT ? L.COMPANIES.slice(0, +process.env.LIMIT) : L.COMPANIES;
let done = 0;
await pool(LIST, 10, async co => {
  let tm;
  try { await Promise.race([scanOne(co), new Promise((_, rej) => { tm = setTimeout(() => rej(new Error('company timed out (150s)')), 150000); })]); }
  catch (e) { const cs = state.companies[co.n] || { jobs: {} }; Object.assign(cs, { ok: false, err: String(e.message || e).slice(0, 200), fails: (cs.fails || 0) + 1 }); state.companies[co.n] = cs; }
  finally { clearTimeout(tm); }
  if (++done % 50 === 0) console.log(`companies ${done}/${LIST.length}`);
});
// ---------- browser pass ----------
// Many careers pages load their jobs with JavaScript (Webflow, Wix, Comeet/Greenhouse widgets) or block plain requests.
// For companies whose source wasn't found, open the page in a real browser, record every request it makes,
// and look for a known hiring system there. Each company is tried in the browser at most once a week.
async function browserPass() {
  const due = LIST.filter(co => { const cs = state.companies[co.n]; return cs && !cs.ok && !cs.src && cs.tried === now && (!cs.bt || now - cs.bt > 7 * DAY || cs.bv !== DETECT_VER); });
  if (!due.length) return;
  let pw;
  try { pw = await import('playwright'); } catch { console.log('browser pass skipped: playwright not installed'); return; }
  const browser = await pw.chromium.launch();
  const tStart = Date.now(), CAP = 20 * 60e3;
  let found = 0, tried = 0;
  const own = u => { try { return new URL(u).hostname.replace(/^www\./, '').split('.').slice(-2).join('.'); } catch { return ''; } };
  await pool(due, 5, async co => {
    if (Date.now() - tStart > CAP) return;
    const cs = state.companies[co.n];
    cs.bt = now; cs.bv = DETECT_VER; tried++;
    const bctx = await browser.newContext({ locale: 'en-US', userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36' });
    const page = await bctx.newPage();
    const reqs = [];
    page.on('request', r => { if (reqs.length < 600) reqs.push(r.url()); });
    const visit = async u => {
      try { await page.goto(u, { waitUntil: 'domcontentloaded', timeout: 25000 }); } catch { }
      try { await page.waitForLoadState('networkidle', { timeout: 10000 }); } catch { }
      try { await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight)); await page.waitForTimeout(2000); } catch { }
      let html = ''; try { html = (await page.content()).slice(0, 2000000); } catch { }
      return reqs.join('\n') + '\n' + page.frames().map(f => f.url()).join('\n') + '\n' + html;
    };
    let cands = [], diag = '';
    try {
      cands = L.detectSources(await visit(co.u));
      if (!cands.length) {
        const link = await page.evaluate(() => {
          const ok = h => /(careers?|jobs|join-us|joinus|positions|open-roles|work-with-us|open-positions|vacancies)(\/|$|\?|#|\.html)/i.test(h) && !/linkedin|facebook|twitter|instagram|glassdoor/i.test(h) && h.split('#')[0] !== location.href.split('#')[0];
          return ([...document.querySelectorAll('a[href]')].map(a => a.href).find(ok)) || '';
        }).catch(() => '');
        if (link) cands = L.detectSources(await visit(link));
      }
      if (!cands.length) {
        const mine = own(page.url() || co.u);
        const hosts = [...new Set(reqs.map(own))].filter(h => h && h !== mine && !/google|gstatic|doubleclick|facebook|linkedin|licdn|twitter|clarity|hotjar|hubspot|hs-|cloudflare|jsdelivr|typekit|fontawesome|youtube|vimeo|cookie|onetrust|consent|sentry|segment|intercom|zoominfo|bing|tiktok|website-files|cloudfront|wixstatic|parastorage|gmpg/i.test(h));
        diag = `browser: no ATS (${String(page.url()).slice(0, 80)}) hosts: ${hosts.slice(0, 12).join(' ')}`;
      }
    } catch (e) { diag = 'browser: ' + String(e.message || e).slice(0, 120); }
    await bctx.close().catch(() => { });
    for (const c of cands.slice(0, 3)) {
      try { const B = new L.Budget(40); await L.tryList(c, B, ctx); cs.src = c; cs.v = DETECT_VER; delete cs.tried; found++; break; }
      catch (e) { diag += ` ; ${c.t}:${c.a} → ${String(e.message || e).slice(0, 60)}`; }
    }
    if (cs.src) {
      try { await scanOne(co); } catch (e) { cs.err = String(e.message || e).slice(0, 200); }
    } else cs.err = (cs.err + ' ; ' + (diag || (cands.length ? 'browser: candidates failed' : 'browser: nothing'))).slice(0, 1200);
  });
  await browser.close();
  console.log(`browser pass: ${found} found of ${tried} tried (${due.length} due) in ${Math.round((Date.now() - tStart) / 1000)}s`);
}
await browserPass();
for (const f of TM_FILES) { try { await scanTechmap(f); } catch (e) { console.log(String(e.message || e)); } }
// forget companies that left the list
for (const n of Object.keys(state.companies)) if (!LIST.some(c => c.n === n)) delete state.companies[n];

// ---------- outputs ----------
const jobs = [], seen = new Set();
const push = (id, r, src) => {
  if (!regionOk(r.w)) return;
  const key = (r.c + '|' + r.t).toLowerCase().replace(/[^a-z0-9א-ת|]/g, '');
  if (seen.has(key)) return; // the same job on a careers site and in techmap — keep the first (careers site)
  seen.add(key); jobs.push({ id, ...r, src });
};
function regionOk(w) { return PROF.region === 'all' ? true : PROF.region === 'center+' ? w === 'center' || w === 'il' : w === 'center'; }
for (const [n, cs] of Object.entries(state.companies)) for (const [id, r] of Object.entries(cs.jobs || {})) push(id, r, cs.src ? cs.src.t : '');
for (const [f, tm] of Object.entries(state.tm)) for (const [id, r] of Object.entries(tm.jobs || {})) push('tm:' + id, r, 'techmap');
jobs.sort((a, b) => b.f - a.f);
const fresh = jobs.filter(j => now - j.f < 36 * 3600e3);
const status = LIST.map(co => { const cs = state.companies[co.n] || {}; return { n: co.n, src: cs.src ? cs.src.t + ':' + cs.src.a : '', ok: !!cs.ok, total: cs.total || 0, il: cs.il || 0, err: cs.err || '' }; });
// changes since the previous run, kept for the last 30 runs — the morning Claude task copies them into the site
const prevJobs = (rd('jobs.json', { jobs: [] }).jobs || []);
const prevIds = new Set(prevJobs.map(j => j.id)), curIds = new Set(jobs.map(j => j.id));
const runId = new Date(now).toISOString().slice(0, 19).replace(/[-:T]/g, '');
const changes = rd('changes.json', { runs: [] });
// the same job found again through another source (e.g. techmap → the company's own board) is a move, not a new job
const jkey = j => (j.c + '|' + j.t).toLowerCase().replace(/[^a-z0-9א-ת|]/g, '');
const goneByKey = new Map(prevJobs.filter(j => !curIds.has(j.id)).map(j => [jkey(j), j]));
const added = jobs.filter(j => !prevIds.has(j.id)).map(j => { const o = goneByKey.get(jkey(j)); return o ? { ...j, was: o.id, f: o.f || j.f } : j; });
changes.runs.push({ run: runId, at: new Date(now).toISOString(), added, removed: [...prevIds].filter(id => !curIds.has(id)) });
changes.runs = changes.runs.slice(-30);
wr('changes.json', changes);
wr('state.json', state);
wr('jobs.json', { at: new Date(now).toISOString(), count: jobs.length, jobs });
wr('new.json', { at: new Date(now).toISOString(), count: fresh.length, jobs: fresh });
wr('status.json', { at: new Date(now).toISOString(), ok: status.filter(s => s.ok).length, total: status.length, seconds: Math.round((Date.now() - t0) / 1000), companies: status });
fs.rmSync(LIB, { force: true });
console.log(`done in ${Math.round((Date.now() - t0) / 1000)}s — sources OK ${status.filter(s => s.ok).length}/${status.length}, jobs ${jobs.length}, new ${fresh.length}`);
