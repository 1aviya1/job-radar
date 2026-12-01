// ---------- Location filter (Center + Sharon) ----------
const LOC_INCLUDE = ['tel aviv', 'tel-aviv', 'telaviv', 'tlv', 'jaffa', 'ramat gan', 'ramat-gan', 'givatayim', 'givataim', 'bnei brak', 'bne brak',
  'herzliya', 'herzeliya', 'herzlia', 'herzelia', "ra'anana", 'raanana', 'ra’anana', 'ranana', 'kfar saba', 'kfar-saba', 'kefar sava', 'hod hasharon',
  "hod ha'sharon", 'hod-hasharon', 'netanya', 'natanya', 'petah tikva', 'petach tikva', 'petah tiqwa', 'petah-tikva', 'petach-tikva', 'petah tikvah',
  'rosh haayin', "rosh ha'ayin", 'rosh ha-ayin', 'rosh hayin', 'holon', 'bat yam', 'rishon', 'rehovot', 'rechovot', 'ness ziona', 'nes ziona', 'yehud',
  'or yehuda', 'airport city', 'kiryat ono', 'ramat hasharon', 'ramat ha-sharon', "ramat ha'sharon", 'even yehuda', 'tzur yigal', 'kfar yona', 'lod', 'shoham',
  'modiin', "modi'in", 'azor', 'beit dagan', 'ganei tikva', 'kokhav yair', 'center district', 'central district', 'sharon',
  'תל אביב', 'תל-אביב', 'רמת גן', 'גבעתיים', 'בני ברק', 'הרצליה', 'רעננה', 'כפר סבא', 'הוד השרון', 'נתניה', 'פתח תקווה', 'פתח תקוה', 'ראש העין',
  'חולון', 'בת ים', 'ראשון', 'רחובות', 'נס ציונה', 'יהוד', 'אור יהודה', 'קריית אונו', 'רמת השרון', 'אבן יהודה', 'מודיעין', 'לוד', 'שוהם', 'צור יגאל', 'כוכב יאיר', 'כפר יונה', 'קדימה', 'גבעת שמואל', 'יבנה', 'רמלה', 'גני תקווה', 'אזור', 'בית דגן', 'סביון', 'כפר שמריהו', 'אלעד', 'שדה תעופה', 'yavne', 'ramla', 'givat shmuel', 'kadima', 'savyon', 'kfar shmaryahu'];
const LOC_OTHER_IL = ['haifa', 'jerusalem', 'beer sheva', "be'er sheva", 'beersheba', 'beer-sheva', 'yokneam', 'yoqneam', 'caesarea', 'nazareth',
  'karmiel', 'kiryat gat', 'migdal haemek', "migdal ha'emek", 'tefen', 'omer', 'eilat', 'ashdod', 'ashkelon', 'matam', 'misgav', 'rosh pina', 'sderot',
  'חיפה', 'ירושלים', 'באר שבע', 'יקנעם', 'קיסריה', 'נצרת', 'כרמיאל', 'קריית גת', 'קרית גת', 'אשדוד', 'אשקלון', 'מגדל העמק', 'טירת כרמל', 'יוקנעם', 'עכו', 'נהריה', 'עפולה', 'טבריה', 'בית שמש', 'מעלות', 'tirat carmel', 'akko', 'nahariya', 'afula', 'beit shemesh'];
const ISRAEL_RE = /\bisrael\b|\bisr\b|,\s*il\b|^il\b|\bil\s*-|ישראל/i;
// center = Center/Sharon city · il = "Israel" without a city · other = another Israeli city
function locationMatch(loc) {
  const l = (loc || '').toLowerCase();
  if (LOC_INCLUDE.some(c => l.includes(c))) return 'center';
  if (LOC_OTHER_IL.some(c => l.includes(c))) return 'other';
  // ", IL" is also the US state of Illinois (Chicago, IL, USA) — only trust it when nothing points to the US
  if (!/israel|ישראל/i.test(l) && /\b(usa|u\.s\.a?|united states|chicago|illinois)\b|,\s*il\s+\d{5}/i.test(l)) return null;
  if (ISRAEL_RE.test(loc || '')) return 'il';
  return null;
}
