// ---------- Helpers ----------
const UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124 Safari/537.36';
function stripHtml(h) {
  return (h || '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;|&#x27;/g, "'").replace(/&amp;/g, '&')
    .replace(/<style[\s\S]*?<\/style>|<script[\s\S]*?<\/script>/gi, ' ').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
}
const slugify = s => s.toLowerCase().replace(/\(.*?\)/g, '').replace(/[^a-z0-9]/g, '');
// hosts that rate-limit parallel requests from one address: one request at a time, with a gap, and one retry after a 429
const SLOW_HOSTS = [[/myworkdayjobs\.com$/, 800], [/workable\.com$/, 1200]];
const slowQ = new Map();
async function slowTurn(url) {
  let host = ''; try { host = new URL(url).hostname; } catch { return null; }
  const rule = SLOW_HOSTS.find(([re]) => re.test(host));
  if (!rule) return null;
  const key = String(rule[0]), prev = slowQ.get(key) || Promise.resolve();
  let release; const mine = new Promise(r => { release = r; });
  slowQ.set(key, prev.then(() => mine));
  await prev;
  return () => setTimeout(release, rule[1]);
}
class Budget {
  constructor(n) { this.left = n; this.timeouts = 0; }
  async fetch(url, init = {}) {
    const done = await slowTurn(url);
    try {
      let r = await this.fetch1(url, init);
      if (r.status === 429 && done && this.left > 0) { await new Promise(z => setTimeout(z, 8000)); r = await this.fetch1(url, init); }
      return r;
    } finally { if (done) done(); }
  }
  async fetch1(url, init = {}) {
    if (this.left <= 0) throw new Error('BUDGET');
    this.left--;
    const headers = { 'User-Agent': UA, 'Accept': 'application/json, text/html;q=0.9, */*;q=0.8', ...(init.headers || {}) };
    const signal = typeof AbortSignal !== 'undefined' && AbortSignal.timeout ? AbortSignal.timeout(init.timeout || ((globalThis.process && process.env.GITHUB_ACTIONS) ? 20000 : 9000)) : undefined; // a slow site must never hang the whole run
    try { return await fetch(url, { ...init, headers, redirect: 'follow', cf: { cacheTtl: 0 }, signal }); }
    catch (e) { if (e && (e.name === 'TimeoutError' || e.name === 'AbortError')) { this.timeouts++; throw new Error('timeout'); } throw e; }
  }
  async json(url, init) {
    const r = await this.fetch(url, init);
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    return r.json();
  }
}

// Linear-time extraction of `NAME = [...]` / `NAME = {...}` JSON from a page (no catastrophic regex backtracking)
// Finds `NAME = [ ... ];` in a page and parses it once, using a single bracket-matching pass (string-aware).
function jsVar(html, name, open) {
  const close = open === '[' ? ']' : '}';
  let i = html.indexOf(name);
  while (i >= 0) {
    const eq = html.indexOf('=', i + name.length), st = html.indexOf(open, eq);
    if (eq < 0 || st < 0 || st - i > name.length + 20) { i = html.indexOf(name, i + name.length); continue; }
    let depth = 0, inStr = false, esc = false, end = -1;
    for (let k = st; k < html.length; k++) {
      const ch = html.charCodeAt(k);
      if (inStr) { if (esc) esc = false; else if (ch === 92) esc = true; else if (ch === 34) inStr = false; continue; }
      if (ch === 34) inStr = true;
      else if (ch === 91 || ch === 123) depth++;
      else if (ch === 93 || ch === 125) { if (--depth === 0) { end = k; break; } }
    }
    if (end < 0) return null;
    try { return JSON.parse(html.slice(st, end + 1)); } catch (e) { return null; }
  }
  return null;
}
// ---------- Sources (ATS feeds) ----------
// list(arg, B) → [{id,title,loc,url,date,desc?}] ; detail(arg, job, B) → description text
const SOURCES = {
  gh: {
    name: 'Greenhouse',
    async list(slug, B) {
      const sl = slug.split('@')[0]; const j = await B.json(`https://boards-api.greenhouse.io/v1/boards/${sl}/jobs`); // boards-api.eu does not resolve — EU boards are served here too
      return (j.jobs || []).map(x => ({ id: String(x.id), title: x.title, loc: x.location?.name || '', url: x.absolute_url, date: x.first_published || x.updated_at }));
    },
    async detail(slug, job, B) {
      const sl = slug.split('@')[0]; const j = await B.json(`https://boards-api.greenhouse.io/v1/boards/${sl}/jobs/${job.id}`);
      return stripHtml(j.content);
    },
  },
  lv: {
    name: 'Lever',
    async list(slug, B, ctx, eu) {
      const j = await B.json(`https://api${eu ? '.eu' : ''}.lever.co/v0/postings/${slug}?mode=json`);
      return (j || []).map(x => ({
        id: x.id, title: x.text, url: x.hostedUrl, date: x.createdAt ? new Date(x.createdAt).toISOString() : '',
        loc: [x.categories?.location, ...(x.categories?.allLocations || []), x.country].filter(Boolean).join(' | '),
        desc: [x.descriptionPlain, ...(x.lists || []).map(l => l.text + ' ' + stripHtml(l.content)), x.additionalPlain].filter(Boolean).join('\n'),
      }));
    },
  },
  lveu: { name: 'Lever EU', list: (s, B, ctx) => SOURCES.lv.list(s, B, ctx, true) },
  ab: {
    name: 'Ashby',
    async list(slug, B) {
      const j = await B.json(`https://api.ashbyhq.com/posting-api/job-board/${encodeURIComponent(slug)}`);
      return (j.jobs || []).filter(x => x.isListed !== false).map(x => ({
        id: x.id || x.jobUrl, title: x.title, url: x.jobUrl, date: x.publishedAt,
        loc: [x.location, ...(x.secondaryLocations || []).map(s => s.location), x.address?.postalAddress?.addressLocality, x.address?.postalAddress?.addressCountry].filter(Boolean).join(' | '),
        desc: x.descriptionPlain || stripHtml(x.descriptionHtml),
      }));
    },
  },
  sr: {
    name: 'SmartRecruiters',
    async list(id, B) {
      const j = await B.json(`https://api.smartrecruiters.com/v1/companies/${id}/postings?limit=100&country=il`);
      return (j.content || []).map(x => ({
        id: x.id, title: x.name, url: `https://jobs.smartrecruiters.com/${id}/${x.id}`, date: x.releasedDate,
        loc: [x.location?.fullLocation, x.location?.city, x.location?.country === 'il' ? 'Israel' : x.location?.country].filter(Boolean).join(' | '),
      }));
    },
    async detail(id, job, B) {
      const j = await B.json(`https://api.smartrecruiters.com/v1/companies/${id}/postings/${job.id}`);
      const s = j.jobAd?.sections || {};
      return stripHtml([s.jobDescription?.text, s.qualifications?.text, s.additionalInformation?.text].join(' '));
    },
  },
  cm: { // Comeet hosted careers page: cm:<slug>/<UID> — read only its head for the API token, then use the API
    name: 'Comeet',
    async list(arg, B) {
      const [slug, uid] = arg.split('/');
      const r = await B.fetch(`https://www.comeet.com/jobs/${arg}`);
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      const head = await readHead(r, (globalThis.process && process.env.GITHUB_ACTIONS) ? 160000 : 40000); // the full page carries every description (up to 2.5 MB) — too heavy to parse
      const tok = head.match(/["']token["']\s*:\s*["']([0-9A-F]{16,})["']/i);
      if (!tok) throw new Error('Comeet: no token — account deactivated or moved to another ATS');
      return comeetApiList(uid, tok[1], B);
    },
    async detail(arg, job, B) { return job._cm ? comeetApiDetail(job._cm, job, B) : comeetDetail(job, B); },
  },
  cma: { // Comeet careers API: cma:<uid>/<token>
    name: 'Comeet',
    async list(arg, B) { const [uid, token] = arg.split('/'); return comeetApiList(uid, token, B); },
    async detail(arg, job, B) { return comeetApiDetail(arg, job, B); },
  },
  wd: { // Workday: wd:<host>/<tenant>/<site>
    name: 'Workday',
    async list(arg, B, ctx) {
      const [host, tenant, site] = arg.split('/');
      const api = `https://${host}/wday/cxs/${tenant}/${site}`;
      const out = new Map();
      // broad scan: every job that mentions Israel, page by page (max 300); otherwise one page per title query
      const reqs = ctx.broad ? Array.from({ length: 15 }, (_, p) => ['Israel', p * 20]) : ctx.queries.map(q => [q + ' Israel', 0]);
      let total = 0;
      for (const [q, offset] of reqs) {
        if (B.left < 3) break;
        const j = await B.json(`${api}/jobs`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ appliedFacets: {}, limit: 20, offset, searchText: q }) });
        const P = j.jobPostings || [];
        for (const x of P) {
          if (!x.externalPath) continue;
          out.set(x.externalPath, { id: x.externalPath, title: x.title, loc: x.locationsText || '', url: `https://${host}/${site}${x.externalPath}`, date: '', _api: api });
        }
        if (j.total) total = j.total; // Workday sends the total on the first page only
        if (ctx.broad && (P.length < 20 || offset + 20 >= total)) break;
      }
      return [...out.values()];
    },
    needsDetailForLoc: true,
    async detail(arg, job, B) {
      const [host, tenant, site] = arg.split('/');
      const j = await B.json(`https://${host}/wday/cxs/${tenant}/${site}${job.id}`);
      const i = j.jobPostingInfo || {};
      job.loc = [i.location, ...(i.additionalLocations || []), i.country?.descriptor].filter(Boolean).join(' | ') || job.loc;
      job.date = i.startDate || job.date;
      return stripHtml(i.jobDescription);
    },
  },
  bz: { // Breezy HR: bz:<slug>
    name: 'Breezy',
    async list(slug, B) {
      const j = await B.json(`https://${slug}.breezy.hr/json`);
      return (j || []).map(x => ({ id: x.id || x.friendly_id, title: x.name, url: x.url, date: x.published_date,
        loc: [x.location?.name, x.location?.city, x.location?.country?.name].filter(Boolean).join(' | ') }));
    },
  },
  getro: { // VC portfolio job boards powered by Getro: getro:<host>. Reads the board's own search page (?q=) — one request per title.
    name: 'Getro (VC portfolio)',
    async list(arg, B, ctx) {
      const [host, cid] = arg.split('#');
      if (cid) return getroApi(host, cid, B, ctx); // getro:<host>#<collection id> — Getro's own search API (light JSON)
      const out = new Map(), t0 = B.timeouts;
      let netTried = false;
      for (const q of ctx.broad ? ['Israel'] : ctx.queries) {
        // the page shows 20 jobs; ?page=N gives the next ones — page until nothing new (broad scan: up to 30 pages)
        for (let page = 1; page <= (ctx.broad ? 30 : 1); page++) {
        if (B.left < 3 || B.timeouts > t0) break;
        const r = await B.fetch(`https://${host}/jobs?q=${encodeURIComponent(q)}${page > 1 ? '&page=' + page : ''}`, { headers: { Accept: 'text/html' } });
        if (!r.ok) { if (page > 1) break; throw new Error(`HTTP ${r.status}`); }
        const html = await r.text();
        const i = html.indexOf('id="__NEXT_DATA__"');
        if (i < 0) { if (page > 1) break; throw new Error('Getro: no page data'); }
        // the page may name its collection ("network") id — the API with it is lighter, so use it when found
        const net = !netTried && html.slice(i, i + 400000).match(/"network"\s*:\s*\{\s*"id"\s*:\s*"?(\d+)|"collectionId"\s*:\s*"?(\d+)/);
        netTried = true;
        if (net && ctx.broad) { try { const a = await getroApi(host, net[1] || net[2], B, ctx); if (a.length) return a; } catch (e) { if (e.message === 'BUDGET') throw e; } }
        const st = html.indexOf('>', i) + 1, en = html.indexOf('</script>', st);
        let data; try { data = JSON.parse(html.slice(st, en)); } catch (e) { if (page > 1) break; throw new Error('Getro: bad page data'); }
        // find the jobs array anywhere in the page data
        const found = [], seen = new Set(), before = out.size;
        const walk = (o, d) => {
          if (!o || typeof o !== 'object' || d > 9 || seen.has(o)) return; seen.add(o);
          if (Array.isArray(o)) { if (o.length && o[0] && typeof o[0] === 'object' && o[0].title && (o[0].organization || o[0].companyName || o[0].company)) found.push(o); else o.forEach(x => walk(x, d + 1)); return; }
          for (const k in o) walk(o[k], d + 1);
        };
        walk(data, 0);
        for (const x of found.flat()) {
          const org = x.organization || x.company || {};
          const locs = (x.locations || x.searchableLocations || x.searchable_locations || []).map(l => typeof l === 'string' ? l : l && (l.name || l.label) || '').filter(Boolean);
          const id = String(x.id || x.slug || x.url);
          const slug = x.slug || id, oslug = org.slug || '';
          out.set(id, { id, title: x.title, loc: locs.join(' | '), c: org.name || x.companyName || '',
            url: x.url && /^https?:/.test(x.url) ? x.url : `https://${host}/companies/${oslug}/jobs/${slug}`,
            date: x.createdAt || x.created_at ? new Date(typeof (x.createdAt || x.created_at) === 'number' ? (x.createdAt || x.created_at) * ((x.createdAt || x.created_at) > 1e12 ? 1 : 1000) : (x.createdAt || x.created_at)).toISOString() : '' });
        }
        if (out.size === before) break;
        }
      }
      return [...out.values()];
    },
  },
  jv: { // Jobvite: jv:<slug> — reads the public job list page
    name: 'Jobvite',
    async list(slug, B) {
      const r = await B.fetch(`https://jobs.jobvite.com/${slug}/jobs`, { headers: { Accept: 'text/html' } });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      const html = (await r.text()).slice(0, 800000), out = [];
      for (const row of html.split(/<tr[\s>]/i).slice(1)) {
        const a = row.match(new RegExp(`href="(/${slug}/job/([A-Za-z0-9]+))"[^>]*>([\\s\\S]*?)</a>`, 'i'));
        if (!a) continue;
        const loc = (row.match(/jv-job-list-location[^>]*>([\s\S]*?)<\/td>/i) || [])[1] || '';
        out.push({ id: a[2], title: stripHtml(a[3]).trim(), loc: stripHtml(loc).replace(/\s+/g, ' ').trim(), url: `https://jobs.jobvite.com${a[1]}` });
      }
      if (!out.length && !/jv-job-list|No open positions|There are no/i.test(html)) throw new Error('Jobvite: no job list');
      return out;
    },
    async detail(slug, job, B) {
      const r = await B.fetch(job.url, { headers: { Accept: 'text/html' } });
      const h = await r.text(); const m = h.match(/jv-job-detail-description[^>]*>([\s\S]*?)<\/div>\s*<\/div>/i);
      return stripHtml(m ? m[1] : h).slice(0, 20000);
    },
  },
  jz: { // JazzHR: jz:<subdomain> — <sub>.applytojob.com/apply
    name: 'JazzHR',
    async list(sub, B) {
      const r = await B.fetch(`https://${sub}.applytojob.com/apply`, { headers: { Accept: 'text/html' } });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      const html = (await r.text()).slice(0, 600000), out = new Map();
      const re = new RegExp(`href="(https://${sub}\\.applytojob\\.com/apply/([A-Za-z0-9]+)/[^"]*)"[^>]*>([\\s\\S]*?)</a>`, 'gi');
      let m;
      while ((m = re.exec(html))) {
        if (out.has(m[2])) continue;
        const tail = html.slice(re.lastIndex, re.lastIndex + 800);
        const loc = (tail.match(/fa-map-marker[^>]*><\/i>\s*([^<]+)/i) || [])[1] || '';
        const title = stripHtml(m[3]).trim();
        if (title && !/^apply/i.test(title)) out.set(m[2], { id: m[2], title, loc: loc.trim(), url: m[1] });
      }
      if (!out.size && !/applytojob|resumator/i.test(html)) throw new Error('JazzHR: no job list');
      return [...out.values()];
    },
    async detail(sub, job, B) {
      const r = await B.fetch(job.url, { headers: { Accept: 'text/html' } });
      const h = await r.text(); const m = h.match(/job-description[^>]*>([\s\S]*?)<\/div>\s*<\/div>/i);
      return stripHtml(m ? m[1] : h).slice(0, 20000);
    },
  },
  amz: {
    name: 'Amazon Jobs',
    async list(_, B, ctx) {
      const out = new Map();
      for (const q of ctx.broad ? [''] : ctx.queries.slice(0, 3)) {
        const j = await B.json(`https://www.amazon.jobs/en/search.json?base_query=${encodeURIComponent(q)}&country=ISR&result_limit=100&sort=recent`);
        for (const x of j.jobs || []) out.set(x.id_icims || x.id, {
          id: String(x.id_icims || x.id), title: x.title, loc: [x.normalized_location, x.location, x.city, 'Israel'].filter(Boolean).join(' | '),
          url: 'https://www.amazon.jobs' + x.job_path, date: x.posted_date,
          desc: stripHtml([x.description, x.basic_qualifications, x.preferred_qualifications].join(' ')),
        });
      }
      return [...out.values()];
    },
  },
  wk: { // Workable: wk:<account> — apply.workable.com/<account>
    name: 'Workable',
    async list(acc, B) {
      const j = await B.json(`https://apply.workable.com/api/v1/widget/accounts/${acc}?details=false`);
      if (!j || !Array.isArray(j.jobs)) throw new Error('Workable: no job list');
      return j.jobs.map(x => ({ id: x.shortcode, title: x.title, url: x.url || x.application_url || `https://apply.workable.com/${acc}/j/${x.shortcode}/`, date: x.published_on || x.created_at,
        loc: [x.city, x.state, x.country, ...(x.locations || []).map(l => [l.city, l.country].filter(Boolean).join(', '))].filter(Boolean).join(' | ') }));
    },
    async detail(acc, job, B) { const j = await B.json(`https://apply.workable.com/api/v2/accounts/${acc}/jobs/${job.id}`); return stripHtml([j.description, j.requirements, j.benefits].join('\n')); },
  },
  bh: { // BambooHR: bh:<sub> — <sub>.bamboohr.com/careers
    name: 'BambooHR',
    async list(sub, B) {
      const j = await B.json(`https://${sub}.bamboohr.com/careers/list`);
      if (!j || !Array.isArray(j.result)) throw new Error('BambooHR: no job list');
      return j.result.map(x => ({ id: String(x.id), title: x.jobOpeningName, url: `https://${sub}.bamboohr.com/careers/${x.id}`,
        loc: [x.location?.city, x.location?.state, x.atsLocation?.city, x.atsLocation?.country, x.isRemote ? 'Remote' : ''].filter(Boolean).join(' | ') }));
    },
    async detail(sub, job, B) { const j = await B.json(`https://${sub}.bamboohr.com/careers/${job.id}/detail`); return stripHtml(j?.result?.jobOpening?.description || ''); },
  },
  rp: { // Rippling ATS: rp:<board> — ats.rippling.com/<board>/jobs
    name: 'Rippling',
    async list(board, B) {
      let items;
      try { const j = await B.json(`https://api.rippling.com/platform/api/ats/v1/board/${board}/jobs`); items = Array.isArray(j) ? j : j.items || j.results; }
      catch (e) { if (e.message === 'BUDGET') throw e; }
      if (!items) { const j = await B.json(`https://ats.rippling.com/api/v2/board/${board}/jobs?page=0&pageSize=200`); items = j.items || j.results || j; }
      if (!Array.isArray(items)) throw new Error('Rippling: no job list');
      return items.map(x => ({ id: String(x.uuid || x.id), title: x.name || x.title, url: x.url || `https://ats.rippling.com/${board}/jobs/${x.uuid || x.id}`,
        loc: [x.workLocation?.label, ...(x.workLocations || x.locations || []).map(l => typeof l === 'string' ? l : l.label || l.name)].filter(Boolean).join(' | ') }));
    },
  },
  rc: { // Recruitee: rc:<sub> — <sub>.recruitee.com
    name: 'Recruitee',
    async list(sub, B) {
      const j = await B.json(`https://${sub}.recruitee.com/api/offers/`);
      if (!j || !Array.isArray(j.offers)) throw new Error('Recruitee: no job list');
      return j.offers.map(x => ({ id: String(x.id), title: x.title, url: x.careers_url, date: x.published_at, desc: stripHtml((x.description || '') + ' ' + (x.requirements || '')),
        loc: [x.location, x.city, x.country, ...(x.locations || []).map(l => [l.city, l.country].filter(Boolean).join(', '))].filter(Boolean).join(' | ') }));
    },
  },
  tt: { // Teamtailor: tt:<host> — e.g. careers.company.com or company.teamtailor.com (reads the RSS feed)
    name: 'Teamtailor',
    async list(host, B) {
      const h = host.includes('.') ? host : `${host}.teamtailor.com`;
      const r = await B.fetch(`https://${h}/jobs.rss`, { headers: { Accept: 'application/rss+xml, text/xml' } });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      const x = (await r.text()).slice(0, 800000);
      if (!/<rss|<channel/i.test(x)) throw new Error('Teamtailor: no feed');
      return [...x.matchAll(/<item>([\s\S]*?)<\/item>/gi)].map(m => {
        const it = m[1], g = n => stripHtml(((it.match(new RegExp(`<${n}[^>]*>([\\s\\S]*?)</${n}>`, 'i')) || [])[1] || '').replace(/<!\[CDATA\[|\]\]>/g, ''));
        const link = g('link');
        return { id: (link.match(/jobs\/(\d+)/) || [])[1] || link, title: g('title'), url: link, date: g('pubDate'), desc: g('description').slice(0, 15000),
          loc: [...it.matchAll(/<tt:(?:city|name|country)>([\s\S]*?)<\/tt:/gi)].map(z => stripHtml(z[1].replace(/<!\[CDATA\[|\]\]>/g, ''))).join(' | ') };
      });
    },
  },
  ps: { // Personio: ps:<sub> — <sub>.jobs.personio.de / .com
    name: 'Personio',
    async list(sub, B) {
      let r = await B.fetch(`https://${sub}.jobs.personio.de/xml`, { headers: { Accept: 'text/xml' } });
      if (!r.ok) r = await B.fetch(`https://${sub}.jobs.personio.com/xml`, { headers: { Accept: 'text/xml' } });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      const x = (await r.text()).slice(0, 1500000);
      if (!/<workzag-jobs|<position>/i.test(x)) throw new Error('Personio: no job list');
      return [...x.matchAll(/<position>([\s\S]*?)<\/position>/gi)].map(m => {
        const g = n => stripHtml(((m[1].match(new RegExp(`<${n}>([\\s\\S]*?)</${n}>`, 'i')) || [])[1] || '').replace(/<!\[CDATA\[|\]\]>/g, ''));
        const id = g('id');
        return { id, title: g('name'), url: `https://${sub}.jobs.personio.de/job/${id}`, date: g('createdAt'), loc: [g('office'), ...[...m[1].matchAll(/<office>([\s\S]*?)<\/office>/gi)].map(z => stripHtml(z[1]))].join(' | '),
          desc: stripHtml(m[1].match(/<jobDescriptions>([\s\S]*?)<\/jobDescriptions>/i)?.[1]?.replace(/<!\[CDATA\[|\]\]>/g, '') || '').slice(0, 15000) };
      });
    },
  },
  hb: { // HiBob Hiring career site: hb:<sub> — <sub>.careers.hibob.com
    name: 'HiBob Hiring',
    async list(sub, B) {
      const j = await B.json(`https://${sub}.careers.hibob.com/api/job-ad`);
      return (j.jobAdDetails || []).map(x => ({
        id: x.id, title: x.title, loc: [x.site, x.country].filter(Boolean).join(' | '),
        url: `https://${sub}.careers.hibob.com/jobs/${x.id}`, date: x.publishedAt || x.createdAt || '', desc: stripHtml(x.description || ''),
      }));
    },
  },
  ef: { // Eightfold: ef:<host>/<domain>
    name: 'Eightfold',
    async list(arg, B, ctx) {
      const [host, domain] = arg.split('/');
      const out = new Map();
      for (const q of ctx.broad ? [''] : ctx.queries.slice(0, 3)) {
        const r = await B.fetch(`https://${host}/api/pcsx/search?domain=${domain}&query=${encodeURIComponent(q)}&location=Israel&start=0`);
        if (r.ok) {
          const d = await r.json(), P = (d.data || d).positions || [];
          for (const x of P) out.set(x.id, {
            id: String(x.id), title: x.name, loc: [...(x.locations || []), ...(x.standardizedLocations || [])].join(' | '),
            url: x.positionUrl ? new URL(x.positionUrl, `https://${host}`).href : `https://${host}/careers/job/${x.id}`,
            date: x.postedTs ? new Date(x.postedTs * 1000).toISOString() : '',
          });
          continue;
        }
        const j = await B.json(`https://${host}/api/apply/v2/jobs?domain=${domain}&query=${encodeURIComponent(q)}&location=Israel&start=0&num=50`);
        for (const x of j.positions || []) out.set(x.id, {
          id: String(x.id), title: x.name, loc: [x.location, ...(x.locations || [])].join(' | '),
          url: x.canonicalPositionUrl || `https://${host}/careers/job/${x.id}`, date: x.t_create ? new Date(x.t_create * 1000).toISOString() : '',
          desc: stripHtml(x.job_description || ''),
        });
      }
      return [...out.values()];
    },
  },
  oc: { // Oracle HCM Recruiting (Candidate Experience): oc:<host>/<site> — e.g. oc:jobs.akamai.com/CX_1 or oc:xxxx.fa.us2.oraclecloud.com/CX_1
    name: 'Oracle HCM',
    async list(arg, B, ctx) {
      const [host, site = 'CX_1'] = arg.split('/');
      const api = `https://${host}/hcmRestApi/resources/latest/recruitingCEJobRequisitions`;
      const q = f => `${api}?onlyData=true&expand=requisitionList.secondaryLocations&finder=findReqs;siteNumber=${site},${f}`;
      // 1) the location facet gives Israel's id, so the search returns only Israeli jobs
      const f0 = await B.json(q('facetsList=LOCATIONS,limit=1'));
      const it0 = (f0.items || [])[0];
      if (!it0) throw new Error('Oracle HCM: no search results');
      const il = (it0.locationsFacet || []).find(l => /^israel\b/i.test(l.Name || '')) || (it0.locationsFacet || []).find(l => /israel/i.test(l.Name || ''));
      if (!il) return []; // no jobs in Israel right now
      const out = new Map();
      for (let offset = 0; offset < 500; offset += 25) {
        if (B.left < 3) break;
        const j = await B.json(q(`limit=25,offset=${offset},locationId=${il.Id},sortBy=POSTING_DATES_DESC`));
        const it = (j.items || [])[0] || {}, P = it.requisitionList || [];
        for (const x of P) out.set(String(x.Id), {
          id: String(x.Id), title: x.Title, date: x.PostedDate || '',
          loc: [x.PrimaryLocation, x.PrimaryLocationCountry === 'IL' ? 'Israel' : '', ...(x.secondaryLocations || []).map(s => s.Name)].filter(Boolean).join(' | '),
          url: /oraclecloud\.com$/.test(host) ? `https://${host}/hcmUI/CandidateExperience/en/sites/${site}/job/${x.Id}` : `https://${host}/en/sites/${site}/job/${x.Id}`,
        });
        if (P.length < 25 || out.size >= (it.TotalJobsCount || 0)) break;
      }
      return [...out.values()];
    },
    async detail(arg, job, B) {
      const [host, site = 'CX_1'] = arg.split('/');
      const j = await B.json(`https://${host}/hcmRestApi/resources/latest/recruitingCEJobRequisitionDetails?expand=all&onlyData=true&finder=ById;Id=%22${job.id}%22,siteNumber=${site}`);
      const d = (j.items || [])[0] || {};
      return stripHtml([d.ExternalDescriptionStr, d.ExternalResponsibilitiesStr, d.ExternalQualificationsStr].filter(Boolean).join('\n'));
    },
  },
};
// Getro search API — the same call the board page makes. One request per title query.
async function getroApi(host, cid, B, ctx) {
  const out = new Map();
  for (const q of ctx.broad ? ['Israel'] : ctx.queries) {
    // the API answers 20 jobs a page whatever hitsPerPage says — page through until a page adds nothing (max 40 pages)
    for (let page = 0; page < (ctx.broad ? 40 : 3); page++) {
      if (B.left < 3) break;
      const r = await B.fetch(`https://api.getro.com/api/v2/collections/${cid}/search/jobs`, {
        method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json', Origin: `https://${host}`, Referer: `https://${host}/jobs` },
        body: JSON.stringify({ hitsPerPage: 100, page, filters: '', query: q }),
      });
      if (!r.ok) { if (page) break; throw new Error(`Getro API HTTP ${r.status}`); }
      const j = await r.json(), before = out.size, list = (j.results || j).jobs || [];
      for (const x of list) {
        const org = x.organization || {};
        const id = String(x.id || x.slug);
        out.set(id, { id, title: x.title, loc: (x.searchable_locations || x.locations || []).map(l => typeof l === 'string' ? l : l && l.name || '').filter(Boolean).join(' | '),
          c: org.name || '', url: x.url && /^https?:/.test(x.url) ? x.url : `https://${host}/companies/${org.slug || ''}/jobs/${x.slug || id}`,
          date: x.created_at ? new Date(x.created_at * 1000).toISOString() : '' });
      }
      if (!list.length || out.size === before) break;
    }
  }
  return [...out.values()];
}
function comeetMap(arr) {
  return (arr || []).map(x => ({
    id: x.uid, title: x.name, url: x.url_active_page || x.url_comeet_hosted_page || x.url_detected_page,
    loc: [x.location?.name, x.location?.city, x.location?.country === 'IL' ? 'Israel' : x.location?.country].filter(Boolean).join(' | '),
    date: x.time_updated, desc: (x.details || []).map(d => stripHtml(d.value)).join('\n') || undefined, _hosted: x.url_comeet_hosted_page,
  }));
}
// positions without details (~1 KB each instead of ~10 KB); descriptions are fetched one by one for wanted jobs
async function comeetApiList(uid, token, B) {
  const j = await B.json(`https://www.comeet.co/careers-api/2.0/company/${uid}/positions?token=${token}`);
  if (!Array.isArray(j)) throw new Error('Comeet API: ' + String(j && (j.message || j.error) || 'bad response').slice(0, 80));
  return comeetMap(j).map(x => ({ ...x, _cm: uid + '/' + token }));
}
async function comeetApiDetail(arg, job, B) {
  const [uid, token] = arg.split('/');
  const p = await B.json(`https://www.comeet.co/careers-api/2.0/company/${uid}/positions/${job.id}?token=${token}&details=true`);
  return (p.details || []).map(d => stripHtml(d.value)).join('\n');
}
async function readHead(r, max) {
  if (!r.body) return (await r.text()).slice(0, max);
  const rd = r.body.getReader(), dec = new TextDecoder(); let out = '';
  while (out.length < max) { const { done, value } = await rd.read(); if (done) break; out += dec.decode(value, { stream: true }); }
  try { await rd.cancel(); } catch (e) { }
  return out;
}
async function comeetDetail(job, B) {
  const url = job._hosted || job.url;
  if (!url) return '';
  const r = await B.fetch(url);
  const html = (await r.text()).slice(0, 400000);
  const p = jsVar(html, 'POSITION_DATA', '{');
  if (p) return (p.details || []).map(d => stripHtml(d.value)).join('\n');
  return stripHtml(html).slice(0, 15000);
}

// ---------- Source discovery from careers page ----------
const DETECT = [
  ['gh', /boards-api\.greenhouse\.io\/v1\/boards\/([a-z0-9_-]+)/i],
  ['gh', /greenhouse\.io\/embed\/job_board(?:\/js)?\?for=([a-z0-9_-]+)/i],
  ['gheu', /(?:job-boards|boards)\.eu\.greenhouse\.io\/(?!embed)([a-z0-9_-]+)/i],
  ['gh', /(?:job-boards|boards)\.greenhouse\.io\/(?!embed)([a-z0-9_-]+)/i],
  ['lveu', /jobs\.eu\.lever\.co\/([a-z0-9_.-]+)/i],
  ['lv', /(?:jobs\.lever\.co|api\.lever\.co\/v0\/postings)\/([a-z0-9_.-]+)/i],
  ['ab', /(?:jobs\.ashbyhq\.com|posting-api\/job-board)\/([A-Za-z0-9_.%-]+)/],
  ['sr', /(?:careers|jobs)\.smartrecruiters\.com\/([A-Za-z0-9_-]+)/],
  ['wd', /([a-z0-9-]+)\.(wd\d+)\.myworkdayjobs\.com\/(?:[a-z]{2}-[A-Z]{2}\/)?([A-Za-z0-9_-]+)/],
  ['bz', /([a-z0-9-]+)\.breezy\.hr/i],
  ['hb', /([a-z0-9-]+)\.careers\.hibob\.com/i],
  ['jz', /([a-z0-9-]+)\.applytojob\.com/i],
  ['jv', /jobs\.jobvite\.com\/(?!careers)([a-z0-9-]+)\/(?:jobs?|search)/i],
  ['cm', /comeet\.(?:com|co)\/jobs\/([A-Za-z0-9_.-]+\/[0-9A-F]{2}\.[0-9A-F]{3,})/i],
  ['wk', /apply\.workable\.com\/(?:api\/v\d\/(?:widget\/)?accounts\/)?(?!api\/|j\/)([a-z0-9-]+)/i],
  ['wk', /\/\/(?!www\.|apply\.|jobs\.)([a-z0-9-]+)\.workable\.com/i],
  ['bh', /([a-z0-9-]+)\.bamboohr\.com/i],
  ['rp', /ats\.rippling\.com\/(?:api\/v\d\/board\/)?([a-z0-9_-]+)/i],
  ['rp', /api\.rippling\.com\/platform\/api\/ats\/v1\/board\/([a-z0-9_-]+)/i],
  ['rc', /([a-z0-9-]+)\.recruitee\.com/i],
  ['tt', /\/\/(?!www\.|app\.|tt\.|assets|images|scripts|api\.|career\.)([a-z0-9-]+)\.teamtailor\.com/i],
  ['ps', /([a-z0-9-]+)\.jobs\.personio\.(?:de|com)/i],
  ['oc', /([a-z0-9-]+\.fa\.(?:[a-z0-9-]+\.)*oraclecloud\.com)\/hcmUI\/CandidateExperience\/[a-z]{2}(?:-[A-Z]{2})?\/sites\/([A-Za-z0-9_]+)/],
];
function detectSources(text) {
  const found = [];
  for (const [t, re] of DETECT) {
    const m = text.match(re);
    if (!m) continue;
    if (t === 'gheu') found.push({ t: 'gh', a: m[1] });
    else if (t === 'oc') found.push({ t, a: `${m[1]}/${m[2]}` });
    else if (t === 'wd') found.push({ t, a: `${m[1]}.${m[2]}.myworkdayjobs.com/${m[1]}/${m[3]}` });
    else if (t === 'gh' && /^(embed|v1|jobs)$/i.test(m[1])) continue;
    else found.push({ t, a: m[1] });
  }
  // Comeet embedded in the company's own site (WordPress plugin: var comeetvar = {"comeet_token":..,"comeet_uid":..})
  const uid = text.match(/(?:comeet_uid|company[-_]?uid)["'\s]*[:=]\s*["']([0-9A-F]{2}\.[0-9A-F]{3,})["']/i);
  const tok = text.match(/comeet_token["'\s]*[:=]\s*["']([0-9A-F]{16,})["']/i) || text.match(/token["'\s]*[:=]\s*["']([0-9A-F]{16,})["']/i);
  if (uid && tok) found.unshift({ t: 'cma', a: `${uid[1]}/${tok[1]}` });
  // Teamtailor career site on the company's own domain (assets come from teamtailor-cdn)
  // a Getro job board (VC portfolio boards) on any host
  if (/__NEXT_DATA__/.test(text) && /getro/i.test(text) && !found.some(f => f.t === 'getro')) { const h = (text.match(/^https?:\/\/([^\/\s]+)/) || [])[1]; if (h) found.push({ t: 'getro', a: h }); }
  if (/teamtailor-cdn\.com/i.test(text) && !found.some(f => f.t === 'tt')) { const h = (text.match(/^https?:\/\/([^\/\s]+)/) || [])[1]; if (h) found.push({ t: 'tt', a: h }); }
  const api = text.match(/careers-api\/2\.0\/company\/([0-9A-F]{2}\.[0-9A-F]{3,})\/positions[^"'\s]*?[?&]token=([0-9A-F]{16,})/i);
  if (api) found.unshift({ t: 'cma', a: `${api[1]}/${api[2]}` });
  return found;
}
async function tryList(src, B, ctx) {
  return SOURCES[src.t].list(src.a, B, ctx);
}
async function discover(co, B, log, ctx) {
  const tried = [];
  const t0 = B.timeouts;
  const attempt = async (src) => {
    if (B.timeouts > t0) return null; // this company's site is too slow — don't spend the run on it
    if (tried.some(x => x.t === src.t && x.a === src.a)) return null;
    tried.push(src);
    try { const jobs = await tryList(src, B, ctx); return { src, jobs }; }
    catch (e) { if (e.message === 'BUDGET') throw e; log.push(`${src.t}:${src.a} → ${e.message}`); return null; }
  };
  if (co.h) {
    const [t, ...rest] = co.h.split(':');
    const r = await attempt({ t, a: rest.join(':') || '-' });
    if (r) return r;
  }
  try {
    const res = await B.fetch(co.u);
    const html = (await res.text()).slice(0, (globalThis.process && process.env.GITHUB_ACTIONS) ? 1500000 : 250000);
    let cands = detectSources(res.url + '\n' + html);
    if (!cands.length && B.left > 8) { // homepage? follow its careers/jobs link once
      const base = new URL(res.url || co.u);
      const link = [...html.matchAll(/href=["']([^"'#]+)["']/gi)].map(m => m[1]).find(h => /(careers?|jobs|join-us|joinus|positions|open-roles|work-with-us)(\/|$|\?|\.html)/i.test(h) && !/linkedin|facebook|twitter|instagram/i.test(h));
      if (link) {
        try {
          const u2 = new URL(link, base).href;
          const r2 = await B.fetch(u2, { headers: { Accept: 'text/html' } });
          const h2 = (await r2.text()).slice(0, (globalThis.process && process.env.GITHUB_ACTIONS) ? 1500000 : 250000);
          cands = detectSources(r2.url + '\n' + h2);
          if (!cands.length) log.push(`careers link ${u2}: no ATS found`);
        } catch (e) { if (e.message === 'BUDGET') throw e; }
      }
    }
    for (const c of cands.slice(0, 3)) { const r = await attempt(c); if (r) return r; }
    if (!cands.length) {
      // diagnostics: which outside hosts does the page point to (an unknown ATS shows up here)
      let hosts = [];
      try {
        const own = new URL(res.url || co.u).hostname.replace(/^www\./, '');
        const all = Array.from(html.matchAll(/(?:src|href|action)=["'](https?:\/\/[^"'\/]+)/gi), m => m[1].replace(/^https?:\/\/(www\.)?/, ''));
        hosts = [...new Set(all)].filter(h => !h.endsWith(own) && !/google|gstatic|facebook|linkedin|twitter|x\.com|instagram|youtube|cloudflare|jsdelivr|unpkg|fonts|wp\.com|gravatar|hotjar|hubspot|cookie|onetrust|w\.org|schema\.org|apple\.com|vimeo|tiktok/i.test(h)).slice(0, 10);
      } catch (e) { }
      log.push(`careers page: no ATS found (HTTP ${res.status}, ${String(res.url || co.u).slice(0, 90)}, ${html.length}b) hosts: ${hosts.join(' ')}`);
    }
  } catch (e) { if (e.message === 'BUDGET') throw e; log.push(`careers page → ${e.message}`); }
  const base = slugify(co.n.split(/[\/(]/)[0]);
  // last resort: guess the company's board by its name. Breezy answers an empty list for any name, so it is not guessed;
  // a guessed board counts only if it actually lists jobs (an empty board under a guessed name is usually someone else's or nobody's).
  for (const src of [{ t: 'gh', a: base }, { t: 'lv', a: base }, { t: 'ab', a: base }, { t: 'rc', a: base }]) {
    if (B.left < 2) break;
    const r = await attempt(src);
    if (r && r.jobs.length) return r;
    if (r) log.push(`${src.t}:${src.a} → empty board (guessed name, not used)`);
  }
  return null;
}
