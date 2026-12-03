// Builds the public (no sign-in) page from the master page.
//   node site/build-public.mjs   ->  site/public/index.html
// site/index.html is the MASTER: it is what runs in the owner's private artifact (claude.ai, 5cfb2f23-…).
// The public artifact (Y7t7zAuMt2EEcXHg9WAFs1) is generated from it: jobs, meta and community are files next to the page
// and every visitor's profile/CV/marks live in their own browser. Edit site/index.html only, then rebuild.
import fs from 'node:fs';
let s = fs.readFileSync(new URL('./index.html', import.meta.url), 'utf8');
function rep(a, b, n = 1) {
  const c = s.split(a).length - 1;
  if (c !== n) throw new Error(`build-public: expected ${n} match(es) of «${a.slice(0, 50)}», found ${c}`);
  s = s.split(a).join(b);
}
rep('claude.use(', 'jrUse(', 5);
rep("fetch('/_blob/'+encodeURIComponent(allId))", "fetch('all.json')");
rep('<title>Job Radar</title>', '<title>Job Radar Israel</title>');
const shim = `<script>
// public page: no sign-in and no server writes — jobs and the community list are files published next to the page; everything personal lives in this browser
const jrStatic={'feed/meta':'meta.json','feed/community':'community.json'};
const jrDb={doc:p=>({get:async()=>{const f=jrStatic[p];if(!f)return{exists:false,data:()=>({})};try{const r=await fetch(f);if(!r.ok)throw 0;const d=await r.json();return{exists:true,data:()=>d}}catch(e){return{exists:false,data:()=>({})}}},
  onSnapshot:(cb,err)=>{const f=jrStatic[p];if(!f){setTimeout(()=>cb({exists:false,data:()=>({}),metadata:{}}),0);return()=>{}}
    fetch(f).then(r=>{if(!r.ok)throw 0;return r.json()}).then(d=>cb({exists:true,data:()=>d,metadata:{fromCache:false}})).catch(()=>{if(err)err({code:'load'})});return()=>{}},
  set:async()=>{throw{code:'read_only'}}}),collection:()=>({onSnapshot:()=>()=>{}})};
const jrUse=async n=>n==='db'?jrDb:n==='user'?{isOwner:async()=>false,id:async()=>'public'}:null;
</script>
`;
rep('<script>\n{\nconst $=', shim + '<script>\n{\nconst $=');
rep('כל לילה נסרקות כל המשרות', 'הקורות חיים, התפקידים והסימונים שלך נשמרים רק בדפדפן הזה ולא נשלחים לשום מקום; במכשיר או דפדפן אחר תצטרכו להעלות אותם שוב.</p><p class="hint">כל לילה נסרקות כל המשרות');
fs.mkdirSync(new URL('./public/', import.meta.url), { recursive: true });
fs.writeFileSync(new URL('./public/index.html', import.meta.url), s);
console.log('built site/public/index.html', s.length, 'bytes');
