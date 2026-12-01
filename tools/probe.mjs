// one-off diagnostics run by .github/workflows/probe.yml
import { chromium } from 'playwright';
const host = 'paloaltonetworks.wd5.myworkdayjobs.com', tenant = 'paloaltonetworks', site = 'panwexternalcareers';
const b = await chromium.launch();
const c = await b.newContext({ locale: 'en-US', userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36' });
const p = await c.newPage();
const r = await p.goto(`https://${host}/${site}`, { waitUntil: 'domcontentloaded', timeout: 30000 }).catch(e => null);
console.log('page', r && r.status());
await p.waitForTimeout(8000);
console.log('title', await p.title());
const out = await p.evaluate(async (u) => { const r = await fetch(u, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify({ appliedFacets: {}, limit: 20, offset: 0, searchText: 'program manager Israel' }) }); const t = await r.text(); return r.status + ' ' + t.slice(0, 200); }, `https://${host}/wday/cxs/${tenant}/${site}/jobs`).catch(e => 'err ' + e.message);
console.log('api', out);
await b.close();
