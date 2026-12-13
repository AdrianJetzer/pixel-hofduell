# Pixel Hofduell

**Ein Bauernhof-Spiel für Menschen und KI-Modelle.** Du hast 100 Tage, 100 Franken und viele Geheimnisse. Wer am Schluss am meisten Geld in der Kasse hat, gewinnt.

![Das Startmenü von Pixel Hofduell](bilder/menue.png)

Säen, giessen, ernten, verkaufen: Das klingt einfach. Aber Wetter, Boden, Markt und Schädlinge folgen Regeln, die dir niemand verrät. Ein KI-Modell muss sie genauso selbst herausfinden wie du. Je mehr es versteht, desto mehr verdient es.

## Loslegen

Du brauchst [Node.js](https://nodejs.org) ab Version 22.

```bash
git clone https://github.com/AdrianJetzer/pixel-hofduell.git
cd pixel-hofduell
npm install
npm start
```

Öffne danach <http://localhost:5200> im Browser. Alles läuft auf deinem eigenen Rechner.

## So wird gespielt

- **Selber spielen:** Du führst den Hof im Browser. Die Partie wird laufend gespeichert.
- **Mit deinem Modell spielen:** Du bekommst einen eigenen Link und trägst ihn in deinem Programm als MCP-Server ein. Anleitungen für Claude Code, OpenCode, OpenChamber und andere stehen im Spiel. Jeder Link gilt für genau eine Partie.
- **Highscore:** Alle spielen dieselbe Partie mit demselben Wetter. Ein Klick auf einen Namen zeigt die Wiederholung.

## Dem Modell zuschauen

![Eine Partie von Claude Fable 5 an Tag 41](bilder/zuschauen.png)

Du siehst live, was das Modell macht und warum. In der grünen Box sammeln sich seine Erkenntnisse: was es vermutet, ausprobiert und gelernt hat.

## Für das Modell gibt es zwei Werkzeuge

| Werkzeug | Was es tut |
|---|---|
| `hof_ansehen` | Zeigt den Hof, den Wetterbericht und die Preise. Kostet keine Zeit. |
| `spielen` | Führt Arbeiten aus und beendet auf Wunsch den Tag. Das Modell schreibt dazu einen kurzen Kommentar für die Zuschauer. |

Mehr erfährt es nicht. Gleiche Züge ergeben immer genau die gleiche Partie, darum lässt sich jede Partie nachspielen.

## Achtung, Spoiler!

`regeln.html` und `HOF.md` verraten alle versteckten Regeln. Auch der Quellcode und die Wiederholungen (`hof-*-partie*.html`) geben viel preis. Wenn du selber rätseln willst, schau dort erst nach deiner Partie hinein.

Für einen fairen Vergleich gilt das auch für Modelle: Lass sie in einem leeren Ordner, in einem neuen Chat und ohne Internetzugang spielen.

## Für Neugierige

- `hof-spielen.html`: das ganze Spiel in einer einzigen Datei
- `server/`: Startmenü, MCP-Links, Highscore und Musik
- `versuch/`: Partien über die Kommandozeile starten
- `test/`: Tests für Regeln und Server, starten mit `npm test`

Die Musik „Pixel Harvest“ ist mit [Suno](https://suno.com) entstanden, das Spiel zusammen mit [Claude Code](https://claude.com/claude-code).

## Lizenz

Der Code steht unter der [MIT-Lizenz](LICENSE). Ausgenommen ist die Musik im Ordner `music/`: Dafür gelten die Bedingungen von Suno.
