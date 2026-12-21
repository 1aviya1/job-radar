// Builds the standalone website (GitHub Pages, folder /docs) from the master page.
//   node site/build-web.mjs
// Output: docs/index.html (page), docs/all.json + docs/meta.json (from data/all.json), (no community list: it stays on the private site),
//         docs/config.js (created once: paste the Firebase web config there).
// Sign-in is Google through Firebase Auth; each user's profile, CV and marks are stored in Firestore under users/<uid>/docs/<name>.
// Without a Firebase config the page still works and keeps everything in the visitor's browser.
import fs from 'node:fs';
const here = (p) => new URL(p, import.meta.url);
let s = fs.readFileSync(here('./index.html'), 'utf8');
function rep(a, b, n = 1) {
  const c = s.split(a).length - 1;
  if (c !== n) throw new Error(`build-web: expected ${n} match(es) of «${a.slice(0, 50)}», found ${c}`);
  s = s.split(a).join(b);
}
rep('claude.use(', 'jrUse(', 5);
rep("fetch('/_blob/'+encodeURIComponent(allId))", "fetch('all.json')");
rep('<title>Job Radar</title>', '<title>Job Radar Israel</title>');
const head = `<script src="config.js"></script>
<script src="https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js"></script>
<script src="https://www.gstatic.com/firebasejs/10.12.2/firebase-auth-compat.js"></script>
<script src="https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore-compat.js"></script>
<style>.authbar{max-width:880px;margin:0 auto;padding:10px max(5vw,16px) 0;display:flex;gap:10px;align-items:center;flex-wrap:wrap;font-size:14px;color:var(--mute)}.authbar button{min-height:40px;border-radius:999px;border:1px solid var(--line);background:var(--card);color:var(--ink);padding:4px 16px;font:500 14px Heebo,sans-serif;cursor:pointer}.authbar .g{background:var(--green);border-color:var(--green);color:#fff}.jsbox{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:14px 16px;margin:10px 0}.jsbox p{margin:8px 0}.jsb{display:flex;gap:10px;flex-wrap:wrap;margin:12px 0}.jsb button,.jsh button{min-height:44px;border-radius:999px;border:1px solid var(--line);background:var(--card);color:var(--ink);padding:6px 18px;font:500 15px Heebo,sans-serif;cursor:pointer}.jsb .g{background:var(--green);border-color:var(--green);color:#fff}.jsb button:disabled,.jsh button:disabled{opacity:.6;cursor:default}.jsh{display:flex;gap:10px;align-items:center;flex-wrap:wrap}.jsh span{color:var(--mute);font-size:14px}.jsm{font-weight:500}.jsag{margin-top:12px;border-top:1px solid var(--line);padding-top:10px}.jsag summary{cursor:pointer;font-weight:500;min-height:32px}.jsag ol{padding-inline-start:20px;margin:6px 0}.jsag li{margin:4px 0}</style>
</head>`;
rep('</head>', head);
// the community sheet is private to Aviya's site: never put its ID on the public page
rep("const COMM_SHEET=''", "const COMM_SHEET=''");
const shim = `<script>
// standalone site: jobs and meta are files next to the page (the community list stays on Aviya's private site only); sign-in (Google, Firebase) is optional and keeps the profile per user
const jrStatic={'feed/meta':'meta.json','feed/referrals':'referrals.json'};
const jrDb={doc:p=>({get:async()=>{const f=jrStatic[p];if(!f)return{exists:false,data:()=>({})};try{const r=await fetch(f);if(!r.ok)throw 0;const d=await r.json();return{exists:true,data:()=>d}}catch(e){return{exists:false,data:()=>({})}}},
  onSnapshot:(cb,err)=>{const f=jrStatic[p];if(!f){setTimeout(()=>cb({exists:false,data:()=>({}),metadata:{}}),0);return()=>{}}
    fetch(f).then(r=>{if(!r.ok)throw 0;return r.json()}).then(d=>cb({exists:true,data:()=>d,metadata:{fromCache:false}})).catch(()=>{if(err)err({code:'load'})});return()=>{}},
  set:async()=>{throw{code:'read_only'}}}),collection:()=>({onSnapshot:()=>()=>{}})};
let fbUser=null,fdb=null,fbOn=false;
const authReady=(async()=>{const c=window.JR_FIREBASE;if(!c||!c.apiKey||!window.firebase)return;
  try{firebase.initializeApp(c);fdb=firebase.firestore();fbOn=true;await new Promise(res=>{let un=null,done=false;un=firebase.auth().onAuthStateChanged(u=>{fbUser=u;if(!done){done=true;res();if(un)un()}})})}catch(e){fbOn=false}})();
const jrUse=async n=>{if(n==='db')return jrDb;if(n==='user'){await authReady;return{isOwner:async()=>false,id:async()=>fbUser?fbUser.uid:'public'}}return null};
const lsRead=k=>{try{const v=localStorage.getItem(k);return v?JSON.parse(v):null}catch(e){return null}};
window.jrStore=n=>{const lk='jr_u_public_'+n,ref=()=>fdb.doc('users/'+fbUser.uid+'/docs/'+n);
  const read=async()=>{if(!fbOn||!fbUser)return lsRead(lk);const s=await ref().get();if(s.exists){try{return JSON.parse(s.data().json)}catch(e){return null}}
    const l=lsRead(lk);if(l){ref().set({json:JSON.stringify(l),at:Date.now()}).catch(()=>{})}return l};
  const snap=v=>({exists:!!v,data:()=>v||{},metadata:{fromCache:false,hasPendingWrites:false}});
  return{set:async d=>{if(fbOn&&fbUser){await ref().set({json:JSON.stringify(d),at:Date.now()})}else{try{localStorage.setItem(lk,JSON.stringify(d))}catch(e){throw{code:'storage'}}}},
    get:async()=>snap(await read().catch(()=>lsRead(lk))),onSnapshot:cb=>{read().catch(()=>lsRead(lk)).then(v=>cb(snap(v)));return()=>{}}}};
addEventListener('DOMContentLoaded',async()=>{await authReady;if(!fbOn)return;const bar=document.createElement('div');bar.className='authbar';
  const row=document.querySelector('.prow');row.parentNode.insertBefore(bar,row);
  const draw=()=>{bar.innerHTML=fbUser?'<span>מחוברים כ-'+(fbUser.displayName||fbUser.email||'')+' · הפרופיל והסימונים נשמרים בחשבון</span><button type="button" id="jrOut">התנתקות</button>':'<span>התחברו כדי לשמור את הפרופיל והסימונים בכל מכשיר.</span><button type="button" class="g" id="jrIn">התחברות עם Google</button>';
    const i=document.getElementById('jrIn'),o=document.getElementById('jrOut');
    if(i)i.onclick=async()=>{try{await firebase.auth().signInWithPopup(new firebase.auth.GoogleAuthProvider());location.reload()}catch(e){bar.insertAdjacentHTML('beforeend','<span>ההתחברות לא הצליחה. נסו שוב.</span>')}};
    if(o)o.onclick=async()=>{try{sessionStorage.removeItem('jr_gtok')}catch(e){}await firebase.auth().signOut();location.reload()}};
  draw()});
</script>
`;
// the applications tracking sheet (connect your own Google Sheet or create one from the template): site/web-sheet.js
const sheetJs = fs.readFileSync(here('./web-sheet.js'), 'utf8');
// LinkedIn jobs (saved to docs/linkedin.json by the "Job Radar – LinkedIn" task on Aviya's computer), merged once the page is ready
const liJs = `(function(){let n=0;const go=()=>{if(!window.jrSetLI){if(++n<60)setTimeout(go,500);return}fetch('linkedin.json?'+Date.now()).then(r=>r.ok?r.json():null).then(d=>{if(d&&d.jobs)window.jrSetLI(d.jobs)}).catch(()=>{})};go()})();`;
rep('<script>\n{\nconst $=', shim + '<script>\n' + sheetJs + '\n' + liJs + '</script>\n<script>\n{\nconst $=');
rep('כל לילה נסרקות כל המשרות', 'ההתחברות אופציונלית: בלי התחברות הקורות חיים, התפקידים והסימונים נשמרים רק בדפדפן הזה; עם התחברות הם נשמרים בחשבון שלכם בכל מכשיר.</p><p class="hint">כל לילה נסרקות כל המשרות');
fs.mkdirSync(here('../docs/'), { recursive: true });
fs.writeFileSync(here('../docs/index.html'), s);
fs.copyFileSync(here('./i18n.js'), here('../docs/i18n.js')); // language switch (English by default, Hebrew on request)
// data files
const all = JSON.parse(fs.readFileSync(here('../data/all.json'), 'utf8'));
fs.copyFileSync(here('../data/all.json'), here('../docs/all.json'));
const st = all.status || {};
fs.writeFileSync(here('../docs/meta.json'), JSON.stringify({ at: Date.parse(all.at) || Date.now(), count: (all.jobs || []).length, status: st, note: st.ok ? `${st.ok}/${st.total} מקורות` : '', all: { id: 'all' } }));
// the community list is private (Aviya's artifact only): never publish it on the public site
try { fs.unlinkSync(here('../docs/community.json')); } catch (e) { }
if (!fs.existsSync(here('../docs/config.js'))) fs.writeFileSync(here('../docs/config.js'), `// Paste the Firebase web app config here (Firebase console > Project settings > Your apps). Empty = no sign-in, data stays in the browser.
window.JR_FIREBASE = null;
// window.JR_FIREBASE = { apiKey: "...", authDomain: "...firebaseapp.com", projectId: "...", appId: "..." };
`);
console.log('built docs/ (', s.length, 'bytes page,', (all.jobs || []).length, 'jobs )');
// referral networks (Ofir's bot, SeekRefer) — refreshed by every scan
try { fs.copyFileSync(here('../data/referrals.json'), here('../docs/referrals.json')); } catch (e) { }
// scan status page (linked from the "company sites read OK" counter on both sites)
try { fs.copyFileSync(here('../data/status.json'), here('../docs/status.json')); } catch (e) { }
fs.copyFileSync(here('./status.html'), here('../docs/status.html'));
if (!fs.existsSync(here('../docs/linkedin.json'))) fs.writeFileSync(here('../docs/linkedin.json'), JSON.stringify({ at: 0, jobs: [] }));
