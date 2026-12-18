<?php
// Overclock — synchronisation pour hébergement PHP (OVHcloud, Gandi, o2switch, Infomaniak, VPS…)
// 1. Copie config.example.php en config.php et mets-y ta ou tes clés.
// 2. Dans l'appli : Réglages → Synchronisation → adresse « api/sync.php ».
// Le serveur ne reçoit que des données déjà chiffrées par l'appli.
declare(strict_types=1);
header('Content-Type: application/json');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');

function out(array $o, int $code = 200): void { http_response_code($code); echo json_encode($o); exit; }

$cfgFile = __DIR__ . '/config.php';
if (!is_file($cfgFile)) out(['error' => 'config_missing'], 500);
$cfg = require $cfgFile;
$tokens = array_filter(array_map('trim', (array)($cfg['tokens'] ?? [])));
$dir = rtrim((string)($cfg['data_dir'] ?? (__DIR__ . '/../data')), '/');

$token = (string)($_SERVER['HTTP_X_OVERCLOCK_TOKEN'] ?? '');
$ok = false;
if (strlen($token) >= 12) foreach ($tokens as $t) if (hash_equals((string)$t, $token)) $ok = true;
if (!$ok) out(['error' => 'unauthorized'], 401);

if (!is_dir($dir) && !mkdir($dir, 0700, true)) out(['error' => 'data_dir'], 500);
$file = $dir . '/state-' . substr(hash('sha256', $token), 0, 24) . '.json';

$fh = fopen($file, 'c+');
if (!$fh) out(['error' => 'storage'], 500);
flock($fh, LOCK_EX);
$raw = stream_get_contents($fh);
$cur = $raw ? json_decode($raw, true) : null;
if (!is_array($cur)) $cur = ['rev' => 0, 'data' => null];

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
if ($method === 'GET') { flock($fh, LOCK_UN); fclose($fh); out($cur); }
if ($method === 'PUT' || $method === 'POST') {
  $in = file_get_contents('php://input');
  if (strlen($in) > 20 * 1024 * 1024) { flock($fh, LOCK_UN); fclose($fh); out(['error' => 'too_large'], 413); }
  $body = json_decode($in, true);
  if (!is_array($body) || !is_int($body['base'] ?? null) || !isset($body['data']['ct'])) { flock($fh, LOCK_UN); fclose($fh); out(['error' => 'bad_request'], 400); }
  if ($body['base'] !== (int)$cur['rev']) { flock($fh, LOCK_UN); fclose($fh); out(['error' => 'conflict', 'rev' => (int)$cur['rev']], 409); }
  $next = ['rev' => (int)$cur['rev'] + 1, 'at' => time(), 'data' => $body['data']];
  ftruncate($fh, 0); rewind($fh); fwrite($fh, json_encode($next)); fflush($fh);
  flock($fh, LOCK_UN); fclose($fh);
  out(['rev' => $next['rev']]);
}
flock($fh, LOCK_UN); fclose($fh);
out(['error' => 'method_not_allowed'], 405);
