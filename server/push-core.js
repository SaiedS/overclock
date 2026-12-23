// Overclock — envoi de notifications Web Push, sans dépendance (Web Crypto).
// Utilisé par functions/api/push.js (inscription, test) et server/rappels.js (envoi programmé).
// Ce que le serveur connaît : l'adresse de notification du téléphone, et pour chaque rappel une heure et un code
// (« in » = arrivée, « ast » = astreinte…). Jamais les heures travaillées, le salaire ou les documents, qui restent chiffrés.
const te = new TextEncoder();
export const KINDS = ['in', 'pause', 'back', 'out', 'hs', 'ast', 'bul', 'fin'];
const MAX_SUBS = 5, MAX_ITEMS = 120, LATE = 20 * 60e3;

export const b64u = u8 => { let s = ''; for (const b of u8) s += String.fromCharCode(b); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
export const unb64u = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const cat = (...a) => { const r = new Uint8Array(a.reduce((n, x) => n + x.length, 0)); let o = 0; for (const x of a) { r.set(x, o); o += x.length; } return r; };

// Uniquement les services de notification des navigateurs : le serveur n'appelle aucune autre adresse
export function endpointOk(u) {
  if (typeof u !== 'string' || u.length > 1000) return false;
  let x; try { x = new URL(u); } catch (e) { return false; }
  return x.protocol === 'https:' && !x.port && !x.username && !x.password && /^(fcm\.googleapis\.com|([a-z0-9-]+\.)*push\.apple\.com|([a-z0-9-]+\.)*push\.services\.mozilla\.com|([a-z0-9-]+\.)*notify\.windows\.com)$/.test(x.hostname);
}
export function cleanSub(s) {
  if (!s || typeof s !== 'object' || !endpointOk(s.endpoint) || !s.keys) return null;
  const { p256dh, auth } = s.keys, rx = /^[A-Za-z0-9_-]+$/;
  if (typeof p256dh !== 'string' || typeof auth !== 'string' || p256dh.length !== 87 || auth.length !== 22 || !rx.test(p256dh) || !rx.test(auth)) return null;
  return { endpoint: s.endpoint, p256dh, auth, l: s.l === 'en' ? 'en' : 'fr' };
}
export function cleanItems(a, now) {
  if (!Array.isArray(a) || a.length > MAX_ITEMS) return null;
  const out = [];
  for (const x of a) { if (!x || !Number.isInteger(x.t) || !KINDS.includes(x.k)) return null; if (x.t > now - LATE && x.t < now + 40 * 864e5) out.push({ t: x.t, k: x.k }); }
  return out.sort((p, q) => p.t - q.t);
}
export function addSub(list, s) { return (list || []).filter(x => x.endpoint !== s.endpoint).concat([s]).slice(-MAX_SUBS); }

// Paire de clés VAPID : créée à la première utilisation et gardée dans l'espace KV du propriétaire
export async function vapid(kv) {
  let v = await kv.get('push:vapid', 'json');
  if (!v) {
    const k = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
    v = { pub: b64u(new Uint8Array(await crypto.subtle.exportKey('raw', k.publicKey))), jwk: await crypto.subtle.exportKey('jwk', k.privateKey) };
    await kv.put('push:vapid', JSON.stringify(v));
  }
  return v;
}
async function jwt(v, endpoint, origin, now) {
  const head = b64u(te.encode('{"typ":"JWT","alg":"ES256"}')), body = b64u(te.encode(JSON.stringify({ aud: new URL(endpoint).origin, exp: Math.floor(now / 1000) + 12 * 3600, sub: origin })));
  const key = await crypto.subtle.importKey('jwk', v.jwk, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  return head + '.' + body + '.' + b64u(new Uint8Array(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, te.encode(head + '.' + body))));
}
async function hkdf(salt, ikm, info, len) {
  const k = await crypto.subtle.importKey('raw', ikm, 'HKDF', false, ['deriveBits']);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info }, k, len * 8));
}
// RFC 8291 (aes128gcm). Le texte est complété à taille fixe pour que sa longueur ne révèle pas le rappel.
export async function encrypt(sub, obj) {
  const ua = unb64u(sub.p256dh), auth = unb64u(sub.auth), salt = crypto.getRandomValues(new Uint8Array(16));
  const uaKey = await crypto.subtle.importKey('raw', ua, { name: 'ECDH', namedCurve: 'P-256' }, false, []);
  const me = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']);
  const pub = new Uint8Array(await crypto.subtle.exportKey('raw', me.publicKey));
  const secret = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: uaKey }, me.privateKey, 256));
  const ikm = await hkdf(auth, secret, cat(te.encode('WebPush: info\0'), ua, pub), 32);
  const cek = await hkdf(salt, ikm, te.encode('Content-Encoding: aes128gcm\0'), 16), nonce = await hkdf(salt, ikm, te.encode('Content-Encoding: nonce\0'), 12);
  const txt = te.encode(JSON.stringify(obj)), plain = new Uint8Array(128); plain.set(txt); plain[txt.length] = 2;
  const key = await crypto.subtle.importKey('raw', cek, 'AES-GCM', false, ['encrypt']);
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: nonce }, key, plain));
  return cat(salt, new Uint8Array([0, 0, 16, 0, 65]), pub, ct);
}
export async function send(v, sub, obj, origin, now, doFetch) {
  if (!endpointOk(sub.endpoint)) return 410;
  const r = await doFetch(sub.endpoint, {
    method: 'POST', redirect: 'manual', body: await encrypt(sub, obj),
    headers: { 'Content-Type': 'application/octet-stream', 'Content-Encoding': 'aes128gcm', TTL: '1800', Urgency: 'high', Authorization: 'vapid t=' + await jwt(v, sub.endpoint, origin, now) + ', k=' + v.pub }
  });
  return r.status;
}
const ok = s => s >= 200 && s < 300, gone = s => s === 404 || s === 410;

// Passage programmé : envoie les rappels échus depuis le passage précédent (jamais deux fois, jamais plus de 20 min en retard)
export async function run(kv, now, doFetch) {
  let sent = 0; const v = await vapid(kv);
  const { keys } = await kv.list({ prefix: 'push:u:', limit: 20 });
  for (const { name } of keys) {
    const u = await kv.get(name, 'json'); if (!u || !u.subs || !u.subs.length || !u.items) continue;
    const sk = 'push:s:' + name.slice(7), last = ((await kv.get(sk, 'json')) || {}).last || 0;
    const due = u.items.filter(x => x.t <= now && x.t > Math.max(last, now - LATE)); if (!due.length) continue;
    const dead = new Set(); let done = 0, retry = 0;
    for (const s of u.subs) for (const x of due) {
      if (dead.has(s.endpoint)) continue;
      let st = 0; try { st = await send(v, s, { k: x.k, l: s.l }, u.origin, now, doFetch); } catch (e) { }
      if (ok(st)) done++; else if (gone(st)) dead.add(s.endpoint); else retry++;
    }
    sent += done;
    if (done || !retry) await kv.put(sk, JSON.stringify({ last: Math.max(...due.map(x => x.t)) }));
    if (dead.size) { const n = (await kv.get(name, 'json')) || u; n.subs = n.subs.filter(s => !dead.has(s.endpoint)); await kv.put(name, JSON.stringify(n)); }
  }
  await kv.put('push:run', JSON.stringify({ at: now }));
  return sent;
}
