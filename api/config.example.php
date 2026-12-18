<?php
// Copie ce fichier en config.php (il n'est pas versionné).
// 'tokens' : l'« identifiant serveur » de chaque personne (64 caractères hexadécimaux),
// affiché dans l'appli : Réglages → Synchronisation. Ce n'est PAS la clé secrète :
// l'administrateur du serveur ne peut donc pas déchiffrer les données.
return [
  'tokens' => [
    // 'collez-ici-l-identifiant-serveur-de-64-caracteres',
  ],
  // Dossier des données. Idéalement en dehors du dossier public du site (ex. '/home/moncompte/overclock-data').
  'data_dir' => __DIR__ . '/../data',
];
