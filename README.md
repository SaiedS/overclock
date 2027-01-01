# Overclock

**Français** · [English](README.en.md)

> Suivi des heures sup, astreintes, pointage, congés, bulletins de paie et notes de frais. Local-first, pensé pour le téléphone, chiffré quand il se synchronise.

Overclock est une petite application web pour suivre ses **heures supplémentaires**, ses **astreintes**, son **pointage**, ses **congés**, ses **bulletins de paie** et ses **notes de frais**, avec les règles françaises : majorations selon ta **convention collective** (Syntec par défaut), contingent annuel, congés d'ancienneté, prime d'astreinte, estimation du net.

Elle est faite pour être partagée entre collègues : une seule instance peut servir toute une équipe, chacun garde ses propres données, et personne (pas même l'administrateur du serveur) ne peut lire celles des autres.

- **Aucune installation, aucun compte** : tout tient dans une page web.
- **Les données restent dans ton navigateur**, sur ton appareil. Rien n'est envoyé nulle part, sauf si tu actives la synchronisation, **chiffrée de bout en bout**, ou les notifications (seulement l'heure et le type des rappels).
- **Sécurisée** : politique CSP stricte, données contrôlées à chaque chargement, aucune bibliothèque chargée depuis Internet. Voir [SECURITY.md](SECURITY.md).
- **Bilingue** : français et anglais, bascule à tout moment avec le bouton en haut.
- Pensée pour le téléphone, utilisable sur ordinateur, thème clair et sombre.
- Livrée avec des **données de démonstration fictives**, une **visite guidée** et un **assistant de démarrage**.

| Jour | Paie du mois | Statistiques | Notes de frais |
|---|---|---|---|
| ![Accueil](docs/fr/home.png) | ![Récap](docs/fr/summary.png) | ![Stats](docs/fr/stats.png) | ![Frais](docs/fr/expenses.png) |

## Sommaire
- [Démarrer](#démarrer)
- [Héberger ta propre copie (guide pas à pas)](HEBERGER.md)
- [Sur ton téléphone : Android et iPhone](#sur-ton-téléphone--android-et-iphone)
- [Premier lancement](#premier-lancement)
- [Fonctionnalités](#fonctionnalités)
- [Convention collective et règles de calcul](#convention-collective-et-règles-de-calcul)
- [Synchronisation entre appareils](#synchronisation-entre-appareils)
- [Sécurité et confidentialité](#sécurité-et-confidentialité)
- [Sauvegarde](#sauvegarde)
- [Structure du code](#structure-du-code)

## Démarrer

### Instance privée pour ton équipe : Cloudflare Pages + Access (recommandé, gratuit)

> **Chacun sa copie ?** Si chaque collègue préfère héberger sa propre instance, à son nom, le guide pas à pas est ici : **[Héberger ta propre copie d'Overclock](HEBERGER.md)** (fork GitHub + Cloudflare, environ 25 minutes, mises à jour en un clic avec « Sync fork », sans perte de données).


L'appli et l'APK Android sont publiés sur Cloudflare et **réservés aux personnes autorisées** : les autres ne voient qu'une page de connexion. Gratuit jusqu'à 50 utilisateurs, sans nom de domaine à acheter (adresse `overclock.pages.dev`).

**1. Compte et jeton Cloudflare**
1. Crée un compte sur [dash.cloudflare.com](https://dash.cloudflare.com).
2. Note ton **Account ID** (page d'accueil du compte, colonne de droite, ou dans l'URL).
3. **Profil → API Tokens → Create Token → Custom token** : permission *Account → Cloudflare Pages → Edit*, limitée à ton compte. Copie le jeton.
4. Sur ton ordinateur, dans le dossier du dépôt :
   ```bash
   gh secret set CLOUDFLARE_ACCOUNT_ID -R TON-COMPTE/overclock     # colle l'Account ID
   gh secret set CLOUDFLARE_API_TOKEN -R TON-COMPTE/overclock      # colle le jeton
   gh workflow run "Cloudflare Pages" -R TON-COMPTE/overclock
   ```
   Le workflow [`cloudflare.yml`](.github/workflows/cloudflare.yml) crée le projet `overclock`, publie l'appli, le module de synchro et le dernier APK (`download/overclock.apk`). Il se relance tout seul à chaque modification et à chaque nouvelle version Android.

**2. Fermer l'accès (Cloudflare Access)**
1. **Zero Trust** (menu de gauche) → choisis un nom d'équipe → offre **Free**. Cloudflare peut demander un moyen de paiement : rien n'est débité sur l'offre gratuite.
2. **Settings → Authentication → Login methods → Add new → One-time PIN** : connexion par code reçu par e-mail. (Tu peux ajouter **Azure AD / Microsoft Entra ID** pour se connecter avec le compte Microsoft 365 de l'entreprise.)
3. **Access → Applications → Add an application → Self-hosted** :
   - nom : `Overclock`, durée de session : **1 mois** ;
   - domaine : `overclock.pages.dev` (et ton domaine personnalisé si tu en ajoutes un) ;
   - règle : **Allow**, *Include* → **Emails ending in** `@tonentreprise.fr` (ou *Emails* : la liste de tes collègues).
4. Deuxième application, pour la synchro de l'appli Android (qui ne passe pas par la page de connexion) : **Self-hosted**, domaine `overclock.pages.dev`, chemin `api/sync`, règle **Bypass** → *Include* → **Everyone**. Ce chemin reste protégé par l'identifiant serveur de chaque personne.
5. Projet Pages → **Settings → General → Access policy → Enable** : ferme aussi les adresses de prévisualisation (`*.overclock.pages.dev`).

Vérifie en navigation privée : `https://overclock.pages.dev` doit afficher la page de connexion Cloudflare.

**3. Synchro entre appareils (facultatif)** : voir [Cloudflare Pages](#cloudflare-pages-gratuit) plus bas, étapes 3 à 6.

**4. Pour tes collègues** : envoie-leur l'adresse. Ils se connectent avec leur e-mail pro, puis :
- **Android** : Réglages → **Télécharger l'appli Android** ;
- **iPhone** : Safari → Partager → « Sur l'écran d'accueil ».

Le dépôt GitHub (code et APK dans Releases) peut rester public : il ne contient aucune donnée ni aucun secret. Si tu veux que l'APK ne soit téléchargeable que depuis l'instance privée, passe le dépôt en privé (**Settings → Danger Zone → Change visibility**) : les deux workflows continuent de fonctionner.

### En ligne avec GitHub Pages (public)
Attention : un site GitHub Pages est accessible à tout le monde. Pour une équipe, préfère l'instance privée ci-dessus.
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
Passe par un petit serveur local plutôt que d'ouvrir `index.html` directement : en `file://`, les navigateurs limitent le stockage et la politique de sécurité.

### Sur ton propre serveur (VPS, conteneur LXC, Raspberry Pi…)
Overclock n'est qu'un ensemble de fichiers statiques : n'importe quel serveur web peut le faire tourner 24 h/24. Plusieurs personnes peuvent utiliser la même instance, chacune avec ses propres données.

1. **DNS** : crée un enregistrement `A` (et `AAAA` pour l'IPv6) qui fait pointer `overclock.example.com` vers l'IP publique de ton serveur. Ouvre les ports 80 et 443.
2. **Récupère le code** :
   ```bash
   sudo git clone https://github.com/SaiedS/overclock.git /var/www/overclock
   ```
3. **Sers-le en HTTPS**, avec une des configurations prêtes du dossier [`deploy/`](deploy). Elles ajoutent déjà les en-têtes de sécurité et bloquent l'accès à `.git`, `deploy/`, `data/` et `api/config.php`.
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
   - **Docker** : `docker compose -f deploy/compose.yaml up -d --build` sert l'appli sur `127.0.0.1:8080` (nginx sans root, système de fichiers en lecture seule) ; place devant ton proxy HTTPS habituel (Caddy, Traefik, nginx…).
4. **Mises à jour** : `/var/www/overclock/deploy/update.sh` récupère la dernière version (`git pull`). Pour mettre à jour automatiquement chaque nuit : `echo "0 4 * * * root /var/www/overclock/deploy/update.sh" | sudo tee /etc/cron.d/overclock`.
5. **Instance privée (optionnel)** : décommente le bloc `basic_auth` du Caddyfile (hash avec `caddy hash-password`) ou utilise `auth_basic` dans nginx.

Le HTTPS est indispensable : sans lui, les téléphones refusent d'installer la page sur l'écran d'accueil, et la synchronisation est refusée par l'appli.

### Avec un hébergeur (accessible partout)
Choisis où vivent tes données :
- **Sur ton téléphone / navigateur** (par défaut) : n'importe quel hébergeur statique convient, gratuitement.
- **Sur le service**, synchronisées entre tes appareils : l'hébergeur fait aussi tourner le petit module de synchro fourni. Les données sont **chiffrées dans ton navigateur** avant l'envoi : l'hébergeur ne stocke qu'un bloc illisible.

| Service | Prix | Tes données | Module de synchro |
|---|---|---|---|
| GitHub Pages | gratuit | sur l'appareil | non |
| Netlify, Vercel | offre gratuite | sur l'appareil | non |
| **Cloudflare Pages** | offre gratuite | sur l'appareil **ou** synchronisées (Cloudflare KV) | `functions/api/sync.js` |
| Hébergement web mutualisé avec PHP : **OVHcloud**, **Gandi**, **o2switch**, **Infomaniak**, Hostinger… | payant | sur l'appareil **ou** synchronisées (fichiers chez l'hébergeur) | `api/sync.php` |
| Ton propre VPS (OVHcloud, Scaleway, Hetzner…) | payant | sur l'appareil **ou** synchronisées | `api/sync.php` avec PHP-FPM |

La mise en place de la synchro pour chaque service est décrite plus bas, dans [Synchronisation entre appareils](#synchronisation-entre-appareils).

## Sur ton téléphone : Android et iPhone

Gratuit, sans passer par le Play Store ni l'App Store.

| | **Android : appli native** | **iPhone : appli web installée** |
|---|---|---|
| Installation | fichier APK depuis [Releases](../../releases) | Safari → Partager → « Sur l'écran d'accueil » |
| Données | coffre chiffré AES-256, clé dans la puce de sécurité (Android Keystore) | stockage du navigateur, dans le téléphone |
| Verrouillage | empreinte, visage ou code du téléphone | Face ID / Touch ID (clé d'accès) |
| Rappels | vraies notifications, avec un bouton « Pointer maintenant » | vraies notifications si tu l'héberges sur Cloudflare ([étape 11](HEBERGER.md#11-recevoir-de-vraies-notifications-facultatif)), sinon fichier agenda (.ics) avec alarmes |
| Pointage rapide | appui long sur l'icône : Arrivée, Pause, Reprise, Départ | Raccourcis iOS (voir plus bas) |
| Rappel en arrivant au bureau | oui (géorepérage géré par le téléphone) | non (impossible pour une appli web) |
| Partager un PDF vers Overclock | oui (Mail, Fichiers, Drive → Partager → Overclock) | non |
| Photo d'une facture | oui | oui (le sélecteur de fichiers propose l'appareil photo) |
| Sauvegarde chiffrée | automatique chaque jour dans Documents/Overclock | manuelle (Réglages → Sauvegarde chiffrée) |
| Hors ligne | oui | oui |

### Android
1. Sur le téléphone, ouvre la page [Releases](../../releases) du dépôt et télécharge `overclock-vX.Y.Z.apk`.
2. Ouvre le fichier. Android demande d'autoriser l'installation depuis ton navigateur ou ton gestionnaire de fichiers : accepte pour cette source seulement.
3. Lance Overclock, autorise les notifications, puis dans **Réglages** : verrouillage, mot de passe des sauvegardes, rappel au bureau (« Je suis au bureau : enregistrer cette position »).
4. Pour une mise à jour : installe le nouvel APK par-dessus, les données sont conservées.

Vérifier le fichier (facultatif) : chaque version publie aussi `overclock-vX.Y.Z.apk.sha256`.

**Récupérer tes données d'une autre instance** : dans l'ancienne, **Réglages → Sauvegarde chiffrée** (fichier `.ocbak` protégé par mot de passe, **fichiers joints compris** : bulletins, factures, demandes de congé), envoie-toi le fichier, puis dans l'appli Android **Réglages → Importer**. L'export JSON, lui, ne contient que les saisies.

**Autorisations demandées** : notifications ; position « Toujours » seulement si tu actives le rappel au bureau ; biométrie. Pas de caméra permanente (l'appareil photo s'ouvre via le système), pas de contacts, pas de stockage global. La sauvegarde Google d'Android est désactivée pour Overclock : seule la sauvegarde chiffrée de l'appli copie tes données.

### iPhone
1. Ouvre ton instance Overclock dans **Safari** (elle doit être en HTTPS).
2. **Partager → « Sur l'écran d'accueil »**. L'appli s'ouvre ensuite en plein écran et fonctionne hors ligne.
3. **Réglages → Verrouillage** : active Face ID / Touch ID.
4. **Réglages → Pointage et rappels → Télécharger mes rappels** pour les alarmes dans le Calendrier.
5. Pointer d'un geste : dans l'app **Raccourcis**, crée un raccourci « Ouvrir l'URL » vers `https://ton-instance/?pt=in` (ou `pause`, `back`, `out`), puis ajoute-le à l'écran d'accueil ou dis « Dis Siri, » suivi du nom du raccourci. Ces liens s'ouvrent dans Safari, qui a son propre stockage : pour qu'ils pointent dans la même appli, active la [synchronisation](#synchronisation-entre-appareils).

### Construire l'APK toi-même
Le workflow [`.github/workflows/android.yml`](.github/workflows/android.yml) compile l'appli à chaque modification (APK dans l'onglet **Actions**) et publie un APK signé dans **Releases** pour chaque étiquette `v*`.

1. **Une seule fois**, sur ton ordinateur (avec Java et [GitHub CLI](https://cli.github.com) connecté) : `sh mobile/scripts/create-signing-key.sh TON-COMPTE/overclock`. Le script crée la clé de signature, l'enregistre dans les secrets du dépôt et affiche son mot de passe. **Garde le fichier `.jks` et le mot de passe** : sans eux, impossible de publier une mise à jour qui s'installe par-dessus.
2. Publie une version : `git tag v1.0.0 && git push origin v1.0.0`.

Dans un fork, la compilation Android est désactivée par défaut : crée la variable de dépôt `BUILD_ANDROID` = `true` (Settings → Secrets and variables → Actions → Variables) après avoir créé ta clé. Sans clé, l'APK est signé avec une clé de test : il s'installe, mais chaque nouvelle version demandera de désinstaller la précédente (et donc de perdre les données). Pour développer : `cd mobile && npm ci && npm run sync`, puis ouvre `mobile/android` dans Android Studio.

## Premier lancement

1. **Visite guidée.** Au premier lancement, un court tutoriel s'ouvre par-dessus les données de démo (salariée fictive « Camille Martin »). Parcours-le, ou coche **« Ne plus afficher au démarrage »**. Tu peux le rouvrir dans **Réglages → Aide**.
2. **Efface la démo.** Sur le dernier écran du tutoriel (ou **Réglages → Données → Tout effacer**).
3. **Démarrage rapide** : importe ton **dernier bulletin de salaire en PDF**. L'appli y lit ton nom, ton entreprise, ta date d'entrée, ta convention collective, ton statut, ton salaire de base, tes heures mensuelles, ta mutuelle, ton remboursement transport, ton taux de cotisations et ton taux de prélèvement à la source, et préremplit tout. Le bulletin est lu dans le navigateur (rien n'est envoyé) ; numéro de sécurité sociale et IBAN ne sont pas repris. Si ton bulletin n'est pas reconnu, « Je préfère tout saisir ».
4. **Assistant de démarrage** (environ cinq minutes, reprenable plus tard), prérempli si tu as importé ton bulletin : tu vérifies et tu complètes.
   - **Toi et ton contrat** : nom, entreprise, date d'entrée, **convention collective** et statut (ETAM ou cadre), durée de la journée.
   - **Rémunération** : salaire brut annuel, remboursement transport (Navigo…), part salariale de la mutuelle, taux de cotisations et de prélèvement à la source.
   - **Primes de l'année** : prime de vacances (obligatoire en Syntec), 13e mois, mois de versement.
   - **Astreinte** : prime par jour, coefficient week-end / férié, ton nom dans le planning.
   - **Bulletins de paie** : import des PDF (mois et montants lus automatiquement quand le format est reconnu) ou saisie à la main.
   - **Interventions d'astreinte** : collage direct depuis un tableur, avec les **heures réellement comptées**.
5. **Rappels** : dans **Réglages → Pointage et rappels**, règle tes horaires, active ou coupe chaque rappel, puis télécharge le fichier agenda.

| Visite guidée | Démarrage rapide | Assistant : contrat et convention | Assistant : bulletins |
|---|---|---|---|
| ![Tutoriel](docs/fr/tutorial.png) | ![Démarrage rapide](docs/fr/quick-start.png) | ![Contrat](docs/fr/wizard-contract.png) | ![Bulletins](docs/fr/wizard-payslips.png) |

## Fonctionnalités

### Deux affichages, les mêmes données
Overclock s'ouvre avec l'affichage **Cadran**. L'ancien, **Classique**, reste disponible : **bouton rond en haut à droite → Appli → Affichage** (ou **Réglages → Affichage** depuis le classique). Le choix est propre à chaque appareil et ne touche à aucune donnée.

**Glisser pour changer de page** : dans les deux affichages, glisse le doigt vers la gauche pour passer à la page suivante du menu (Jour → Mois → Paie → Papiers) et vers la droite pour revenir. Marche sur téléphone, dans l'APK, sur iPhone et au pavé tactile d'un ordinateur. Le sens se change, ou le geste se désactive, dans **Affichage**.

**Lire le cadran** : passe la souris sur une portion, ou touche-la, pour voir ce qu'elle représente (travail, pause, dépassement, travail prévu), sa durée et ses horaires.

| Onglet du Cadran | Ce qu'il contient | Dans le classique |
|---|---|---|
| **Jour** | cadran de la journée, pointage, dépassements à classer, semaine, choses à faire | Accueil |
| **Mois** | Calendrier, Heures, Saisies, Congés | Calendrier, Récap → Temps de travail, Saisies |
| **Paie** | Ce mois, Stats, Historique | Récap → Par mois, Stats, Récap → Global |
| **Papiers** | Notes de frais, Documents | Frais, Docs |
| **+** | une phrase (« 2h sup hier soir, mise en prod ») ou un geste | bouton + |

| Calendrier | Ajouter en une phrase | Affichage classique |
|---|---|---|
| ![Calendrier](docs/fr/calendar.png) | ![Ajouter](docs/fr/add.png) | ![Classique](docs/fr/classic.png) |

![Sur ordinateur](docs/fr/desktop.png)

### Pointage et solde d'heures
- Arrivée, pause, pause WC, reprise et départ en un geste, avec un compteur en direct sur l'accueil.
- Chaque jour pointé compte **travaillé − attendu** (7 h par défaut, la moitié pour une demi-journée de congé, rien le week-end, les jours fériés et les congés).
- Le **solde global** se lit ainsi : *jours en plus* − *jours en moins*. Dans l'exemple ci-dessous : +3 h 07 de journées longues, −20 min de journées courtes, soit **+2 h 47**. Les pauses WC comptent comme du temps de travail (option pour les déduire dans Réglages → Pointage et rappels). Dès **1 minute** de dépassement, l'appli te demande quoi en faire ; tant que tu n'as pas choisi, ce temps est déjà inclus dans le solde. Les retards comptent directement.
- Pour chaque journée qui dépasse, tu choisis : **heure sup** (payée, elle sort du solde), **temps de travail** (reste dans le solde et rattrape les jours plus courts) ou **ignorer** (non compté).
- Résumé **par jour, par semaine et par mois** dans Mois → Heures (classique : Récap → Temps de travail).

| Temps de travail | Choix pour une journée | Heure sup : accord de l'employeur |
|---|---|---|
| ![Temps de travail](docs/fr/working-time.png) | ![Choix](docs/fr/day-choice.png) | ![Autorisation](docs/fr/overtime-authorization.png) |

> **Une heure sup demande l'accord de l'employeur.** Elle n'est due que si ton employeur l'a demandée ou autorisée, même implicitement. Quand tu transformes un dépassement en heure sup, l'appli te le demande ; sinon, elle te prévient, te propose plutôt de la compter en temps de travail, et la marque « non autorisée » si tu la notes quand même.

### Rappels
- Rappels dans l'appli : pointer l'arrivée / le départ, astreinte du jour, bulletin à importer (vers le 5e jour ouvré), notes de frais et congés 5 jours avant la fin du mois, heures sup ou intervention le soir.
- **Notifications sur le téléphone**, même appli fermée : dans l'APK Android, ou dans l'appli web hébergée sur Cloudflare (iPhone compris). Déjà pointé ? Pas de rappel. Mise en place : [HEBERGER.md, étape 11](HEBERGER.md#11-recevoir-de-vraies-notifications-facultatif).
- **Fichier agenda (.ics)** avec alarmes natives : les rappels sonnent sur ton téléphone même appli fermée. Ouvre le fichier sur ton téléphone et ajoute-le à un calendrier dédié « Overclock ». Après un changement de réglage, supprime ce calendrier et réimporte le fichier.

<img src="docs/fr/settings-reminders.png" alt="Réglages des rappels" width="300">

### Heures supplémentaires et astreintes
- Saisie par plages horaires, durée retenue modifiable, collage des interventions depuis un tableur.
- Astreintes : statut, priorité, client, contact, collègue, temps effectif ; l'heure entamée est comptée (modifiable).
- Majorations calculées **par semaine civile** (lundi → dimanche) avec les taux de ta convention ; **compteur du contingent annuel** avec alerte à 80 % et au dépassement.
- **Dimanches et jours fériés** : majoration en plus de celle des heures sup pour les heures sup et interventions d'astreinte (Syntec, article 6.3 : 100 % jusqu'au 15e jour de l'année, 25 % ensuite). Calculée à partir des plages, coupée à minuit, détaillée dans le mail et modifiable dans les réglages.
- **Arrêt des comptes** (Paie → Comptes du mois) : si la comptabilité s'arrête le 21, indique ce jour ; les heures sup, astreintes et dépenses datées après passent sur le mois suivant, y compris dans le mail. La prime d'astreinte reste sur son mois, ou suit si tu coches la case. Réversible.
- Mois de paie modifiable pour chaque ligne. Récap mensuel avec **mail prêt à copier**, export **Excel / CSV / JSON**.

### Prime d'astreinte
- Planning des semaines d'astreinte (toi et tes collègues), calendrier du mois.
- Prime par jour, coefficient week-end / jour férié (jours fériés français calculés automatiquement).

### Congés
- Journée entière ou demi-journée, périodes, décompte en jours ouvrables (vendredi = 2 jours, réglable), jours fériés non décomptés.
- Acquisition 2,5 j/mois, périodes juin → mai, solde N-1 / N, **congés d'ancienneté** ajoutés selon la convention.
- **Demande d'absence en PDF**, signée au doigt ; tu peux ensuite joindre le scan signé par ton responsable.

### Salaire et bulletins
- Historique des salaires bruts, estimation du brut et du net du mois (cotisations, réduction sur les heures sup, transport, mutuelle, prélèvement à la source).
- **Modèles de ton entreprise** : importe un fichier de modèles pour que tes notes de frais et demandes de congé sortent sur les formulaires de ton entreprise. Le fichier reste sur l'appareil. Voir [MODELES.md](MODELES.md).
- **Import des bulletins PDF** (lu dans le navigateur, rien n'est envoyé) et comparaison **calculé vs payé**. Les bulletins sont rangés dans Docs.

### Notes de frais et documents
- Dépenses par mois et par catégorie, factures jointes (PDF ou photo) ou « facture papier ».
- **PDF à imprimer** (note + factures à la suite) et fichier Excel. Rappel pour un abonnement récurrent.
- Tous les documents au même endroit, avec recherche et visionneuse intégrée.

## Convention collective et règles de calcul

Par défaut, Overclock applique la **convention Syntec (IDCC 1486)**. Tu peux en changer dans **Réglages → Convention collective** ou dans l'assistant : les calculs suivent aussitôt.

| Convention | Majorations | Contingent annuel | Congés d'ancienneté |
|---|---|---|---|
| **Syntec (IDCC 1486)** | 25 % les 8 premières heures au-delà de 35 h, 50 % ensuite | 130 h (ETAM), 220 h (ingénieurs et cadres) | +1 j après 5 ans, +2 après 10, +3 après 15, +4 après 20 ; prime de vacances obligatoire |
| **Code du travail** (sans convention) | 25 % / 50 % | 220 h | aucun |
| **Métallurgie (IDCC 3248)** | 25 % / 50 % | 220 h | +1 j après 2 ans, +2 j après 2 ans si 45 ans ou plus, +3 j après 20 ans si plus de 55 ans |
| **Autre convention ou accord d'entreprise** | réglables | réglable | — |

Un **accord d'entreprise** peut fixer d'autres taux (jamais moins de 10 %) ou un autre contingent : ouvre « Accord d'entreprise : modifier les règles » et remplis seulement ce qui change. Laisse vide pour garder la règle de la convention ; changer de convention remet ces réglages à zéro.

<img src="docs/fr/settings-agreement.png" alt="Réglages de la convention collective" width="300">

Ces règles sont **simplifiées** : elles couvrent les cas courants, pas toutes les dispositions des conventions (forfaits jours, modalités 2 et 3 Syntec, annualisation…). L'estimation du net est **indicative** et ne remplace pas ton bulletin. Cette appli n'est pas un conseil juridique ou social. Pour ajouter une convention, complète `CONVENTIONS` dans `src/logic.js`.

## Synchronisation entre appareils

Facultative. Sans elle, tout reste sur l'appareil.

**Comment ça marche.** Sur chaque appareil, tu saisis la même **clé secrète** (ou tu la génères avec le bouton). L'appli en tire deux choses :
- une **clé de chiffrement** (PBKDF2, 600 000 itérations) qui chiffre tes données en AES-256-GCM **avant** l'envoi ;
- un **identifiant serveur** (empreinte SHA-256), seul élément que connaît le serveur. C'est lui qu'on ajoute dans la configuration.

L'administrateur du serveur ne voit donc jamais ta clé secrète et ne peut pas lire tes données. Pour une équipe : chaque collègue génère sa clé, et envoie seulement son identifiant serveur à la personne qui gère l'instance.

<img src="docs/fr/settings-sync.png" alt="Réglages de la synchronisation" width="300">

#### Cloudflare Pages (gratuit)
1. Fork ce dépôt sur GitHub.
2. Publie-le sur Cloudflare Pages avec le workflow fourni : voir [Instance privée pour ton équipe](#instance-privée-pour-ton-équipe--cloudflare-pages--access-recommandé-gratuit). Le dossier `functions/` et le fichier `_headers` (en-têtes de sécurité) sont publiés avec l'appli.
3. Crée un **espace de noms KV** (Storage → KV) et ajoute dans le projet une **liaison KV** nommée `OVERCLOCK`.
4. Ajoute un **secret** `SYNC_TOKENS` : les identifiants serveur de chaque personne, séparés par des virgules.
5. Conseillé : une règle **WAF → Rate limiting** sur `/api/sync` (par exemple 30 requêtes par minute et par IP).
6. Relance le workflow « Cloudflare Pages » (onglet Actions), puis dans l'appli : **Réglages → Synchronisation**, adresse `api/sync`, ta clé → **Activer**.

#### Hébergement mutualisé PHP (OVHcloud, Gandi, o2switch, Infomaniak…)
1. Prends une offre avec PHP 8, rattache ton domaine et active le **certificat SSL** gratuit.
2. Envoie `index.html`, `.htaccess`, `src/`, `api/` et `data/` dans le dossier public (souvent `www/`) par SFTP ou `git clone`.
3. Copie `api/config.example.php` en `api/config.php` et ajoute les identifiants serveur. Si possible, indique dans `data_dir` un dossier **en dehors** de `www/` (sinon `data/.htaccess` bloque l'accès direct).
4. Dans l'appli : adresse `api/sync.php`, ta clé → **Activer**.

Le serveur PHP bloque une IP pendant 15 minutes après 10 essais refusés.

#### Ton propre VPS
Suis « Sur ton propre serveur », installe `php-fpm`, décommente la ligne PHP de `deploy/Caddyfile` (ou le bloc PHP de `deploy/nginx.conf`) et crée `api/config.php` comme ci-dessus. L'image Docker ne sert que l'appli statique.

**Garde ta clé secrète** : sans elle, la copie du serveur est illisible (les données sur tes appareils ne sont pas touchées). Les fichiers joints (PDF, photos) ne sont pas synchronisés : ils restent sur l'appareil où tu les as ajoutés. Pour les copier sur un autre appareil, utilise la sauvegarde chiffrée.

## Sécurité et confidentialité

Overclock a été audité selon l'**OWASP Top 10** ; le détail est dans [SECURITY.md](SECURITY.md). En bref :

- **Injection et XSS** : tout texte affiché est échappé, y compris dans les attributs HTML ; une politique **CSP stricte** interdit tout script en ligne, `eval` et ressource externe. Test effectué : 542 champs remplis d'une charge XSS, tous les écrans ouverts, aucune exécution.
- **Données contrôlées** à chaque chargement, import, synchro et saisie : clés dangereuses (`__proto__`…) supprimées, dates, mois, heures, identifiants et tailles vérifiés, enregistrements incohérents ignorés.
- **Export CSV** protégé contre l'injection de formules dans Excel.
- **Aucune dépendance externe au chargement** : pdf.js, pdf-lib et ExcelJS sont livrés dans `src/vendor/`. pdf.js tourne sans `eval` (protection contre la CVE-2024-4367).
- **Sauvegarde chiffrée** par mot de passe (PBKDF2 600 000 itérations, AES-256-GCM), restaurable partout.
- **Synchro chiffrée de bout en bout**, HTTPS obligatoire, identifiant séparé de la clé, comparaison en temps constant, limitation des essais, taille et format des envois vérifiés.
- **Appli Android** : données chiffrées par une clé non exportable de l'Android Keystore, verrouillage biométrique, sauvegarde Google désactivée, trafic HTTP en clair interdit, raccourcis de pointage protégés par un secret local (une autre appli ne peut pas pointer à ta place).
- **En-têtes de sécurité** prêts pour Caddy, nginx, Apache (`.htaccess`) et Cloudflare (`_headers`). Image Docker sans root.

Pour signaler une faille : **Security → Report a vulnerability** sur GitHub (pas de ticket public).

### Qui peut voir mes données ? Faut-il un login ?

**Tes données ne sont pas sur le site.** Le site ne sert que le **code** de l'appli. Quand on l'ouvre, l'appli lit les données rangées **dans l'appareil** de la personne. Quelqu'un qui ouvre ton adresse voit donc une appli vide (avec la démo), jamais tes heures ni ton salaire.

Il n'y a pas de compte classique (identifiant + mot de passe stockés sur un serveur), donc rien à voler côté serveur. La protection repose sur trois couches :

| Ce qui est protégé | Protection | Équivalent de… |
|---|---|---|
| L'accès au **site** | **Cloudflare Access** : code reçu par e-mail ou compte Microsoft 365 ([voir plus haut](#instance-privée-pour-ton-équipe--cloudflare-pages--access-recommandé-gratuit)) | un login pour entrer sur le site |
| Le lien entre **tes données en ligne et tes appareils** | la **clé secrète de synchro**, la même sur chaque appareil : elle seule déchiffre les données | un compte, mais dont même le serveur ne connaît pas le mot de passe |
| Ton **téléphone** ou ton ordinateur | **verrouillage de l'appli** (Face ID, empreinte, code) ; sur Android, **données chiffrées** par le Keystore | le code de déverrouillage |

Avec la synchro, ton espace en ligne ne contient qu'un **bloc chiffré** avant l'envoi : sans ta clé secrète, ni l'hébergeur ni l'administrateur du serveur ne peuvent le lire.

## Sauvegarde

Les données sont liées au navigateur : si tu vides ses données ou changes d'appareil sans synchro, elles ne suivent pas.
**Réglages → Sauvegarde chiffrée** régulièrement : un fichier `.ocbak` chiffré par mot de passe (PBKDF2 + AES-256-GCM) qui contient tes saisies **et tes fichiers joints**, restaurable sur n'importe quel appareil avec **Importer**. Sur Android, une sauvegarde automatique (sans les fichiers) est faite chaque jour dans Documents/Overclock. L'export JSON reste disponible, en clair et sans les fichiers : range-le comme un bulletin de paie.

## Structure du code

```
index.html         page unique (avec sa politique de sécurité)
src/styles.css     styles (thème clair / sombre automatique)
src/cadran.js      affichage Cadran (présentation seulement, aucun calcul)
src/cadran.css     styles du Cadran
src/fonts/         police Archivo (licence OFL)
src/i18n.js        traductions français / anglais
src/logic.js       calculs : conventions, majorations, jours fériés, congés, prime, net
src/demo.js        données de démonstration fictives
src/app.js         interface, stockage local, contrôle des données, PDF, exports, synchro
src/native.js      pont vers l'appli Android (inactif dans un navigateur)
src/boot.js        bouton de langue, service worker
sw.js, manifest.webmanifest, icons/   appli web installable (hors ligne, icônes, raccourcis)
mobile/            appli Android (Capacitor) : code natif dans mobile/android/app/src/main/java
.github/workflows/ compilation de l'APK
src/vendor/        pdf.js, pdf-lib, ExcelJS (et leurs licences)
docs/              captures d'écran (fr/, en/)
deploy/            Caddy, nginx, Docker, script de mise à jour
api/               synchro pour hébergement PHP
functions/api/     synchro et notifications pour Cloudflare Pages
server/            envoi des rappels (Worker Cloudflare, toutes les 5 minutes)
_headers           en-têtes de sécurité (Cloudflare Pages, Netlify)
.htaccess          en-têtes et règles pour Apache
SECURITY.md        modèle de sécurité et signalement des failles
```

### Lecture des bulletins PDF
Le lecteur cherche des libellés comme *Période*, *Salaire de base*, *Heures supplémentaires 25 % / 50 %*, *Prime d'astreinte*, *Salaire brut*, *Net à payer avant impôt*, *Impôt sur le revenu prélevé à la source*, *Net payé*, *Solde* (congés). Si ton logiciel de paie utilise d'autres libellés, adapte `parseBulletin` dans `src/app.js` ; les contributions sont bienvenues.

### Traductions
Le français est la langue source. `src/i18n.js` contient les textes anglais : correspondances exactes (`EN`), puis motifs pour les phrases avec des nombres ou des dates (`RX`, `FRAG`). Pour ajouter une langue, copie le bloc `EN`, traduis les valeurs et déclare-la dans `DICTS`.

## Licence

MIT, voir [LICENSE](LICENSE). Bibliothèques incluses : pdf.js (Apache-2.0), pdf-lib (MIT), ExcelJS (MIT).
