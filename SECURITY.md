# Sécurité

Overclock manipule des données personnelles sensibles : salaire, horaires, congés, bulletins de paie. Ce document décrit comment elles sont protégées, ce qui reste à la charge de la personne qui héberge l'appli, et comment signaler un problème.

## Signaler une faille

N'ouvre pas de ticket public. Utilise **Security → Report a vulnerability** sur le dépôt GitHub (signalement privé). Décris l'impact, les étapes pour reproduire et la version concernée. Réponse visée sous 7 jours.

## Modèle de sécurité

| Où sont les données | Qui peut les lire |
|---|---|
| Navigateur (localStorage + IndexedDB pour les fichiers) | Toi, sur cet appareil. Toute personne ayant accès à ta session sur l'appareil. |
| Serveur de synchro (facultatif) | Personne : il ne reçoit qu'un bloc chiffré AES-256-GCM. Ni l'hébergeur ni l'administrateur n'ont la clé. |
| Notifications (facultatif, Cloudflare) | L'hébergeur voit l'heure et le type des rappels à venir (« arrivée », « astreinte »…) et l'adresse de notification de l'appareil. Rien d'autre. |
| Export JSON / CSV / Excel | Toute personne qui a le fichier : range-le comme un bulletin de paie. |

Il n'y a ni compte, ni cookie, ni statistiques, ni appel à un service tiers (sauf les notifications, si tu les actives : elles passent par le service du navigateur, Apple, Google, Mozilla ou Microsoft, avec un contenu chiffré). Les bibliothèques (pdf.js, pdf-lib, ExcelJS) sont livrées avec l'appli dans `src/vendor/` : aucun CDN.

## Synchronisation chiffrée de bout en bout

- La **clé secrète** est saisie (ou générée : 24 octets aléatoires) sur chaque appareil. Elle ne quitte jamais l'appareil.
- La clé de chiffrement est dérivée de la clé secrète par **PBKDF2-SHA-256, 600 000 itérations**. Chaque envoi utilise un IV aléatoire de 96 bits (AES-GCM : chiffrement + intégrité).
- Le serveur ne reçoit qu'un **identifiant serveur** = SHA-256(`overclock-auth-v2:` + clé secrète). C'est lui qu'on met dans `SYNC_TOKENS` ou `config.php`. Il prouve l'accès mais ne permet pas de déchiffrer.
- Côté serveur : comparaison en temps constant, format d'identifiant strict (64 hexadécimaux), seules les méthodes GET et PUT sont acceptées, corps limité à 20 Mo, seul un bloc `{v, iv, ct}` en base64 est enregistré, contrôle de version (409 en cas de conflit, pas d'écrasement silencieux).
- Version PHP : 10 essais refusés par IP sur 15 minutes, puis réponse 429. Fichiers en `0600`, dossier en `0700`. Sur Cloudflare, ajoute une règle de limitation de débit (WAF → Rate limiting rules) sur `/api/sync`.
- L'adresse de synchro doit être en `https://` (ou un chemin relatif). Le `http://` n'est accepté qu'en local.

## Notifications (hébergement Cloudflare)

- Facultatives, activées appareil par appareil. Elles exigent le même identifiant serveur que la synchro ; clés d'envoi (VAPID) créées sur ton Cloudflare et jamais partagées.
- L'appli envoie au plus 3 semaines de rappels, sous la forme `{heure, code}`. Les codes sont pris dans une liste fermée et les textes sont dans l'appli : aucun texte libre ne passe par le serveur, et le contenu reçu n'est jamais affiché tel quel.
- Messages chiffrés pour l'appareil (RFC 8291) et complétés à taille fixe. Le serveur n'appelle que les services de notification connus (liste fermée d'adresses, sans redirection).
- Toucher une notification ouvre l'appli ; seul le bouton « Pointer maintenant » enregistre un pointage.
- Le programme d'envoi (`server/rappels.js`) n'a pas d'adresse publique.

## Correspondance avec l'OWASP Top 10 (2021)

| Risque | Mesures dans Overclock |
|---|---|
| A01 Contrôle d'accès | Pas de compte. Synchro : un emplacement par identifiant, dérivé par empreinte (pas de chemin fourni par le client, pas de traversée de répertoire). Dossiers `data/`, `api/config.php`, `.git`, `deploy/` bloqués par les configurations fournies. |
| A02 Cryptographie | AES-256-GCM, PBKDF2 600 000 itérations, IV aléatoire, Web Crypto du navigateur (pas d'implémentation maison). HTTPS imposé pour la synchro, HSTS dans les configurations Caddy et Cloudflare. |
| A03 Injection | Tout texte affiché passe par une fonction d'échappement HTML (contenu et attributs). Politique CSP stricte : aucun script en ligne ni `eval` autorisé, scripts uniquement depuis le site. Export CSV : les cellules commençant par `=`, `+`, `-`, `@` sont neutralisées (pas de formule exécutée dans Excel). pdf.js tourne avec `isEvalSupported: false` (CVE-2024-4367). Côté serveur : aucune requête SQL, aucun nom de fichier venant du client. |
| A04 Conception | Données locales par défaut, synchro facultative et chiffrée de bout en bout, l'administrateur du serveur ne peut pas lire les données. |
| A05 Configuration | En-têtes fournis pour Caddy, nginx, Apache (`.htaccess`) et Cloudflare Pages (`_headers`) : CSP, `X-Frame-Options: DENY`, `nosniff`, `Referrer-Policy: no-referrer`, `Permissions-Policy`. Image Docker sans root, système de fichiers en lecture seule, sans capacités, port lié à 127.0.0.1. |
| A06 Composants vulnérables | Bibliothèques figées et livrées localement : pdf.js 3.11.174 (avec la protection ci-dessus), pdf-lib 1.17.1, ExcelJS 4.4.0. Licences dans `src/vendor/`. |
| A07 Authentification | Clé de 16 caractères minimum (générateur intégré), limitation des essais, délai aléatoire après un refus. |
| A08 Intégrité des données | Toute donnée externe (fichier importé, serveur, stockage local, saisie) est contrôlée avant usage : clés dangereuses (`__proto__`, `constructor`, `prototype`) supprimées, identifiants limités à `[A-Za-z0-9_.:-]`, dates, mois, heures et codes vérifiés par format, profondeur et tailles bornées, plages de dates de plus de 400 jours rejetées. AES-GCM détecte toute modification du bloc chiffré. |
| A09 Journalisation | Le serveur ne journalise rien du contenu. Le compteur d'essais ne garde qu'une empreinte de l'IP, 15 minutes. Les journaux d'accès de ton serveur web restent sous ta responsabilité. |
| A10 SSRF | Le serveur ne fait aucune requête sortante. |

## Tests effectués

- **XSS** : toutes les chaînes des données de démonstration (542 champs, y compris dates, identifiants et réglages) remplacées par une charge `"><img onerror=…><svg onload=…>`, puis tous les onglets et toutes les fiches ouverts : aucune exécution, aucun élément injecté.
- **Synchro** : deux navigateurs, conflit simulé, fichier du serveur vérifié (aucune donnée en clair) ; requêtes forgées (clé brute au lieu de l'identifiant, contenu non chiffré, méthode DELETE, 12 essais refusés → 429).

## Ce qui reste à ta charge

- Héberger en **HTTPS** uniquement.
- Pour une équipe, restreindre l'accès à l'instance : Cloudflare Access (connexion par e-mail pro ou Microsoft 365, gratuit jusqu'à 50 personnes) est décrit dans le README. Seul `/api/sync` reste joignable sans cette connexion, protégé par l'identifiant serveur.
- Si tu héberges pour des collègues : garder le serveur à jour, protéger `config.php`, idéalement placer `data_dir` hors du dossier public.
- Sur un appareil partagé, ne pas utiliser l'appli (ou effacer les données : Réglages → Tout effacer).
- Conserver la clé secrète : sans elle, les données du serveur sont perdues.
