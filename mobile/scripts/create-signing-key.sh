#!/bin/sh
# Crée la clé de signature de l'appli Android et l'enregistre dans les secrets du dépôt GitHub.
# À lancer une seule fois, sur TON ordinateur (Linux, macOS ou WSL), avec :
#   - keytool (fourni avec Java : apt install default-jdk-headless)
#   - gh (GitHub CLI) connecté à ton compte : gh auth login
# Usage : sh mobile/scripts/create-signing-key.sh SaiedS/overclock
#
# Garde précieusement le fichier .jks et son mot de passe (gestionnaire de mots de passe) :
# sans eux, impossible de publier une mise à jour installable par-dessus l'appli existante.
set -eu
REPO="${1:?Indique le dépôt, par exemple SaiedS/overclock}"
OUT="${2:-$HOME/overclock-release.jks}"
[ -e "$OUT" ] && { echo "Le fichier $OUT existe déjà : je ne l'écrase pas."; exit 1; }
PW="$(head -c 32 /dev/urandom | base64 | tr -dc 'A-Za-z0-9' | head -c 32)"
umask 077
keytool -genkeypair -keystore "$OUT" -storetype PKCS12 -alias overclock -keyalg RSA -keysize 4096 -validity 10950 \
  -storepass "$PW" -keypass "$PW" -dname "CN=Overclock, C=FR"
base64 < "$OUT" | tr -d '\n' | gh secret set ANDROID_KEYSTORE_B64 -R "$REPO"
printf '%s' "$PW" | gh secret set ANDROID_KEYSTORE_PASSWORD -R "$REPO"
printf '%s' "$PW" | gh secret set ANDROID_KEY_PASSWORD -R "$REPO"
printf '%s' "overclock" | gh secret set ANDROID_KEY_ALIAS -R "$REPO"
echo
echo "Clé créée : $OUT"
echo "Mot de passe (à ranger dans ton gestionnaire de mots de passe, il ne sera plus affiché) :"
echo "$PW"
echo "Les 4 secrets sont enregistrés dans $REPO. Publie une version avec : git tag v1.0.0 && git push origin v1.0.0"
