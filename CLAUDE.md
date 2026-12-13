# Pixel Hofduell – Bauernhof-Simulation als Prüfstand für KI-Modelle über MCP

Ein kleiner Bauernhof mit Geld, Wetter und Markt. Menschen spielen ihn im Browser, KI-Modelle über eine MCP-Schnittstelle. Wie der Hof funktioniert, sagt dem Modell niemand: Je mehr versteckte Regeln es findet, desto mehr Geld hat es nach 100 Tagen.

- Das Spiel heisst seit dem 13. Dezember 2026 „Pixel Hofduell“, vorher „Hof“. Dateien wie `hof-spielen.html` und das Werkzeug `hof_ansehen` heissen weiter nach dem Bauernhof.
- Entscheide, Regeln, Auswertungen und offene Fragen: `HOF.md`
- Spiel mit Simulator und Pixel-Ansicht: `hof-spielen.html` (eine einzige Datei, im Browser öffnen)
- Grafische Übersicht aller Regeln: `regeln.html`, nur für Menschen. Bei jeder Regeländerung von Hand nachführen.
- **Spielserver: `server/`, starten mit `npm start`** (http://localhost:5200). Startmenü, selber spielen, eigene MCP-Links für Modelle, Highscore. Musik: alle Stücke aus `music/` nach Namen geordnet im Kreis (`server/musik.js`), neue Dateien einfach hineinlegen.
  - `kern.mjs` ist der gemeinsame Kern: Er holt die Logik aus `hof-spielen.html` und legt als einzige Stelle fest, was ein Modell sieht und tun kann.
  - `menue.js`, `selber.js` und `zurueck.js` laufen im Browser, der Server hängt sie an `hof-spielen.html` an.
  - Partien liegen in `daten/` (nicht im Git). Bei einer Regeländerung zählen alte Partien nicht mehr im Highscore, weil sie sich nicht mehr nachspielen lassen.
- Server im Internet (Hetzner), Image und automatischer Deploy bei jedem Push auf main: `BETRIEB.md`, `deploy/server/`, `.github/workflows/ci.yml`
- Versuche über die Kommandozeile und Zuschau-Seite: `versuch/`
- Wiederholungen gespielter Partien: `hof-*-partie*.html`
- Protokolle und Notizbücher der Modelle: `laeufe/` (nicht im Git)
- Tests für Regeln und Server: `npm test`

Entstanden im Aquarium-Projekt (`../aquarium`, Ordner `entwuerfe/`), seit 13. Dezember 2026 eigenständig.

## Arbeitsweise mit Adrian

- **Erst abstimmen, dann bauen.** Umsetzung erst nach ausdrücklichem Okay. Keine Antwort heisst keine Zustimmung.
- **Eine Frage nach der anderen**, kleine Schritte, jeweils mit Empfehlung.
- **Bei „stop“, „warte“ oder „hold your horses“** sofort anhalten.
- **Sprache:** Deutsch, Schweizer Rechtschreibung (ss statt ß), Anrede du. Gilt auch für Code-Kommentare, Werkzeugnamen und Texte, die das Modell sieht.
- **Git:** Commit nach jedem abgeschlossenen Schritt. Push nur auf Zuruf.
- **Partien mit echten Modellen** brauchen Kontingent und starten nur nach Adrians Okay.

## Harte Regeln für den Code

- **Determinismus:** Gleicher Seed und gleiche Befehle ergeben exakt dieselbe Partie. In der Spiellogik kein `Math.random()` und keine Uhrzeit, Zufall nur über die Zufallsgeneratoren mit Seed.
- **Die Spiellogik ist rein:** Der Block `<script id="logik">` in `hof-spielen.html` kennt weder Webseite noch MCP. Seite, Pixel-Ansicht, MCP-Server und Tests benutzen alle diesen einen Block.
- **Versteckte Regeln bleiben versteckt:** Das Modell sieht nur Symptome, keine Ursachen, Warnungen oder Tipps. Die Trennung ist technisch: leerer Arbeitsordner, nur die Werkzeuge des Hofs.
- **Laufende Partien** nie beeinflussen.
- **Jede Spielregel hat Tests.**
