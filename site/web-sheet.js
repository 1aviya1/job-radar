// Applications tracking sheet for the public site (GitHub Pages + Firebase), inlined into docs/index.html by build-web.mjs.
// Each signed-in user either picks their own Google Sheet (Google Picker) or lets the site create one from a template.
// Google access uses the drive.file scope only: the site can open just the files the user picked or the site created,
// so Google shows no "unverified app" warning. A sheet the user picked is only read; a sheet the site created also
// gets a row whenever the user marks a job "הגשתי". The rows are cached in Firestore (users/<uid>/docs/sheet).
// Google access tokens last an hour: with a fresh token the page re-reads the sheet; otherwise it shows the cached rows
// and "רענון מהגיליון" asks Google again (a quick popup).
// One-time setup in the Firebase project's Google Cloud console: enable "Google Sheets API" and "Google Picker API",
// and allow both on the browser API key if that key has API restrictions.
window.jrSheet = (() => {
  const SCOPE = 'https://www.googleapis.com/auth/drive.file', API = 'https://sheets.googleapis.com/v4/spreadsheets';
  // the template sheet is in English
  const TAB = 'Applications', HEAD = ['Company', 'Role', 'Date applied', 'Status', 'Last update', 'Job link', 'Notes'];
  const STATUSES = ['Applied', 'No response', 'In process', 'Interview', 'Home assignment', 'Offer', 'Rejected', 'Position closed'];
  let S = null, loaded = false, busy = '', msg = '', sure = false;
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const draw = () => { if (window.jrRender) window.jrRender(); };
  const setRows = v => { if (window.jrRows) window.jrRows(v); else window.jrRowsInit = v; };
  const store = () => window.jrStore('sheet');
  const save = () => store().set(S || {}).catch(() => { });
  const fmtD = d => String(d.getDate()).padStart(2, '0') + '/' + String(d.getMonth() + 1).padStart(2, '0') + '/' + d.getFullYear();
  const norm = s => String(s || '').toLowerCase().replace(/[^a-z0-9א-ת]+/g, ' ').trim();
  const tokGet = () => { try { const x = JSON.parse(sessionStorage.getItem('jr_gtok') || 'null'); return x && x.exp > Date.now() ? x.t : ''; } catch (e) { return ''; } };
  const tokDrop = () => { try { sessionStorage.removeItem('jr_gtok'); } catch (e) { } };

  // a Google access token for drive.file; asks Google (popup) only when interactive
  async function token(interactive) {
    let t = tokGet(); if (t || !interactive) return t;
    const p = new firebase.auth.GoogleAuthProvider(); p.addScope(SCOPE);
    if (fbUser.email) p.setCustomParameters({ login_hint: fbUser.email });
    const r = await fbUser.reauthenticateWithPopup(p);
    t = r && r.credential && r.credential.accessToken; if (!t) throw { code: 'no_token' };
    try { sessionStorage.setItem('jr_gtok', JSON.stringify({ t, exp: Date.now() + 50 * 60e3 })); } catch (e) { }
    return t;
  }
  async function api(t, path, opt) {
    const r = await fetch(path.startsWith('http') ? path : API + '/' + path, { ...(opt || {}), headers: { Authorization: 'Bearer ' + t, 'Content-Type': 'application/json' } });
    if (r.status === 401) { tokDrop(); throw { code: 'auth' }; }
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw { code: r.status, msg: (d.error && d.error.message) || '' };
    return d;
  }
  function errText(e) {
    const m = String(e && (e.msg || e.message) || '');
    if (/has not been used|is disabled|SERVICE_DISABLED/i.test(m)) return 'השירות של Google Sheets עוד לא הופעל באתר. נסו שוב מאוחר יותר.';
    if (e && (e.code === 403 || e.code === 404)) return 'אין לאתר גישה לקובץ הזה. חברו אותו מחדש דרך "יש לי קובץ מעקב".';
    return 'משהו השתבש (' + esc(String(e && e.code || 'שגיאה')).slice(0, 40) + '). נסו שוב.';
  }
  const quiet = e => e && /popup-closed|cancelled-popup|user-cancelled/.test(String(e.code || ''));

  // reads every tab (up to 8) once and keeps the one that looks like an applications list
  async function read(t) {
    const meta = await api(t, S.id + '?fields=properties.title,sheets.properties.title');
    const tabs = (meta.sheets || []).map(x => x.properties.title).slice(0, 8);
    if (!tabs.length) throw { code: 'empty' };
    const q = tabs.map(x => 'ranges=' + encodeURIComponent("'" + x.replace(/'/g, "''") + "'!A1:L1000")).join('&');
    const d = await api(t, S.id + '/values:batchGet?' + q);
    const H = /חברה|company|employer|תפקיד|role|position|title|סטטוס|status|תאריך|date/i;
    let bi = 0, bs = -1;
    (d.valueRanges || []).forEach((vr, i) => {
      const v = vr.values || [];
      let sc = Math.max(0, ...v.slice(0, 5).map(r => (r || []).filter(x => H.test(String(x))).length)) * 10 + Math.min(v.length, 500) / 100;
      if (/מעקב|הגשות|applications|tracking|jobs/i.test(tabs[i])) sc += 5;
      if (tabs[i] === S.tab) sc += 3;
      if (sc > bs) { bs = sc; bi = i; }
    });
    const vals = ((d.valueRanges || [])[bi] || {}).values || [];
    S = { ...S, name: (meta.properties && meta.properties.title) || S.name, tab: tabs[bi], rows: vals.slice(0, 1000), at: Date.now() };
  }
  // rows added with "הגשתי" while there was no Google token wait in S.pending
  // dedupe: true right after read() (S.rows is then the sheet itself), so rows someone already typed are not added twice
  async function flush(t, dedupe) {
    const P = (S.pending || []).filter(r => !dedupe || !(S.rows || []).some(x => norm(x[0]) === norm(r[0]) && norm(x[1]) === norm(r[1])));
    if (P.length) await api(t, S.id + '/values/' + encodeURIComponent("'" + S.tab.replace(/'/g, "''") + "'!A:G") + ':append?valueInputOption=USER_ENTERED&insertDataOption=INSERT_ROWS', { method: 'POST', body: JSON.stringify({ values: P }) });
    S = { ...S, pending: [] };
  }
  async function refresh(interactive) {
    if (!S || !S.id) return;
    const t = await token(interactive); if (!t) return;
    busy = 'מעדכן מהגיליון…'; draw();
    try { if (S.mine && (S.pending || []).length) { await read(t); await flush(t, true); } await read(t); msg = ''; await save(); setRows(S.rows); }
    finally { busy = ''; draw(); }
  }

  function loadPicker() {
    return new Promise((res, rej) => {
      const go = () => window.gapi.load('picker', { callback: res, onerror: rej });
      if (window.gapi) return go();
      const s = document.createElement('script'); s.src = 'https://apis.google.com/js/api.js'; s.onload = go; s.onerror = rej; document.head.appendChild(s);
    });
  }
  async function pick() {
    const t = await token(true); await loadPicker();
    const c = window.JR_FIREBASE || {};
    const f = await new Promise(res => {
      const view = new google.picker.DocsView(google.picker.ViewId.SPREADSHEETS).setMode(google.picker.DocsViewMode.LIST);
      new google.picker.PickerBuilder().addView(view).setOAuthToken(t).setDeveloperKey(c.apiKey).setAppId(c.messagingSenderId)
        .setLocale('iw').setTitle('בחרו את קובץ המעקב שלכם')
        .setCallback(d => { if (d.action === google.picker.Action.PICKED) res(d.docs[0]); else if (d.action === google.picker.Action.CANCEL) res(null); })
        .build().setVisible(true);
    });
    if (!f) return;
    S = { id: f.id, name: f.name, tab: '', mine: false, rows: [], pending: [], at: 0 };
    busy = 'קורא את הגיליון…'; draw();
    try { await read(t); await save(); setRows(S.rows); msg = parseCount() ? '' : 'הגיליון חובר, אבל לא מצאתי בו שורות של הגשות. ודאו שיש בו עמודה בשם "חברה" או "Company".'; }
    finally { busy = ''; draw(); }
  }
  const parseCount = () => (S.rows || []).length > 1;

  async function create() {
    const t = await token(true);
    busy = 'יוצר את הגיליון ב-Drive שלכם…'; draw();
    try {
      const today = fmtD(new Date());
      const str = v => ({ userEnteredValue: { stringValue: v } });
      const head = { values: HEAD.map(h => ({ ...str(h), userEnteredFormat: { textFormat: { bold: true, foregroundColor: { red: 1, green: 1, blue: 1 } }, backgroundColor: { red: 0.13, green: 0.42, blue: 0.34 }, horizontalAlignment: 'CENTER', verticalAlignment: 'MIDDLE' } })) };
      const ex = ['Example Company (delete me)', 'Program Manager', today, 'Applied', today, 'https://www.linkedin.com/jobs/', 'Example row showing how to fill in the sheet. You can delete it.'];
      const sp = await api(t, API, { method: 'POST', body: JSON.stringify({
        properties: { title: 'Job Applications – Job Radar', locale: 'en_GB', timeZone: 'Asia/Jerusalem' },
        sheets: [{ properties: { title: TAB, rightToLeft: false, gridProperties: { frozenRowCount: 1, rowCount: 1000, columnCount: HEAD.length } },
          data: [{ startRow: 0, startColumn: 0, rowData: [head, { values: ex.map(str) }] }] }],
      }) });
      const sid = sp.sheets[0].properties.sheetId;
      const rng = (c0, c1) => ({ sheetId: sid, startRowIndex: 1, endRowIndex: 1000, startColumnIndex: c0, endColumnIndex: c1 });
      const width = (c, px) => ({ updateDimensionProperties: { range: { sheetId: sid, dimension: 'COLUMNS', startIndex: c, endIndex: c + 1 }, properties: { pixelSize: px }, fields: 'pixelSize' } });
      const color = (text, r, g, b) => ({ addConditionalFormatRule: { index: 0, rule: { ranges: [rng(3, 4)], booleanRule: { condition: { type: 'TEXT_EQ', values: [{ userEnteredValue: text }] }, format: { backgroundColor: { red: r, green: g, blue: b } } } } } });
      await api(t, sp.spreadsheetId + ':batchUpdate', { method: 'POST', body: JSON.stringify({ requests: [
        { setDataValidation: { range: rng(3, 4), rule: { condition: { type: 'ONE_OF_LIST', values: STATUSES.map(v => ({ userEnteredValue: v })) }, showCustomUi: true, strict: false } } },
        { repeatCell: { range: rng(2, 3), cell: { userEnteredFormat: { numberFormat: { type: 'DATE', pattern: 'dd/mm/yyyy' } } }, fields: 'userEnteredFormat.numberFormat' } },
        { repeatCell: { range: rng(4, 5), cell: { userEnteredFormat: { numberFormat: { type: 'DATE', pattern: 'dd/mm/yyyy' } } }, fields: 'userEnteredFormat.numberFormat' } },
        { updateDimensionProperties: { range: { sheetId: sid, dimension: 'ROWS', startIndex: 0, endIndex: 1 }, properties: { pixelSize: 36 }, fields: 'pixelSize' } },
        width(0, 170), width(1, 220), width(2, 110), width(3, 130), width(4, 110), width(5, 260), width(6, 300),
        color('Offer', 0.72, 0.88, 0.75), color('Interview', 1, 0.93, 0.7), color('Home assignment', 1, 0.93, 0.7), color('In process', 1, 0.93, 0.7),
        color('Rejected', 0.96, 0.8, 0.8), color('Position closed', 0.9, 0.9, 0.9),
      ] }) });
      S = { id: sp.spreadsheetId, name: 'Job Applications – Job Radar', tab: TAB, mine: true, rows: [HEAD, ex], pending: [], at: Date.now() };
      await save(); setRows(S.rows);
      msg = 'הגיליון נוצר ב-Drive שלכם ✓ מעכשיו כל לחיצה על "הגשתי" במשרה מוסיפה אליו שורה.';
    } finally { busy = ''; draw(); }
  }

  // "הגשתי" on a job: adds a row to a sheet the site created (never to a sheet the user picked)
  function applied(j) {
    if (!S || !S.id || !S.mine || !j) return;
    if (window.jrAppFor && (window.jrAppFor(j) || {}).same) return;
    const d = fmtD(new Date()), row = [j.c || '', j.t || '', d, 'Applied', d, /^https:\/\//.test(j.u || '') ? j.u : '', ''];
    S = { ...S, rows: [...((S.rows || []).length ? S.rows : [HEAD]), row], pending: [...(S.pending || []), row] };
    setRows(S.rows); save();
    const t = tokGet(); if (!t) return;
    flush(t).then(save).catch(() => { });
  }

  function head(n) {
    const box = h => '<div class="jsbox">' + h + (busy ? '<p class="jsm">' + esc(busy) + '</p>' : '') + (msg ? '<p class="jsm">' + msg + '</p>' : '') + '</div>';
    if (!fbOn) return '<div class="empty">חיבור קובץ מעקב דורש התחברות עם Google, וזה לא זמין כרגע.</div>';
    if (!fbUser) return box('<b>מעקב הגשות</b><p>התחברו עם Google (בכפתור למעלה) כדי לחבר את קובץ המעקב שלכם או ליצור אחד חדש.</p>');
    if (!loaded) return '<div class="empty">טוען…</div>';
    if (!S || !S.id) return box('<b>חיבור קובץ מעקב הגשות</b><p>אחרי החיבור, משרות שכבר הגשתם אליהן יסומנו "הגשתי", וכאן תראו את כל ההגשות לפי סטטוס.</p>' +
      '<div class="jsb"><button type="button" class="g" id="jsPick"' + (busy ? ' disabled' : '') + '>יש לי קובץ מעקב</button><button type="button" id="jsNew"' + (busy ? ' disabled' : '') + '>צרו לי קובץ מעקב</button></div>' +
      '<p class="hint"><b>יש לי קובץ מעקב:</b> נפתח חלון של Google Drive ובוחרים את הגיליון (Google Sheets). האתר מקבל גישה רק לקובץ שבחרתם, ורק קורא ממנו.<br>' +
      '<b>צרו לי קובץ מעקב:</b> נוצר גיליון חדש באנגלית ב-Drive שלכם, עם עמודות מוכנות ורשימת סטטוסים, וכל לחיצה על "הגשתי" במשרה מוסיפה אליו שורה.</p>');
    const pend = (S.pending || []).length;
    const when = S.at ? new Date(S.at).toLocaleString('he-IL', { dateStyle: 'short', timeStyle: 'short' }) : '';
    return box('<div class="jsh">📄 <a href="https://docs.google.com/spreadsheets/d/' + encodeURIComponent(S.id) + '/edit" target="_blank" rel="noopener">' + esc(S.name || 'קובץ המעקב') + '</a>' +
      (when ? '<span>עודכן ' + esc(when) + '</span>' : '') +
      '<button type="button" id="jsRef"' + (busy ? ' disabled' : '') + '>🔄 רענון מהגיליון</button><button type="button" id="jsOff">' + (sure ? 'לחיצה נוספת מנתקת' : 'ניתוק') + '</button></div>' +
      (pend ? '<p class="hint">' + pend + ' שורות ממתינות להוספה לגיליון. לחיצה על "רענון מהגיליון" תוסיף אותן.</p>' : '') +
      (S.mine ? '<p class="hint">לחיצה על "הגשתי" במשרה מוסיפה שורה לגיליון הזה. שינויי סטטוס עושים בגיליון עצמו.</p>' : '')) +
      (n ? '' : '<div class="empty">אין עדיין הגשות בגיליון.</div>');
  }

  document.addEventListener('click', async e => {
    const b = e.target.closest && e.target.closest('#jsPick,#jsNew,#jsRef,#jsOff'); if (!b || b.disabled) return;
    if (b.id !== 'jsOff') sure = false;
    try {
      msg = '';
      if (b.id === 'jsPick') await pick();
      else if (b.id === 'jsNew') await create();
      else if (b.id === 'jsRef') await refresh(true);
      else if (b.id === 'jsOff') { if (!sure) { sure = true; draw(); return; } sure = false; S = null; await save(); setRows(null); }
    } catch (err) { busy = ''; if (!quiet(err)) msg = errText(err); }
    draw();
  });

  // start: the cached rows right away, then a quiet re-read if this tab still has a Google token
  authReady.then(async () => {
    if (!fbOn || !fbUser) { loaded = true; draw(); return; }
    try { const s = await store().get(); const d = s.exists ? s.data() : null; S = d && d.id ? d : null; } catch (e) { S = null; }
    loaded = true; if (S && S.rows) setRows(S.rows); draw();
    if (S && tokGet()) refresh(false).catch(() => { });
  });
  return { head, applied };
})();
