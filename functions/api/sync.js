// Overclock — synchronisation pour Cloudflare Pages (Pages Functions + Workers KV)
// Réglages du projet Pages :
//   - liaison KV nommée OVERCLOCK (Settings → Bindings → KV namespace)
//   - variable secrète SYNC_TOKENS : l'« identifiant serveur » de chaque personne, séparés par des virgules.
//     Il est affiché dans l'appli (Réglages → Synchronisation). Ce n'est pas la clé secrète.
// Le serveur ne reçoit que des données chiffrées, jamais la clé qui permet de les lire.
// Conseil : ajoute une règle de limitation de débit (WAF → Rate limiting rules) sur /api/sync.
const MAX_BYTES = 20 * 1024 * 1024;
const HEADERS = { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', 'X-Frame-Options': 'DENY', 'Referrer-Policy': 'no-referrer', 'Content-Security-Policy': "default-src 'none'; frame-ancestors 'none'" };
// L'appli Android (origine https://localhost) appelle ce serveur depuis une autre origine : CORS limité à elle
const APP_ORIGIN = 'https://localhost';

const ID_RX = /^[a-f0-9]{64}$/;
async function digest(s) { return new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s))); }
// Comparaison en temps constant (sur les empreintes, de longueur fixe)
function same(a, b) { let d = 0; for (let i = 0; i < a.length; i++) d |= a[i] ^ b[i]; return d === 0; }
export async function allowed(env, id) {
  if (!ID_RX.test(id)) return false;
  const h = await digest(id); let ok = false;
  for (const t of String(env.SYNC_TOKENS || '').split(',').map(s => s.trim().toLowerCase()).filter(s => ID_RX.test(s))) if (same(h, await digest(t))) ok = true;
  return ok;
}
export async function slot(id) { return 'state:' + [...(await digest(id)).slice(0, 12)].map(b => b.toString(16).padStart(2, '0')).join(''); }
function validBox(d) {
  return d && typeof d === 'object' && d.v === 2 && typeof d.iv === 'string' && /^[A-Za-z0-9+/]{16}$/.test(d.iv)
    && typeof d.ct === 'string' && d.ct.length >= 24 && /^[A-Za-z0-9+/]+={0,2}$/.test(d.ct);
}
export async function onRequest({ request, env }) {
  const cors = request.headers.get('Origin') === APP_ORIGIN ? { 'Access-Control-Allow-Origin': APP_ORIGIN, 'Vary': 'Origin', 'Access-Control-Allow-Methods': 'GET, PUT', 'Access-Control-Allow-Headers': 'X-Overclock-Token, Content-Type', 'Access-Control-Max-Age': '600' } : {};
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
  const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: Object.assign({}, HEADERS, cors) });
  if (!env.OVERCLOCK) return json({ error: 'kv_missing' }, 500);
  if (request.method !== 'GET' && request.method !== 'PUT') return json({ error: 'method_not_allowed' }, 405);
  const id = (request.headers.get('X-Overclock-Token') || '').toLowerCase();
  if (!(await allowed(env, id))) return json({ error: 'unauthorized' }, 401);
  const key = await slot(id);
  const cur = (await env.OVERCLOCK.get(key, 'json')) || { rev: 0, data: null };
  if (request.method === 'GET') return json(cur);
  if (+(request.headers.get('Content-Length') || 0) > MAX_BYTES) return json({ error: 'too_large' }, 413);
  const text = await request.text();
  if (text.length > MAX_BYTES) return json({ error: 'too_large' }, 413);
  let body; try { body = JSON.parse(text); } catch (e) { return json({ error: 'bad_json' }, 400); }
  if (!body || !Number.isInteger(body.base) || !validBox(body.data)) return json({ error: 'bad_request' }, 400);
  if (body.base !== cur.rev) return json({ error: 'conflict', rev: cur.rev }, 409);
  const next = { rev: cur.rev + 1, at: Date.now(), data: { v: 2, iv: body.data.iv, ct: body.data.ct } };
  await env.OVERCLOCK.put(key, JSON.stringify(next));
  return json({ rev: next.rev });
}
