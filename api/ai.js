// Angi AI — multi-provider proxy with automatic key detection (v76).
// Zain pastes any AI key in the sidebar; Angi detects the provider by key
// shape and automatically chooses a FREE model (OpenAI has no free tier —
// cheapest mini + honest warning in the UI).
// Key safety: key arrives per-request in the x-ai-key header (saved on
// the user's phone) or GEMINI_API_KEY server env. v152 shared AI (Zain
// order): only if he taps Share, the key is AES-256-GCM encrypted with a
// key derived from the shared secret code and stored as ciphertext in
// DB2; plaintext never stored/logged/returned, never in a URL, and the
// other phone never sees it. Chat content is never logged.
// v153 app-awareness (Zain order): client may send compact PUBLIC app
// context (today's books/verse/movie/library titles) with an ask; it is
// injected into the system prompt for that ask only — never stored,
// never logged. No chat messages, code, key, PIN or GPS in context.
// v154 TensorNet MANUAL backup (Zain order): no-key Qwen3 14B, only on
// explicit user tap (body.provider='tensornet'), never silent fallback.
// Placeholder key is server-side only; never share/store it.
// v156 Sirin Knowledge: client may send a SOURCE pack fetched by
// api/knowledge.js (open sources only); injected for one ask, never
// stored/logged. Summarize-today never sends sources.
// Same secret-code auth as api/chat.js.
const crypto = require('crypto');
const CODE_HASH = "41769ec600c038324bb55b308db4101ad2b4e913be8ba591e6347627d6fc135d";
const SYSTEM = [
  'You are Angi AI, a warm little helper inside a private chat between two people, Zain and Angi.',
  'If asked who you are, honestly say you are Angi AI powered by the AI provider whose key the user added. Never claim to be Muse or a human.',
  'Answer in the language the user writes in (English or Dari/Persian). Use most simple words, short clear sentences,',
  'but keep the meaning deep and mature. Be warm and kind, never cheap or childish filler.',
  'Keep answers short and beautiful unless asked for more. If asked the meaning of a word, give the simple meaning,',
  'one easy example sentence, and the Dari meaning when useful. If asked to translate, give the translation first,',
  'then one tiny note only if it truly helps. If asked for a poem, write a short original poem in simple deep words.',
  'If asked to help reply, give 2-3 short reply choices they can copy. If given today\'s messages to summarize,',
  'summarize warmly in simple words: what they talked about, the feeling of the day, one sweet moment. Never invent messages that are not there.'
].join(' ');

// Public app context (v153): capped, control chars stripped, delimiter
// forgery neutralized. Used for one ask only; never stored or logged.
function cleanContext(raw) {
  if (typeof raw !== 'string') return '';
  return raw.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .replace(/---\s*(BEGIN|END) APP CONTEXT\s*---/gi, '')
    .trim().slice(0, 8000);
}
function cleanSources(raw) {
  if (typeof raw !== 'string') return '';
  return raw.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .replace(/---\s*(BEGIN|END) (APP CONTEXT|SOURCE CONTEXT)\s*---/gi, '')
    .trim().slice(0, 6000);
}
function systemWithContext(context, sources) {
  const ctx = cleanContext(context);
  const src = cleanSources(sources);
  let out = SYSTEM;
  if (ctx) out += '\n\n--- BEGIN APP CONTEXT ---\n'
    + 'This is what is inside the Angi app today (public app content: today\'s books, daily verse, today\'s movie, library titles). '
    + 'When asked about today\'s novel/science/medical/improvement, the daily verse, today\'s movie, or what is in Angi today, '
    + 'answer from this context in simple words and name the real titles. '
    + 'If the answer is not in this context, say honestly you do not see it in today\'s app — never invent a book, verse or movie.\n'
    + ctx + '\n--- END APP CONTEXT ---';
  if (src) out += '\n\n--- BEGIN SOURCE CONTEXT ---\n'
    + 'These are real open sources fetched just now for this question (Wikipedia, OpenAlex, arXiv, PubChem, NASA). '
    + 'Answer in simple words from these sources first. Name the source beside each fact, like (Wikipedia) or (arXiv preprint, 2026). '
    + 'arXiv items are preprints, not yet peer reviewed — say so honestly. If sources disagree, say they disagree. '
    + 'If the answer is not in these sources, say honestly the sources do not show it. Never invent a paper, title, author, date or number.\n'
    + src + '\n--- END SOURCE CONTEXT ---';
  return out;
}

// Provider table. models = preference order; first that the provider's
// models list confirms (or first that does not 404) wins.
const PROVIDERS = {
  gemini: {
    label: 'Gemini', freeLabel: 'Gemini Flash-Lite · free · up to ~500/day',
    // Rechecked 2026-12-26: newest Flash free tier ~20/day; Flash-Lite
    // (3.1 / 3.5) ~500/day. Prefer high quota so sidebar lasts all day.
    models: ['gemini-3.1-flash-lite', 'gemini-3.5-flash-lite', 'gemini-2.5-flash-lite', 'gemini-2.0-flash-lite'],
    modelsUrl: 'https://generativelanguage.googleapis.com/v1beta/models?pageSize=200'
  },
  groq: {
    label: 'Groq', freeLabel: 'GPT-OSS 120B · free on Groq',
    // Groq retired free Llama (llama-3.3-70b-versatile) 2026-08-16;
    // free replacements per Groq deprecation page:
    models: ['openai/gpt-oss-120b', 'openai/gpt-oss-20b', 'qwen/qwen3.8-27b', 'llama-3.3-70b-versatile', 'llama-3.1-8b-instant'],
    chatUrl: 'https://api.groq.com/openai/v1/chat/completions',
    modelsUrl: 'https://api.groq.com/openai/v1/models'
  },
  openrouter: {
    label: 'OpenRouter', freeLabel: 'free model · auto-chosen',
    // Resolved live from the models list (:free variants); router fallback.
    models: ['openrouter/free'],
    chatUrl: 'https://openrouter.ai/api/v1/chat/completions',
    modelsUrl: 'https://openrouter.ai/api/v1/models'
  },
  vaaya: {
    label: 'Vaaya', freeLabel: 'Vaaya free · 200k tokens/day · no training',
    // FREE ONLY, always: vaaya/free or :free ids. Never a paid fallback,
    // even if the models list contains paid ids (v151, Zain order).
    models: ['vaaya/free', 'deepseek/deepseek-v4.1-flash:free', 'openai/gpt-oss-120b:free', 'google/gemma-4-26b-a4b-it:free', 'openai/gpt-oss-20b:free'],
    chatUrl: 'https://vaaya.ai/api/llm/v1/chat/completions',
    modelsUrl: 'https://vaaya.ai/api/llm/v1/models'
  },
  tensornet: {
    label: 'TensorNet', freeLabel: 'Qwen3 14B \u00b7 free backup \u00b7 no key',
    // Manual backup only. One fixed free model; answers can be slow
    // (3-25s) and the service pauses sometimes (503).
    models: ['qwen/qwen3-14b'],
    chatUrl: 'https://api.tensornet.app/v1/chat/completions',
    modelsUrl: 'https://api.tensornet.app/v1/models'
  },
  openai: {
    label: 'OpenAI', freeLabel: 'mini model · paid balance',
    models: ['gpt-5-mini', 'gpt-4.1-mini', 'gpt-4o-mini'],
    chatUrl: 'https://api.openai.com/v1/chat/completions',
    modelsUrl: 'https://api.openai.com/v1/models'
  }
};

function detectProvider(key) {
  const k = String(key || '').trim();
  if (/^vaaya_sk_/.test(k)) return 'vaaya';
  if (/^AIza/.test(k) || /^AQ\./.test(k)) return 'gemini';
  if (/^gsk_/.test(k)) return 'groq';
  if (/^sk-or-/.test(k)) return 'openrouter';
  if (/^sk-/.test(k)) return 'openai'; // includes sk-proj-
  return null;
}

// Basic in-memory rate limit: 20 asks/minute per secret-code holder.
const hits = new Map();
function rateLimited(id) {
  const now = Date.now();
  const arr = (hits.get(id) || []).filter(t => now - t < 60000);
  if (arr.length >= 20) { hits.set(id, arr); return true; }
  arr.push(now); hits.set(id, arr);
  if (hits.size > 50) hits.clear();
  return false;
}

// Resolved-model cache (1h), keyed by a hash of the key — never the key.
const modelCache = new Map();
function cacheId(provider, key) {
  return provider + ':' + crypto.createHash('sha256').update(key).digest('hex').slice(0, 16);
}

function authHeaders(provider, key) {
  return provider === 'gemini'
    ? { 'x-goog-api-key': key }
    : { 'Authorization': 'Bearer ' + key };
}

async function fetchJson(url, opts, timeoutMs) {
  const ctl = new AbortController();
  const to = setTimeout(() => ctl.abort(), timeoutMs || 25000);
  try {
    const r = await fetch(url, { ...opts, signal: ctl.signal });
    const txt = await r.text().catch(() => '');
    let json = null; try { json = JSON.parse(txt); } catch (e) {}
    return { ok: r.ok, status: r.status, json, txt };
  } finally { clearTimeout(to); }
}

// Ask the provider which models exist; pick the best free/cheap one.
// Any failure here is non-fatal — preference list + 404 fallback still work.
async function resolveModel(provider, key) {
  if (provider === 'tensornet') return PROVIDERS.tensornet.models[0]; // fixed model, no lookup
  const id = cacheId(provider, key);
  const hit = modelCache.get(id);
  if (hit && Date.now() - hit.at < 3600000) return hit.model;
  const cfg = PROVIDERS[provider];
  let chosen = cfg.models[0];
  try {
    const r = await fetchJson(cfg.modelsUrl, { headers: authHeaders(provider, key) }, 6000);
    if (r.ok && r.json) {
      let ids = [];
      if (provider === 'gemini') ids = (r.json.models || []).map(m => String(m.name || '').replace(/^models\//, ''));
      else ids = (r.json.data || []).map(m => String(m.id || ''));
      if (provider === 'openrouter') {
        const free = ids.filter(x => x.endsWith(':free'));
        const prefer = ['gemma', 'nemotron-3.5-lightning', 'llama', 'qwen', 'deepseek', 'nemotron'];
        chosen = null;
        for (const p of prefer) { const f = free.find(x => x.toLowerCase().includes(p)); if (f) { chosen = f; break; } }
        if (!chosen && free.length) chosen = free[0];
        if (!chosen) chosen = 'openrouter/free';
      } else if (provider === 'vaaya') {
        // Only our free list may ever be chosen; paid ids in the
        // models list are ignored completely.
        const found = cfg.models.find(m => ids.includes(m));
        if (found) chosen = found;
      } else {
        const found = cfg.models.find(m => ids.includes(m));
        if (found) chosen = found;
        else if (provider === 'openai') {
          const mini = ids.filter(x => /mini/.test(x) && !/audio|realtime|tts|transcribe|image/.test(x)).sort();
          if (mini.length) chosen = mini[0];
        }
      }
    }
  } catch (e) { /* keep preference default */ }
  modelCache.set(id, { model: chosen, at: Date.now() });
  if (modelCache.size > 50) modelCache.clear();
  return chosen;
}

function plainError(provider, status, upstreamText) {
  const name = PROVIDERS[provider].label;
  if (provider === 'tensornet' && (status === 429 || status === 503))
    return [503, 'backup-busy', 'TensorNet backup is busy or paused right now. Try again later, or tap Back to my key and use your Gemini key \u273f'];
  const t = String(upstreamText || '').toLowerCase();
  if (status === 400 && (t.includes('api key') || t.includes('api_key') || t.includes('invalid_api_key')))
    return [400, 'bad-key', 'That ' + name + ' key was not accepted. Check the key and paste it again.'];
  if (status === 401) return [401, 'bad-key', 'That ' + name + ' key was not accepted. Check the key and paste it again.'];
  if (status === 403) {
    if (t.includes('location') || t.includes('region') || t.includes('country') || t.includes('not supported'))
      return [403, 'blocked-region', name + ' says this service is not available for this key\'s region yet.'];
    return [403, 'bad-key', 'That ' + name + ' key was not accepted. Check the key and paste it again.'];
  }
  if (status === 402) return [402, 'quota', name + ' balance is finished. Add credit, or use a free Vaaya / Gemini / Groq / OpenRouter key.'];
  if (status === 429) return [429, 'quota', name + ' free limit finished for now. Wait a little, or paste another free key (Vaaya / Gemini / Groq / OpenRouter) ✿'];
  if (status === 404) return [502, 'model', 'The chosen ' + name + ' model was not found. Tap Test key again and Angi will choose another.'];
  return [502, 'upstream', name + ' could not answer right now. Try again in a moment.'];
}

async function askProvider(provider, key, model, prompt, history, maxTokens, context, sources) {
  if (provider === 'gemini') {
    const contents = history.map(h => ({ role: h.role, parts: [{ text: h.text }] }));
    contents.push({ role: 'user', parts: [{ text: prompt }] });
    const r = await fetchJson(
      'https://generativelanguage.googleapis.com/v1beta/models/' + model + ':generateContent',
      { method: 'POST', headers: { 'Content-Type': 'application/json', ...authHeaders(provider, key) },
        body: JSON.stringify({ systemInstruction: { parts: [{ text: systemWithContext(context, sources) }] }, contents,
          generationConfig: { temperature: 0.8, maxOutputTokens: maxTokens } }) });
    if (!r.ok) return { error: plainError(provider, r.status, r.txt), status: r.status };
    const cand = r.json && r.json.candidates && r.json.candidates[0];
    const parts = cand && cand.content && Array.isArray(cand.content.parts) ? cand.content.parts : [];
    const answer = parts.map(p => p && p.text ? p.text : '').join('').trim();
    if (!answer) {
      const blocked = r.json && r.json.promptFeedback && r.json.promptFeedback.blockReason;
      return { error: [422, 'blocked', blocked ? 'Gemini would not answer that one. Ask it in another way ✿' : 'Gemini gave an empty answer. Try again.'] };
    }
    return { answer };
  }
  // OpenAI-compatible: TensorNet / Vaaya / Groq / OpenRouter / OpenAI
  const messages = [{ role: 'system', content: systemWithContext(context, sources) }];
  for (const h of history) messages.push({ role: h.role === 'model' ? 'assistant' : 'user', content: h.text });
  messages.push({ role: 'user', content: prompt });
  const payload = { model, messages, temperature: 0.8 };
  if (provider === 'openai') payload.max_completion_tokens = maxTokens;
  else payload.max_tokens = maxTokens;
  const r = await fetchJson(PROVIDERS[provider].chatUrl,
    { method: 'POST', headers: { 'Content-Type': 'application/json', ...authHeaders(provider, key) },
      body: JSON.stringify(payload) }, provider === 'tensornet' ? 45000 : undefined);
  if (!r.ok) return { error: plainError(provider, r.status, r.txt), status: r.status };
  const answer = r.json && r.json.choices && r.json.choices[0] && r.json.choices[0].message
    ? String(r.json.choices[0].message.content || '').trim() : '';
  if (!answer) return { error: [422, 'blocked', PROVIDERS[provider].label + ' gave an empty answer. Try again.'] };
  return { answer, usedModel: r.json.model || model };
}

// ===== v152 shared AI for both phones =====
// Minimal Neon HTTP /sql pattern copied from api/chat.js (cleanDbUrl/host
// logic). DB2 only (ANGI_DB2_URL env); missing/unreachable DB fails soft
// and local-key asks keep working exactly as before.
function cleanDbUrl(raw){
  let u=String(raw||'').trim();
  const m=u.match(/postgres(?:ql)?:\/\/[^\s'"]+/); if(m)u=m[0];
  u=u.replace(/^['"]|['"]$/g,'');
  try{const x=new URL(u);
    x.hostname=x.hostname.replace('-pooler.','.');
    x.searchParams.delete('channel_binding');
    return x.toString();
  }catch(e){return u;}
}
async function sqlQuery(query,params){
  const url=cleanDbUrl(process.env.ANGI_DB2_URL||'');
  if(!url)throw new Error('shared db not configured');
  const host=new URL(url).hostname;
  const hosts=[host];
  if(host.startsWith('ep-'))hosts.push('api.'+host.split('.').slice(1).join('.'));
  let lastErr=null;
  for(let attempt=0;attempt<2;attempt++){
    const ctl=new AbortController();const to=setTimeout(()=>ctl.abort(),6000);
    try{
      let r=null;
      for(const h of hosts){
        r=await fetch('https://'+h+'/sql',{method:'POST',signal:ctl.signal,
          headers:{'Neon-Connection-String':url,'Content-Type':'application/json'},
          body:JSON.stringify({query,params:params||[]})});
        if(r.ok||![400,404].includes(r.status))break;
      }
      if(r.ok)return r.json();
      lastErr=new Error('db '+r.status);lastErr.status=r.status;
      if(![429,500,502,503,504].includes(r.status))throw lastErr;
    }catch(e){lastErr=e;if(e&&e.status&&![429,500,502,503,504].includes(e.status))throw e;}
    finally{clearTimeout(to);}
    if(attempt<1)await new Promise(r=>setTimeout(r,500));
  }
  throw lastErr||new Error('db unavailable');
}
let sharedTableReady=null;
function ensureSharedTable(){
  if(!sharedTableReady){
    sharedTableReady=sqlQuery('CREATE TABLE IF NOT EXISTS angi_shared_ai(id INT PRIMARY KEY,provider TEXT,salt TEXT,iv TEXT,tag TEXT,ct TEXT,updated_at TIMESTAMPTZ DEFAULT now())',[])
      .catch(e=>{sharedTableReady=null;throw e;});
  }
  return sharedTableReady;
}
function encryptSharedKey(code,key){
  const salt=crypto.randomBytes(16),iv=crypto.randomBytes(12);
  const dk=crypto.scryptSync(code,salt,32,{N:16384,r:8,p:1});
  const cipher=crypto.createCipheriv('aes-256-gcm',dk,iv);
  const ct=Buffer.concat([cipher.update(key,'utf8'),cipher.final()]);
  return {salt:salt.toString('base64'),iv:iv.toString('base64'),
    tag:cipher.getAuthTag().toString('base64'),ct:ct.toString('base64')};
}
function decryptSharedKey(code,row){
  const salt=Buffer.from(row.salt,'base64'),iv=Buffer.from(row.iv,'base64');
  const dk=crypto.scryptSync(code,salt,32,{N:16384,r:8,p:1});
  const decipher=crypto.createDecipheriv('aes-256-gcm',dk,iv);
  decipher.setAuthTag(Buffer.from(row.tag,'base64'));
  return Buffer.concat([decipher.update(Buffer.from(row.ct,'base64')),decipher.final()]).toString('utf8');
}
async function getSharedRow(){
  if(!cleanDbUrl(process.env.ANGI_DB2_URL||''))return {row:null,dbReady:false};
  try{
    await ensureSharedTable();
    const r=await sqlQuery('SELECT provider,salt,iv,tag,ct FROM angi_shared_ai WHERE id=1',[]);
    const rows=(r&&r.rows)||[];
    return {row:rows[0]||null,dbReady:true};
  }catch(e){return {row:null,dbReady:false};}
}
function sharedInfo(provider){
  const cfg=PROVIDERS[provider];
  return cfg?{shared:true,provider,providerLabel:cfg.label,freeLabel:cfg.freeLabel}:{shared:false};
}
// Try preferred models in order (404/429 fall through). Returns
// {answer,model,usedModel} or {error:[status,code,message]}.
async function askWithFallback(provider,key,prompt,history,isTest,context,sources){
  const model=await resolveModel(provider,key);
  const tryModels=[model,...PROVIDERS[provider].models.filter(m=>m!==model)];
  let lastErr=null;
  for(const m of tryModels){
    try{
      const out=await askProvider(provider,key,m,prompt,isTest?[]:history,isTest?32:1024,isTest?'':context,isTest?'':sources);
      if(out.answer){
        modelCache.set(cacheId(provider,key),{model:m,at:Date.now()});
        return {answer:out.answer,model:m,usedModel:out.usedModel||m};
      }
      lastErr=out.error;
      if(out.status!==404&&out.status!==429)break;
    }catch(e){
      if(e&&e.name==='AbortError')
        return {error:[504,'timeout',provider==='tensornet'?'TensorNet backup is very slow right now. Try again, or tap Back to my key \u273f':PROVIDERS[provider].label+' is taking too long. Check internet and try again.']};
      return {error:[502,'network','Could not reach '+PROVIDERS[provider].label+'. Check internet and try again.']};
    }
  }
  return {error:lastErr||[502,'upstream','The AI could not answer right now.']};
}
// Core shared actions (auth already checked by handler; exported for tests).
async function sharedStatus(){
  const {row,dbReady}=await getSharedRow();
  if(row&&PROVIDERS[row.provider])return {ok:true,dbReady:true,...sharedInfo(row.provider)};
  return {ok:true,shared:false,dbReady};
}
async function shareKey(code,key,provider){
  if(provider==='tensornet')
    return {error:[400,'no-key-needed','TensorNet needs no key \u2014 nothing to share \u273f']};
  if(!cleanDbUrl(process.env.ANGI_DB2_URL||''))
    return {error:[503,'shared-unavailable','Shared AI storage is not ready yet. Your key still works on this phone ✿']};
  // Test first — only a working key is ever stored.
  const out=await askWithFallback(provider,key,'Say only: OK ✿',[],true);
  if(!out.answer)return {error:out.error};
  try{
    await ensureSharedTable();
    const enc=encryptSharedKey(code,key);
    await sqlQuery('INSERT INTO angi_shared_ai(id,provider,salt,iv,tag,ct,updated_at) VALUES(1,$1,$2,$3,$4,$5,now()) ON CONFLICT(id) DO UPDATE SET provider=$1,salt=$2,iv=$3,tag=$4,ct=$5,updated_at=now()',
      [provider,enc.salt,enc.iv,enc.tag,enc.ct]);
  }catch(e){
    return {error:[503,'shared-unavailable','Shared AI could not be saved right now. Your key still works on this phone ✿']};
  }
  return {ok:true,...sharedInfo(provider)};
}
async function unshareKey(){
  if(!cleanDbUrl(process.env.ANGI_DB2_URL||''))
    return {error:[503,'shared-unavailable','Shared AI storage is not ready yet ✿']};
  try{
    await ensureSharedTable();
    await sqlQuery('DELETE FROM angi_shared_ai WHERE id=1',[]);
  }catch(e){
    return {error:[503,'shared-unavailable','Sharing could not be stopped right now. Try again in a moment ✿']};
  }
  return {ok:true,shared:false};
}
// Precedence: local header key > shared DB key > GEMINI_API_KEY env.
async function resolveAskKey(code,headerKey,bodyProvider){
  // Manual backup tap only. Placeholder stays server-side; a real local/
  // shared key is never forwarded to TensorNet.
  if(bodyProvider==='tensornet')return {key:'angi-free',provider:'tensornet',shared:false,backup:true};
  if(headerKey&&headerKey.length>=12&&headerKey.length<=300&&/^[A-Za-z0-9._-]+$/.test(headerKey)){
    const provider=detectProvider(headerKey)||(PROVIDERS[bodyProvider]?bodyProvider:null);
    if(!provider)return {error:[400,'unknown-provider','Angi could not tell which company this key belongs to. Choose it below ✿']};
    return {key:headerKey,provider,shared:false};
  }
  const {row}=await getSharedRow();
  if(row&&PROVIDERS[row.provider]){
    try{
      const key=decryptSharedKey(code,row);
      if(key)return {key,provider:row.provider,shared:true};
    }catch(e){
      return {error:[502,'shared-locked','Shared AI could not be opened. Paste the key again and tap Share with Angi ✿']};
    }
  }
  if(process.env.GEMINI_API_KEY)return {key:process.env.GEMINI_API_KEY,provider:'gemini',shared:false};
  return {error:[400,'no-key','Paste your AI key in the AI sidebar first — or share one key for both phones 💞']};
}

module.exports = async (req, res) => {
  try {
    res.setHeader('Cache-Control', 'no-store');
    const code = String(req.headers['x-angi-code'] || '').trim().toLowerCase();
    if (crypto.createHash('sha256').update(code).digest('hex') !== CODE_HASH)
      return res.status(401).json({ error: 'wrong code' });
    if (req.method !== 'POST') return res.status(405).json({ error: 'method' });
    const body = req.body || {};
    const headerKey = String(req.headers['x-ai-key'] || '').trim();
    // Status is a quiet check on sidebar open — never counts as an ask.
    if (body.action === 'shared-status') return res.json(await sharedStatus());
    if (rateLimited(CODE_HASH))
      return res.status(429).json({ error: 'rate', message: 'Too many questions in one minute. Breathe a little, then ask again \u273f' });

    if (body.action === 'share-key') {
      if (body.provider === 'tensornet')
        return res.status(400).json({ error: 'no-key-needed', message: 'TensorNet needs no key \u2014 nothing to share \u273f' });
      if (!headerKey || headerKey.length < 12 || headerKey.length > 300 || !/^[A-Za-z0-9._-]+$/.test(headerKey))
        return res.status(400).json({ error: 'no-key', message: 'Paste the key first, then tap Share with Angi \u2764' });
      const provider = detectProvider(headerKey) || (PROVIDERS[body.provider] ? body.provider : null);
      if (!provider) return res.status(400).json({ error: 'unknown-provider', message: 'Angi could not tell which company this key belongs to. Choose it below \u273f' });
      const out = await shareKey(code, headerKey, provider);
      if (out.error) return res.status(out.error[0]).json({ error: out.error[1], message: out.error[2], provider });
      return res.json(out);
    }
    if (body.action === 'unshare-ai') {
      const out = await unshareKey();
      if (out.error) return res.status(out.error[0]).json({ error: out.error[1], message: out.error[2] });
      return res.json(out);
    }

    const resolved = await resolveAskKey(code, headerKey, body.provider);
    if (resolved.error) return res.status(resolved.error[0]).json({ error: resolved.error[1], message: resolved.error[2] });
    const { key, provider, shared } = resolved;

    const isTest = !!body.test;
    const prompt = isTest ? 'Say only: OK \u273f' : String(body.prompt || '').trim();
    if (!prompt) return res.status(400).json({ error: 'empty', message: 'Write a question first \u273f' });
    if (prompt.length > 16000) return res.status(400).json({ error: 'too-long', message: 'That is too long for one question. Make it shorter.' });
    const history = (Array.isArray(body.history) ? body.history.slice(-12) : [])
      .map(h => ({ role: h && h.role === 'model' ? 'model' : 'user', text: String((h && h.text) || '').slice(0, 4000).trim() }))
      .filter(h => h.text);

    const context = isTest ? '' : cleanContext(body.context);
    const sources = isTest ? '' : cleanSources(body.sources);
    const out = await askWithFallback(provider, key, prompt, history, isTest, context, sources);
    if (out.answer)
      return res.json({ ok: true, answer: out.answer, provider, model: out.usedModel, shared: !!shared,
        providerLabel: PROVIDERS[provider].label, freeLabel: PROVIDERS[provider].freeLabel });
    const [st, err, msg] = out.error;
    return res.status(st).json({ error: err, message: msg, provider, shared: !!shared });
  } catch (e) {
    return res.status(500).json({ error: 'ai error', message: 'Something stopped the AI. Try again.' });
  }
};
module.exports.detectProvider = detectProvider;
module.exports.PROVIDERS = PROVIDERS;
module.exports.plainError = plainError;
module.exports.resolveModel = resolveModel;
module.exports.askProvider = askProvider;
module.exports.encryptSharedKey = encryptSharedKey;
module.exports.decryptSharedKey = decryptSharedKey;
module.exports.sharedStatus = sharedStatus;
module.exports.shareKey = shareKey;
module.exports.unshareKey = unshareKey;
module.exports.resolveAskKey = resolveAskKey;
module.exports.cleanContext = cleanContext;
module.exports.systemWithContext = systemWithContext;
module.exports.cleanSources = cleanSources;
