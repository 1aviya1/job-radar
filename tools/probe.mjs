// temporary diagnostics: what Getro board pages expose (run by .github/workflows/probe.yml)
const hosts = ['jobs.tlv.partners', 'careers.viola-group.com', 'jobs.av.vc', 'careers.elronventures.com'];
for (const h of hosts) {
  try {
    const r = await fetch(`https://${h}/jobs?q=Israel`, { headers: { 'User-Agent': 'Mozilla/5.0', Accept: 'text/html' } });
    const html = await r.text();
    const i = html.indexOf('id="__NEXT_DATA__"');
    console.log('==', h, r.status, html.length, 'nextdata at', i);
    if (i < 0) continue;
    const st = html.indexOf('>', i) + 1, en = html.indexOf('</script>', st);
    const d = JSON.parse(html.slice(st, en));
    const pp = d.props?.pageProps || {};
    console.log(' pageProps keys:', Object.keys(pp).join(','));
    const s = JSON.stringify(d);
    for (const k of ['"network"', '"collection', 'collectionId', 'networkId', '"total', '"count', 'getro.com/api']) {
      let p = -1, n = 0; while ((p = s.indexOf(k, p + 1)) >= 0 && n < 3) { console.log('  ', k, '→', s.slice(p, p + 160)); n++; }
    }
  } catch (e) { console.log(h, 'ERR', e.message); }
}
// the API page size and total
const r = await fetch('https://api.getro.com/api/v2/collections/6263/search/jobs', { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json', Origin: 'https://careers.viola-group.com' }, body: JSON.stringify({ hitsPerPage: 100, page: 1, filters: '', query: 'Israel' }) });
const j = await r.json(); const R = j.results || j;
console.log('API page1', r.status, Object.keys(j).join(','), '| results keys', Object.keys(R).join(','), '| jobs', (R.jobs || []).length, '| count', R.count ?? j.count ?? R.total ?? j.meta);
