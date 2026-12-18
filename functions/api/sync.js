// Overclock — synchronisation pour Cloudflare Pages (Pages Functions + Workers KV)
// Réglages du projet Pages :
//   - liaison KV nommée OVERCLOCK (Settings → Bindings → KV namespace)
//   - variable secrète SYNC_TOKENS : une ou plusieurs clés séparées par des virgules (une par personne)
// Le serveur ne reçoit que des données déjà chiffrées par l'appli.
const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
async function slot(token) {
  const h = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token)));
  return 'state:' + [...h.slice(0, 12)].map(b => b.toString(16).padStart(2, '0')).join('');
}
function allowed(env, token) {
  if (!token || token.length < 12) return false;
  return String(env.SYNC_TOKENS || '').split(',').map(s => s.trim()).filter(Boolean).some(t => t.length === token.length && t === token);
}
export async function onRequest({ request, env }) {
  if (!env.OVERCLOCK) return json({ error: 'kv_missing' }, 500);
  const token = request.headers.get('X-Overclock-Token') || '';
  if (!allowed(env, token)) return json({ error: 'unauthorized' }, 401);
  const key = await slot(token);
  const cur = (await env.OVERCLOCK.get(key, 'json')) || { rev: 0, data: null };
  if (request.method === 'GET') return json(cur);
  if (request.method === 'PUT') {
    let body; try { body = await request.json(); } catch (e) { return json({ error: 'bad_json' }, 400); }
    if (!body || typeof body.base !== 'number' || !body.data || !body.data.ct) return json({ error: 'bad_request' }, 400);
    if (body.base !== cur.rev) return json({ error: 'conflict', rev: cur.rev }, 409);
    const next = { rev: cur.rev + 1, at: Date.now(), data: body.data };
    await env.OVERCLOCK.put(key, JSON.stringify(next));
    return json({ rev: next.rev });
  }
  return json({ error: 'method_not_allowed' }, 405);
}
