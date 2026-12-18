// Pont vers l'appli Android (Capacitor). Dans un navigateur, window.OCNative vaut null et rien ne change.
(function () {
  var C = window.Capacitor;
  if (!C || typeof C.isNativePlatform !== 'function' || !C.isNativePlatform() || typeof C.registerPlugin !== 'function') { window.OCNative = null; return; }
  var P = C.registerPlugin('Overclock'), N = C.registerPlugin('LocalNotifications');
  window.OCNative = {
    platform: C.getPlatform(),
    // Coffre : données chiffrées par une clé AES-256 gardée dans l'Android Keystore
    load: function () { return P.vaultLoad().then(function (r) { return (r && r.data) || null; }); },
    save: function (data) { return P.vaultSave({ data: data }); },
    // Verrouillage : empreinte, visage ou code du téléphone
    unlock: function (title, subtitle) { return P.authenticate({ title: title, subtitle: subtitle }); },
    // Rappel en arrivant au bureau (géorepérage géré par le téléphone)
    position: function () { return P.position(); },
    geofence: function (o) { return P.setGeofence(o); },
    geofenceOff: function () { return P.clearGeofence(); },
    // Fichiers : sauvegardes dans Documents/Overclock, exports partagés
    backup: function (name, data, keep) { return P.writeBackup({ name: name, data: data, keep: keep }); },
    saveFile: function (name, mime, base64) { return P.saveFile({ name: name, mime: mime, data: base64, share: true }); },
    // Raccourcis de pointage (appui long sur l'icône) et fichiers partagés vers Overclock
    onAction: function (cb) { return P.addListener('action', function (e) { cb(e && e.action); }); },
    onShared: function (cb) { return P.addListener('shared', cb); },
    notif: N
  };
})();
