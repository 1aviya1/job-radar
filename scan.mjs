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
// broad: read every Israeli job (any title) — the site filters by each user's own titles. PROF (config.json) only marks
// the owner's jobs (m:1), which feed jobs.json / sync.json and the morning summary.
const ctx = { profs: [PROF], queries: CFG.queries || CFG.titles.slice(0, 5).map(t => t.toLowerCase()), broad: CFG.broad !== false, cy: { nb: {}, errors: 0 } };
const now = Date.now(), DAY = 864e5;
const state = rd('state.json', { companies: {}, tm: {} });
// jobs that left a careers site (or techmap) that was read successfully: probably filled or closed.
// Only a successful read replaces a source's job list, so a site that failed to load never closes its jobs.
// A read that suddenly lists nothing where there were 3+ jobs is treated as a broken read, not as closures.
// Kept 60 days in state.closed; data/all.json carries them as "closed" for the sites (tracking-tab note).
state.closed = (state.closed || []).filter(x => now - x.at < 60 * DAY);
function noteClosed(old, out) {
  const ids = Object.keys(old).filter(id => !out[id]);
  if (!ids.length || (!Object.keys(out).length && Object.keys(old).length >= 3)) return;
  for (const id of ids) { const r = old[id]; state.closed.push({ t: r.t, c: r.c, u: r.u, at: now }); }
}
const LIST_ALL = L.COMPANIES;
// the first broad run: jobs that were already open but not kept before are not "new"
const broadFirst = ctx.broad && !state.broad;
fs.mkdirSync(DATA, { recursive: true });

// bump when discovery code changes, so failed companies are searched again right away
const DETECT_VER = 8;
// Sources that block plain requests from GitHub's servers (Workday sits behind Cloudflare; HiBob wants a browser session)
// or that are plain careers pages are read in the browser pass instead of the main pass.
const PAGE_HOME = {
  wd: a => { const [host, , site] = a.split('/'); return `https://${host}/${site}`; },
  hb: a => `https://${a}.careers.hibob.com/`,
  ef: a => `https://${a.split('/')[0]}/careers`,
  oc: a => { const [host, site = 'CX_1'] = a.split('/'); return /oraclecloud\.com$/.test(host) ? `https://${host}/hcmUI/CandidateExperience/en/sites/${site}` : `https://${host}/en/sites/${site}`; },
};
const PAGE_ONLY = new Set(['wd', 'hb']); // always read in the browser; other PAGE_HOME sources only when plain requests are refused
function pageModeSrc(t, cs) { return PAGE_ONLY.has(t) || (PAGE_HOME[t] && cs.pm); }
function pageMode(co, cs) {
  if (cs.src && (cs.h || '') === co.h) return cs.src.t === 'pg' || !!pageModeSrc(cs.src.t, cs);
  if (!cs.src && co.h && PAGE_ONLY.has(co.h.split(':')[0])) return true;
  return false;
}
// a Budget whose requests run inside an open page (same cookies and browser fingerprint as a visitor)
class PageBudget {
  constructor(page, n) { this.page = page; this.left = n; this.timeouts = 0; }
  async json(url, init = {}) {
    if (this.left-- <= 0) throw new Error('BUDGET');
    const r = await this.page.evaluate(async ([u, i]) => {
      const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 20000);
      try { const r = await fetch(u, { method: i.m || 'GET', headers: i.h || { Accept: 'application/json' }, body: i.b, signal: ctl.signal, credentials: 'include' }); return { s: r.status, t: await r.text() }; }
      catch (e) { return { s: 0, t: String(e) }; } finally { clearTimeout(t); }
    }, [url, { m: init.method, h: init.headers, b: init.body }]);
    if (!r.s) throw new Error('page fetch: ' + r.t.slice(0, 80));
    if (r.s >= 400) throw new Error(`HTTP ${r.s}`);
    return JSON.parse(r.t);
  }
  async fetch(url, init = {}) {
    if (this.left-- <= 0) throw new Error('BUDGET');
    const r = await this.page.evaluate(async ([u, i]) => {
      try { const r = await fetch(u, { method: i.m || 'GET', headers: i.h || {}, body: i.b, credentials: 'include' }); return { s: r.status, t: await r.text() }; }
      catch (e) { return { s: 0, t: String(e) }; }
    }, [url, { m: init.method, h: init.headers, b: init.body }]);
    if (!r.s) throw new Error('page fetch: ' + r.t.slice(0, 80));
    return { ok: r.s < 400, status: r.s, url, text: async () => r.t, json: async () => JSON.parse(r.t) };
  }
}

// a Workday/HiBob source that answered 429/401/403 to a plain request is real — keep it; the browser pass reads it
function rescue(cs, text) {
  const m = String(text || '').match(/\b(wd|hb|ef|oc):(\S+) → HTTP (?:429|401|403)/);
  if (!m) return false;
  cs.src = { t: m[1], a: m[2] }; delete cs.tried; cs.fails = 0; if (m[1] === 'ef' || m[1] === 'oc') cs.pm = 1;
  return true;
}
for (const [n, cs] of Object.entries(state.companies)) if (!cs.src && rescue(cs, cs.err)) { cs.h = (LIST_ALL.find(c => c.n === n) || {}).h || ''; }

// Undo sources that were only guessed from the company's name and never listed a job (earlier versions guessed
// Workable/Breezy boards by name; those services answer an empty list for any name, so the guess "worked").
// With a hint → go back to the hint; without → search for the source again.
{
  const slug = s => s.toLowerCase().replace(/\(.*?\)/g, '').replace(/[^a-z0-9]/g, '');
  let fixed = 0;
  for (const co of LIST_ALL) {
    // a "pg:<url>" hint: that careers page is the source, read in the browser
    if (co.h && co.h.startsWith('pg:')) { const cs0 = state.companies[co.n] = state.companies[co.n] || { jobs: {} }; if (!cs0.src || cs0.src.t !== 'pg' || cs0.h !== co.h) { Object.assign(cs0, { src: { t: 'pg', a: co.h.slice(3) }, h: co.h, ok: false, v: DETECT_VER, err: 'careers page set by hint — read in the browser' }); delete cs0.tried; } continue; }
    const cs = state.companies[co.n];
    if (!cs || !cs.src || cs.total > 0 || Object.keys(cs.jobs || {}).length) continue;
    const key = cs.src.t + ':' + cs.src.a;
    if (co.h && key === co.h) continue; // the source is the curated hint itself
    const guessed = ['wk', 'bz', 'gh', 'lv', 'ab', 'rc'].includes(cs.src.t) && cs.src.a.toLowerCase() === slug(co.n.split(/[\/(]/)[0]);
    // a hiring-system hint that was replaced by a plain careers page that lists nothing (e.g. a Getro board read as a page) — try the hint again
    const pgOverHint = cs.src.t === 'pg' && co.h && !co.h.startsWith('pg:');
    if (!guessed && !pgOverHint) continue;
    if (co.h) { const [t, ...r] = co.h.split(':'); cs.src = { t, a: r.join(':') }; cs.h = co.h; cs.fails = 0; cs.v = DETECT_VER; }
    else { cs.src = null; cs.tried = 0; cs.v = 0; }
    Object.assign(cs, { ok: false, err: 'guessed source with no jobs — searching again', total: 0, il: 0 }); delete cs.bt;
    fixed++;
  }
  if (fixed) console.log(`reset ${fixed} guessed sources that listed no jobs`);
}

// ---------- companies ----------
async function scanOne(co, pre, B0) {
  const cs = state.companies[co.n] || { jobs: {} };
  if (!pre && !B0 && pageMode(co, cs)) return; // read later in the browser pass
  const B = B0 || new L.Budget(80);
  // find the source again when: none yet (retry weekly), the hint changed, or it failed 3 runs in a row
  const verOk = cs.v === DETECT_VER;
  const nd = !cs.src ? (!verOk || !cs.tried || now - cs.tried > 7 * DAY || (cs.h || '') !== co.h) : ((cs.h || '') !== co.h || (cs.fails || 0) >= 3);
  if (!cs.src && !nd) return; // no source yet and not due for another search — keep last error
  let jobs;
  try {
    if (pre) jobs = pre;
    else if (nd) {
      const log = [];
      const r = await L.discover(co, B, log, ctx);
      if (!r) {
        Object.assign(cs, { ok: false, src: null, tried: now, h: co.h, v: DETECT_VER, err: 'Source not found: ' + log.join(' ; ').slice(0, 900) });
        if (rescue(cs, cs.err)) cs.err = `found ${cs.src.t} — read in the browser`;
        state.companies[co.n] = cs; return;
      }
      cs.src = r.src; jobs = r.jobs; delete cs.tried; cs.v = DETECT_VER;
    } else {
      // a hiring system that answers with no jobs at all usually means the company moved to another one (or a stale
      // token / board name): once a week, search for the source again, ignoring the hint, and switch only if the new
      // source lists jobs. Careers pages read in the browser ("pg") are left alone: many really list nothing.
      if (cs.ok && !cs.total && cs.src.t !== 'pg' && (!cs.zs || now - cs.zs > 7 * DAY)) {
        cs.zs = now;
        try {
          const r = await L.discover({ ...co, h: '' }, B, [], ctx);
          if (r && r.jobs && r.jobs.length && (r.src.t + ':' + r.src.a) !== (cs.src.t + ':' + cs.src.a)) { console.log(`${co.n}: ${cs.src.t}:${cs.src.a} listed no jobs → ${r.src.t}:${r.src.a} (${r.jobs.length})`); cs.src = r.src; jobs = r.jobs; }
        } catch (e) { if (e.message === 'BUDGET') throw e; }
      }
      if (!jobs) jobs = await L.tryList(cs.src, B, ctx);
    }
  } catch (e) { Object.assign(cs, { ok: false, err: String(e.message || e).slice(0, 200), fails: (cs.fails || 0) + 1 }); if (cs.src && PAGE_HOME[cs.src.t] && /HTTP 40[13]|HTTP 429/.test(cs.err)) { cs.pm = 1; cs.fails = 0; } state.companies[co.n] = cs; return; }
  const S = L.SOURCES[cs.src.t] || {};
  const firstScan = !cs.ok && !Object.keys(cs.jobs || {}).length;
  const old = cs.jobs || {}, out = {};
  let details = 8, locDetails = 12, il = 0;
  for (const j of jobs) {
    if (!j.title || !j.id) continue;
    const prev = old[j.id];
    if (prev && !L.locationMatch(j.loc) && cs.src.t !== 'pg') j.loc = prev.l;
    const wanted = L.titleWants(j.title, PROF);
    let desc = j.desc;
    if (!prev && S.needsDetailForLoc && !L.locationMatch(j.loc) && S.detail && (wanted || (ctx.broad && locDetails-- > 0 && B.left > 10))) { try { desc = await S.detail(cs.src.a, j, B); } catch { } }
    const w = L.locationMatch(j.loc);
    if (!w) continue;
    il++;
    if (!wanted && !ctx.broad) continue; // narrow mode: only jobs that match the target titles are kept
    const pd = Date.parse(j.date || '');
    const f0 = firstScan || (broadFirst && !wanted) ? Math.min(now, pd > 0 ? pd : now - 7 * DAY) : now; // a newly found company's old jobs aren't "new"
    const rec = { t: j.title, c: j.c ? String(j.c).slice(0, 60) : co.n, l: (j.loc || '').slice(0, 120), w, u: j.url, p: j.date || '', f: prev ? prev.f : f0, m: wanted ? 1 : 0 };
    if (prev && prev.k) { rec.k = prev.k; rec.y = prev.y; }
    else {
      if (desc === undefined && S.detail && wanted && details > 0) { details--; try { desc = await S.detail(cs.src.a, j, B); } catch { desc = ''; } }
      if (desc) { const x = L.extractSkills(j.title + '\n' + desc, L.SKILL_RX); rec.k = x.k; rec.y = x.y; }
    }
    out[String(j.id).slice(0, 160)] = rec;
  }
  if (!firstScan) noteClosed(old, out);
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
    if (!x[it] || !x[iu]) continue;
    const wanted = L.titleWants(x[it], PROF);
    if (!wanted && !ctx.broad) continue;
    const id = x[iu].split('?')[0].replace(/^https?:\/\/(www\.|il\.)?/, '').slice(0, 160);
    const prev = old[id];
    out[id] = { t: x[it], c: x[ic], l: x[iy], w: L.locationMatch(x[iy]) || 'il', u: x[iu].split('?')[0], p: x[iupd] || '', f: prev ? prev.f : first || (broadFirst && !wanted) ? now - 7 * DAY : now, m: wanted ? 1 : 0 };
  }
  if (!first) noteClosed(old, out);
  state.tm[file] = { jobs: out, at: now };
}

// ---------- Geektime Insider job board (insider.geektime.co.il/jobs) ----------
// The board's page loads every open job from one static file, wp-content/uploads/all_jobs.json (~100 jobs, Israeli
// tech companies). Its bot protection currently refuses GitHub's servers (HTTP 403), so this usually finds nothing;
// the board's companies were added to the company list instead (most were there already).
// Kept with techmap in state.tm under 'geektime', so closed jobs, region filter and titles work the same way.
const GK_URL = 'https://insider.geektime.co.il/wp-content/uploads/all_jobs.json';
const gkText = s => String(s || '').replace(/&#8211;|&#8212;/g, '–').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#0?39;|&#8217;/g, "'").replace(/[‎‏]/g, '').replace(/\s+/g, ' ').trim();
async function gkFetch() {
  try {
    const r = await fetch(GK_URL, { headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124 Safari/537.36', Accept: 'application/json' }, signal: AbortSignal.timeout(30000) });
    if (r.ok) { const d = await r.json(); if (Array.isArray(d)) return d; }
  } catch { }
  // reading it in a browser was tried (Dec 2026): the site's bot check never clears for GitHub's servers
  return null;
}
async function scanGeektime() {
  const d = await gkFetch();
  if (!Array.isArray(d) || !d.length) throw new Error('geektime: no job list');
  const old = (state.tm.geektime || {}).jobs || {}, first = !Object.keys(old).length, out = {};
  for (const x of d) {
    if (!x || !x.title || (x.job_status && x.job_status !== 'open')) continue;
    const t = gkText(x.title), c = gkText(x.company_name).split(' – ')[0].trim() || gkText(x.company_slug);
    const wanted = L.titleWants(t, PROF);
    if (!wanted && !ctx.broad) continue;
    const id = 'geektime/' + x.id, prev = old[id];
    const city = gkText(x.city) || 'ישראל';
    const u = /^https?:\/\//.test(x.link_to_form || '') ? x.link_to_form : 'https://insider.geektime.co.il/jobs/#jid=' + x.id;
    out[id] = { t, c, l: city, w: L.locationMatch(city) || 'il', u, p: '', f: prev ? prev.f : first || (broadFirst && !wanted) ? now - 7 * DAY : now, m: wanted ? 1 : 0 };
  }
  if (!first) noteClosed(old, out);
  state.tm.geektime = { jobs: out, at: now };
  console.log(`geektime: ${Object.keys(out).length} jobs (${d.length} on the board)`);
}

// ---------- LinkedIn (public job search, no sign-in) ----------
// LinkedIn's guest job search (the one shown to visitors who are not signed in) for each query in config.json,
// in Israel, posted in the last day (a week on the first run), up to 3 pages of 25 per query.
// A job leaves the search after a while even when it is still open, so jobs are kept 30 days and never marked closed.
// LinkedIn may refuse servers (HTTP 429/999): then the run stops asking and keeps what it already has.
const sleep = ms => new Promise(r => setTimeout(r, ms));
const LI_GEO = '101620260';
const liDec = s => String(s || '').replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;|&#x27;/g, "'").replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
function liParse(html) {
  const out = [];
  for (const card of html.split(/<li[\s>]/).slice(1)) {
    const id = (card.match(/jobPosting:(\d+)/) || card.match(/\/jobs\/view\/[^"?]*?-(\d{6,})/) || [])[1];
    const t = liDec((card.match(/base-search-card__title[^>]*>([\s\S]*?)<\/h3>/) || [])[1]);
    if (!id || !t) continue;
    out.push({ id, t, c: liDec((card.match(/base-search-card__subtitle[^>]*>([\s\S]*?)<\/h4>/) || [])[1]), l: liDec((card.match(/job-search-card__location[^>]*>([\s\S]*?)<\/span>/) || [])[1]), p: (card.match(/datetime="([\d-]+)"/) || [])[1] || '' });
  }
  return out;
}
async function scanLinkedIn() {
  const old = (state.tm.linkedin || {}).jobs || {}, first = !Object.keys(old).length, out = {};
  for (const [id, r] of Object.entries(old)) if (now - (r.seen || r.f) < 30 * DAY) out[id] = r;
  const qs = [...new Set([...(CFG.queries || []), ...(CFG.liQueries || [])])].slice(0, 12);
  let asked = 0, got = 0, blocked = '';
  outer: for (const q of qs) {
    for (let start = 0; start < 75; start += 25) {
      const url = `https://www.linkedin.com/jobs-guest/jobs/api/seeMoreJobPostings/search?keywords=${encodeURIComponent(q)}&location=Israel&geoId=${LI_GEO}&f_TPR=r${first ? 604800 : 86400}&start=${start}`;
      let r;
      try { r = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124 Safari/537.36', 'Accept-Language': 'en-US,en;q=0.9' }, signal: AbortSignal.timeout(20000) }); }
      catch (e) { blocked = String(e.message || e); break outer; }
      asked++;
      if (r.status === 429 || r.status === 999 || r.status === 403) { blocked = 'HTTP ' + r.status; break outer; }
      if (!r.ok) break;
      const cards = liParse(await r.text());
      for (const x of cards) {
        const key = 'li/' + x.id, prev = out[key];
        out[key] = { t: x.t, c: x.c, l: x.l, w: L.locationMatch(x.l) || 'il', u: `https://www.linkedin.com/jobs/view/${x.id}/`, p: x.p, f: prev ? prev.f : first ? now - DAY : now, seen: now, m: L.titleWants(x.t, PROF) ? 1 : 0 };
        got++;
      }
      if (cards.length < 25) break;
      await sleep(1500 + Math.random() * 1500);
    }
  }
  state.tm.linkedin = { jobs: out, at: now };
  console.log(`linkedin: ${got} cards from ${asked} searches, ${Object.keys(out).length} kept (30 days)${blocked ? ' — stopped: ' + blocked : ''}`);
}

// ---------- run ----------
const t0 = Date.now();
const LIST = process.env.LIMIT ? L.COMPANIES.slice(0, +process.env.LIMIT) : L.COMPANIES;
let done = 0;
await pool(LIST, 10, async co => {
  let tm;
  try { await Promise.race([scanOne(co), new Promise((_, rej) => { tm = setTimeout(() => rej(new Error('company timed out (300s)')), 300000); })]); }
  catch (e) { const cs = state.companies[co.n] || { jobs: {} }; Object.assign(cs, { ok: false, err: String(e.message || e).slice(0, 200), fails: (cs.fails || 0) + 1 }); state.companies[co.n] = cs; }
  finally { clearTimeout(tm); }
  if (++done % 50 === 0) console.log(`companies ${done}/${LIST.length}`);
});
// ---------- browser pass ----------
// Many careers pages load their jobs with JavaScript (Webflow, Wix, Comeet/Greenhouse widgets) or block plain requests.
// 1) For companies whose source wasn't found (at most once a week each): open the page in a real browser, record every
//    request it makes and look for a known hiring system there. If there is none but the page lists jobs, the page itself
//    becomes the source ("pg").
// 2) Every run: read the "pg" careers pages in the browser.
const ROLE_RX = /\b(manager|engineer|developer|director|lead|head|analyst|specialist|designer|architect|scientist|officer|coordinator|representative|executive|administrator|consultant|recruiter|partner|accountant|controller|intern|student|vp|devops|qa|sre|researcher|owner|expert|associate|advocate|writer|counsel|technician|operator)\b/i;
const FOREIGN_RX = /\b(usa|u\.s\.|united states|new york|nyc|boston|san francisco|austin|chicago|seattle|atlanta|denver|toronto|canada|united kingdom|uk|london|germany|berlin|munich|france|paris|spain|madrid|barcelona|netherlands|amsterdam|poland|warsaw|krakow|ukraine|kyiv|india|bangalore|bengaluru|pune|singapore|japan|tokyo|australia|sydney|brazil|mexico|portugal|lisbon|romania|bulgaria|cyprus|dubai|ireland|dublin|switzerland|italy|sweden|denmark|emea|apac|latam|americas|north america|europe|bangkok|thailand|manila|philippines|vietnam|hong kong|shanghai|beijing|china|korea|seoul|taiwan|malaysia|kuala lumpur|indonesia|jakarta|hyderabad|chennai|delhi|mumbai|gurgaon|noida|cairo|istanbul|turkey|athens|greece|prague|budapest|vienna|zurich|stockholm|oslo|helsinki|copenhagen|belgrade|serbia|sofia|bucharest|cluj|lviv|tbilisi|armenia|yerevan|buenos aires|argentina|colombia|bogota|chile|santiago|sao paulo|costa rica|remote - us|remote, us)\b/i;
const NO_OPENINGS_RX = /no (current |open )?(open )?(positions|openings|roles|vacancies|jobs)( available| at the moment| right now)?|not hiring|currently (no|not hiring|have no)|don.t have any open|no job openings|אין משרות|אין כרגע משרות/i;
const BLOCKED_RX = /triggered a security rule|rated as a harmful activity|verifying your browser|access denied|bad gateway|forbidden|captcha|just a moment|attention required|error 50\d|request blocked|incident id|unusual traffic/i;
// "see all jobs" style buttons on a careers page that has no list itself
async function moreLinks(page) {
  return page.evaluate(() => {
    const tx = /(open positions|open roles|see (all )?(open )?(jobs|positions|roles|opportunities)|view (all )?(open )?(jobs|positions|roles|opportunities|openings)|all (jobs|positions|opportunities)|search (jobs|positions|openings)|current openings|job openings|explore (jobs|roles|opportunities|careers)|find (a job|jobs|your)|browse (jobs|roles)|join us|apply now|לכל המשרות|משרות פתוחות|חיפוש משרות|למשרות)/i;
    const bad = h => !h || /linkedin|facebook|twitter|instagram|glassdoor|mailto:|tel:|javascript:/i.test(h) || h.split('#')[0] === location.href.split('#')[0];
    return [...new Set([...document.querySelectorAll('a[href], button[onclick]')].filter(a => tx.test((a.innerText || '').trim().slice(0, 60))).map(a => a.href).filter(h => !bad(h)))].slice(0, 2);
  }).catch(() => []);
}
async function readPage(page, u, reqs) {
  try { await page.goto(u, { waitUntil: 'domcontentloaded', timeout: 25000 }); } catch { }
  try { await page.waitForLoadState('networkidle', { timeout: 10000 }); } catch { }
  try { for (let k = 0; k < 3; k++) { await page.evaluate(() => window.scrollBy(0, document.body.scrollHeight)); await page.waitForTimeout(900); } } catch { }
  let html = ''; try { html = (await page.content()).slice(0, 2000000); } catch { }
  return reqs.join('\n') + '\n' + page.frames().map(f => f.url()).join('\n') + '\n' + html;
}
// job-like lines on a rendered careers page: short texts that look like a role, with the link and the text of the card around them
async function pageJobs(page) {
  const raw = await page.evaluate((roleSrc) => {
    const role = new RegExp(roleSrc, 'i'), out = [], seen = new Set();
    const els = document.querySelectorAll('a, h1, h2, h3, h4, h5, li, [class*="title" i], [class*="position" i], [class*="job" i]');
    for (const el of els) {
      const t = (el.innerText || '').trim().split('\n')[0].trim();
      if (t.length < 4 || t.length > 90 || !role.test(t) || /^(apply|view|see|learn|read|join|send|submit|all|open)\b/i.test(t) || /[.!?]$/.test(t)) continue;
      const a = el.closest('a') || el.querySelector('a');
      const href = a && a.href && !/^(mailto|tel|javascript):/.test(a.href) ? a.href : '';
      let card = el; for (let k = 0; k < 3 && card.parentElement && (card.parentElement.innerText || '').length < 400; k++) card = card.parentElement;
      const key = t.toLowerCase() + '|' + href;
      if (seen.has(key)) continue; seen.add(key);
      out.push({ t, href, ctx: (card.innerText || '').replace(/\s+/g, ' ').slice(0, 300) });
      if (out.length >= 300) break;
    }
    return out;
  }, ROLE_RX.source).catch(() => []);
  const base = page.url();
  // a card without a location is assumed to be in Israel only when no card on the page names a place abroad
  // (global companies list jobs from many countries on one page)
  const anyForeign = raw.length > 40 || raw.some(x => FOREIGN_RX.test(x.t + ' ' + x.ctx) && !L.locationMatch(x.ctx));
  return raw.filter(x => !/[™®]/.test(x.t)).map(x => {
    const w = L.locationMatch(x.ctx);
    const loc = w && !FOREIGN_RX.test(x.t) ? x.ctx : (w || anyForeign || FOREIGN_RX.test(x.t + ' ' + x.ctx)) ? 'abroad' : 'Israel';
    const url = x.href || base;
    const slug = x.t.toLowerCase().replace(/[^a-z0-9א-ת]+/g, '-');
    return { id: ((x.href || base).replace(/^https?:\/\/(www\.)?/, '').split(/[?#]/)[0].slice(0, 110) + '#' + slug).slice(0, 160), title: x.t, url, loc, desc: x.ctx };
  }).filter(j => !/linkedin|facebook|twitter/i.test(j.url));
}
// ---------- AI reading of careers pages (Gemini, free tier) ----------
// Only for pages the heuristic reader can't parse. Needs the repo secret GEMINI_API_KEY; without it nothing changes.
// The free tier allows a few requests a minute, so calls are spaced out and capped per run.
const GEMINI_KEY = process.env.GEMINI_API_KEY || '';
const GEMINI_MODELS = (process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite,gemini-3.1-flash-lite,gemini-2.5-flash-lite,gemini-flash-lite-latest').split(',');
let aiQueue = Promise.resolve(), aiCalls = 0, aiOk = 0, aiModel = '';
async function gemini(prompt) {
  for (const m of aiModel ? [aiModel] : GEMINI_MODELS) {
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${m}:generateContent?key=${GEMINI_KEY}`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: AbortSignal.timeout(60000),
      body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }], generationConfig: { temperature: 0, responseMimeType: 'application/json' } }),
    });
    if (r.status === 404 || r.status === 400 && !aiModel) continue; // model name not available — try the next one
    if (!r.ok) throw new Error('Gemini HTTP ' + r.status);
    aiModel = m;
    const j = await r.json();
    return (j.candidates?.[0]?.content?.parts || []).map(p => p.text || '').join('');
  }
  throw new Error('Gemini: no model available');
}
async function aiPageJobs(page, name) {
  if (!GEMINI_KEY || aiCalls >= 80) return null;
  aiCalls++;
  const data = await page.evaluate(() => ({
    url: location.href,
    text: document.body.innerText.replace(/[ \t]+/g, ' ').replace(/\n{2,}/g, '\n').slice(0, 14000),
    links: [...document.querySelectorAll('a[href]')].map(a => [(a.innerText || '').trim().replace(/\s+/g, ' ').slice(0, 80), a.href]).filter(x => x[0] && /^https?:/.test(x[1])).slice(0, 200),
  })).catch(() => null);
  if (!data || data.text.length < 200) return null;
  const prompt = `This is the careers page of the company "${name}" (${data.url}). List every open job position on it.
Return JSON only: {"jobs":[{"title":"...","location":"...","url":"..."}]}. title: the job title exactly as written. location: as written on the page, "" if none.
url: the link of that job, copied exactly from LINKS, or "" if none fits. Not jobs: departments, team names, generic "join us" or "open application" items, news, products.
If the page lists no positions, return {"jobs":[]}.

PAGE TEXT:
${data.text}

LINKS (text → url):
${data.links.map(([t, h]) => t + ' → ' + h).join('\n').slice(0, 12000)}`;
  // one request at a time, at least 5 s apart (free-tier rate limit)
  const run = aiQueue.then(async () => { const t = Date.now(); try { return await gemini(prompt); } finally { const w = 5000 - (Date.now() - t); if (w > 0) await new Promise(r => setTimeout(r, w)); } });
  aiQueue = run.catch(() => { });
  let out;
  try { out = JSON.parse(await run); } catch (e) { console.log('AI read failed for ' + name + ': ' + String(e.message || e).slice(0, 120)); return null; }
  const links = new Set(data.links.map(x => x[1]));
  const anyForeign = (out.jobs || []).some(x => FOREIGN_RX.test(x.location || '') && !L.locationMatch(x.location || ''));
  return (out.jobs || []).filter(x => x && x.title && String(x.title).length < 120).map(x => {
    const url = links.has(x.url) ? x.url : data.url;
    const locTxt = String(x.location || '');
    const loc = L.locationMatch(locTxt) ? locTxt : locTxt ? (FOREIGN_RX.test(locTxt) ? 'abroad' : locTxt) : anyForeign ? 'abroad' : 'Israel';
    const slug = String(x.title).toLowerCase().replace(/[^a-z0-9א-ת]+/g, '-');
    return { id: (url.replace(/^https?:\/\/(www\.)?/, '').split(/[?#]/)[0].slice(0, 110) + '#' + slug).slice(0, 160), title: String(x.title).trim(), url, loc };
  });
}
async function browserPass() {
  const due = LIST.filter(co => { const cs = state.companies[co.n]; return cs && !cs.ok && !cs.src && cs.tried === now && (!cs.bt || now - cs.bt > 7 * DAY || cs.bv !== DETECT_VER); });
  const pgs = LIST.filter(co => { const cs = state.companies[co.n]; return cs && cs.src && cs.src.t === 'pg' && (cs.h || '') === co.h; });
  const apis = LIST.filter(co => { const cs = state.companies[co.n] = state.companies[co.n] || { jobs: {} }; return pageMode(co, cs) && !(cs.src && cs.src.t === 'pg'); });
  // hiring systems that listed no jobs and were searched again this run without a better source: look on the careers
  // page in the browser for the system the company uses now (switch only to one that lists jobs)
  const stale = LIST.filter(co => { const cs = state.companies[co.n]; return cs && cs.ok && !cs.total && cs.src && cs.src.t !== 'pg' && cs.zs === now; });
  if (!due.length && !pgs.length && !apis.length && !stale.length) return;
  let pw;
  try { pw = await import('playwright'); } catch { console.log('browser pass skipped: playwright not installed'); return; }
  const browser = await pw.chromium.launch();
  const tStart = Date.now();
  let found = 0, tried = 0, pgOk = 0;
  const own = u => { try { return new URL(u).hostname.replace(/^www\./, '').split('.').slice(-2).join('.'); } catch { return ''; } };
  const open = async () => {
    const bctx = await browser.newContext({ locale: 'en-US', userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36' });
    await bctx.route('**/*.{png,jpg,jpeg,gif,webp,svg,mp4,webm,woff,woff2,ttf}', r => r.abort()).catch(() => { });
    const page = await bctx.newPage(); const reqs = [];
    page.on('request', r => { if (reqs.length < 600) reqs.push(r.url()); });
    return { bctx, page, reqs };
  };
  // 0) hiring-system APIs that only answer a browser (Workday, HiBob)
  let apiOk = 0;
  await pool(apis, 3, async co => {
    const cs = state.companies[co.n];
    const src = (cs.src && (cs.h || '') === co.h) ? cs.src : (() => { const [t, ...r] = co.h.split(':'); return { t, a: r.join(':') }; })();
    const { bctx, page } = await open();
    try {
      const resp = await page.goto(PAGE_HOME[src.t](src.a), { waitUntil: 'domcontentloaded', timeout: 30000 });
      await page.waitForTimeout(4000);
      // a Workday site that no longer exists sends you to community.workday.com — that is a failure, not "0 jobs"
      if (src.t === 'wd' && (/community\.workday\.com|invalid-url/.test(page.url()) || (resp && resp.status() === 404))) throw new Error('Workday site not found (moved or renamed): ' + src.a);
      Object.assign(cs, { src, h: co.h, fails: 0, v: DETECT_VER }); delete cs.tried;
      await scanOne(co, undefined, new PageBudget(page, 60));
      if (cs.ok) apiOk++;
    } catch (e) { Object.assign(cs, { ok: false, err: `${src.t} in browser: ` + String(e.message || e).slice(0, 150), fails: (cs.fails || 0) + 1 }); }
    await bctx.close().catch(() => { });
  });
  console.log(`browser API pass: ${apiOk}/${apis.length}`);
  // 2) careers pages read directly
  await pool(pgs, 5, async co => {
    const cs = state.companies[co.n];
    const { bctx, page, reqs } = await open();
    try {
      // a page set by a "pg:" hint (e.g. a VC board that links to many companies' systems) is read as it is, never switched
      const pinned = (co.h || '').startsWith('pg:');
      let cands = L.detectSources(await readPage(page, cs.src.a, reqs)); if (pinned) cands = [];
      let jobs = cands.length ? [] : await pageJobs(page);
      // no list here: follow an "open positions / see all jobs" button one step
      if (!cands.length && !jobs.length) {
        for (const link of await moreLinks(page)) {
          cands = L.detectSources(await readPage(page, link, reqs)); if (pinned) cands = [];
          if (cands.length) break;
          jobs = await pageJobs(page);
          if (jobs.length) { if (!pinned) cs.src = { t: 'pg', a: page.url() }; break; }
        }
      }
      let switched = false; // the page leads to a hiring system — use it from now on
      for (const c of cands.slice(0, 2)) {
        if (PAGE_ONLY.has(c.t)) { cs.src = c; switched = true; break; }
        try { await L.tryList(c, new L.Budget(40), ctx); cs.src = c; switched = true; break; } catch { }
      }
      if (switched) { if (!PAGE_ONLY.has(cs.src.t)) await scanOne(co); else cs.err = 'found ' + cs.src.t + ' — read in the browser from the next run'; }
      else {
        if (jobs.length) { delete cs.pgdiag; await scanOne(co, jobs); pgOk++; }
        else {
          const text = await page.evaluate(() => document.body.innerText.replace(/\s+/g, ' ').slice(0, 3000)).catch(() => '');
          const title = await page.title().catch(() => '');
          cs.pgdiag = { url: page.url(), text: text.slice(0, 1500), links: await page.evaluate(() => [...document.querySelectorAll('a[href]')].map(a => ((a.innerText || '').trim().replace(/\s+/g, ' ').slice(0, 50) + ' → ' + a.href.replace(/^https?:\/\//, '').slice(0, 70))).filter(x => x.length > 6).slice(0, 60)).catch(() => []) };
          if (/page not found|this page has moved|doesn.t exist|404/i.test(title + ' ' + text.slice(0, 200))) { Object.assign(cs, { ok: false, src: null, tried: 0, total: 0, il: 0, err: 'careers page moved (404) — searching again from the homepage' }); }
          else if (NO_OPENINGS_RX.test(text)) { await scanOne(co, []); cs.note = 'no open positions right now'; pgOk++; }
          else {
            let blocked = BLOCKED_RX.test(title + ' ' + text.slice(0, 400)) || text.length < 80, waited = null;
            // bot checks ("just a moment…") often let the browser through after a few seconds — wait, reload once and look again
            if (blocked) {
              await page.waitForTimeout(8000);
              try { await page.reload({ waitUntil: 'domcontentloaded', timeout: 25000 }); } catch { }
              try { await page.waitForLoadState('networkidle', { timeout: 10000 }); } catch { }
              const t2 = await page.evaluate(() => document.body.innerText.replace(/\s+/g, ' ').slice(0, 3000)).catch(() => '');
              const ti2 = await page.title().catch(() => '');
              blocked = BLOCKED_RX.test(ti2 + ' ' + t2.slice(0, 400)) || t2.length < 80;
              if (!blocked) { const jj = await pageJobs(page); if (jj.length) waited = jj; }
            }
            // no list the heuristic reader understands: ask an AI model to read the page (free Gemini key, when set)
            const ai = blocked || waited ? null : await aiPageJobs(page, co.n);
            if (waited) { delete cs.pgdiag; await scanOne(co, waited); cs.note = 'read after the bot check'; pgOk++; }
            else if (ai && ai.length) { delete cs.pgdiag; await scanOne(co, ai); cs.note = 'read with AI'; pgOk++; aiOk++; }
            else if (ai && !ai.length) { await scanOne(co, []); cs.note = 'no open positions right now (AI)'; pgOk++; }
            else {
              const why = blocked ? 'the careers page blocks automated access or did not load' : 'no job list on the careers page that the scanner can read (search portal or a different page)';
              Object.assign(cs, { ok: false, total: 0, il: 0, err: why });
            }
          }
        }
      }
    } catch (e) { Object.assign(cs, { ok: false, err: 'careers page: ' + String(e.message || e).slice(0, 150), fails: (cs.fails || 0) + 1 }); }
    await bctx.close().catch(() => { });
  });
  // 1) discovery for companies without a source
  const CAP = 35 * 60e3;
  await pool(due, 5, async co => {
    if (Date.now() - tStart > CAP) return;
    const cs = state.companies[co.n];
    cs.bt = now; cs.bv = DETECT_VER; tried++;
    const { bctx, page, reqs } = await open();
    let cands = [], diag = '', jobs = [], pageUrl = '', careers = '';
    try {
      cands = L.detectSources(await readPage(page, co.u, reqs));
      const isCareers = u => /(careers?|jobs|join|positions|open-roles|work-with-us|vacancies|hiring|team)/i.test(u) && !/^chrome-error/.test(u);
      const look = async () => { if (!isCareers(page.url())) return; careers = page.url(); const jj = await pageJobs(page); if (jj.length) { jobs = jj; pageUrl = page.url(); } };
      if (!cands.length) {
        await look();
        // a careers link, by its address or by its text ("Careers", "Join us", "משרות", …)
        const links = await page.evaluate(() => {
          const re = /(careers?|jobs|join-us|joinus|positions|open-roles|work-with-us|open-positions|vacancies)(\/|$|\?|#|\.html)/i;
          const tx = /^(careers?|jobs|join us|join our team|we'?re hiring|open positions|open roles|work with us|careers at|קריירה|משרות|דרושים|הצטרפו)/i;
          const bad = h => /linkedin|facebook|twitter|instagram|glassdoor|mailto:|tel:/i.test(h) || h.split('#')[0] === location.href.split('#')[0];
          const as = [...document.querySelectorAll('a[href]')];
          const byHref = as.map(a => a.href).filter(h => re.test(h) && !bad(h));
          const byText = as.filter(a => tx.test((a.innerText || '').trim())).map(a => a.href).filter(h => !bad(h));
          return [...new Set([...byHref, ...byText])].slice(0, 2);
        }).catch(() => []);
        for (const link of links) {
          if (cands.length || jobs.length) break;
          cands = L.detectSources(await readPage(page, link, reqs));
          if (!cands.length) await look();
        }
        // common careers paths on the company's own domain
        if (!cands.length && !jobs.length && !careers) {
          let origin = ''; try { origin = new URL(co.u).origin; } catch { }
          for (const path of ['/careers', '/jobs', '/company/careers', '/about/careers', '/careers/']) {
            if (!origin || cands.length || careers) break;
            const r = await page.goto(origin + path, { waitUntil: 'domcontentloaded', timeout: 20000 }).catch(() => null);
            if (!r || r.status() >= 400 || !isCareers(page.url())) continue;
            cands = L.detectSources(await readPage(page, origin + path, reqs));
            if (!cands.length) await look();
          }
        }
      }
      if (!cands.length && !jobs.length && careers) {
        for (const link of await moreLinks(page)) {
          cands = L.detectSources(await readPage(page, link, reqs));
          if (cands.length) break;
          const jj = await pageJobs(page); if (jj.length) { jobs = jj; pageUrl = page.url(); break; }
        }
      }
      if (!cands.length && !jobs.length && careers) {
        // a careers page with no openings we can read — keep a sample of its links to improve the reader
        const sample = await page.evaluate(() => [...document.querySelectorAll('a[href]')].map(a => ((a.innerText || '').trim().replace(/\s+/g, ' ').slice(0, 50) + ' → ' + a.href.replace(/^https?:\/\//, '').slice(0, 70))).filter(x => x.length > 6).slice(0, 60)).catch(() => []);
        cs.pgdiag = { url: careers, links: sample, text: (await page.evaluate(() => document.body.innerText.replace(/\s+/g, ' ').slice(0, 1500)).catch(() => '')) };
      }
      if (!cands.length && !jobs.length) {
        const mine = own(page.url() || co.u);
        const hosts = [...new Set(reqs.map(own))].filter(h => h && h !== mine && !/google|gstatic|doubleclick|facebook|linkedin|licdn|twitter|clarity|hotjar|hubspot|hs-|hsforms|cloudflare|jsdelivr|typekit|fontawesome|youtube|vimeo|cookie|onetrust|consent|sentry|segment|intercom|zoominfo|bing|tiktok|website-files|cloudfront|wixstatic|parastorage|gmpg/i.test(h));
        diag = `browser: no ATS and no job list (${String(page.url()).slice(0, 80)}) hosts: ${hosts.slice(0, 12).join(' ')}`;
      }
    } catch (e) { diag = 'browser: ' + String(e.message || e).slice(0, 120); }
    await bctx.close().catch(() => { });
    for (const c of cands.slice(0, 3)) {
      if (PAGE_ONLY.has(c.t)) { cs.src = c; cs.h = co.h; cs.v = DETECT_VER; delete cs.tried; found++; break; }
      try { await L.tryList(c, new L.Budget(40), ctx); cs.src = c; cs.v = DETECT_VER; delete cs.tried; found++; break; }
      catch (e) { diag += ` ; ${c.t}:${c.a} → ${String(e.message || e).slice(0, 60)}`; }
    }
    if (cs.src && !PAGE_ONLY.has(cs.src.t)) { try { await scanOne(co); } catch (e) { cs.err = String(e.message || e).slice(0, 200); } }
    else if (cs.src) cs.err = 'found ' + cs.src.t + ' — read in the browser from the next run';
    else if (jobs.length) { cs.src = { t: 'pg', a: pageUrl }; cs.v = DETECT_VER; delete cs.tried; found++; try { await scanOne(co, jobs); } catch (e) { cs.err = String(e.message || e).slice(0, 200); } }
    else if (careers) { cs.src = { t: 'pg', a: careers }; cs.v = DETECT_VER; delete cs.tried; Object.assign(cs, { ok: false, total: 0, il: 0, err: 'careers page found (' + careers.slice(0, 80) + ') — checked in the browser from the next run' }); }
    else cs.err = (cs.err + ' ; ' + (diag || (cands.length ? 'browser: candidates failed' : 'browser: nothing'))).slice(0, 1200);
  });
  let swapped = 0;
  await pool(stale, 5, async co => {
    if (Date.now() - tStart > CAP) return;
    const cs = state.companies[co.n], cur = cs.src.t + ':' + cs.src.a;
    const { bctx, page, reqs } = await open();
    let cands = [];
    try {
      cands = L.detectSources(await readPage(page, co.u, reqs));
      if (!cands.length) for (const link of await moreLinks(page)) { cands = L.detectSources(await readPage(page, link, reqs)); if (cands.length) break; }
    } catch { }
    await bctx.close().catch(() => { });
    for (const c of cands.slice(0, 4)) {
      if (PAGE_ONLY.has(c.t) || c.t + ':' + c.a === cur) continue;
      try {
        const jj = await L.tryList(c, new L.Budget(40), ctx);
        if (jj && jj.length) { console.log(`${co.n}: ${cur} listed no jobs → ${c.t}:${c.a} (${jj.length}, found in the browser)`); cs.src = c; cs.v = DETECT_VER; swapped++; try { await scanOne(co, jj); } catch { } break; }
      } catch { }
    }
  });
  if (stale.length) console.log(`empty hiring systems checked in the browser: ${swapped} switched of ${stale.length}`);
  await browser.close();
  console.log(`AI page reading: ${GEMINI_KEY ? `${aiOk} pages read of ${aiCalls} asked (model ${aiModel || 'none'})` : 'off (no GEMINI_API_KEY secret)'}`);
  console.log(`browser pass: careers pages read ${pgOk}/${pgs.length}; discovery ${found} found of ${tried} tried (${due.length} due) in ${Math.round((Date.now() - tStart) / 1000)}s`);
}
await browserPass();
// ---------- referral networks: companies where someone can refer (shown on the job cards) ----------
// SeekRefer (refreshed weekly). A list that fails to load keeps the previous copy.
function refNames(raw) {
  const out = new Set();
  for (let n of raw) {
    n = String(n || '').replace(/\s+/g, ' ').trim(); if (!n) continue;
    const was = n.match(/\(formerly ([^)]+)\)/i); if (was) out.add(was[1].trim());
    n = n.replace(/\([^)]*\)/g, ' ');
    for (const part of n.split(/\s[\/|]\s|\s\|\s|\//)) { const x = part.replace(/\s+/g, ' ').trim(); if (x.length >= 2) out.add(x); }
  }
  return [...out].sort((a, b) => a.localeCompare(b));
}
async function scanReferrals() {
  const prev = rd('referrals.json', {});
  const ref = { at: now, ofir: prev.ofir || [], sr: prev.sr || [], err: [] };
  const UA = { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36' };
  // Ofir's list (ofoodiez.com) refuses automated requests, so it isn't read here: the sites use the list written in the page.
  ref.srAt = prev.srAt || 0;
  if (now - ref.srAt > 6.5 * DAY) try { // SeekRefer: once a week is enough
    const r = await fetch('https://app.seekrefer.com/api/list/companies', { headers: { ...UA, Accept: 'application/json' }, signal: AbortSignal.timeout(30000) });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const names = ((await r.json()).companies || []).map(c => c.name);
    if (names.length < 50) throw new Error('only ' + names.length + ' companies found');
    ref.sr = refNames(names); ref.srAt = now;
  } catch (e) { ref.err.push('seekrefer: ' + String(e.message || e).slice(0, 100)); }
  wr('referrals.json', ref);
  console.log(`referrals: ofir ${ref.ofir.length}, seekrefer ${ref.sr.length}${ref.err.length ? ' — ' + ref.err.join('; ') : ''}`);
}
await scanReferrals();
for (const f of TM_FILES) { try { await scanTechmap(f); } catch (e) { console.log(String(e.message || e)); } }
try { await scanGeektime(); } catch (e) { console.log('geektime: ' + String(e.message || e).slice(0, 200)); }
try { await scanLinkedIn(); } catch (e) { console.log('linkedin: ' + String(e.message || e).slice(0, 200)); }
// forget companies that left the list
for (const n of Object.keys(state.companies)) if (!LIST.some(c => c.n === n)) delete state.companies[n];

// ---------- outputs ----------
const all = [], seen = new Set();
// the same job from two sources (careers site, techmap, LinkedIn): same company (ignoring "Ltd", "Technologies", "(NASDAQ: …)", ".io"…)
// and same title, or the same LinkedIn job number. The first one is kept, and careers sites come first.
const normCo = s => String(s || '').toLowerCase().replace(/\(.*?\)/g, '').replace(/\.(com|io|ai|co)\b/g, '').replace(/\b(ltd|inc|technologies|technology|software|systems|israel|group|labs|security|networks|the|nasdaq|nyse)\b/g, '').replace(/[^a-z0-9א-ת]/g, '');
const liNum = (id, u) => { const s = String(id || '') + ' ' + String(u || ''); const m = s.match(/^li:(\d{6,})/) || s.match(/linkedin\.com\/jobs\/view\/(?:[^\s/?#]*?-)?(\d{6,})(?:[/?#\s]|$)/) || s.match(/\btm:li\/(\d{6,})/); return m ? m[1] : ''; };
const dupKeys = (id, r) => { const k = [normCo(r.c) + '|' + String(r.t || '').toLowerCase().replace(/[^a-z0-9א-ת]/g, '')]; const n = liNum(id, r.u); if (n) k.push('li#' + n); return k; };
const push = (id, r, src) => {
  if (!regionOk(r.w)) return;
  const keys = dupKeys(id, r);
  if (keys.some(k => seen.has(k))) return;
  for (const k of keys) seen.add(k); all.push({ id, ...r, src });
};
function regionOk(w) { return PROF.region === 'all' ? true : PROF.region === 'center+' ? w === 'center' || w === 'il' : w === 'center'; }
for (const [n, cs] of Object.entries(state.companies)) for (const [id, r] of Object.entries(cs.jobs || {})) push(id, r, cs.src ? cs.src.t : '');
for (const [f, tm] of Object.entries(state.tm)) for (const [id, r] of Object.entries(tm.jobs || {})) push('tm:' + id, (({ seen, ...x }) => x)(r), f === 'geektime' || f === 'linkedin' ? f : 'techmap');
all.sort((a, b) => b.f - a.f);
// the owner's jobs (titles in config.json): what jobs.json, new.json and sync.json carry, as before
const jobs = all.filter(j => j.m !== 0).map(({ m, ...j }) => j);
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
// data/sync.json — what the morning summary copies into the site, ready to paste: slim jobs per run, closed ids,
// and the best new jobs to score (by the same quick estimate the site shows)
// --- quick estimate, copied from site/index.html (keep the two in sync)
const CV_SKILLS=new Set(['Agile / Scrum','Scaled agile','SDLC','Cross-functional','Multiple teams','Roadmap','Dependencies','Planning','Risk management','Stakeholders','KPIs / metrics','Resource management','Executive communication','Process improvement','Delivery management','Program management','Project management','PMP / PMO','Jira','Confluence','Dashboards / reporting','AI / GenAI','Automation','Budget','Salesforce / CRM','SAP / ERP','Excel','Customer facing','Coaching / mentoring','Implementation','Requirements','Payments / fintech','Defense','Healthcare / medical','Engineering degree','Industrial engineering','Global environment','English','Hebrew','SaaS','Release management','Vendor management']);
const HARD_SKILLS=new Set(['Embedded / hardware','Semiconductors','C / C++ / Go','Python','Machine learning','JavaScript / TypeScript','Statistics','Mobile']);
function quickFit(j){
  const t=(j.t||'').toLowerCase();let sc,role;
  const off=/construction|seo\b|marketing|communications|antenna|airborne|weapons|medical device|npi|quality|chip|board design|hardware|salesforce|erp|service project|content|sales|revenue|\bhr\b|people|field|office|admin|support|procurement|gtm|partner/;
  if(/technical program manager|\btpm\b|technical programs?\b/.test(t)){sc=off.test(t)?74:90;role='תפקיד TPM'}
  else if(/program(s)? manager|program management/.test(t)){sc=off.test(t)?62:82;role='ניהול תוכניות'}
  else if(/technical (delivery |r&d )?project manager|r&d (program|project) manager|technical delivery|tech delivery/.test(t)){sc=off.test(t)?60:80;role='ניהול פרויקטים טכני'}
  else if(/delivery manager|release manager|release management|\bpmo\b/.test(t)){sc=72;role='Delivery / Release / PMO'}
  else if(/project manag/.test(t)){sc=off.test(t)?45:66;role='ניהול פרויקטים'}
  else if(/operations|strategy/.test(t)){sc=off.test(t)?35:55;role='תפעול'}
  else {sc=38;role=''}
  const gaps=[];
  if(/\b(director|head of|vp|vice president|chief)\b/.test(t)){sc-=15;gaps.push('תפקיד בכיר מהניסיון')}
  else if(/principal|staff/.test(t)){sc-=5;gaps.push('דרג principal')}
  if(/\b(associate|junior|coordinator|intern|student|assistant)\b/.test(t)){sc-=15;gaps.push('דרג נמוך מהניסיון')}
  if(/temporary|temp\b|maternity|contract|fixed-term|זמני/.test(t))gaps.push('משרה זמנית');
  if(j.y>9){sc-=10;gaps.push(j.y+'+ שנים')}else if(j.y>=8)sc-=3;
  const k=j.k||[],hit=k.filter(x=>CV_SKILLS.has(x)),hard=k.filter(x=>HARD_SKILLS.has(x));
  sc+=Math.min(8,hit.length*1.5)-Math.min(6,hard.length*2);
  if(hard.length)gaps.push('דרישות טכניות: '+hard.slice(0,2).join(', '));
  if(j.w&&j.w!=='center'){sc-=5;gaps.push('מחוץ למרכז')}
  sc=Math.max(10,Math.min(95,Math.round(sc)));
  const why=[role,hit.length?'מיומנויות: '+hit.slice(0,3).join(', '):''].filter(Boolean).join(' · ');
  return {score:sc,why,gap:gaps.join(' · '),by:'הערכה מהירה לפי כותרת ומיומנויות — לניתוח מלא לחצי 🤖',quick:true};
}
const slim = j => { const o = { id: j.id, t: j.t, c: j.c, l: String(j.l || '').split(' | ')[0].slice(0, 80), w: j.w, u: j.u, f: j.f }; if (j.k && j.k.length) o.k = j.k.slice(0, 8); if (j.y) o.y = j.y; if (j.was) o.was = j.was; return o; };
wr('sync.json', {
  at: new Date(now).toISOString(), count: jobs.length, status: { ok: status.filter(s => s.ok).length, total: status.length },
  runs: changes.runs.map(r => ({ run: r.run, add: r.added.map(slim), gone: r.removed,
    best: r.added.filter(j => !j.was && j.w === 'center').map(j => ({ id: j.id, q: quickFit(j).score })).filter(x => x.q >= 60).sort((a, b) => b.q - a.q).slice(0, 8) })),
});
wr('changes.json', changes);
// data/all.json — every Israeli job for the site, which filters by each user's titles (uploaded to the site by the morning task)
// closed jobs: drop those found again (same company + title, e.g. moved to another source) and duplicates; newest first
const curKeys = new Set(all.map(j => (j.c + '|' + j.t).toLowerCase().replace(/[^a-z0-9א-ת|]/g, '')));
{ const m = new Map(); for (const x of state.closed) { const k = (x.c + '|' + x.t).toLowerCase().replace(/[^a-z0-9א-ת|]/g, ''); if (!curKeys.has(k)) m.set(k, x); } state.closed = [...m.values()].sort((a, b) => b.at - a.at).slice(0, 1500); }
const tiny = j => { const o = { id: j.id, t: j.t, c: j.c, l: String(j.l || '').split(' | ')[0].slice(0, 70), w: j.w, u: j.u, f: j.f }; if (j.k && j.k.length) o.k = j.k.slice(0, 8); if (j.y) o.y = j.y; return o; };
fs.writeFileSync(path.join(DATA, 'all.json'), JSON.stringify({ at: new Date(now).toISOString(), count: all.length, status: { ok: status.filter(s => s.ok).length, total: status.length }, jobs: all.map(tiny), closed: state.closed.map(x => ({ t: x.t, c: x.c, u: x.u, at: x.at })) }));
if (ctx.broad) state.broad = 1;
wr('state.json', state);
wr('jobs.json', { at: new Date(now).toISOString(), count: jobs.length, jobs });
wr('new.json', { at: new Date(now).toISOString(), count: fresh.length, jobs: fresh });
wr('status.json', { at: new Date(now).toISOString(), ok: status.filter(s => s.ok).length, total: status.length, seconds: Math.round((Date.now() - t0) / 1000), companies: status });
fs.rmSync(LIB, { force: true });
console.log(`done in ${Math.round((Date.now() - t0) / 1000)}s — sources OK ${status.filter(s => s.ok).length}/${status.length}, all jobs ${all.length}, owner's jobs ${jobs.length}, new ${fresh.length}`);
