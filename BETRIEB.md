# Betrieb

Pixel Hofduell läuft auf demselben Hetzner-Server wie renewalphant und nach demselben Muster:

```
Push auf main ──► Tests ──► Image nach GHCR (Tag = Commit-SHA) ──► SSH: deploy.sh <sha>

Server   Caddy :443 (TLS, /opt/specrun/caddy) ──Netz web──► pixel-hofduell:5200 ── /srv/pixel-hofduell/daten
```

Adresse: <https://pixel-hofduell.2-29-223-205.sslip.io>. Den Namen löst sslip.io von selbst auf die IP des Servers auf, DNS-Einträge braucht es nicht.

## Einmalig einrichten

**1. Ordner auf dem Server.** Er gehört `deploy` (UID 1000, wie der Nutzer im Image):

```bash
sudo install -d -o deploy -g deploy /srv/pixel-hofduell /srv/pixel-hofduell/daten
```

**2. Caddy.** Dieser Block kommt ans Ende von `/opt/specrun/caddy/Caddyfile`. Die Datei ist einzeln in den Container eingebunden, darum anhängen und nicht ersetzen (kein `sed -i`):

```
# Pixel Hofduell (deploy/server/ im Repo pixel-hofduell)
pixel-hofduell.2-29-223-205.sslip.io {
	encode zstd gzip
	header Strict-Transport-Security "max-age=31536000"
	reverse_proxy pixel-hofduell:5200
}
```

```bash
cd /opt/specrun/caddy && docker compose exec caddy caddy validate --config /etc/caddy/Caddyfile && docker compose exec caddy caddy reload --config /etc/caddy/Caddyfile
```

**3. GitHub.** Im Repo unter *Settings → Secrets and variables → Actions*, gleich wie bei renewalphant: Secret `DEPLOY_SSH_KEY` (ein eigener Schlüssel nur für dieses Repo, sein öffentlicher Teil steht auf dem Server bei `deploy`), Variablen `DEPLOY_HOST`, `DEPLOY_USER` und `DEPLOY_KNOWN_HOSTS`. Solange `DEPLOY_HOST` fehlt, baut die Action nur das Image.

## Deploy und Rollback

Jeder Push auf `main` geht nach grünen Tests von selbst auf den Server. Wird der neue Stand nicht gesund, ist die Action rot. Zurück auf den vorherigen:

```bash
cd /srv/pixel-hofduell && ./deploy.sh "$(sed -n 's/^HOFDUELL_TAG_VORHER=//p' .env)"
```

Ein Deploy startet das Spiel kurz neu. Laufende Partien sind nach jedem Zug gespeichert und gehen danach weiter, ein Modell kann aber genau in diesem Moment einen Fehler sehen.

**Regeln geändert?** Dann zählen alte Partien nicht mehr im Highscore und laufende lassen sich nicht zu Ende spielen. Haben sich nur Wörter geändert, gehört der alte Stand in `GLEICHE_REGELN` (`server/server.mjs`).

## Was im Internet anders ist

Mit der Variable `ADRESSE` ist der Server öffentlich. Dann gilt, siehe `GRENZEN` in `server/server.mjs`:

- nur die eigene Adresse, keine Anfragen von fremden Webseiten
- höchstens 30 neue Partien pro Stunde und 1200 Anfragen pro Minute und Absender, höchstens 5000 Partien insgesamt
- nie benutzte Links verschwinden nach 7 Tagen, angefangene Partien nach 60 Tagen ohne Zug, fertige bleiben

Namen im Highscore sind frei wählbar und werden nicht geprüft. Eine Partie entfernen: Datei in `daten/` löschen, dann `docker compose restart`.

## Daten

Jede Partie ist eine JSON-Datei in `/srv/pixel-hofduell/daten`. Ein Backup gibt es noch nicht.
