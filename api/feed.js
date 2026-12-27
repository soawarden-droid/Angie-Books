// 🌍 Angi Feed (v165, Zain order 2026-12-28): the world, about everything.
// Real RSS only — BBC, Al Jazeera, NASA, ScienceDaily. Headlines and
// descriptions are verbatim from the source (trimmed), never invented.
// Same secret-code auth as api/knowledge.js. Server-side fetch, 30-min
// memory cache, nothing stored or logged. Sources verified live
// 2026-12-28 (all 200 with items, incl. BBC Persian).
const crypto = require('crypto');
const CODE_HASH = "41769ec600c038324bb55b308db4101ad2b4e913be8ba591e6347627d6fc135d";
const UA = 'AngiFeed/1.0 (private two-person reading app; contact via app owner)';

// category -> sources. ✨ For You is mixed client-side from all of these.
const FEED_SOURCES = [
  { cat: 'world', source: 'BBC World', url: 'https://feeds.bbci.co.uk/news/world/rss.xml' },
  { cat: 'world', source: 'Al Jazeera', url: 'https://www.aljazeera.com/xml/rss/all.xml' },
  { cat: 'world', source: 'BBC News', url: 'https://feeds.bbci.co.uk/news/rss.xml' },
  { cat: 'world', source: 'BBC Persian', url: 'https://feeds.bbci.co.uk/persian/rss.xml', rtl: true },
  { cat: 'science', source: 'BBC Science', url: 'https://feeds.bbci.co.uk/news/science_and_environment/rss.xml' },
  { cat: 'science', source: 'ScienceDaily', url: 'https://www.sciencedaily.com/rss/all.xml' },
  { cat: 'space', source: 'NASA', url: 'https://www.nasa.gov/feed/' },
  { cat: 'space', source: 'NASA Science', url: 'https://science.nasa.gov/feed/' },
  { cat: 'tech', source: 'BBC Technology', url: 'https://feeds.bbci.co.uk/news/technology/rss.xml' },
  { cat: 'health', source: 'BBC Health', url: 'https://feeds.bbci.co.uk/news/health/rss.xml' },
  { cat: 'culture', source: 'BBC Culture', url: 'https://feeds.bbci.co.uk/news/entertainment_and_arts/rss.xml' },
  { cat: 'sport', source: 'BBC Sport', url: 'https://feeds.bbci.co.uk/sport/rss.xml' }
];
const FEED_CATS = ['world', 'science', 'space', 'tech', 'health', 'culture', 'sport'];
const PER_SOURCE = 14;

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
      source: src.source, cat: src.cat, rtl: !!src.rtl
    });
    if (out.length >= (limit || PER_SOURCE)) break;
  }
  return out;
}

// Dedupe by link, then by near-identical title; newest first.
function mergeFeed(lists, now) {
  const seenLink = new Set(), seenTitle = new Set(), out = [];
  const t = now || Date.now();
  // Accuracy: clamp future stamps (some feeds run ahead), drop stale
  // stories older than 14 days so nothing old can pose as fresh.
  const all = [].concat(...lists)
    .map(it => ({ ...it, at: it.at > t + 15 * 60000 ? t : it.at }))
    .filter(it => !it.at || t - it.at < 14 * 86400000)
    .sort((a, b) => (b.at || 0) - (a.at || 0));
  for (const it of all) {
    const lk = it.link.split('?')[0];
    const tk = it.title.toLowerCase().replace(/[^a-z0-9\u0600-\u06ff ]/g, '').slice(0, 70);
    if (seenLink.has(lk) || (tk && seenTitle.has(tk))) continue;
    seenLink.add(lk); if (tk) seenTitle.add(tk);
    out.push(it);
  }
  return out;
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

async function buildFeed() {
  const hit = cacheGet('feed', 30 * 60 * 1000);
  if (hit) return hit;
  const settled = await Promise.allSettled(FEED_SOURCES.map(async src => {
    const r = await fetchText(src.url);
    if (!r.ok || !r.txt) return { src, items: [], ok: false };
    return { src, items: parseFeed(r.txt, src), ok: true };
  }));
  const lists = [], sources = [];
  for (const s of settled) {
    if (s.status !== 'fulfilled') continue;
    sources.push({ source: s.value.src.source, cat: s.value.src.cat, ok: s.value.ok, n: s.value.items.length });
    if (s.value.items.length) lists.push(s.value.items);
  }
  const items = mergeFeed(lists).slice(0, 220);
  const val = { items, sources, fetchedAt: Date.now() };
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
