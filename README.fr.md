# Overclock

[English](README.md) · **Français**

> Suivi des heures sup, astreintes, congés et notes de frais. Local-first, pensé pour le téléphone, sans serveur.

Overclock est une petite application web pour suivre ses **heures supplémentaires**, ses **astreintes**, ses **congés** et ses **notes de frais**, avec les règles françaises de base : majorations à 25 % / 50 %, congés en jours ouvrables, prime d'astreinte, estimation du net.

- **Aucune installation, aucun compte, aucun serveur** : tout tient dans une page web.
- **Les données restent dans ton navigateur**, sur ton appareil (localStorage pour les saisies, IndexedDB pour les fichiers). Rien n'est envoyé nulle part.
- **Bilingue** : français et anglais, bascule à tout moment avec le bouton en haut.
- Pensée pour le téléphone, utilisable sur ordinateur, thème clair et sombre.
- Livrée avec des **données de démonstration fictives** : explore l'appli, puis efface tout et saisis les tiennes.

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

### Commencer avec tes propres données
Au premier lancement, l'appli charge un jeu de données fictif (salariée « Camille Martin », entreprise « Exemple SAS »).
Quand tu as fait le tour : **Réglages → Données → Tout effacer**, puis renseigne tes réglages (salaire, date d'entrée, identité…).
Tu peux recharger la démo à tout moment depuis le même écran.

## Fonctionnalités

**Heures supplémentaires et astreintes**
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
- Saisie des bulletins pour comparer **calculé vs payé**.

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
```

Bibliothèques chargées à la demande depuis cdnjs : [pdf-lib](https://pdf-lib.js.org) (génération des PDF), [PDF.js](https://mozilla.github.io/pdf.js/) (visionneuse), [ExcelJS](https://github.com/exceljs/exceljs) (exports Excel). Il faut donc être connecté pour générer un PDF ou un fichier Excel.

### Traductions
Le français est la langue source de l'interface. `src/i18n.js` contient les textes anglais : correspondances exactes (`EN`), puis motifs pour les phrases construites avec des nombres ou des dates (`RX`, `FRAG`). Pour ajouter une langue, copie le bloc `EN`, traduis les valeurs et déclare-la dans `DICTS`. Les contributions sont bienvenues.

## Licence

MIT, voir [LICENSE](LICENSE).
