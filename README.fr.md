# Overclock

[English](README.md) · **Français**

> Suivi des heures sup, astreintes, congés et notes de frais. Local-first, pensé pour le téléphone, sans serveur.

Overclock est une petite application web pour suivre ses **heures supplémentaires**, ses **astreintes**, son **pointage**, ses **congés**, ses **bulletins de paie** et ses **notes de frais**, avec les règles françaises de base : majorations à 25 % / 50 %, congés en jours ouvrables, prime d'astreinte, estimation du net.

- **Aucune installation, aucun compte, aucun serveur** : tout tient dans une page web.
- **Les données restent dans ton navigateur**, sur ton appareil (localStorage pour les saisies, IndexedDB pour les fichiers). Rien n'est envoyé nulle part, sauf si tu actives la synchronisation optionnelle, chiffrée de bout en bout.
- **Bilingue** : français et anglais, bascule à tout moment avec le bouton en haut.
- Pensée pour le téléphone, utilisable sur ordinateur, thème clair et sombre.
- Livrée avec des **données de démonstration fictives** et une **visite guidée** : explore l'appli, puis efface tout et laisse l'**assistant de démarrage** t'accompagner pour saisir les tiennes.

| Accueil | Récap du mois | Statistiques | Notes de frais |
|---|---|---|---|
| ![Accueil](docs/fr/home.png) | ![Récap](docs/fr/summary.png) | ![Stats](docs/fr/stats.png) | ![Frais](docs/fr/expenses.png) |

## Démarrer

### En ligne avec GitHub Pages
1. Fork ce dépôt.
2. *Settings → Pages* → source : branche `main`, dossier `/ (root)`.
3. Ouvre l'adresse donnée par GitHub, puis ajoute la page à l'écran d'accueil de ton téléphone (Safari : Partager → « Sur l'écran d'accueil » ; Chrome : ⋮ → « Ajouter à l'écran d'accueil »).

### En local
```bash
git clone https://github.com/SaiedS/overclock.git
cd overclock
python3 -m http.server 8000
# puis ouvre http://localhost:8000
```
Passer par un petit serveur local est plus fiable que d'ouvrir `index.html` directement (certains navigateurs limitent le stockage en `file://`).

### Sur ton propre serveur (VPS, conteneur LXC, Raspberry Pi…)
Overclock n'est qu'un ensemble de fichiers statiques : n'importe quel serveur web peut le faire tourner 24 h/24. Le serveur ne voit jamais tes données : tout reste dans le navigateur de chaque visiteur, donc plusieurs personnes peuvent utiliser la même instance, chacune avec ses propres données.

1. **DNS** : crée un enregistrement `A` (et `AAAA` pour l'IPv6) qui fait pointer `overclock.example.com` vers l'IP publique de ton serveur. Ouvre les ports 80 et 443.
2. **Récupère le code** :
   ```bash
   sudo git clone https://github.com/SaiedS/overclock.git /var/www/overclock
   ```
3. **Sers-le en HTTPS**, avec une des configurations prêtes du dossier [`deploy/`](deploy) :
   - **Caddy** (le plus simple, certificat Let's Encrypt automatique) :
     ```bash
     sudo apt install caddy            # Debian 12+, Ubuntu 24.04+ ; sinon voir caddyserver.com/docs/install
     sudo cp /var/www/overclock/deploy/Caddyfile /etc/caddy/Caddyfile
     sudo nano /etc/caddy/Caddyfile    # remplace overclock.example.com par ton domaine
     sudo systemctl reload caddy
     ```
   - **nginx + Certbot** :
     ```bash
     sudo apt install nginx certbot python3-certbot-nginx
     sudo cp /var/www/overclock/deploy/nginx.conf /etc/nginx/sites-available/overclock
     sudo nano /etc/nginx/sites-available/overclock   # renseigne server_name
     sudo ln -s /etc/nginx/sites-available/overclock /etc/nginx/sites-enabled/
     sudo nginx -t && sudo systemctl reload nginx
     sudo certbot --nginx -d overclock.example.com
     ```
   - **Docker** : `docker compose -f deploy/compose.yaml up -d --build` sert l'appli sur le port 8080 ; place devant ton proxy HTTPS habituel (Caddy, Traefik, nginx…).
4. **Mises à jour** : `/var/www/overclock/deploy/update.sh` récupère la dernière version (`git pull`). Pour mettre à jour automatiquement chaque nuit : `echo "0 4 * * * root /var/www/overclock/deploy/update.sh" | sudo tee /etc/cron.d/overclock`.
5. **Instance privée (optionnel)** : décommente le bloc `basic_auth` du Caddyfile (génère le hash avec `caddy hash-password`) ou utilise `auth_basic` dans nginx.

Le HTTPS compte : sans lui, les téléphones peuvent refuser d'installer la page sur l'écran d'accueil, et la copie dans le presse-papiers peut être bloquée.

### Avec un hébergeur (accessible partout)
Choisis où vivent tes données :
- **Sur ton téléphone / navigateur** (par défaut) : n'importe quel hébergeur statique convient, gratuitement.
- **Sur le service**, synchronisées entre tes appareils : l'hébergeur fait aussi tourner le petit module de synchro fourni dans ce dépôt. Les données sont **chiffrées dans ton navigateur** avec ta clé de synchro avant l'envoi : l'hébergeur ne stocke qu'un bloc illisible. Les fichiers joints (PDF, photos) restent sur l'appareil où tu les as ajoutés.

| Service | Prix | Tes données | Module de synchro |
|---|---|---|---|
| GitHub Pages | gratuit | sur l'appareil | non |
| Netlify, Vercel | offre gratuite | sur l'appareil | non |
| **Cloudflare Pages** | offre gratuite | sur l'appareil **ou** synchronisées (Cloudflare KV) | `functions/api/sync.js` |
| Hébergement web mutualisé avec PHP : **OVHcloud**, **Gandi**, **o2switch**, **Infomaniak**, Hostinger… | payant | sur l'appareil **ou** synchronisées (fichiers chez l'hébergeur) | `api/sync.php` |
| Ton propre VPS (OVHcloud, Scaleway, Hetzner…) | payant | sur l'appareil **ou** synchronisées | `api/sync.php` avec PHP-FPM |

#### Cloudflare Pages (gratuit, avec synchro)
1. Fork ce dépôt sur GitHub.
2. Dans le tableau de bord Cloudflare, crée un projet **Pages** relié à ton fork par Git. Commande de build : *vide*. Dossier de sortie : `/`. Le dossier `functions/` est détecté tout seul.
3. Crée un **espace de noms KV** (Storage → KV), puis dans les réglages du projet ajoute une **liaison KV** nommée `OVERCLOCK` vers cet espace.
4. Dans les variables du projet, ajoute un **secret** `SYNC_TOKENS` contenant ta clé de synchro (au moins 12 caractères, par exemple `openssl rand -hex 24`). Plusieurs personnes peuvent partager l'instance : sépare leurs clés par des virgules, chaque clé a son propre espace.
5. Redéploie, puis ajoute ton **domaine personnalisé** dans le projet (si ton domaine utilise le DNS Cloudflare, l'enregistrement est créé tout seul ; sinon ajoute le CNAME indiqué).
6. Dans l'appli, sur chaque appareil : **Réglages → Synchronisation entre appareils**, adresse `api/sync`, ta clé → **Activer la synchronisation**.

#### Hébergement mutualisé PHP (OVHcloud, Gandi, o2switch, Infomaniak…)
1. Prends une offre d'hébergement web avec PHP et rattache-lui ton domaine (automatique en général si le domaine est chez le même hébergeur ; sinon un enregistrement `A` vers l'IP fournie). Active le **certificat SSL** Let's Encrypt gratuit dans l'espace client.
2. Envoie le contenu du dépôt dans le dossier public (souvent `www/`) par FTP/SFTP (FileZilla par exemple), ou fais un `git clone` en SSH si ton offre le permet : `index.html`, `src/`, `api/`, `data/`.
3. Copie `api/config.example.php` en `api/config.php` et mets-y ta ou tes clés. Si possible, indique dans `data_dir` un dossier **en dehors** de `www/` ; sinon le fichier `data/.htaccess` fourni bloque l'accès direct sur les hébergements Apache.
4. Dans l'appli : **Réglages → Synchronisation entre appareils**, adresse `api/sync.php`, ta clé → **Activer la synchronisation**.

#### Ton propre VPS
Suis « Sur ton propre serveur » plus haut, installe `php-fpm`, décommente la ligne PHP de `deploy/Caddyfile` (ou le bloc PHP de `deploy/nginx.conf`) et crée `api/config.php` comme ci-dessus. L'image Docker ne sert que l'appli statique (pas de synchro).

**Garde ta clé de synchro précieusement** : elle chiffre aussi tes données. Si tu la perds, la copie du serveur devient illisible (les données sur tes appareils ne sont pas touchées).

### Premier lancement : tutoriel pour les nouveaux utilisateurs
1. **Visite guidée.** Au premier lancement, un court tutoriel s'ouvre par-dessus les données de démo (salariée fictive « Camille Martin »). Parcours-le, ou coche **« Ne plus afficher au démarrage »** pour le masquer définitivement. Tu peux le rouvrir à tout moment dans **Réglages → Aide**.
2. **Efface la démo.** Sur le dernier écran du tutoriel (ou **Réglages → Données → Tout effacer**), supprime les données de démonstration.
3. **Assistant de démarrage.** Il se lance tout seul après l'effacement et prend environ cinq minutes. Tu peux le quitter et le reprendre plus tard depuis **Réglages → Aide**. Il passe par :
   - **Toi et ton contrat** : nom, entreprise, date d'entrée, convention collective (Syntec ou autre), durée de la journée.
   - **Rémunération** : salaire brut annuel, remboursement transport (Navigo…), part salariale de la mutuelle, taux de cotisations, taux de prélèvement à la source.
   - **Primes de l'année** : prime de vacances (obligatoire en convention Syntec), 13e mois ou prime de fin d'année, et le mois de versement.
   - **Astreinte** : prime par jour, coefficient week-end / férié, ton nom dans le planning.
   - **Bulletins de paie** : importe tes derniers bulletins en PDF (mois et montants lus automatiquement quand le format est reconnu) ou saisis les chiffres importants à la main : brut, heures sup, prime d'astreinte, primes, transport, net payé, impôt, solde de congés.
   - **Interventions d'astreinte** : colle tes interventions passées directement depuis un tableur (date, début, fin, temps réel, **heures comptées**, client, description…).
4. **Rappels.** Dans **Réglages → Pointage et rappels**, règle tes horaires habituels, active ou coupe chaque rappel, puis télécharge le fichier agenda (voir plus bas).

Tu peux recharger la démo à tout moment depuis **Réglages → Données**.

## Fonctionnalités

**Pointage**
- Arrivée, pause, pause WC, reprise et départ en un geste, avec un compteur en direct sur l'accueil.
- Historique par jour : temps travaillé, pauses, temps WC ; chaque pointage se corrige.
- **Solde d'heures** : chaque jour pointé compte travaillé − attendu (7 h par défaut, la moitié pour une demi-journée de congé, rien le week-end et les jours fériés). Une journée courte te met en négatif, une journée plus longue la rattrape.
- Quand une journée dépasse, tu choisis ce que devient ce temps : **heure sup** (payée, elle sort du solde : un retard reste à rattraper), **temps de travail** (reste dans le solde et rattrape les jours plus courts) ou **ignorer** (non compté).
- **Une heure sup demande l'accord de l'employeur.** Elle n'est due que si ton employeur l'a demandée ou autorisée avant, même implicitement. Quand tu transformes un dépassement en heure sup, l'appli te demande si elle est autorisée ; sinon, elle te prévient, te propose plutôt de la compter en temps de travail, et la marque « non autorisée » si tu la notes quand même.
- **Résumé par jour, par semaine et par mois** dans Récap → Temps de travail, avec le solde global et les jours à traiter.

![Temps de travail](docs/fr/working-time.png)

**Rappels**
- Rappels dans l'appli en haut de l'accueil : pointer l'arrivée / le départ, astreinte du jour, bulletin à importer (vers le 5e jour ouvré), notes de frais et congés 5 jours avant la fin du mois, heures sup ou intervention le soir.
- **Fichier agenda (.ics)** avec des alarmes natives : les rappels sonnent sur ton téléphone même appli fermée. Chaque type de rappel se désactive, et tes horaires sont réglables.

**Heures supplémentaires et astreintes**
- Collage des interventions d'astreinte depuis un tableur (avec ou sans ligne de titres).
- Saisie par plages horaires (plusieurs plages possibles), durée retenue modifiable.
- Astreintes : statut, priorité, client, contact, collègue, temps effectif ; l'heure entamée est comptée (modifiable).
- Majorations calculées **par semaine civile** (lundi → dimanche) : les 8 premières heures au-delà de 35 h à 25 %, les suivantes à 50 % (seuil réglable).
- Mois de paie modifiable pour chaque ligne (une heure faite le 31 peut partir sur le récap du mois suivant).
- Récap mensuel avec **mail prêt à copier**, export **Excel / CSV / JSON**.

**Prime d'astreinte**
- Planning des semaines d'astreinte (toi et tes collègues), calendrier du mois.
- Prime par jour, coefficient week-end / jour férié (jours fériés français calculés automatiquement).

**Congés**
- Journée entière ou demi-journée (matin / après-midi), périodes.
- Décompte en jours ouvrables : le vendredi compte 2 jours (vendredi + samedi), réglable ; jours fériés non décomptés.
- Acquisition 2,5 j/mois, périodes de référence juin → mai, solde N-1 / N.
- **Demande d'absence en PDF**, signée au doigt dans l'appli ; tu peux ensuite joindre le scan signé par ton responsable.

**Salaire**
- Historique des salaires bruts (chaque salaire s'applique à partir de sa date).
- Estimation du brut et du net du mois (cotisations, réduction de cotisations sur les heures sup, remboursement transport, prélèvement à la source), primes exceptionnelles.
- Saisie des bulletins pour comparer **calculé vs payé**, avec remboursement transport, mutuelle et prime de vacances.
- **Import des bulletins en PDF** : le mois et les montants sont lus automatiquement quand la mise en page est reconnue (testé sur une mise en page de paie française courante ; d'autres logiciels de paie peuvent demander une saisie manuelle). Les bulletins sont rangés dans Docs, prêts à consulter ou télécharger.

**Notes de frais**
- Dépenses par mois et par catégorie, factures jointes (PDF ou photo) ou « facture papier » cochée.
- **PDF à imprimer** : note de frais + factures à la suite ; fichier Excel.
- Rappel mensuel pour un abonnement récurrent.

**Documents**
- Toutes les factures, notes de frais et demandes de congé au même endroit, avec recherche et visionneuse intégrée.

## Règles de calcul (à adapter)

Les réglages par défaut suivent le Code du travail français dans les cas simples. Ta convention collective ou un accord d'entreprise peuvent prévoir autre chose (taux de majoration, contrepartie de l'astreinte, travail du dimanche, décompte des congés…). Vérifie et ajuste les réglages.

L'estimation du net est **indicative** : elle ne remplace pas ton bulletin de paie. Cette appli n'est pas un conseil juridique ou social.

## Sauvegarde

Les données sont liées au navigateur : si tu vides ses données ou changes d'appareil, elles ne suivent pas.
**Réglages → Sauvegarde → Exporter (JSON)** régulièrement ; l'import restaure les saisies.
Les fichiers joints (factures, scans) restent dans le navigateur et ne sont pas inclus dans l'export JSON.

## Structure

```
index.html        page unique
src/styles.css    styles (thème clair / sombre automatique)
src/i18n.js       traductions français / anglais
src/logic.js      calculs : majorations, jours fériés, congés, prime, net
src/demo.js       données de démonstration fictives
src/app.js        interface, stockage local, PDF, exports
docs/             captures d'écran (en/, fr/)
deploy/           configurations Caddy, nginx, Docker et script de mise à jour
api/sync.php      synchro pour hébergement PHP
functions/api/    synchro pour Cloudflare Pages
```

Bibliothèques chargées à la demande depuis cdnjs : [pdf-lib](https://pdf-lib.js.org) (génération des PDF), [PDF.js](https://mozilla.github.io/pdf.js/) (visionneuse), [ExcelJS](https://github.com/exceljs/exceljs) (exports Excel). Il faut donc être connecté pour générer un PDF ou un fichier Excel.

### Rappels et notifications
Une page web ne peut pas réveiller ton téléphone quand elle est fermée : Overclock passe donc par ton agenda. **Réglages → Pointage et rappels → Télécharger mes rappels**. Ouvre le fichier sur ton téléphone et ajoute-le à un calendrier dédié « Overclock ». Quand tu changes un réglage, supprime ce calendrier et importe le nouveau fichier. Les rappels s'affichent aussi dans l'appli.

### Lecture des bulletins PDF
Les PDF sont lus dans le navigateur avec PDF.js ; rien n'est envoyé. Le lecteur cherche des libellés comme *Période*, *Salaire de base*, *Heures supplémentaires 25 % / 50 %*, *Prime d'astreinte*, *Salaire brut*, *Net à payer avant impôt*, *Impôt sur le revenu prélevé à la source*, *Net payé*, *Solde* (congés). Si ton logiciel de paie utilise d'autres libellés, adapte `parseBulletin` dans `src/app.js` ; les contributions sont bienvenues.

### Traductions
Le français est la langue source de l'interface. `src/i18n.js` contient les textes anglais : correspondances exactes (`EN`), puis motifs pour les phrases construites avec des nombres ou des dates (`RX`, `FRAG`). Pour ajouter une langue, copie le bloc `EN`, traduis les valeurs et déclare-la dans `DICTS`. Les contributions sont bienvenues.

## Licence

MIT, voir [LICENSE](LICENSE).
