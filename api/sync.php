<?php
// Overclock — synchronisation pour hébergement PHP (OVHcloud, Gandi, o2switch, Infomaniak, VPS…)
// 1. Copie config.example.php en config.php et ajoute l'« identifiant serveur » de chaque personne
//    (affiché dans l'appli : Réglages → Synchronisation). Ce n'est pas la clé secrète.
// 2. Dans l'appli : adresse « api/sync.php ».
// Le serveur ne reçoit que des données chiffrées par l'appli, et jamais la clé qui permet de les lire.
declare(strict_types=1);
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');
header('X-Frame-Options: DENY');
header('Referrer-Policy: no-referrer');
header("Content-Security-Policy: default-src 'none'; frame-ancestors 'none'");
// L'appli Android (origine https://localhost) appelle ce serveur depuis une autre origine : CORS limité à elle
$origin = (string)($_SERVER['HTTP_ORIGIN'] ?? '');
if ($origin === 'https://localhost') {
  header('Access-Control-Allow-Origin: https://localhost');
  header('Vary: Origin');
  header('Access-Control-Allow-Methods: GET, PUT');
  header('Access-Control-Allow-Headers: X-Overclock-Token, Content-Type');
  header('Access-Control-Max-Age: 600');
}
if (($_SERVER['REQUEST_METHOD'] ?? '') === 'OPTIONS') { http_response_code(204); exit; }

const MAX_BYTES = 20 * 1024 * 1024; // taille maximale des données envoyées
const MAX_FAILS = 10;               // tentatives refusées tolérées par adresse IP…
const FAIL_WINDOW = 900;            // …sur 15 minutes

function out(array $o, int $code = 200): void { http_response_code($code); echo json_encode($o); exit; }

$cfgFile = __DIR__ . '/config.php';
if (!is_file($cfgFile)) out(['error' => 'config_missing'], 500);
$cfg = require $cfgFile;
$ids = array_values(array_filter(array_map(fn($t) => strtolower(trim((string)$t)), (array)($cfg['tokens'] ?? [])), fn($t) => preg_match('/^[a-f0-9]{64}$/', $t) === 1));
$dir = rtrim((string)($cfg['data_dir'] ?? (__DIR__ . '/../data')), '/');
if (!is_dir($dir) && !mkdir($dir, 0700, true)) out(['error' => 'data_dir'], 500);

// Limitation des essais : compteur d'échecs par IP (empreinte, pas l'adresse en clair)
$ipFile = $dir . '/.fails-' . substr(hash('sha256', (string)($_SERVER['REMOTE_ADDR'] ?? '')), 0, 16);
$fails = is_file($ipFile) ? json_decode((string)file_get_contents($ipFile), true) : null;
if (!is_array($fails) || time() - (int)($fails['t'] ?? 0) > FAIL_WINDOW) $fails = ['n' => 0, 't' => time()];
if ($fails['n'] >= MAX_FAILS) { header('Retry-After: ' . FAIL_WINDOW); out(['error' => 'too_many_attempts'], 429); }

$id = strtolower((string)($_SERVER['HTTP_X_OVERCLOCK_TOKEN'] ?? ''));
$ok = false;
if (preg_match('/^[a-f0-9]{64}$/', $id) === 1) foreach ($ids as $t) if (hash_equals($t, $id)) $ok = true;
if (!$ok) {
  $fails['n']++; @file_put_contents($ipFile, json_encode($fails), LOCK_EX);
  usleep(random_int(200000, 400000));
  out(['error' => 'unauthorized'], 401);
}

$file = $dir . '/state-' . substr(hash('sha256', $id), 0, 24) . '.json';
$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
if (!in_array($method, ['GET', 'PUT'], true)) out(['error' => 'method_not_allowed'], 405);
if ($method === 'PUT' && (int)($_SERVER['CONTENT_LENGTH'] ?? 0) > MAX_BYTES) out(['error' => 'too_large'], 413);

$fh = fopen($file, 'c+');
if (!$fh) out(['error' => 'storage'], 500);
@chmod($file, 0600);
flock($fh, LOCK_EX);
$close = function () use ($fh) { flock($fh, LOCK_UN); fclose($fh); };
$raw = stream_get_contents($fh);
$cur = $raw ? json_decode($raw, true) : null;
if (!is_array($cur)) $cur = ['rev' => 0, 'data' => null];

if ($method === 'GET') { $close(); out($cur); }

$in = file_get_contents('php://input', false, null, 0, MAX_BYTES + 1);
if ($in === false || strlen($in) > MAX_BYTES) { $close(); out(['error' => 'too_large'], 413); }
$body = json_decode($in, true, 8);
$d = is_array($body) ? ($body['data'] ?? null) : null;
// Seul un bloc chiffré est accepté : { v: 2, iv: base64 (12 octets), ct: base64 }
$valid = is_array($body) && is_int($body['base'] ?? null) && is_array($d)
  && ($d['v'] ?? null) === 2
  && is_string($d['iv'] ?? null) && preg_match('/^[A-Za-z0-9+\/]{16}$/', $d['iv']) === 1
  && is_string($d['ct'] ?? null) && strlen($d['ct']) >= 24 && preg_match('/^[A-Za-z0-9+\/]+={0,2}$/', $d['ct']) === 1;
if (!$valid) { $close(); out(['error' => 'bad_request'], 400); }
if ($body['base'] !== (int)$cur['rev']) { $close(); out(['error' => 'conflict', 'rev' => (int)$cur['rev']], 409); }
$next = ['rev' => (int)$cur['rev'] + 1, 'at' => time(), 'data' => ['v' => 2, 'iv' => $d['iv'], 'ct' => $d['ct']]];
ftruncate($fh, 0); rewind($fh); fwrite($fh, json_encode($next)); fflush($fh);
$close();
out(['rev' => $next['rev']]);
