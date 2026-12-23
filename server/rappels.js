// Overclock — Worker Cloudflare réveillé toutes les 5 minutes : envoie les rappels échus.
// Il n'a pas d'adresse publique et utilise le même espace KV (liaison OVERCLOCK) que la synchro.
import { run } from './push-core.js';
export default {
  async scheduled(ev, env) { await run(env.OVERCLOCK, Date.now(), fetch); }
};
