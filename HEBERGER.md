# Héberger ta propre copie d'Overclock sur Cloudflare

**Français** · [English](HOSTING.md) · [Retour au README](README.md)

Ce guide est pour toi si tu veux ta **propre instance privée** d'Overclock : à ton nom, accessible uniquement avec ton adresse e-mail, mise à jour en un clic. C'est gratuit et ne demande aucune installation sur ton ordinateur : tout se fait dans le navigateur.

Compte environ **25 minutes** la première fois.

> **Tu as un téléphone Android ?** Tu n'as probablement pas besoin de ce guide. Installe simplement l'appli depuis les [Releases](https://github.com/SaiedS/overclock/releases) : toutes tes données restent dans le téléphone, sans aucun hébergement. Ce guide sert surtout pour l'**iPhone** (qui utilise l'appli web) ou pour **synchroniser** ton téléphone avec ton ordinateur.

## Ce qu'il te faut

- un compte **GitHub** (gratuit) ;
- un compte **Cloudflare** (gratuit) ;
- ton adresse **e-mail** (c'est elle qui ouvrira l'accès à ton appli).

## Sommaire

1. [Copier le dépôt (fork)](#1-copier-le-dépôt-fork)
2. [Activer les automatisations](#2-activer-les-automatisations)
3. [Créer ton compte Cloudflare](#3-créer-ton-compte-cloudflare)
4. [Créer un jeton Cloudflare](#4-créer-un-jeton-cloudflare)
5. [Donner le jeton à GitHub](#5-donner-le-jeton-à-github)
6. [Publier l'appli](#6-publier-lappli)
7. [Fermer l'accès avec Cloudflare Access](#7-fermer-laccès-avec-cloudflare-access)
8. [Vérifier](#8-vérifier)
9. [Installer sur ton téléphone](#9-installer-sur-ton-téléphone)
10. [Synchroniser plusieurs appareils (facultatif)](#10-synchroniser-plusieurs-appareils-facultatif)
11. [Mettre à jour](#mettre-à-jour)
12. [Tes données pendant les mises à jour](#tes-données-pendant-les-mises-à-jour)
13. [Dépannage](#dépannage)

---

## 1. Copier le dépôt (fork)

1. Connecte-toi sur [github.com](https://github.com).
2. Ouvre [github.com/SaiedS/overclock](https://github.com/SaiedS/overclock).
3. En haut à droite, clique sur **Fork**, puis **Create fork**.

Tu as maintenant ta copie : `github.com/TON-COMPTE/overclock`. Elle ne contient que le code de l'appli, aucune donnée.

## 2. Activer les automatisations

GitHub désactive par défaut les automatisations (workflows) dans une copie.

1. Dans **ton** fork, ouvre l'onglet **Actions**.
2. Clique sur **I understand my workflows, go ahead and enable them**.

## 3. Créer ton compte Cloudflare

1. Crée un compte sur [dash.cloudflare.com/sign-up](https://dash.cloudflare.com/sign-up) et confirme ton e-mail.
2. Note ton **Account ID** : sur la page d'accueil, menu **⋯** à côté du nom du compte → **Copy account ID** (il apparaît aussi dans l'adresse de la page : `dash.cloudflare.com/`**`1a2b3c…`**). C'est une suite de 32 caractères.

## 4. Créer un jeton Cloudflare

Ce jeton permet à GitHub de publier ton appli sur Cloudflare, et rien d'autre. (L'étape 11, facultative, lui ajoutera deux droits.)

1. En haut à droite : icône de profil → **Profile** → **API Tokens** → **Create Token**.
2. Tout en bas : **Custom token** → **Get started**.
3. Remplis :
   - **Token name** : `overclock-github` ;
   - **Permissions** : `Account` · `Cloudflare Pages` · `Edit` ;
   - **Account Resources** : `Include` · ton compte.
4. **Continue to summary** → **Create Token**.
5. **Copie le jeton** : il ne sera plus jamais affiché. (Si tu le perds, supprime-le et recommence.)

## 5. Donner le jeton à GitHub

1. Dans ton fork : **Settings** → **Secrets and variables** → **Actions**.
2. **New repository secret** :
   - Name : `CLOUDFLARE_API_TOKEN` · Secret : le jeton de l'étape 4 → **Add secret**.
3. **New repository secret** :
   - Name : `CLOUDFLARE_ACCOUNT_ID` · Secret : l'Account ID de l'étape 3 → **Add secret**.
4. *Facultatif* : onglet **Variables** → **New repository variable** → Name `CLOUDFLARE_PROJECT`, Value le nom de ton choix (minuscules, chiffres et tirets, par exemple `overclock-julien`). Il donnera l'adresse `overclock-julien.pages.dev`. Sans cette variable, le projet s'appelle `overclock`.

Les secrets sont chiffrés par GitHub : personne ne peut les relire, pas même toi.

## 6. Publier l'appli

1. Onglet **Actions** → à gauche, **Cloudflare Pages** → **Run workflow** → **Run workflow**.
2. Attends la coche verte (1 à 2 minutes).
3. Trouve ton adresse :
   - dans Cloudflare : **Workers & Pages** → ton projet → l'adresse en `….pages.dev` ;
   - ou dans le détail du workflow, étape « Publication sur Cloudflare Pages », dernière ligne.

Si le nom choisi est déjà pris par quelqu'un d'autre, Cloudflare ajoute quelques caractères (par exemple `overclock-3fk.pages.dev`) : utilise l'adresse affichée.

**À ce stade, l'appli est accessible à tout le monde.** L'étape suivante la ferme.

## 7. Fermer l'accès avec Cloudflare Access

Cloudflare Access affiche une page de connexion devant ton appli : seul ton e-mail peut l'ouvrir. Gratuit jusqu'à 50 personnes.

**a. Activer Zero Trust**
1. Dans le menu de gauche de Cloudflare : **Zero Trust**.
2. Choisis un **nom d'équipe** (par exemple `julien-overclock`) et l'offre **Free**. Cloudflare peut demander une carte bancaire : rien n'est débité sur l'offre gratuite.

**b. Connexion par code e-mail**
1. **Settings** → **Authentication** → **Login methods** → **Add new** → **One-time PIN** → **Save**.

**c. Protéger l'appli**
1. **Access** → **Applications** → **Add an application** → **Self-hosted**.
2. **Application name** : `Overclock` · **Session Duration** : `1 month`.
3. **Public hostname** : le domaine de l'étape 6 (par exemple `overclock-julien.pages.dev`), sans chemin.
4. Ajoute une **policy** : nom `Moi`, **Action** `Allow`, **Include** → **Emails** → ton adresse e-mail.
5. Enregistre.

**d. Laisser passer la synchro** (indispensable si tu actives la synchro à l'étape 10, sans effet sinon)
1. **Add an application** → **Self-hosted**.
2. **Application name** : `Overclock synchro` · même domaine · **Path** : `api/sync`.
3. Policy : nom `Synchro`, **Action** `Bypass`, **Include** → **Everyone**.

Ce chemin reste protégé par l'identifiant serveur que seule ton appli connaît : sans lui, le serveur répond « refusé ».

**e. Fermer les adresses de prévisualisation**
1. **Workers & Pages** → ton projet → **Settings** → **General** → **Access policy** → **Enable**.

## 8. Vérifier

Ouvre ton adresse dans une **fenêtre de navigation privée** :
- tu dois voir la page de connexion Cloudflare ;
- saisis ton e-mail, reçois le code, saisis-le : l'appli s'ouvre.

Avec une autre adresse e-mail, aucun code ne doit arriver.

## 9. Installer sur ton téléphone

- **iPhone** : ouvre ton adresse dans **Safari**, connecte-toi, puis **Partager** → **Sur l'écran d'accueil**. Ensuite, dans l'appli : **Réglages → Verrouillage** (Face ID) et **Réglages → Pointage et rappels → Télécharger mes rappels**.
- **Android** : installe plutôt l'appli native depuis les [Releases](https://github.com/SaiedS/overclock/releases) (voir le [README](README.md#android)). Tu peux aussi utiliser l'appli web : Chrome → **⋮** → **Ajouter à l'écran d'accueil**.

Au premier lancement, efface les données de démonstration (dernier écran du tutoriel) et suis l'assistant.

## 10. Synchroniser plusieurs appareils (facultatif)

Utile si tu veux les mêmes données sur ton téléphone et ton ordinateur. Les données sont chiffrées par l'appli avant l'envoi : Cloudflare ne stocke qu'un bloc illisible.

1. Dans l'appli : **Réglages → Synchronisation** → **Générer une clé**. **Garde cette clé** dans ton gestionnaire de mots de passe : elle est nécessaire sur chaque appareil. Copie aussi l'**identifiant serveur** affiché en dessous.
2. Cloudflare : **Storage & Databases** → **KV** → **Create** → nom `overclock`.
3. **Workers & Pages** → ton projet → **Settings** → **Bindings** → **Add** → **KV namespace** : nom de la variable `OVERCLOCK`, espace de noms `overclock` → **Save**.
4. Même page, **Variables and Secrets** → **Add** → type **Secret**, nom `SYNC_TOKENS`, valeur : l'identifiant serveur (64 caractères) → **Save**.
5. GitHub : **Actions** → **Cloudflare Pages** → **Run workflow** (pour que les réglages soient pris en compte).
6. Dans l'appli, sur chaque appareil : **Réglages → Synchronisation**, adresse `https://TON-ADRESSE.pages.dev/api/sync` (ou simplement `api/sync` dans l'appli web), la même clé secrète → **Activer**.

## 11. Recevoir de vraies notifications (facultatif)

« Pointer ton arrivée », « Pointer ta reprise », « Astreinte : c'est toi aujourd'hui »… même appli fermée. Si tu as déjà pointé, le rappel ne part pas. L'offre gratuite de Cloudflare suffit.

L'**étape 10 doit être faite** : les notifications utilisent le même espace KV et la même clé.

1. Cloudflare : profil → **API Tokens** → ton jeton `overclock-github` → **Edit**. Ajoute deux permissions : `Account` · `Workers Scripts` · `Edit`, puis `Account` · `Workers KV Storage` · `Edit` → **Continue to summary** → **Update token**. Le jeton ne change pas, rien à recopier dans GitHub.
2. GitHub : **Actions** → **Cloudflare Pages** → **Run workflow**. Il installe un petit programme `overclock-rappels` que Cloudflare réveille toutes les 5 minutes. Le premier réveil peut prendre un quart d'heure.
3. Sur ton téléphone :
   - **iPhone** (iOS 16.4 ou plus récent) : ouvre l'appli **depuis son icône** sur l'écran d'accueil (étape 9), pas depuis Safari ;
   - **Android** : Chrome ou l'appli installée. L'APK a déjà ses propres notifications et n'a pas besoin de cette étape.
4. **Réglages → Rappels** → **Activer les notifications** → accepte → **Envoyer un test**.

À refaire sur chaque appareil qui doit sonner (5 au maximum).

**Ce que Cloudflare voit** : la liste des rappels à venir, soit une heure et un type (« arrivée », « astreinte »…), et l'adresse de notification de ton téléphone. Jamais tes heures réelles, ton salaire ni tes documents.

**À savoir** : les rappels sont préparés pour 3 semaines ; ouvre l'appli au moins une fois dans ce délai. Si tu utilises aussi le fichier agenda (.ics), supprime ce calendrier pour ne pas être prévenu deux fois.

## Mettre à jour

Quand une nouvelle version d'Overclock sort :

1. Ouvre ton fork sur GitHub. Un bandeau indique « This branch is X commits behind SaiedS/overclock:main ».
2. Clique sur **Sync fork** → **Update branch**.
3. La publication sur Cloudflare se lance toute seule (onglet **Actions**). Si rien ne démarre, lance-la à la main : **Cloudflare Pages** → **Run workflow**.
4. Sur ton téléphone, ferme l'appli et rouvre-la (deux fois si besoin) : la nouvelle version s'installe.

**Ne modifie pas les fichiers de ton fork.** Sinon, **Sync fork** peut signaler un conflit. Tout ce qui te concerne se règle dans l'appli, pas dans le code.

## Tes données pendant les mises à jour

**Une mise à jour ne touche jamais à tes données.**

- Le dépôt GitHub ne contient **que le code**. Tes données sont **dans ton téléphone** (stockage de l'appli), et, si tu as activé la synchro, dans **ton espace Cloudflare KV**, chiffrées.
- **Sync fork** et la nouvelle publication remplacent uniquement les fichiers de l'appli. Ton adresse ne change pas, donc le téléphone retrouve ses données à l'identique.
- Les nouvelles versions savent lire les données des anciennes.

**Ce qui, en revanche, peut faire perdre tes données :**

| Action | Pourquoi | Comment l'éviter |
|---|---|---|
| Changer l'adresse de l'appli (nom du projet, nouveau domaine) | Le navigateur range les données par adresse : la nouvelle adresse démarre vide | Avant : **Réglages → Sauvegarde chiffrée**, puis **Importer** sur la nouvelle adresse |
| Supprimer l'icône de l'écran d'accueil sur iPhone | iOS efface le stockage de l'appli web avec l'icône | Sauvegarde chiffrée, ou synchro activée |
| Effacer les données du navigateur | Même effet | Idem |
| Perdre ou changer de téléphone | Les données sont dans le téléphone | Sauvegarde chiffrée régulière, ou synchro |
| Perdre la clé de synchro | Sans elle, la copie chiffrée sur Cloudflare est illisible | La ranger dans un gestionnaire de mots de passe |

Le plus simple : active la **synchro** (étape 10) ou fais une **sauvegarde chiffrée** de temps en temps (**Réglages → Sauvegarde chiffrée**).

## Sans Cloudflare Access, quelqu'un verrait-il mes données ?

Non. Le site ne contient que le code : tes données sont **dans ton téléphone**, et, avec la synchro, **chiffrées** par une clé que toi seul as. Un visiteur ne verrait qu'une appli vide. Cloudflare Access sert à garder l'appli elle-même privée (personne d'autre ne l'utilise ni ne voit qu'elle existe). Détails dans le [README](README.md#qui-peut-voir-mes-données--faut-il-un-login-).

## Dépannage

| Problème | Solution |
|---|---|
| L'onglet **Actions** est vide ou grisé | Étape 2 : active les workflows du fork. |
| Le workflow « Cloudflare Pages » indique « Secrets Cloudflare absents » | Vérifie les noms exacts des deux secrets (étape 5), en majuscules. |
| Erreur `Authentication error` dans le workflow | Le jeton n'a pas la permission *Cloudflare Pages · Edit*, ou l'Account ID est faux. Recrée le jeton (étape 4). |
| L'appli s'ouvre sans demander de connexion | Le domaine de l'application Access (étape 7c) ne correspond pas exactement à ton adresse `….pages.dev`. |
| Le code de connexion n'arrive pas | Regarde les indésirables ; vérifie que ton e-mail est bien dans la policy (étape 7c). |
| Synchro : « Clé refusée » | L'identifiant serveur n'est pas (ou mal) collé dans `SYNC_TOKENS`, ou le workflow n'a pas été relancé (étape 10.5). |
| Synchro : erreur réseau depuis l'appli Android | L'application Access « Bypass » sur `api/sync` (étape 7d) manque. |
| Notifications : « Le programme d'envoi ne tourne pas encore » | Attends 15 minutes. Sinon, regarde l'avertissement du workflow « Cloudflare Pages » : il manque un droit au jeton (étape 11.1) ou l'espace KV (étape 10.3). Si Cloudflare demande un sous-domaine `workers.dev`, ouvre **Workers & Pages** une fois et choisis un nom. |
| Le test arrive, mais pas les rappels | Vérifie dans **Réglages → Rappels** que le rappel voulu est coché et que l'heure est la bonne ; ouvre l'appli au moins une fois toutes les 3 semaines. |
| iPhone : pas de bouton « Activer les notifications » | Ouvre l'appli depuis l'icône de l'écran d'accueil, avec iOS 16.4 ou plus récent. |
| Le workflow « Android » ne se lance pas dans ton fork | C'est voulu : l'appli Android se prend dans les Releases officielles (voir [README](README.md#construire-lapk-toi-même) pour la compiler toi-même). |

## Tout supprimer

- Cloudflare : **Workers & Pages** → ton projet → **Settings** → **Delete project**, et de même pour `overclock-rappels` ; **Zero Trust → Access → Applications** : supprime les deux applications ; **KV** : supprime l'espace `overclock`.
- GitHub : ton fork → **Settings** → **Delete this repository**.
- Tes données dans le téléphone restent là jusqu'à ce que tu supprimes l'appli ou fasses **Réglages → Données → Tout effacer**.
