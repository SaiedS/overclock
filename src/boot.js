// Bouton de langue (fichier séparé : la politique de sécurité interdit les scripts en ligne)
(function () { var b = document.getElementById('langBtn'); b.textContent = I18N.lang === 'fr' ? 'EN' : 'FR'; b.onclick = function () { I18N.setLang(I18N.lang === 'fr' ? 'en' : 'fr'); }; })();
