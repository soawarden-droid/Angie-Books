// Sirin Knowledge Stage 1 (v156, Zain order 2026-12-27): frontier sources.
// Open books/data only: Wikipedia, OpenAlex, arXiv, PubChem, NASA APOD,
// NASA Exoplanet Archive, YouTube RSS (no key, no scraping beyond RSS).
// Same secret-code auth as api/chat.js / api/ai.js. Only topic words are
// sent to sources — never private chat, code, key, PIN or GPS. Results
// are cached in memory only; nothing is stored or logged.
const crypto = require('crypto');
const CODE_HASH = "41769ec600c038324bb55b308db4101ad2b4e913be8ba591e6347627d6fc135d";
const UA = 'AngiSirinKnowledge/1.0 (private two-person learning app; contact via app owner)';

// Lecturer channel IDs verified by web search 2026-12-27 (never guessed).
// MIT OCW + Periodic Videos: handle verified, ID not confirmed -> link only.
const LECTURERS = [
  { id: '3b1b', name: '3Blue1Brown', channelId: 'UCYO_jab_esuFRV4b17AJtAw' },
  { id: 'pbs', name: 'PBS Space Time', channelId: 'UC7_gcs09iThXybpVgjHZ_7g' },
  { id: 'veritasium', name: 'Veritasium', channelId: 'UCHnyfMqiRRG1u-2MsSQLbXA' },
  { id: 'kurzgesagt', name: 'Kurzgesagt', channelId: 'UCsXVk37bltHxD1rDPwtNM8Q' },
  { id: 'numberphile', name: 'Numberphile', channelId: 'UCoxcjq-8xIDTYp3uz647V5A' },
  { id: 'sixty', name: 'Sixty Symbols', channelId: 'UCvBqzzvUBLCs8Y7Axb-jZew' },
  { id: 'anton', name: 'Anton Petrov', channelId: 'UCciQ8wFcVoIIMi-lfu8-cjQ' },
  { id: 'profdave', name: 'Professor Dave Explains', channelId: 'UC0cd_-e49hZpWLH3UIwoWRA' },
  { id: 'oct', name: 'The Organic Chemistry Tutor', channelId: 'UCEWpbFLzoYGPfuWUMFPSaoA' },
  { id: 'khan', name: 'Khan Academy', channelId: 'UC4a-Gbdw7vOaccHmFo40b9g' },
  { id: 'ri', name: 'The Royal Institution', channelId: 'UCYeF244yNGuFefuFKqxIAXw' },
  { id: 'wsf', name: 'World Science Festival', channelId: 'UCShHFwKyhcDo3g7hr4f1R8A' },
  { id: 'mitocw', name: 'MIT OpenCourseWare', channelId: null },
  { id: 'periodic', name: 'Periodic Videos', channelId: null }
];

// Boxing coaches (v158): channel IDs verified 2026-12-27 by handle page
// browseId + RSS title check (Precision Striking via search + RSS).
const BOXING_COACHES = [
  { id: 'tony', name: 'Tony Jeffries', channelId: 'UCT_8YwHmACxpUootXe7yKjA' },
  { id: 'precision', name: 'Precision Striking', channelId: 'UC4PwJo76WpTOk-3N8dazt1A' },
  { id: 'fighttips', name: 'fightTIPS', channelId: 'UClKgO_YP3pcIVeav2g_k6hw' },
  { id: 'science', name: 'Boxing Science', channelId: 'UCOkISdoa50NuCsMYwy4uW9g' },
  { id: 'fran', name: 'Fran Sands', channelId: 'UCH740I8Nz-Y1OmPFJgC-dXQ' },
  { id: 'expert', name: 'Expert Boxing', channelId: 'UCrYqUsxL8UbAbk6wP-9_tig' },
  { id: 'anthony', name: 'Coach Anthony', channelId: 'UCfOamDxdVYntCBFE0jyI2DA' },
  { id: 'sweet', name: 'Sweet Science Boxing', channelId: 'UCR8J1nVvTbjqDaJ3wK0UU-A' },
  { id: 'mma', name: 'Modern Martial Artist', channelId: 'UC0fO5nom2mxbZ_7hjChKm4Q' }
];

// Angi TRX coaches (v161): channel IDs verified 2026-12-27 by handle
// page browseId + RSS author/title check (never guessed).
const TRX_COACHES = [
  { id: 'trx', name: 'TRXtraining', channelId: 'UCj6D4e-PJshZgffpLS0Iu2w' },
  { id: 'andrea', name: 'Andrea Toth TRX', channelId: 'UCqoW2a23RYNvyjWMTjwydMg' },
  { id: 'amy', name: 'BodyFit By Amy', channelId: 'UCA9k6Z3B9ywXmwKh-zpBwfw' },
  { id: 'larie', name: 'Larie Midkiff', channelId: 'UC8pE4eKOA-KLZosVMgl3ddg' },
  { id: 'fdmx', name: 'FDMX Fitness', channelId: 'UCPN52wLdvOy9xwRVx1F6joQ' },
  { id: 'shana', name: 'Shana Verstegen', channelId: 'UCZ7ncHV2o70aIjuWhYfKseQ' },
  { id: 'privategym', name: 'Private GYM Fitness', channelId: 'UCxFdlIvaEKY6gDWrPY877Zg' },
  { id: 'fitnessfaqs', name: 'FitnessFAQs', channelId: 'UC1CVzH-XVr3E-kTT6D8hhfg' }
];

const ELEMENTS = ('hydrogen helium lithium beryllium boron carbon nitrogen oxygen fluorine neon sodium magnesium aluminium aluminum silicon phosphorus sulfur sulphur chlorine argon potassium calcium scandium titanium vanadium chromium manganese iron cobalt nickel copper zinc gallium germanium arsenic selenium bromine krypton rubidium strontium yttrium zirconium niobium molybdenum technetium ruthenium rhodium palladium silver cadmium indium tin antimony tellurium iodine xenon caesium cesium barium lanthanum cerium praseodymium neodymium promethium samarium europium gadolinium terbium dysprosium holmium erbium thulium ytterbium lutetium hafnium tantalum tungsten rhenium osmium iridium platinum gold mercury thallium lead bismuth polonium astatine radon francium radium actinium thorium protactinium uranium neptunium plutonium').split(' ');

function cleanQuery(raw) {
  return String(raw || '').replace(/[\u0000-\u001F\u007F]/g, ' ')
    .replace(/\s+/g, ' ').trim().slice(0, 160);
}
function cut(x, n) { return String(x == null ? '' : x).replace(/\s+/g, ' ').trim().slice(0, n); }
function isChemical(q) {
  const s = ' ' + String(q || '').toLowerCase() + ' ';
  if (/\b(chemistry|chemical|element|compound|molecule|molecular|atom|atomic|periodic table|reaction|acid|alkali|isotope|electron|proton|neutron)\b/.test(s)) return true;
  return ELEMENTS.some(e => s.includes(' ' + e + ' ') || s.includes(' ' + e + '?') || s.trim() === e);
}
function elementIn(q) {
  const s = ' ' + String(q || '').toLowerCase().replace(/[^a-z ]/g, ' ') + ' ';
  return ELEMENTS.find(e => s.includes(' ' + e + ' ')) || null;
}

const cache = new Map();
function cacheGet(k, ttl) { const h = cache.get(k); return h && Date.now() - h.at < ttl ? h.val : null; }
function cacheSet(k, val) { cache.set(k, { at: Date.now(), val }); if (cache.size > 80) cache.clear(); }

async function fetchText(url, timeoutMs) {
  const ctl = new AbortController();
  const to = setTimeout(() => ctl.abort(), timeoutMs || 7000);
  try {
    const r = await fetch(url, { signal: ctl.signal, headers: { 'User-Agent': UA, 'Accept': 'application/json, application/atom+xml, text/xml, */*' } });
    const txt = await r.text().catch(() => '');
    return { ok: r.ok, status: r.status, txt };
  } finally { clearTimeout(to); }
}
async function fetchJson(url, timeoutMs) {
  const r = await fetchText(url, timeoutMs);
  let json = null; try { json = JSON.parse(r.txt); } catch (e) {}
  return { ...r, json };
}

// ---- pure parsers (tested with fixtures) ----
function decodeXml(s) {
  return String(s || '').replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'").replace(/&amp;/g, '&').replace(/<[^>]+>/g, ' ');
}
function tag(block, name) {
  const m = String(block || '').match(new RegExp('<' + name + '(?:\\s[^>]*)?>([\\s\\S]*?)</' + name + '>'));
  return m ? cut(decodeXml(m[1]), 2000) : '';
}
function parseArxiv(xml, limit) {
  const out = [];
  for (const m of String(xml || '').matchAll(/<entry>([\s\S]*?)<\/entry>/g)) {
    const b = m[1];
    const id = tag(b, 'id');
    const title = tag(b, 'title');
    if (!title) continue;
    const published = tag(b, 'published');
    out.push({
      kind: 'arXiv preprint', title: cut(title, 220),
      year: published ? published.slice(0, 10) : '',
      snippet: cut(tag(b, 'summary'), 520),
      url: id.replace('http://', 'https://'),
      note: 'Preprint — not yet peer reviewed'
    });
    if (out.length >= (limit || 3)) break;
  }
  return out;
}
function parseYouTubeRSS(xml) {
  const items = [];
  for (const m of String(xml || '').matchAll(/<entry>([\s\S]*?)<\/entry>/g)) {
    const b = m[1];
    const vid = tag(b, 'yt:videoId');
    const title = tag(b, 'title');
    if (!vid || !title) continue;
    const thumb = (b.match(/<media:thumbnail[^>]+url="([^"]+)"/) || [])[1] || '';
    items.push({ videoId: vid, title: cut(title, 180), published: tag(b, 'published').slice(0, 10),
      thumb, url: 'https://www.youtube.com/watch?v=' + vid });
    if (items.length >= 6) break;
  }
  // Prefer a real lecture over a Short when the feed offers one.
  return items.find(v => !/#shorts?\b/i.test(v.title)) || items[0] || null;
}
function abstractFromInverted(inv) {
  if (!inv || typeof inv !== 'object') return '';
  const words = [];
  for (const [w, positions] of Object.entries(inv))
    for (const p of (positions || [])) words[p] = w;
  return cut(words.filter(Boolean).join(' '), 520);
}
function parseOpenAlex(json, limit) {
  const out = [];
  for (const w of ((json && json.results) || [])) {
    if (!w || !w.title) continue;
    out.push({
      kind: 'OpenAlex research', title: cut(w.title, 220),
      year: w.publication_year ? String(w.publication_year) : '',
      cited: typeof w.cited_by_count === 'number' ? w.cited_by_count : null,
      snippet: abstractFromInverted(w.abstract_inverted_index),
      url: w.doi ? String(w.doi).replace('https://doi.org/', 'https://doi.org/') : String(w.id || '')
    });
    if (out.length >= (limit || 3)) break;
  }
  return out;
}
function packSources(query, sources) {
  const lines = ['Question topic: ' + query, 'Fetched ' + new Date().toISOString().slice(0, 10) + ' from open sources:'];
  for (const s of sources) {
    lines.push('- [' + s.kind + (s.year ? ' · ' + s.year : '') + (s.cited != null ? ' · cited ' + s.cited : '') + '] '
      + s.title + (s.snippet ? ' — ' + s.snippet : '') + (s.note ? ' (' + s.note + ')' : '') + ' ' + s.url);
  }
  return lines.join('\n').slice(0, 6000);
}

// ---- source fetchers (each fail-soft) ----
async function srcWikipedia(q) {
  const url = 'https://en.wikipedia.org/w/api.php?action=query&generator=search&gsrlimit=1&gsrsearch='
    + encodeURIComponent(q) + '&prop=extracts|info&exintro=1&explaintext=1&exchars=900&inprop=url&format=json&formatversion=2';
  const r = await fetchJson(url, 7000);
  const page = r.json && r.json.query && r.json.query.pages && r.json.query.pages[0];
  if (!r.ok || !page || !page.extract) return null;
  return { kind: 'Wikipedia', title: cut(page.title, 160), year: '',
    snippet: cut(page.extract, 700), url: page.fullurl || ('https://en.wikipedia.org/wiki/' + encodeURIComponent(page.title.replace(/ /g, '_'))) };
}
async function srcOpenAlex(q) {
  const url = 'https://api.openalex.org/works?search=' + encodeURIComponent(q)
    + '&per_page=3&select=title,publication_year,cited_by_count,doi,abstract_inverted_index,id';
  const r = await fetchJson(url, 8000);
  if (!r.ok) return [];
  return parseOpenAlex(r.json, 3);
}
async function srcArxiv(q, limit) {
  const url = 'https://export.arxiv.org/api/query?search_query=' + encodeURIComponent(q)
    + '&start=0&max_results=' + (limit || 3) + '&sortBy=submittedDate&sortOrder=descending';
  const r = await fetchText(url, 9000);
  if (!r.ok) return [];
  return parseArxiv(r.txt, limit || 3);
}
async function srcPubChem(q) {
  const el = elementIn(q);
  if (el) {
    let table = cacheGet('pubchem-table', 24 * 3600000);
    if (!table) {
      const r = await fetchJson('https://pubchem.ncbi.nlm.nih.gov/rest/pug/periodictable/JSON', 9000);
      if (r.ok && r.json) { table = r.json; cacheSet('pubchem-table', table); }
    }
    const rows = table && table.Table && table.Table.Row;
    const cols = (table && table.Table && table.Table.Columns && table.Table.Columns.Column) || [];
    if (Array.isArray(rows)) {
      const nameIdx = cols.indexOf('Name');
      const row = rows.find(x => String((x.Cell || [])[nameIdx] || '').toLowerCase() === el);
      if (row) {
        const c = row.Cell || [];
        const get = n => { const i = cols.indexOf(n); return i >= 0 ? c[i] : ''; };
        return { kind: 'PubChem element', title: get('Name') + ' (' + get('Symbol') + ') · element ' + get('AtomicNumber'),
          year: '', snippet: cut('Atomic mass ' + get('AtomicMass') + ', group ' + get('GroupBlock') + ', electron configuration ' + get('ElectronConfiguration') + ', electronegativity ' + get('Electronegativity') + ', melting point ' + get('MeltingPoint') + ' K, boiling point ' + get('BoilingPoint') + ' K, density ' + get('Density') + ' g/cm3, discovered ' + get('YearDiscovered') + '.', 520),
          url: 'https://pubchem.ncbi.nlm.nih.gov/element/' + get('AtomicNumber') };
      }
    }
    return null;
  }
  // Compound by name (short queries only, e.g. "aspirin", "caffeine").
  const name = q.replace(/^(what is|tell me about|explain)\s+/i, '').replace(/[?.!]+$/, '').trim();
  if (!name || name.split(' ').length > 3) return null;
  const r = await fetchJson('https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound/name/' + encodeURIComponent(name)
    + '/property/MolecularFormula,MolecularWeight,IUPACName/JSON', 8000);
  const p = r.json && r.json.PropertyTable && r.json.PropertyTable.Properties && r.json.PropertyTable.Properties[0];
  if (!r.ok || !p) return null;
  return { kind: 'PubChem compound', title: cut(name, 80) + ' · ' + (p.MolecularFormula || ''),
    year: '', snippet: cut('Molecular weight ' + p.MolecularWeight + '. IUPAC name: ' + (p.IUPACName || '') + '.', 520),
    url: 'https://pubchem.ncbi.nlm.nih.gov/compound/' + p.CID };
}
async function srcApod() {
  let hit = cacheGet('apod', 6 * 3600000);
  if (hit) return hit;
  const r = await fetchJson('https://science.nasa.gov/wp-json/wp/v2/apod-basic/?per_page=1', 9000);
  const item = Array.isArray(r.json) ? r.json[0] : null;
  if (!r.ok || !item) return null;
  // science.nasa.gov apod-basic shape verified live 2026-12-27:
  // {date,title,permalink,media_type,explanation,credit,url,hdurl}
  const title = cut(decodeXml(typeof item.title === 'string' ? item.title : (item.title && item.title.rendered) || 'Astronomy Picture of the Day'), 180);
  const img = item.media_type === 'image' ? String(item.url || '') : '';
  const credit = cut(decodeXml(item.credit || item.copyright || ''), 160);
  const date = cut(String(item.date || '').slice(0, 10), 12);
  const explanation = cut(decodeXml(item.explanation || ''), 700);
  hit = { kind: 'NASA APOD', title, year: date, snippet: explanation, url: item.permalink || 'https://science.nasa.gov/', img, credit };
  cacheSet('apod', hit);
  return hit;
}
async function srcExoplanets() {
  let hit = cacheGet('exo-count', 24 * 3600000);
  if (hit) return hit;
  const query = 'select count(*) as n from pscomppars';
  const r = await fetchJson('https://exoplanetarchive.ipac.caltech.edu/TAP/sync?query='
    + encodeURIComponent(query) + '&format=json', 10000);
  const n = Array.isArray(r.json) && r.json[0] && (r.json[0].n != null ? r.json[0].n : r.json[0].count);
  if (!r.ok || n == null) return null;
  hit = { kind: 'NASA Exoplanet Archive', title: Number(n).toLocaleString('en-US') + ' confirmed exoplanets',
    year: new Date().toISOString().slice(0, 10),
    snippet: 'Live count from the NASA Exoplanet Archive composite table (pscomppars), fetched today.',
    url: 'https://exoplanetarchive.ipac.caltech.edu/' };
  cacheSet('exo-count', hit);
  return hit;
}

async function knowledgeSearch(q) {
  const cached = cacheGet('search:' + q.toLowerCase(), 3600000);
  if (cached) return cached;
  const jobs = [
    srcWikipedia(q).then(x => x ? [x] : []).catch(() => []),
    srcOpenAlex(q).catch(() => []),
    srcArxiv('all:"' + q.replace(/"/g, '') + '"', 3).catch(() => [])
  ];
  if (isChemical(q)) jobs.push(srcPubChem(q).then(x => x ? [x] : []).catch(() => []));
  if (/\b(apod|picture of the day|astronomy picture|nasa today|space picture)\b/i.test(q))
    jobs.push(srcApod().then(x => x ? [x] : []).catch(() => []));
  if (/\bexoplanet/i.test(q))
    jobs.push(srcExoplanets().then(x => x ? [x] : []).catch(() => []));
  const parts = await Promise.all(jobs);
  const sources = [].concat(...parts).filter(s => s && s.title && s.url).slice(0, 9);
  const out = { ok: true, query: q, sources, pack: sources.length ? packSources(q, sources) : '',
    fetchedAt: new Date().toISOString() };
  if (sources.length) cacheSet('search:' + q.toLowerCase(), out);
  return out;
}

async function knowledgePanel() {
  const cached = cacheGet('panel', 6 * 3600000);
  if (cached) return cached;
  const lecturerJobs = LECTURERS.filter(l => l.channelId).map(async l => {
    try {
      const r = await fetchText('https://www.youtube.com/feeds/videos.xml?channel_id=' + l.channelId, 8000);
      if (!r.ok) return { id: l.id, latest: null };
      return { id: l.id, latest: parseYouTubeRSS(r.txt) };
    } catch (e) { return { id: l.id, latest: null }; }
  });
  const researchJobs = [
    srcArxiv('cat:astro-ph.*', 2).catch(() => []),
    srcArxiv('cat:quant-ph', 2).catch(() => []),
    srcArxiv('cat:math.*', 2).catch(() => [])
  ];
  const [lecturers, researchParts, apod] = await Promise.all([
    Promise.all(lecturerJobs), Promise.all(researchJobs), srcApod().catch(() => null)
  ]);
  const out = { ok: true, lecturers, research: [].concat(...researchParts).slice(0, 6),
    apod: apod || null, fetchedAt: new Date().toISOString() };
  cacheSet('panel', out);
  return out;
}

async function boxingPanel() {
  const cached = cacheGet('boxing', 6 * 3600000);
  if (cached) return cached;
  const coaches = await Promise.all(BOXING_COACHES.map(async c => {
    try {
      const r = await fetchText('https://www.youtube.com/feeds/videos.xml?channel_id=' + c.channelId, 8000);
      if (!r.ok) return { id: c.id, latest: null };
      return { id: c.id, latest: parseYouTubeRSS(r.txt) };
    } catch (e) { return { id: c.id, latest: null }; }
  }));
  const out = { ok: true, coaches, fetchedAt: new Date().toISOString() };
  cacheSet('boxing', out);
  return out;
}

async function trxPanel() {
  const cached = cacheGet('trx', 6 * 3600000);
  if (cached) return cached;
  const coaches = await Promise.all(TRX_COACHES.map(async c => {
    try {
      const r = await fetchText('https://www.youtube.com/feeds/videos.xml?channel_id=' + c.channelId, 8000);
      if (!r.ok) return { id: c.id, latest: null };
      return { id: c.id, latest: parseYouTubeRSS(r.txt) };
    } catch (e) { return { id: c.id, latest: null }; }
  }));
  const out = { ok: true, coaches, fetchedAt: new Date().toISOString() };
  cacheSet('trx', out);
  return out;
}

const hits = new Map();
function rateLimited(id) {
  const now = Date.now();
  const arr = (hits.get(id) || []).filter(t => now - t < 60000);
  if (arr.length >= 30) { hits.set(id, arr); return true; }
  arr.push(now); hits.set(id, arr);
  if (hits.size > 50) hits.clear();
  return false;
}

module.exports = async (req, res) => {
  try {
    res.setHeader('Cache-Control', 'no-store');
    const code = String(req.headers['x-angi-code'] || '').trim().toLowerCase();
    if (crypto.createHash('sha256').update(code).digest('hex') !== CODE_HASH)
      return res.status(401).json({ error: 'wrong code' });
    if (req.method !== 'POST') return res.status(405).json({ error: 'method' });
    if (rateLimited(CODE_HASH))
      return res.status(429).json({ error: 'rate', message: 'Too many source searches in one minute. Breathe a little ✿' });
    const body = req.body || {};
    if (body.action === 'panel') return res.json(await knowledgePanel());
    if (body.action === 'boxing') return res.json(await boxingPanel());
    if (body.action === 'trx') return res.json(await trxPanel());
    if (body.action === 'search') {
      const q = cleanQuery(body.query);
      if (!q) return res.status(400).json({ error: 'empty', message: 'Write a topic first ✿' });
      return res.json(await knowledgeSearch(q));
    }
    return res.status(400).json({ error: 'bad-action' });
  } catch (e) {
    return res.status(500).json({ error: 'knowledge error', message: 'Sources could not be reached. Try again.' });
  }
};
module.exports.LECTURERS = LECTURERS;
module.exports.cleanQuery = cleanQuery;
module.exports.isChemical = isChemical;
module.exports.elementIn = elementIn;
module.exports.parseArxiv = parseArxiv;
module.exports.parseYouTubeRSS = parseYouTubeRSS;
module.exports.parseOpenAlex = parseOpenAlex;
module.exports.abstractFromInverted = abstractFromInverted;
module.exports.packSources = packSources;
module.exports.knowledgeSearch = knowledgeSearch;
module.exports.knowledgePanel = knowledgePanel;
module.exports.BOXING_COACHES = BOXING_COACHES;
module.exports.boxingPanel = boxingPanel;
module.exports.TRX_COACHES = TRX_COACHES;
module.exports.trxPanel = trxPanel;
