# Modèles de documents d'une entreprise

Par défaut, Overclock crée des documents **neutres** (note de frais, demande de congé). Si ton entreprise a ses propres formulaires, un **fichier de modèles** permet de les remplir automatiquement.

**Ne mets jamais le fichier de ton entreprise dans ce dépôt public** : transmets-le à tes collègues en interne.

## Importer
1. **Réglages → Données → Modèles de mon entreprise → Importer les modèles** (affichage classique : Réglages).
2. Choisis le fichier `.json` reçu.

Le fichier reste sur l'appareil. Il est inclus dans la sauvegarde chiffrée, mais pas dans la synchronisation : importe-le une fois sur chaque appareil. « Revenir aux documents neutres » le retire.

## Format
JSON, `format: "overclock-modele"`, `v: 1`. Les parties `ndf` et `conge` sont facultatives, il en faut au moins une.

```json
{
  "format": "overclock-modele", "v": 1, "nom": "Mon entreprise",
  "ndf": {
    "pdf": "<PDF A4 en base64, page 1 utilisée comme fond>",
    "encre": [0.05, 0.1, 0.35],
    "champs": [{ "c": "nom", "x": 150, "y": 50, "size": 9 }],
    "colonnes": [{ "c": "date", "x": 35, "size": 7 }, { "c": "nature", "x": 90, "size": 7, "maxW": 150 }, { "c": "montant", "x": 350, "size": 7, "droite": true }],
    "lignes": { "client": [143, 159], "mission": [238, 254], "autre": [414] },
    "signature": { "x": 355, "y": 681, "w": 92, "h": 35 },
    "ods": {
      "contenu": "<content.xml>", "fichiers": [{ "n": "styles.xml", "d": "<base64>" }],
      "cellules": { "D5": "nom" }, "colonnes": { "B": "date", "C": "nature", "G": "montant" },
      "lignes": { "client": [14, 15], "mission": [20, 21], "autre": [31] }
    }
  },
  "conge": {
    "pdf": "<base64>", "champs": [{ "c": "cpDu", "x": 233, "y": 227, "size": 9, "fond": true }],
    "signature": { "x": 373, "y": 416, "w": 178, "h": 33 }
  }
}
```

- Positions en points (A4 = 595 × 842), **depuis le haut** ; `y` est le bas du texte. `droite` aligne à droite sur `x`, `fond` cache ce qu'il y a dessous, `maxW` réduit le texte trop long.
- `lignes` (PDF) : la position `y` de chaque ligne disponible, par rubrique.
- `signature` (facultatif) : cadre où placer la signature dessinée, réduite et centrée pour ne pas en sortir. Pour la note, elle est demandée à la création du PDF.
- Champs de la note : `mois`, `annee`, `nom`, `prenom`, `entreprise`, `date`, `dateCourte`, `total`, `totalEuro`, `totalClient`. Colonnes : `date`, `nature`, `montant`, `categorie`.
- Champs du congé : `nom`, `prenom`, `entreprise`, `cpDu`, `cpAu`, `exDu`, `exAu`, `motif`, `date`.
- `ods` (facultatif) : dans `content.xml`, une cellule à remplir s'écrit `office:value-type="@@T_B14@@" office:value="@@V_B14@@"` avec `<text:p>@@P_B14@@</text:p>`.

## Sécurité
Le fichier est contrôlé à l'import : tailles et positions bornées, macros, scripts et liens externes refusés. Le fond PDF est recopié dans un document neuf, sans ses liens ni ses actions.

Avant de partager un fichier, retire les **métadonnées** des documents d'origine (auteur, e-mail).
