// one-off diagnostics run by .github/workflows/probe.yml
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36';
const host = 'paloaltonetworks.wd5.myworkdayjobs.com', tenant = 'paloaltonetworks', site = 'panwexternalcareers';
const api = `https://${host}/wday/cxs/${tenant}/${site}/jobs`;
const body = JSON.stringify({ appliedFacets: {}, limit: 20, offset: 0, searchText: 'program manager Israel' });
const variants = {
  bare: { 'Content-Type': 'application/json' },
  ua: { 'Content-Type': 'application/json', 'User-Agent': UA, Accept: 'application/json' },
  full: { 'Content-Type': 'application/json', 'User-Agent': UA, Accept: 'application/json', 'Accept-Language': 'en-US', Origin: `https://${host}`, Referer: `https://${host}/${site}` },
};
for (const [k, h] of Object.entries(variants)) {
  const r = await fetch(api, { method: 'POST', headers: h, body });
  const t = await r.text();
  console.log(k, r.status, r.headers.get('retry-after'), r.headers.get('server'), t.slice(0, 150).replace(/\s+/g, ' '));
  await new Promise(z => setTimeout(z, 3000));
}
const g = await fetch(`https://${host}/${site}`, { headers: { 'User-Agent': UA } });
console.log('page', g.status, (await g.text()).length);
