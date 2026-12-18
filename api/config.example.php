<?php
// Copie ce fichier en config.php (il n'est pas versionné).
// Une clé par personne : au moins 12 caractères, longue et aléatoire.
// Pour en générer une : openssl rand -hex 24
return [
  'tokens' => [
    'remplace-moi-par-une-longue-cle-aleatoire',
  ],
  // Dossier des données. Idéalement en dehors du dossier public du site (ex. '/home/moncompte/overclock-data').
  'data_dir' => __DIR__ . '/../data',
];
