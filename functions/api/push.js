// Overclock — inscription aux notifications (Cloudflare Pages + KV). Protégé par le même identifiant serveur que la synchro.
//   GET    → clé publique, nombre d'appareils inscrits, heure du dernier passage du programme de rappels
//   PUT    → { items: [{ t, k }], sub? } : remplace les rappels à venir, et inscrit l'appareil si « sub » est fourni
//   POST   → { endpoint } : envoie une notification de test à cet appareil
//   DELETE → { endpoint } : désinscrit cet appareil
import { allowed, slot } from './sync.js';
import { vapid, cleanSub, cleanItems, addSub, send } from '../../server/push-core.js';
const HEADERS = { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', 'X-Frame-Options': 'DENY', 'Referrer-Policy': 'no-referrer', 'Content-Security-Policy': "default-src 'none'" };
const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: HEADERS });
export async function onRequest({ request, env }) {
  const M = request.method, kv = env.OVERCLOCK;
  if (!kv) return json({ error: 'kv_missing' }, 500);
  if (!['GET', 'PUT', 'POST', 'DELETE'].includes(M)) return json({ error: 'method_not_allowed' }, 405);
  const id = (request.headers.get('X-Overclock-Token') || '').toLowerCase();
  if (!(await allowed(env, id))) return json({ error: 'unauthorized' }, 401);
  const key = 'push:u:' + (await slot(id)).slice(6), u = (await kv.get(key, 'json')) || { subs: [], items: [] };
  const v = await vapid(kv);
  if (M === 'GET') return json({ key: v.pub, n: u.subs.length, run: ((await kv.get('push:run', 'json')) || {}).at || 0 });
  const text = await request.text(); if (text.length > 20000) return json({ error: 'too_large' }, 413);
  let b; try { b = JSON.parse(text); } catch (e) { return json({ error: 'bad_json' }, 400); }
  if (!b || typeof b !== 'object') return json({ error: 'bad_request' }, 400);
  if (M === 'PUT') {
    const items = cleanItems(b.items, Date.now()); if (!items) return json({ error: 'bad_items' }, 400);
    if (b.sub) { const s = cleanSub(b.sub); if (!s) return json({ error: 'bad_subscription' }, 400); u.subs = addSub(u.subs, s); }
    u.items = items; u.origin = new URL(request.url).origin;
    await kv.put(key, JSON.stringify(u)); return json({ n: u.subs.length });
  }
  const s = u.subs.find(x => x.endpoint === b.endpoint);
  if (M === 'DELETE') { if (s) { u.subs = u.subs.filter(x => x !== s); if (u.subs.length) await kv.put(key, JSON.stringify(u)); else await kv.delete(key); } return json({ n: u.subs.length }); }
  if (!s) return json({ error: 'not_subscribed' }, 404);
  let st = 0; try { st = await send(v, s, { k: 'test', l: s.l }, u.origin, Date.now(), fetch); } catch (e) { }
  return json({ status: st }, st >= 200 && st < 300 ? 200 : 502);
}
