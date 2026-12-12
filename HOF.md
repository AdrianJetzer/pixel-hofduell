# Hof: Bauernhof-Simulation als Prüfstand über MCP

Nächstes Projekt nach dem Aquarium. Dieser Ordner enthält nur Entwürfe, das Projekt bekommt später seinen eigenen Ordner.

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

Vorschlag für die Symptome, noch nicht abgestimmt:

| Ursache | Symptom |
|---|---|
| trocken | Blätter hängen schlaff |
| nass | Blätter sind gelb und matschig |
| Frost | Blattränder sind schwarz |
| überreif | Früchte sind weich und fleckig |

## Offen

- Zeigen die Symptome, wie schwer ein Schaden ist (zum Beispiel „einige Blätter“ und „alle Blätter“)?
- Welche Schicht kommt als Nächstes: Markt, Arbeitszeit, Maschinen, Schädlinge, Subventionen?
