// Copie l'appli web (index.html + src/) dans mobile/www pour Capacitor.
import { cpSync, rmSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const www = join(root, 'mobile', 'www');
rmSync(www, { recursive: true, force: true });
mkdirSync(www, { recursive: true });
for (const f of ['index.html', 'manifest.webmanifest', 'sw.js']) { try { cpSync(join(root, f), join(www, f)); } catch (e) { } }
for (const d of ['src', 'icons']) { try { cpSync(join(root, d), join(www, d), { recursive: true }); } catch (e) { } }
console.log('www prêt :', www);
