// 🌍 Angi Feed (v165; v168 biggest; v169 😂 Laugh + simple words, Zain 2026-12-28):
// the world, about everything, from 21 real publishers — not only BBC.
// v165 root cause of "only BBC": 8 of its 12 sources were BBC sections
// (just 4 publishers) and For You mixed by category, so BBC flooded
// every river. Now every source carries its publisher, the client
// round-robins by publisher, and BBC is one voice among many.
// Headlines/descriptions verbatim from source (trimmed), never invented.
// Same secret-code auth as api/knowledge.js. Parallel fetch with
// timeouts, 20-min memory cache, one dead source never breaks the feed.
// Every URL below fetched + parsed live at build 2026-12-28.
const crypto = require('crypto');
const CODE_HASH = "41769ec600c038324bb55b308db4101ad2b4e913be8ba591e6347627d6fc135d";
const UA = 'AngiFeed/1.0 (private two-person reading app; contact via app owner)';

// category -> sources. ✨ For You is mixed client-side from all of these.
const FEED_SOURCES = [
  // 🌍 World — many countries, many voices
  { cat: 'world', publisher: 'BBC', source: 'BBC World', url: 'https://feeds.bbci.co.uk/news/world/rss.xml' },
  { cat: 'world', publisher: 'BBC', source: 'BBC Persian', url: 'https://feeds.bbci.co.uk/persian/rss.xml', rtl: true },
  { cat: 'world', publisher: 'Al Jazeera', source: 'Al Jazeera', url: 'https://www.aljazeera.com/xml/rss/all.xml' },
  { cat: 'world', publisher: 'The Guardian', source: 'The Guardian', url: 'https://www.theguardian.com/world/rss' },
  { cat: 'world', publisher: 'NPR', source: 'NPR', url: 'https://feeds.npr.org/1001/rss.xml' },
  { cat: 'world', publisher: 'DW', source: 'DW', url: 'https://rss.dw.com/rdf/rss-en-all' },
  { cat: 'world', publisher: 'Sky News', source: 'Sky News', url: 'https://feeds.skynews.com/feeds/rss/world.xml' },
  { cat: 'world', publisher: 'The Independent', source: 'The Independent', url: 'https://www.independent.co.uk/news/world/rss' },
  { cat: 'world', publisher: 'Arab News', source: 'Arab News', url: 'https://www.arabnews.com/rss.xml' },
  { cat: 'world', publisher: 'UN News', source: 'UN News', url: 'https://news.un.org/feed/subscribe/en/news/all/rss.xml' },
  // 🔬 Science
  { cat: 'science', publisher: 'BBC', source: 'BBC Science', url: 'https://feeds.bbci.co.uk/news/science_and_environment/rss.xml' },
  { cat: 'science', publisher: 'The Guardian', source: 'Guardian Science', url: 'https://www.theguardian.com/science/rss' },
  { cat: 'science', publisher: 'NPR', source: 'NPR Science', url: 'https://feeds.npr.org/1007/rss.xml' },
  { cat: 'science', publisher: 'ScienceDaily', source: 'ScienceDaily', url: 'https://www.sciencedaily.com/rss/all.xml' },
  { cat: 'science', publisher: 'MIT News', source: 'MIT News', url: 'https://news.mit.edu/rss/feed' },
  { cat: 'science', publisher: 'Phys.org', source: 'Phys.org', url: 'https://phys.org/rss-feed/' },
  { cat: 'science', publisher: 'New Scientist', source: 'New Scientist', url: 'https://www.newscientist.com/feed/home/' },
  // 🚀 Space
  { cat: 'space', publisher: 'NASA', source: 'NASA', url: 'https://www.nasa.gov/feed/' },
  { cat: 'space', publisher: 'NASA', source: 'NASA Science', url: 'https://science.nasa.gov/feed/' },
  { cat: 'space', publisher: 'Space.com', source: 'Space.com', url: 'https://www.space.com/feeds/all' },
  { cat: 'space', publisher: 'Phys.org', source: 'Phys.org Space', url: 'https://phys.org/rss-feed/space-news/' },
  // 💻 Technology
  { cat: 'tech', publisher: 'BBC', source: 'BBC Technology', url: 'https://feeds.bbci.co.uk/news/technology/rss.xml' },
  { cat: 'tech', publisher: 'Sky News', source: 'Sky News Tech', url: 'https://feeds.skynews.com/feeds/rss/technology.xml' },
  { cat: 'tech', publisher: 'WIRED', source: 'WIRED', url: 'https://www.wired.com/feed/rss' },
  { cat: 'tech', publisher: 'The Verge', source: 'The Verge', url: 'https://www.theverge.com/rss/index.xml' },
  { cat: 'tech', publisher: 'Ars Technica', source: 'Ars Technica', url: 'https://feeds.arstechnica.com/arstechnica/index' },
  // ❤️ Health
  { cat: 'health', publisher: 'BBC', source: 'BBC Health', url: 'https://feeds.bbci.co.uk/news/health/rss.xml' },
  { cat: 'health', publisher: 'The Guardian', source: 'Guardian Health', url: 'https://www.theguardian.com/society/health/rss' },
  { cat: 'health', publisher: 'NPR', source: 'NPR Health', url: 'https://feeds.npr.org/1128/rss.xml' },
  { cat: 'health', publisher: 'ScienceDaily', source: 'ScienceDaily Health', url: 'https://www.sciencedaily.com/rss/health_medicine.xml' },
  { cat: 'health', publisher: 'WHO', source: 'WHO', url: 'https://www.who.int/rss-feeds/news-english.xml' },
  // 🎭 Culture
  { cat: 'culture', publisher: 'BBC', source: 'BBC Culture', url: 'https://feeds.bbci.co.uk/news/entertainment_and_arts/rss.xml' },
  { cat: 'culture', publisher: 'The Guardian', source: 'Guardian Culture', url: 'https://www.theguardian.com/culture/rss' },
  { cat: 'culture', publisher: 'NPR', source: 'NPR Arts', url: 'https://feeds.npr.org/1008/rss.xml' },
  { cat: 'culture', publisher: 'DW', source: 'DW Culture', url: 'https://rss.dw.com/rdf/rss-en-cul' },
  // ⚽ Sport
  { cat: 'sport', publisher: 'BBC', source: 'BBC Sport', url: 'https://feeds.bbci.co.uk/sport/rss.xml' },
  { cat: 'sport', publisher: 'The Guardian', source: 'Guardian Sport', url: 'https://www.theguardian.com/sport/rss' },
  { cat: 'sport', publisher: 'ESPN', source: 'ESPN', url: 'https://www.espn.com/espn/rss/news' },
  { cat: 'sport', publisher: 'Sky Sports', source: 'Sky Sports', url: 'https://www.skysports.com/rss/12040' }
];
const FEED_CATS = ['world', 'science', 'space', 'tech', 'health', 'culture', 'sport'];
const PER_SOURCE = 8;

function cut(x, n) { return String(x == null ? '' : x).replace(/\s+/g, ' ').trim().slice(0, n); }

// Decode XML entities incl. numeric (&#8230; &#x2026;) and CDATA, strip tags.
function decodeXml(s) {
  let t = String(s || '').replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1');
  t = t.replace(/<[^>]+>/g, ' '); // real markup first…
  t = t.replace(/&#x([0-9a-fA-F]+);/g, (_, h) => safeChar(parseInt(h, 16)));
  t = t.replace(/&#(\d+);/g, (_, d) => safeChar(parseInt(d, 10)));
  t = t.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'").replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&');
  return t; // …entity text stays text; client escapes on render
}
function safeChar(n) {
  try { return (n > 31 && n < 0x110000) ? String.fromCodePoint(n) : ' '; }
  catch (e) { return ' '; }
}
function tagText(block, name) {
  const m = String(block || '').match(new RegExp('<' + name + '(?:\\s[^>]*)?>([\\s\\S]*?)</' + name + '>'));
  return m ? cut(decodeXml(m[1]), 2000) : '';
}
function attrOf(block, tagName, attr) {
  const m = String(block || '').match(new RegExp('<' + tagName + '\\b[^>]*\\b' + attr + '="([^"]+)"'));
  return m ? decodeXml(m[1]).trim() : '';
}
function itemImage(block) {
  // media:thumbnail / media:content / enclosure / first <img> in content
  let u = attrOf(block, 'media:thumbnail', 'url') || attrOf(block, 'media:content', 'url');
  if (!u) {
    const enc = String(block || '').match(/<enclosure\b[^>]*>/);
    if (enc && /type="image\//.test(enc[0])) u = attrOf(enc[0], 'enclosure', 'url');
  }
  if (!u) {
    const img = String(block || '').match(/<img\b[^>]*\bsrc="([^"]+)"/);
    if (img) u = decodeXml(img[1]).trim();
  }
  // BBC thumbnails come small (240) — ask the CDN for a kinder size.
  if (u && u.includes('ichef.bbci.co.uk')) u = u.replace('/standard/240/', '/standard/1280/');
  return /^https:\/\//.test(u) ? u.slice(0, 600) : '';
}
function itemLink(block) {
  let link = tagText(block, 'link');
  if (!link) { // Atom <link href="..."/>
    const m = String(block || '').match(/<link\b[^>]*\bhref="([^"]+)"/);
    if (m) link = decodeXml(m[1]).trim();
  }
  return /^https?:\/\//.test(link) ? link.slice(0, 600) : '';
}
function itemDate(block) {
  const raw = tagText(block, 'pubDate') || tagText(block, 'published') ||
    tagText(block, 'updated') || tagText(block, 'dc:date');
  const t = raw ? Date.parse(raw) : NaN;
  return Number.isFinite(t) ? t : 0;
}

// Parse one RSS 2.0 / Atom document into feed items for a source.
function parseFeed(xml, src, limit) {
  const out = [];
  const blocks = String(xml || '').match(/<item\b[\s\S]*?<\/item>/g) ||
    String(xml || '').match(/<entry\b[\s\S]*?<\/entry>/g) || [];
  for (const b of blocks) {
    const title = cut(tagText(b, 'title'), 220);
    const link = itemLink(b);
    if (!title || !link) continue;
    let desc = cut(tagText(b, 'description') || tagText(b, 'summary'), 340);
    // NASA descriptions carry page furniture; keep only the first clean part.
    if (desc.length > 340) desc = desc.slice(0, 340);
    out.push({
      title, link, desc,
      img: itemImage(b),
      at: itemDate(b),
      source: src.source, publisher: src.publisher || src.source, cat: src.cat, rtl: !!src.rtl
    });
    if (out.length >= (limit || PER_SOURCE)) break;
  }
  return out;
}

// Dedupe by link, then by near-identical title across publishers —
// keeping the copy with the best (present) image and longest summary,
// so the same story from 3 publishers shows once, beautifully.
function mergeFeed(lists, now) {
  const t = now || Date.now();
  // Accuracy: clamp future stamps (some feeds run ahead), drop stale
  // stories older than 14 days so nothing old can pose as fresh.
  const all = [].concat(...lists)
    .map(it => ({ ...it, at: it.at > t + 15 * 60000 ? t : it.at }))
    .filter(it => !it.at || t - it.at < 14 * 86400000)
    .sort((a, b) => (b.at || 0) - (a.at || 0));
  const byKey = new Map(), order = [];
  for (const it of all) {
    const lk = it.link.split('?')[0];
    const tk = it.title.toLowerCase().replace(/[^a-z0-9\u0600-\u06ff ]/g, '').slice(0, 70);
    const key = (tk && byKey.has('t:' + tk)) ? 't:' + tk
      : byKey.has('l:' + lk) ? 'l:' + lk : null;
    if (!key) {
      byKey.set('l:' + lk, it); if (tk) byKey.set('t:' + tk, it);
      order.push(it); continue;
    }
    const kept = byKey.get(key);
    // Same story: prefer the copy with an image / fuller summary,
    // but never lose the newest true time.
    const better = (!kept.img && it.img) ||
      (kept.img && it.img && (it.desc || '').length > (kept.desc || '').length + 80);
    if (better) {
      const at = Math.max(kept.at || 0, it.at || 0);
      Object.assign(kept, it, { at });
    } else if ((it.at || 0) > (kept.at || 0)) kept.at = it.at;
  }
  return order.sort((a, b) => (b.at || 0) - (a.at || 0));
}

const cache = new Map();
function cacheGet(k, ttl) { const h = cache.get(k); return h && Date.now() - h.at < ttl ? h.val : null; }
function cacheSet(k, val) { cache.set(k, { at: Date.now(), val }); if (cache.size > 20) cache.clear(); }

async function fetchText(url, timeoutMs) {
  const ctl = new AbortController();
  const to = setTimeout(() => ctl.abort(), timeoutMs || 9000);
  try {
    const r = await fetch(url, {
      signal: ctl.signal,
      headers: { 'User-Agent': UA, 'Accept': 'application/rss+xml, application/atom+xml, text/xml, */*' }
    });
    const txt = await r.text().catch(() => '');
    return { ok: r.ok, status: r.status, txt };
  } finally { clearTimeout(to); }
}


// 😂 Laugh (v169): family-safe jokes + comics + joy pictures.
// Every source fetched live at build 2026-12-28: icanhazdadjoke,
// JokeAPI (safe-mode + every flag blacklisted), xkcd RSS, Poorly Drawn
// Lines RSS, Dog CEO, TheCatAPI. Reddit + official-joke-api failed —
// excluded, never faked. SMBC skipped: sometimes adult themes.
const LAUGH_BAD = ['fuck','shit','bitch','bastard','damn','hell ','sex','porn','nude','naked','kill','murder','suicide','rape','drug','drunk','alcohol','beer','wine','god ','jesus','church','mosque','jew','muslim','christian','black people','white people','gay','lesbian','stupid','idiot','fat ','ugly'];
function laughSafe(text) {
  const t = ' ' + String(text || '').toLowerCase() + ' ';
  return t.trim().length >= 8 && t.length <= 420 && !LAUGH_BAD.some(w => t.includes(w));
}
async function fetchJson(url, headers) {
  const ctl = new AbortController();
  const to = setTimeout(() => ctl.abort(), 9000);
  try {
    const r = await fetch(url, { signal: ctl.signal,
      headers: { 'User-Agent': UA, 'Accept': 'application/json', ...(headers || {}) } });
    if (!r.ok) return null;
    return await r.json().catch(() => null);
  } catch (e) { return null; } finally { clearTimeout(to); }
}
function parseComic(xml, src, limit) {
  const out = [];
  const blocks = String(xml || '').match(/<item\b[\s\S]*?<\/item>/g) || [];
  for (const b of blocks) {
    const title = cut(tagText(b, 'title'), 140);
    const link = itemLink(b);
    let img = itemImage(b);
    if (!img) { const m = b.match(/src="(https:\/\/[^"]+\.(?:png|jpe?g|gif|webp)[^"]*)"/i);
      if (m) img = decodeXml(m[1]).trim(); } // xkcd entity-encodes its <img>
    if (!title || !link || !img) continue;
    // xkcd hides its joke in the img title="" (alt text) — keep it.
    let caption = '';
    const tm = b.match(/title="([^"]{4,300})"/);
    if (tm && src.source === 'xkcd') caption = cut(decodeXml(tm[1]), 300);
    out.push({ kind: 'comic', title, text: caption, img, link,
      source: src.source, publisher: src.source, cat: 'laugh', at: itemDate(b) });
    if (out.length >= (limit || 4)) break;
  }
  return out;
}
async function buildLaugh(force) {
  if (!force) { const hit = cacheGet('laugh', 20 * 60 * 1000); if (hit) return hit; }
  const page = 1 + Math.floor(Math.random() * 25);
  const jobs = [
    fetchJson('https://icanhazdadjoke.com/search?limit=20&page=' + page),
    fetchJson('https://v2.jokeapi.dev/joke/Pun,Misc,Programming?safe-mode&blacklistFlags=nsfw,religious,political,racist,sexist,explicit&amount=10'),
    fetchText('https://xkcd.com/rss.xml'),
    fetchText('https://poorlydrawnlines.com/feed/'),
    fetchJson('https://dog.ceo/api/breeds/image/random/4'),
    fetchJson('https://api.thecatapi.com/v1/images/search?limit=4')
  ];
  const [dad, jokeapi, xkcd, pdl, dogs, cats] = await Promise.allSettled(jobs)
    .then(rs => rs.map(r => r.status === 'fulfilled' ? r.value : null));
  const jokes = [], comics = [], joy = [], sources = [];
  if (dad && Array.isArray(dad.results)) {
    let n = 0;
    for (const j of dad.results) if (j && laughSafe(j.joke)) {
      jokes.push({ kind: 'joke', id: 'dad-' + j.id, text: cut(j.joke, 400),
        link: 'https://icanhazdadjoke.com/j/' + j.id,
        source: 'icanhazdadjoke', publisher: 'icanhazdadjoke', cat: 'laugh', at: 0 }); n++;
    }
    sources.push({ source: 'icanhazdadjoke', ok: n > 0, n });
  }
  if (jokeapi && Array.isArray(jokeapi.jokes)) {
    let n = 0;
    for (const j of jokeapi.jokes) {
      // Trust nothing: safe flag AND every blacklist flag false AND our words.
      const flagsOk = j && j.safe === true && j.flags &&
        ['nsfw','religious','political','racist','sexist','explicit'].every(f => j.flags[f] === false);
      const text = j && (j.type === 'twopart' ? (j.setup + ' ' + j.delivery) : j.joke);
      if (!flagsOk || !laughSafe(text)) continue;
      jokes.push({ kind: 'joke', id: 'jokeapi-' + j.id,
        setup: j.type === 'twopart' ? cut(j.setup, 300) : '',
        text: cut(j.type === 'twopart' ? j.delivery : j.joke, 400),
        link: 'https://jokeapi.dev/', source: 'JokeAPI', publisher: 'JokeAPI',
        cat: 'laugh', at: 0 }); n++;
    }
    sources.push({ source: 'JokeAPI (safe-mode)', ok: n > 0, n });
  }
  if (xkcd && xkcd.ok) { const c = parseComic(xkcd.txt, { source: 'xkcd' }, 4);
    comics.push(...c); sources.push({ source: 'xkcd', ok: c.length > 0, n: c.length }); }
  if (pdl && pdl.ok) { const c = parseComic(pdl.txt, { source: 'Poorly Drawn Lines' }, 4);
    comics.push(...c); sources.push({ source: 'Poorly Drawn Lines', ok: c.length > 0, n: c.length }); }
  const dogImgs = dogs && Array.isArray(dogs.message) ? dogs.message
    : dogs && typeof dogs.message === 'string' ? [dogs.message] : [];
  dogImgs.filter(u => /^https:\/\//.test(u)).slice(0, 4).forEach((u, i) =>
    joy.push({ kind: 'joy', id: 'dog-' + i + '-' + u.split('/').slice(-2).join('-'),
      title: 'A happy dog 🐶', img: u, link: 'https://dog.ceo/',
      source: 'Dog CEO', publisher: 'Dog CEO', cat: 'laugh', at: 0 }));
  if (dogImgs.length) sources.push({ source: 'Dog CEO', ok: true, n: Math.min(4, dogImgs.length) });
  if (Array.isArray(cats)) { let n = 0;
    for (const c of cats) if (c && /^https:\/\//.test(c.url || '')) {
      joy.push({ kind: 'joy', id: 'cat-' + c.id, title: 'A sweet cat 🐱', img: c.url,
        link: 'https://thecatapi.com/', source: 'TheCatAPI', publisher: 'TheCatAPI',
        cat: 'laugh', at: 0 }); n++;
    }
    sources.push({ source: 'TheCatAPI', ok: n > 0, n }); }
  // Shuffle jokes so 🔄 New joke feels new; comics newest first.
  for (let i = jokes.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1)); [jokes[i], jokes[j]] = [jokes[j], jokes[i]];
  }
  const val = { jokes, comics, joy, sources, fetchedAt: Date.now() };
  if (jokes.length || comics.length) cacheSet('laugh', val);
  return val;
}

async function buildFeed() {
  const hit = cacheGet('feed', 20 * 60 * 1000);
  if (hit) return hit;
  const settled = await Promise.allSettled(FEED_SOURCES.map(async src => {
    const r = await fetchText(src.url);
    if (!r.ok || !r.txt) return { src, items: [], ok: false };
    return { src, items: parseFeed(r.txt, src), ok: true };
  }));
  const lists = [], sources = [];
  for (const s of settled) {
    if (s.status !== 'fulfilled') continue;
    sources.push({ source: s.value.src.source, publisher: s.value.src.publisher, cat: s.value.src.cat, ok: s.value.ok, n: s.value.items.length });
    if (s.value.items.length) lists.push(s.value.items);
  }
  const items = mergeFeed(lists).slice(0, 320);
  const publishersLive = new Set(sources.filter(x => x.ok && x.n > 0).map(x => x.publisher)).size;
  const laugh = await buildLaugh(false).catch(() => ({ jokes: [], comics: [], joy: [], sources: [] }));
  const val = { items, sources, publishersLive, laugh, fetchedAt: Date.now() };
  if (items.length) cacheSet('feed', val);
  return val;
}

// Simple rate limit, same spirit as knowledge: 30/min per code hash.
const rate = new Map();
function rateLimited(key) {
  const now = Date.now();
  const arr = (rate.get(key) || []).filter(t => now - t < 60000);
  arr.push(now); rate.set(key, arr);
  return arr.length > 30;
}

module.exports = async (req, res) => {
  try {
    res.setHeader('Cache-Control', 'no-store');
    const code = String(req.headers['x-angi-code'] || '').trim().toLowerCase();
    if (crypto.createHash('sha256').update(code).digest('hex') !== CODE_HASH)
      return res.status(401).json({ error: 'wrong code' });
    if (req.method !== 'POST') return res.status(405).json({ error: 'method' });
    if (rateLimited(CODE_HASH))
      return res.status(429).json({ error: 'rate', message: 'Too many feed refreshes in one minute. Breathe a little ✿' });
    const body = (req.body && typeof req.body === 'object') ? req.body : {};
    if (body.action === 'laugh')
      return res.json({ laugh: await buildLaugh(!!body.force), fetchedAt: Date.now() });
    return res.json(await buildFeed());
  } catch (e) {
    return res.status(500).json({ error: 'feed error', message: 'The feed could not be reached. Try again.' });
  }
};
module.exports.FEED_SOURCES = FEED_SOURCES;
module.exports.FEED_CATS = FEED_CATS;
module.exports.parseFeed = parseFeed;
module.exports.mergeFeed = mergeFeed;
module.exports.decodeXml = decodeXml;
module.exports.buildFeed = buildFeed;
module.exports.buildLaugh = buildLaugh;
module.exports.laughSafe = laughSafe;
module.exports.parseComic = parseComic;
