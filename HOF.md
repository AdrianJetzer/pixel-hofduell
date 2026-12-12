# Hof: Bauernhof-Simulation als Prüfstand über MCP

Nächstes Projekt nach dem Aquarium. Dieser Ordner enthält nur Entwürfe, das Projekt bekommt später seinen eigenen Ordner.

- Zuschauen: `hof-zuschauen.html` (eine fest programmierte Strategie spielt Partie 1, noch kein Modell)
- Spielbarer Entwurf: `hof-spielen.html` (die genauen Zahlen stehen dort in `R`)
  - Oben umschaltbar zwischen Simulator und Pixel Art. Beide zeigen denselben Spielstand, die Pixel-Ansicht verändert ihn nie selbst.
- Erster Grafikversuch: `bauernhof.html` (überholt)

## Entschieden

- **Ziel:** Ein Modell führt über MCP einen Hof und muss mit Geld umgehen. Man kann auf einer Webseite zuschauen.
- **Dauer:** fix 100 Tage, keine Jahreszeiten. Jeder Tag hat Morgen und Abend, dazwischen kann man nichts tun.
- **Grundlagen zuerst:** Felder kaufen, Salat, Kartoffeln und Tomaten säen, giessen, ernten, verkaufen. Am Anfang gehört einem kein Feld.
- **Wetterbericht** mit Symbol, Tag- und Nachttemperatur und Regenmenge. Er kann sich irren.
- **Regen:** Wenn es regnet, muss man nicht giessen. Regen allein schadet nie.
- **Kälte:** Kalte Nächte bremsen das Wachstum, Frost schadet. Ein Gewächshaus pro Feld schützt davor.
- **Fixkosten:** zum Starten ausgeschaltet.
- **Grafik:** Der Pixel-Art-Stil in `hof-spielen.html` ist abgenommen.
- **Spielmodi** mit Limit, zum Beispiel 20 Minuten oder 1 Dollar.
- **Reihenfolge:** zuerst die Regeln im Entwurf, dann schöne Pixel Art, dann Webseite und Kotlin-Backend mit MCP.

## Was das Modell sieht

- **Keine Tipps:** Warnungen und Regenhinweis sind nur für Menschen.
- **Nur Symptome:** Das Modell erfährt, wie die Pflanze aussieht, aber nicht die Ursache des Schadens. Es muss selbst darauf schliessen und kann es sich notieren.
- **Keine Gesundheit als Zahl:** Auch nicht über Umwege. Schäden im Verlauf erscheinen ohne Punkte, und den Erlös erfährt das Modell erst nach dem Verkauf.
- Eine einzige Stelle im Code legt fest, was das Modell sieht (wie `src/sim/sicht.ts` beim Aquarium).

## Was sich das Modell überlegt

- Auf der Zuschau-Seite gibt es ein Feld „Was sich das Modell jetzt überlegt“.
- Das Modell füllt es bei jedem Zug selbst aus: **was** es macht und **warum**. Das gehört zum Spiel und ist nicht freiwillig.
- Probiert es etwas aus, schreibt es dazu, **was es herausfinden will**. Versuche sind erwünscht.
- Wir werten die Gedanken nicht und antworten nie darauf. Sie gehören ins Protokoll, damit man sie in der Wiederholung wieder sieht.
- Umsetzung als Vorschlag: Jedes Werkzeug verlangt die Angabe `warum`, die Angabe `versuch` ist freiwillig. Fehlt `warum`, wird der Zug abgelehnt.
- Die Notizen sind etwas anderes: Sie sind das Gedächtnis des Modells, die Gedanken sind für die Zuschauer.

Vorschlag für die Symptome, noch nicht abgestimmt:

| Ursache | Symptom |
|---|---|
| trocken | Blätter hängen schlaff |
| nass | Blätter sind gelb und matschig |
| Frost | Blattränder sind schwarz |
| überreif | Früchte sind weich und fleckig |

## Erster Versuch mit einem echten Modell (12. Dezember 2026)

Sonnet 5.5 spielte Partie 1 über `versuch/hof-mcp.mjs`, gestartet mit `claude -p` ohne andere Werkzeuge. Wiederholung: `hof-sonnet-partie1.html`, Protokoll in `laeufe/hof-sonnet-partie1/` (nicht im Git).

- **Ergebnis:** pleite an Tag 52. Zum Vergleich: Die feste Strategie mit Kenntnis aller Regeln kommt auf 729 Fr.
- **Ursache:** An Tag 38 kaufte es für 75 von 87 Fr. ein drittes Feld mit Tomaten und hatte danach kein Geld mehr zum Giessen. Feld 2 ging bei 14 von 16 Wachstumstagen ein.
- **Aufwand:** 2 Minuten 38 Sekunden, 0.41 Dollar Gegenwert. Beide Spielmodi (20 Minuten, 1 Dollar) sind damit realistisch.
- **Beobachtet:** kein einziger Eintrag ins Notizbuch, ein einziger Versuch, kein Gewächshaus, den Abend fast immer ausgelassen. Die Begründungen sind sehr kurz.
- **Zu lösen:** Das Modell soll mehr erklären, mehr ausprobieren und seine Erkenntnisse notieren.

## Offen

- Zeigen die Symptome, wie schwer ein Schaden ist (zum Beispiel „einige Blätter“ und „alle Blätter“)?
- Welche Schicht kommt als Nächstes: Markt, Arbeitszeit, Maschinen, Schädlinge, Subventionen?
