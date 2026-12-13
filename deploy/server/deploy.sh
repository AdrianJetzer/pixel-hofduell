#!/usr/bin/env bash
# Deploy und Rollback auf dem Server: ./deploy.sh <commit-sha>
# Gleiches Vorgehen wie bei renewalphant: In .env steht immer der Stand, der zuletzt sauber lief.
set -euo pipefail
cd "$(dirname "$0")"

tag=${1:-}
[[ $tag =~ ^[0-9a-f]{7,40}$ ]] || { echo "Aufruf: ./deploy.sh <commit-sha>, nicht: '$tag'" >&2; exit 2; }
[ -f .env ] || cp env.example .env
[ -d daten ] || mkdir daten

wert() { sed -n "s/^$1=//p" .env | tail -n 1; }
setzen() {
    local schluessel=$1 neu=$2 tmp
    tmp=$(mktemp .env.XXXXXX)
    { grep -v "^$schluessel=" .env || true; echo "$schluessel=$neu"; } >"$tmp"
    chmod 600 "$tmp"
    mv "$tmp" .env
}

bisher=$(wert HOFDUELL_TAG)
if [ "$bisher" != "$tag" ]; then vorher=$bisher; else vorher=$(wert HOFDUELL_TAG_VORHER); fi
echo "Deploy von $tag (vorher: ${vorher:-keiner})"

rollback_hinweis() {
    echo "Der neue Stand läuft nicht sauber. Logs: docker compose logs --tail 100" >&2
    if [ -n "$vorher" ]; then echo "Rollback: ./deploy.sh $vorher" >&2; fi
}
trap rollback_hinweis ERR

# Eine Variable aus der Umgebung geht in compose der .env vor.
export HOFDUELL_TAG=$tag
docker compose pull
docker compose up -d --remove-orphans --wait --wait-timeout 120
trap - ERR

setzen HOFDUELL_TAG "$tag"
if [ -n "$vorher" ]; then setzen HOFDUELL_TAG_VORHER "$vorher"; fi

# Alte Images aufräumen. Der aktuelle und der vorherige Stand bleiben für einen Rollback.
image=$(wert HOFDUELL_IMAGE)
veraltet=$(docker image ls --format '{{.Repository}}:{{.Tag}}' | grep -F "$image:" | grep -v -e ":$tag\$" ${vorher:+-e ":$vorher\$"} || true)
# shellcheck disable=SC2086 # mehrere Namen, durch Zeilen getrennt
if [ -n "$veraltet" ]; then docker image rm $veraltet >/dev/null || echo "Alte Images liessen sich nicht alle entfernen." >&2; fi
echo "Läuft: $tag"
