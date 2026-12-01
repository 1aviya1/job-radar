// ===== Shared logic: used by the Worker AND injected into the page (via toString) =====
// Skills dictionary: [label, regex source]. Labels are stored on jobs, so keep them stable.
const SKILLS = [
  // Program / project / delivery
  ['Agile / Scrum', '\\bagile\\b|\\bscrum\\b'], ['Scaled agile', '\\bsafe\\b|scaled agile|scrum@scale|scrum of scrums|large[- ]scale agile'],
  ['Kanban', '\\bkanban\\b'], ['SDLC', '\\bsdlc\\b|software development life ?cycle|software delivery'],
  ['Cross-functional', 'cross[- ]functional|cross[- ]team|cross[- ]organi[sz]ational'], ['Multiple teams', 'multiple (engineering |r&d |development |scrum )?teams|several teams|multi[- ]team|\\d+ (engineering |scrum |development )?teams'],
  ['Roadmap', 'road[- ]?maps?'], ['Dependencies', 'dependenc'], ['Planning', 'quarterly planning|pi planning|capacity planning|release planning|work ?plans?|planning'],
  ['Risk management', '\\brisks?\\b'], ['Stakeholders', 'stakeholder'], ['KPIs / metrics', '\\bkpis?\\b|\\bmetrics\\b|\\bokrs?\\b'],
  ['Budget', 'budget'], ['Resource management', 'resource allocation|resource management|resourcing|\\bresources\\b'], ['Executive communication', 'executive|c-level|senior leadership|leadership team'],
  ['Process improvement', 'process improvement|continuous improvement|optimi[sz]e (processes|workflows)|operational excellence|process optimi'],
  ['Release management', 'release management|release (process|cycle|cadence|train)'], ['Delivery management', 'delivery management|delivery predictab|end[- ]to[- ]end delivery'],
  ['Program management', 'program management|programme management'], ['Project management', 'project management|managing projects'], ['PMP / PMO', '\\bpmp\\b|\\bpmo\\b|prince2'],
  ['Vendor management', 'vendor management|vendors?\\b|third[- ]party'], ['Customer facing', 'customer[- ]facing|customers?\\b|client[- ]facing'], ['Implementation', 'implementation|onboarding|rollout|deployment projects'],
  ['Requirements', 'requirements|specifications|\\bprd\\b'], ['Coaching / mentoring', 'coaching|mentor'], ['People management', 'people management|manage (a )?team of|direct reports|team lead'],
  // Tools
  ['Jira', '\\bjira\\b'], ['Confluence', 'confluence'], ['Dashboards / reporting', 'dashboard|eazybi|reporting'], ['Power BI / Tableau', 'power ?bi|tableau|looker'],
  ['Excel', '\\bexcel\\b|spreadsheets'], ['Salesforce / CRM', 'salesforce|\\bcrm\\b|hubspot'], ['SAP / ERP', '\\bsap\\b|\\berp\\b|netsuite|priority erp'], ['Monday / Asana', 'monday\\.com|\\basana\\b|smartsheet|ms project|microsoft project'],
  ['Figma', '\\bfigma\\b'], ['Git', '\\bgit\\b|github|gitlab|bitbucket'],
  // AI / data
  ['AI / GenAI', '\\bai\\b|\\bgenai\\b|generative ai|artificial intelligence|\\bllms?\\b'], ['Machine learning', 'machine learning|\\bml\\b|deep learning|\\bnlp\\b|computer vision'],
  ['Automation', 'automation|automate|\\bn8n\\b|zapier|\\brpa\\b'], ['Data analysis', 'data analy|analytical|analytics'], ['SQL', '\\bsql\\b|postgres|mysql|bigquery|snowflake'],
  ['Data engineering', 'data pipelines?|\\betl\\b|data warehouse|spark|airflow|kafka|databricks'], ['Statistics', 'statistic|a/b test'],
  // Engineering
  ['Python', '\\bpython\\b'], ['Java', '\\bjava\\b'], ['JavaScript / TypeScript', 'javascript|typescript|\\bnode(\\.js)?\\b'], ['React / Frontend', '\\breact\\b|frontend|front[- ]end|angular|\\bvue\\b'],
  ['Backend', 'backend|back[- ]end|microservices|\\bapis?\\b|rest(ful)?\\b'], ['C / C++ / Go', 'c\\+\\+|\\bc#|\\bgolang\\b'], ['Mobile', '\\bios\\b|android|mobile'],
  ['Cloud (AWS/GCP/Azure)', '\\baws\\b|\\bgcp\\b|azure|cloud'], ['Kubernetes / Docker', 'kubernetes|\\bk8s\\b|docker|containers'], ['DevOps / CI-CD', 'devops|ci/cd|\\bci\\b|jenkins|terraform|infrastructure as code'],
  ['QA / testing', '\\bqa\\b|quality assurance|testing|test automation'], ['Architecture', 'architecture|system design'], ['SaaS', '\\bsaas\\b|b2b software'],
  ['Embedded / hardware', 'embedded|hardware|firmware|\\bfpga\\b|electronics'], ['Semiconductors', 'silicon|\\basic\\b|\\bchip\\b|semiconductor|vlsi|tape[- ]?out'],
  ['Cybersecurity', 'cyber|security|\\bsoc\\b|threat|vulnerab'], ['Networking', 'networking|tcp/ip|\\blan\\b|\\bwan\\b|routing'],
  // Product / design
  ['Product management', 'product management|product strategy|product roadmap|product discovery'], ['UX / UI', '\\bux\\b|\\bui\\b|user experience|user research|usability'],
  ['Go-to-market', 'go[- ]to[- ]market|\\bgtm\\b|product launch'],
  // Business functions
  ['Marketing', 'marketing|\\bseo\\b|\\bsem\\b|campaigns?|brand'], ['Content', 'content (creation|writing|strategy)|copywriting'], ['Sales', '\\bsales\\b|quota|pipeline|business development'],
  ['Customer success', 'customer success|account management|retention|churn'], ['Support', 'customer support|technical support|helpdesk'],
  ['Finance', 'finance|financial|\\bp&l\\b|forecast|fp&a|accounting'], ['Operations', 'operations|operational'], ['Procurement / supply chain', 'procurement|supply chain|logistics|purchasing'],
  ['HR / recruiting', 'recruit|talent acquisition|\\bhr\\b|human resources|people ops'], ['Legal / compliance', 'legal|compliance|regulat|\\bgdpr\\b|\\bsoc ?2\\b|\\biso\\b'],
  // Domains
  ['Payments / fintech', 'payments?\\b|fintech|financial services|banking|commerce'], ['Healthcare / medical', 'medical|healthcare|medtech|health tech|clinical'],
  ['Defense', 'defense|defence|radar|military'], ['Gaming', 'gaming|\\bgames?\\b'], ['Ad-tech', 'ad[- ]?tech|advertising|programmatic'], ['E-commerce', 'e-?commerce|marketplace|retail'],
  ['Automotive', 'automotive|autonomous|vehicle'], ['Telecom', 'telecom|\\b5g\\b|wireless'],
  // Education / misc
  ['Engineering degree', 'b\\.?sc|bachelor|engineering degree|degree in (industrial|computer|electrical|software) engineering'], ['Industrial engineering', 'industrial engineering'],
  ['Computer science', 'computer science'], ['MBA', '\\bmba\\b'], ['Global environment', 'global|international|distributed teams|multiple (sites|time ?zones)'], ['Startup', 'start-?up|fast[- ]paced'],
  ['English', '\\benglish\\b'], ['Hebrew', '\\bhebrew\\b'],
];
// Title synonyms (alternatives that count as the same search)
const ALTS = {
  'tpm': ['tpm', 'technical program manager'], 'technical program manager': ['technical program manager', 'tpm'],
  'pmo': ['pmo', 'project management office'], 'qa': ['qa', 'quality assurance'], 'sre': ['sre', 'site reliability'],
  'ux': ['ux', 'user experience'], 'bi': ['bi', 'business intelligence'], 'hr': ['hr', 'human resources', 'people'],
  'release manager': ['release manager', 'release management', 'release lead'], 'delivery manager': ['delivery manager', 'delivery lead'],
};

function normT(s) { return ' ' + String(s || '').toLowerCase().replace(/&/g, ' & ').replace(/[^a-z0-9֐-׿+#&]+/g, ' ').replace(/\s+/g, ' ').trim() + ' '; }
function stemW(w) { return w.length > 5 ? w.replace(/(ment|ers|er|ing|s)$/, '') : w; }
function titleWants(title, prof) {
  if (!prof || !prof.titles || !prof.titles.length) return false;
  const t = normT(title);
  if ((prof.ex || []).some(x => { const n = normT(x).trim(); return n && t.includes(' ' + n); })) return false;
  if (/ (intern|internship|student) /.test(t) && !prof.titles.some(q => /intern|student/i.test(q))) return false;
  return prof.titles.some(q => {
    const k = normT(q).trim();
    const alts = ALTS[k] || [k];
    return alts.some(a => { const w = a.split(' ').filter(Boolean).map(stemW); return w.length && w.every(x => t.includes(' ' + x)); });
  });
}
function regionOk(w, region) { return region === 'all' ? true : region === 'center+' ? w === 'center' || w === 'il' : w === 'center'; }
// job: {t, k?: [labels], y?: years}, prof: {terms: [labels], years}
// Specialised fields: a title in one of these fields needs matching experience in the CV
const DOMAINS = [
  ['שבבים / Chip design', '\\b(chip|silicon|asic|soc|vlsi|tape[- ]?out|semiconductor|physical design|rtl|analog|mixed[- ]signal|dft)\\b', ['Semiconductors']],
  ['חומרה / Embedded', '\\b(hardware|firmware|embedded|pcb|board design|mechanical|rf|optics?|electro[- ]optic|manufacturing|npi)\\b', ['Embedded / hardware', 'Defense']],
  ['קליני / פארמה', '\\b(clinical|pharma\\w*|regulatory affairs|biotech|medical affairs)\\b', ['Healthcare / medical']],
  ['בנייה / תשתיות', '\\b(construction|civil|real estate|building|facilit(y|ies)|data ?center construction)\\b', []],
  ['שיווק / תקשורת', '\\b(marketing|communications?|pr(?!&)|public relations|brand|campaigns?)\\b', ['Marketing', 'Content']],
  ['מכירות', '\\b(sales|account executive|business development)\\b', ['Sales']],
  ['כספים', '\\b(finance|financial|accounting|payroll|tax|treasury)\\b', ['Finance', 'Budget']],
  ['Data science / ML', '\\b(data scien\\w*|machine learning|ml|deep learning|algorithms?|computer vision|nlp)\\b', ['Machine learning']],
  ['משפטי', '\\b(legal|counsel|paralegal)\\b', ['Legal / compliance']],
];
// job: {t, k?: [labels], y?: years}, prof: {terms: [labels], years}
function scoreFor(job, prof) {
  const t = job.t || '', years = +prof.years || 0, cv = new Set(prof.terms || []);
  const notes = [];
  let tp = 38;
  if (/\b(vp|vice president|head of|director)\b/i.test(t) && years < 10) { tp -= 8; notes.push('בכירות: Director/Head'); }
  if (/\b(junior|entry|graduate)\b/i.test(t) && years > 4) { tp -= 10; notes.push('משרת ג׳וניור'); }
  if (/\b(senior|sr\.?|lead|principal)\b/i.test(t) && years > 0 && years < 4) { tp -= 6; notes.push('דורש בכירות'); }
  // field mismatch: the title is in a specialised field the CV doesn't show
  const titleRx = String(prof.titles || '');
  let dp = 0, field = false;
  for (const [label, re, skills] of DOMAINS) {
    const R = new RegExp(re, 'i');
    if (!R.test(t) || R.test(titleRx)) continue;
    if (skills.some(x => cv.has(x))) continue;
    field = true; notes.push('תחום: ' + label); break;
  }
  if (/\b(engineer|developer|designer|scientist|architect|technician)\b/i.test(t) && !/engineer|developer|designer|scientist|architect|technician/i.test(titleRx)) { tp -= 15; notes.push('תפקיד הנדסי/מקצועי'); }
  let kp = 15; const hit = [], miss = [];
  if (job.k) {
    for (const k of job.k) (cv.has(k) ? hit : miss).push(k);
    const n = job.k.length;
    kp = n ? Math.round(45 * Math.min(1, (hit.length / n) * 1.2)) : 20;
    if (!field) for (const k of ['Semiconductors', 'Embedded / hardware', 'Machine learning']) if (job.k.includes(k) && !cv.has(k)) { dp -= 8; notes.push('דורש: ' + k); break; }
  }
  let yp = 8;
  if (job.y && years) {
    const gap = job.y - years;
    if (gap <= 0) yp = 15;
    else { yp = gap <= 1 ? 8 : gap <= 2 ? 2 : gap <= 4 ? -12 : -20; notes.push('דורש ' + job.y + '+ שנים'); }
  }
  let s = tp + kp + yp + dp;
  if (field) s = Math.min(s, 40); // a different field — never a strong match
  return { s: Math.max(0, Math.min(100, s)), hit, miss, notes, d: !!job.k };
}
function extractSkills(text, RX) {
  const s = String(text || '').slice(0, 25000);
  const k = RX.filter(([, re]) => re.test(s)).map(([l]) => l);
  const ys = [...s.matchAll(/(\d{1,2})\s*\+?\s*(?:-\s*\d{1,2}\s*)?(?:years|yrs)/gi)].map(m => +m[1]).filter(n => n > 0 && n < 21);
  return { k, y: ys.length ? Math.max(...ys) : 0 };
}
const SKILL_RX = SKILLS.map(([l, p]) => [l, new RegExp(p, 'i')]);
const SHARED_FOR_PAGE = () => `const SKILLS=${JSON.stringify(SKILLS)};const ALTS=${JSON.stringify(ALTS)};const DOMAINS=${JSON.stringify(DOMAINS)};
${normT};${stemW};${titleWants};${regionOk};${scoreFor};${extractSkills};
const SKILL_RX=SKILLS.map(([l,p])=>[l,new RegExp(p,'i')]);`;
