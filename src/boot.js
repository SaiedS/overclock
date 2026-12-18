// Bouton de langue (fichier séparé : la politique de sécurité interdit les scripts en ligne)
(function () { var b = document.getElementById('langBtn'); b.textContent = I18N.lang === 'fr' ? 'EN' : 'FR'; b.onclick = function () { I18N.setLang(I18N.lang === 'fr' ? 'en' : 'fr'); }; })();
// Appli web installable : mise en cache pour un usage hors ligne (pas dans l'appli Android, qui embarque déjà ses fichiers)
if ('serviceWorker' in navigator && location.protocol === 'https:' && !window.OCNative) {
  window.addEventListener('load', function () { navigator.serviceWorker.register('sw.js', { scope: './' }).catch(function () { }); });
}
