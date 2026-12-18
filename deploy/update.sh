#!/bin/sh
# Met à jour Overclock depuis GitHub. À lancer à la main ou depuis cron :
#   0 4 * * * /var/www/overclock/deploy/update.sh >/dev/null 2>&1
set -eu
cd "$(dirname "$0")/.."
git pull --ff-only --quiet
