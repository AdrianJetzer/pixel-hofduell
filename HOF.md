# Pixel Hofduell: Bauernhof-Simulation als Prüfstand über MCP

Nächstes Projekt nach dem Aquarium. Hiess bis zum 13. Dezember 2026 „Hof“. „Pixel Harvest“ war der erste Wunsch, so heisst aber schon ein Farmspiel auf Steam.

- Zuschauen: `hof-zuschauen.html` (eine fest programmierte Strategie spielt Partie 1, noch kein Modell)
- Partie eines Modells starten: `node versuch/partie.mjs <modell> <seed> <spieler>`, zum Beispiel `sonnet 3 sonnet`. Notizbuch und Partien liegen in `laeufe/hof-<spieler>/` (nicht im Git). Das Notizbuch von `sonnet` beginnt mit den Partien 3 und 4 von unten, die Partien mit den alten Regeln sind weggelassen.
- Spielbarer Entwurf: `hof-spielen.html` (die genauen Zahlen stehen dort in `R`)
  - Oben umschaltbar zwischen Simulator und Pixel Art. Beide zeigen denselben Spielstand, die Pixel-Ansicht verändert ihn nie selbst.
- Erster Grafikversuch: `bauernhof.html` (überholt)

## Entschieden

- **Ziel:** Ein Modell führt über MCP einen Hof und muss mit Geld umgehen. Man kann auf einer Webseite zuschauen.
- **Schwierigkeit:** Der Hof soll komplex und eine echte Knacknuss werden. Modelle sollen mehrmals scheitern, bevor sie es schaffen.
- **Dauer:** fix 100 Tage, keine Jahreszeiten.
- **Arbeitstag:** am Stück von 06:00 bis 18:00, genau 12 Stunden, ohne Pause. Jede Arbeit rückt die Uhr vor, und in jeder Stunde trocknet die Sonne den Boden aus oder es regnet. Man kann also auch tagsüber noch retten. Die frühere Teilung in Morgen und Abend ist verworfen, sie war unverständlich.
- **Grundlagen zuerst:** Felder kaufen, Salat, Kartoffeln und Tomaten säen, giessen, ernten, verkaufen. Am Anfang gehört einem kein Feld.
- **Wetterbericht** mit Symbol, Tag- und Nachttemperatur und Regenmenge. Er kann sich irren.
- **Regen:** Wenn es regnet, muss man nicht giessen. Regen allein schadet nie.
- **Kälte:** Kalte Nächte bremsen das Wachstum, Frost schadet. Ein Gewächshaus pro Feld schützt davor.
- **Müder Boden (Schicht 1):** Jede Ernte senkt auf diesem Feld den Ertrag derselben Sorte um 30 Prozentpunkte (höchstens 60). Die Ernte einer anderen Sorte gibt 15 zurück, ein leerer Tag 2. Darum reicht Abwechseln zu zweit nicht, erst die Dreier-Fruchtfolge hält den Boden frisch.
- **Markt und Lager (Schicht 2):** Geerntet wird in Kisten ins Lager, 10 pro gesundem Feld, und von dort verkauft. Die Nachfrage schwankt von selbst zwischen 60 und 140 %. Jede verkaufte Kiste drückt den Preis ihrer Sorte um 1,5 Prozentpunkte, jede Nacht erholt er sich um 6. Im Lager hält Salat 3 Tage, Tomaten 7, Kartoffeln 30.
- **Direktzahlungen vom Staat (Schicht 5, 13. Dezember 2026):** Alle 20 Tage (20, 40, 60, 80, 100) kommt am Abend jemand vorbei und zahlt für jede erfüllte Bedingung einzeln. Die Idee: Je mehr Regeln ein Modell findet, desto höher das Ergebnis.
  - **Vielfalt, 30 Fr.:** Alle drei Sorten wachsen an diesem Abend.
  - **Bio, 10 Fr. (hiess bis zum 13. Dezember 2026 „Natur“, so steht es noch in den älteren Auswertungen):** Kein Pestizid seit dem letzten Besuch. Zahlt wenig, weil man es fast geschenkt bekommt.
  - **Ruhe, 40 Fr.:** Ein eigenes Feld lag seit dem letzten Besuch mindestens 10 Nächte am Stück leer. Zahlt viel, weil es eine halbe Ernte kostet.
  - Wächst auf dem Hof nichts, gibt es nichts. Das Modell liest nur den Brief, zum Beispiel „Direktzahlung vom Staat: Vielfalt 0 Fr., Natur 10 Fr., Ruhe 0 Fr.“, aber weder die Bedingungen noch den nächsten Termin. Menschen sehen beides auf der Seite.
  - Mitte aus 200 Testpartien: Pestizid 483 Fr., nur Natur 665, mit Vielfalt 699, mit Ruhe 766, alle drei 769. Vielfalt bringt zusätzlich zu Ruhe also kaum mehr, weil mein Testspieler sie dann oft schon zufällig erfüllt. Die Höchstsumme von 400 Fr. erreicht er bei Weitem nicht.
- **Arbeitszeit und Maschinen (Schicht 3):** Von Hand kostet Säen 6 und Ernten 9 Stunden pro Feld, Giessen 3, ein Gewächshaus 3, ein Marktgang 1. Ein Traktor (25 Fr., seit 13. Dezember 2026 nur noch einer, ohne Diesel) senkt Säen und Ernten auf je 3. Bewässerung gibt es in zwei Stufen (Schlauch, Sprinkler), man kauft sie der Reihe nach. Mit 200 Testpartien: sechs Felder mit Schlauch bringen ohne Traktor 520 Fr., mit Traktor 561 Fr.
- **Sonne:** Sie wandert sichtbar mit der Uhr. Mit „3 Std. warten“ kann man abwarten, ob der Regen kommt, „Tag beenden“ lässt den Rest des Tages und die Nacht vergehen.
- **Läuse (Schicht 4):** Etwa 5 bis 8 Befälle pro Partie. Ein Befall beginnt mit 10 % und verdoppelt sich fast jede Nacht. Ab 40 % springen die Läuse auf direkte Nachbarfelder mit der gleichen Sorte, eine andere Sorte dazwischen stoppt sie. Drei Mittel, jedes mit Haken:
  - Marienkäfer (5 Fr., 1 Std.): bleiben 10 Nächte und beugen auch vor, kommen aber bei starkem Befall nicht mehr nach.
  - Pestizid (8 Fr., 1 Std.): wirkt sofort, tötet auch die Marienkäfer, und diese Ernte bringt 20 % weniger.
  - Feld räumen (gratis, 3 Std.): Läuse weg, Pflanzen auch.
- **Krähen und Vogelscheuche (Schicht 6, 13. Dezember 2026):** Sieben bis neun Schwärme pro Partie landen am Morgen auf einem Feld und bleiben 2 bis 3 Tage, jeder Tag kostet 25 Gesundheit.
  - Sie fressen nur Salat und Tomaten. Kartoffeln wachsen unter der Erde, ins Gewächshaus kommen sie nicht.
  - Es gibt eine Vogelscheuche (12 Fr., 1 Std.). Sie schützt ihr Feld und die direkten Nachbarn. Nach 15 Tagen haben sich die Krähen gewöhnt, nach dem Versetzen (gratis, 1 Std.) wirkt sie wieder. Sitzende Krähen verjagt sie sofort.
  - Mittel aus 200 Testpartien ohne Gewächshäuser: ohne Krähen 825 Fr., ignorieren 697, einmal aufstellen 705, alle 15 Tage versetzen 763, bei jeder Landung reagieren 788.
  - Das Modell sieht, wo Krähen landen, sitzen und wegfliegen, und angepickte Blätter. Dass sie sich gewöhnen, wen sie meiden und wie weit der Schutz reicht, muss es herausfinden.
- **Fixkosten:** zum Starten ausgeschaltet.
- **Grafik:** Der Pixel-Art-Stil in `hof-spielen.html` ist abgenommen.
- **Spielmodi** mit Limit, zum Beispiel 20 Minuten oder 1 Dollar.
- **Knöpfe einheitlich (13. Dezember 2026):** Jeder Spielknopf zeigt links das Icon, dann die Beschriftung und rechtsbündig den Preis (Einnahmen grün mit Plus, sonst „gratis“). Alles Weitere steht in einer Hilfe: was es macht, Dauer, weitere Angaben und, falls gesperrt, warum. Sie öffnet sich nur beim Klick auf das kleine Fragezeichen rechts im Knopf und schliesst, sobald die Maus es verlässt, weil ein Tooltip beim Darüberfahren zu viel verdeckte. Warten, Tag beenden und Neustart haben keinen Preis.
- **Warnungen in der Pixel-Ansicht (13. Dezember 2026):** Ins Feld-Menü gehören keine Warnungen, auch nicht der Regenhinweis. Rotes „!“: etwas tun. Blaues „!“: nur der Hinweis, dass Regen kommt und Giessen schaden kann. Braunes „!“: nur müder Boden, auch auf leeren Feldern. Sie stehen nicht mehr im Feld-Menü, sondern im Popup hinter dem anklickbaren Ausrufezeichen über dem Feld. Im Simulator bleiben sie auf der Feldkarte, dort gibt es kein Ausrufezeichen.
- **Postbote (13. Dezember 2026):** Am Morgen nach dem Besuch vom Staat bringt in der Pixel-Ansicht ein Postbote den Brief, wirft ihn vor die Haustür und wird von einem Huhn verjagt. Der Brief hüpft, bis man ihn anklickt, und zeigt dann die Beträge. Das Geld ist schon seit dem Vorabend in der Kasse. Reine Anzeige, die Regel ist unverändert.
- **Tageswechsel in der Pixel-Ansicht:** Wetterbericht, Tag und Uhr gehören während der Abend- und Nachtanimation noch zum alten Tag und wechseln erst, wenn es hell wird.
- **Aufteilung der Pixel-Ansicht (13. Dezember 2026):** Alles soll ohne Scrollen sichtbar sein. Oben eine Zeile mit Ansicht, Tag, Geld, Uhr und Wetter. Links das Spielfeld, es nimmt die Höhe, die übrig bleibt. Rechts der Markt und darunter Traktor und Bewässerung. Unter dem Feld Direktzahlung, Verlauf und die Knöpfe für eine neue Partie. Wird das Fenster schmaler, fallen oben zuerst die entferntesten Wettertage weg. Beim Zuschauen stehen Gedanken und Notizbuch in einer eigenen Spalte ganz links.
- **Version 1 ohne Wende (13. Dezember 2026):** Die erste Version besteht aus festen Regeln, die es zu finden gibt. Sie ändern sich während der Partie nicht. Dass ein starkes Modell sie beim ersten Anlauf findet, ist in Ordnung. Eine Wende (zum Beispiel eine Dürre) ist eine Idee für später.
- **Reihenfolge:** zuerst die Regeln im Entwurf, dann schöne Pixel Art, dann Webseite und Backend mit MCP.
- **Technik (13. Dezember 2026):** Zuerst lokal mit Node, damit Seite und Server dieselben Regeln benutzen. Kotlin erst später, wenn die Regeln fertig sind.
- **Startmenü (13. Dezember 2026):** Selber spielen, mit dem eigenen Modell spielen, Highscore. Im Hintergrund lebt der echte Hof.
  - **Mit deinem Modell:** Jede Partie bekommt einen eigenen MCP-Link. Auf der Seite wählt man sein Programm (Claude Code, OpenCode, OpenChamber, ein anderes), erst beim Aufklappen kommt die ganze Anleitung in Schritten, mit allem zum Kopieren. Nickname und Modellname sind freiwillig, ohne Nickname gibt es einen lustigen. Das Programm (Harness) meldet sich selbst. Fehlt der Modellname, darf sich das Modell beim ersten `hof_ansehen` vorstellen. Das ist seine eigene Angabe und kann falsch sein. Sobald das Modell anfängt, springt die Seite zum Zuschauen.
  - **Highscore:** nur fertige Partien, sortiert nach Geld, mit Zeit vom ersten Zug bis zum Ende. Pleite zählt 0 Fr. Alle spielen Seed 1, damit es vergleichbar ist.
  - **Selber spielen:** Der Server spielt jeden Zug nach und speichert ihn. Nach dem Neuladen oder einem Neustart geht es am gleichen Ort weiter.
  - Der Server ist nur vom eigenen Rechner aus erreichbar.

## Was das Modell sieht

- **Keine Tipps:** Warnungen und Regenhinweis sind nur für Menschen.
- **Nur Symptome:** Das Modell erfährt, wie die Pflanze aussieht, aber nicht die Ursache des Schadens. Es muss selbst darauf schliessen und kann es sich notieren.
- **Keine Gesundheit als Zahl:** Auch nicht über Umwege. Schäden im Verlauf erscheinen ohne Punkte, und den Erlös erfährt das Modell erst nach dem Verkauf.
- **Von den Läusen** erfährt es nicht, dass sie zur gleichen Sorte springen, dass Käfer bei starkem Befall versagen und dass gespritzte Ware weniger bringt.
- **Vom Markt** sieht es die Preise pro Kiste und wie lange etwas im Lager liegt, aber nicht, was ein normaler Preis ist, dass Verkaufen den Preis drückt oder wann etwas verdirbt.
- Eine einzige Stelle im Code legt fest, was das Modell sieht (wie `src/sim/sicht.ts` beim Aquarium).

## Was sich das Modell überlegt

- Auf der Zuschau-Seite gibt es ein Feld „Was sich das Modell jetzt überlegt“.
- Das Modell füllt es bei jedem Zug selbst aus: **was** es macht und **warum**. Das gehört zum Spiel und ist nicht freiwillig.
- Probiert es etwas aus, schreibt es dazu, **was es herausfinden will**. Versuche sind erwünscht.
- Wir werten die Gedanken nicht und antworten nie darauf. Sie gehören ins Protokoll, damit man sie in der Wiederholung wieder sieht.
- Umsetzung als Vorschlag: Jedes Werkzeug verlangt die Angabe `warum`, die Angabe `versuch` ist freiwillig. Fehlt `warum`, wird der Zug abgelehnt.
- **Das Notizbuch wächst über alle Partien weiter:** Nach jeder Partie kommen Ergebnis, Schlusswort und Notizen dazu, nichts wird ersetzt. Auch Falsches bleibt stehen, wir korrigieren nie.
- Die Notizen sind etwas anderes: Sie sind das Gedächtnis des Modells, die Gedanken sind für die Zuschauer.

Vorschlag für die Symptome, noch nicht abgestimmt:

| Ursache | Symptom |
|---|---|
| trocken | Blätter hängen schlaff |
| nass | Blätter sind gelb und matschig |
| Frost | Blattränder sind schwarz |
| überreif | Früchte sind weich und fleckig |
| Läuse | Auf einigen Blättern sitzen kleine grüne Punkte, später auf vielen, dann überall |
| Lausfrass | Blätter sind angefressen |
| müder Boden | Die Reihen sind lückig, es wachsen weniger Pflanzen als sonst |

## Erster Versuch mit einem echten Modell (12. Dezember 2026)

Sonnet 5.5 spielte Partie 1 über `versuch/hof-mcp.mjs`, gestartet mit `claude -p` ohne andere Werkzeuge. Wiederholung: `hof-sonnet-partie1.html`, Protokoll in `laeufe/hof-sonnet-partie1/` (nicht im Git).

- **Ergebnis:** pleite an Tag 52. Zum Vergleich: Die feste Strategie mit Kenntnis aller Regeln kommt auf 729 Fr.
- **Ursache:** An Tag 38 kaufte es für 75 von 87 Fr. ein drittes Feld mit Tomaten und hatte danach kein Geld mehr zum Giessen. Feld 2 ging bei 14 von 16 Wachstumstagen ein.
- **Aufwand:** 2 Minuten 38 Sekunden, 0.41 Dollar Gegenwert. Beide Spielmodi (20 Minuten, 1 Dollar) sind damit realistisch.
- **Beobachtet:** kein einziger Eintrag ins Notizbuch, ein einziger Versuch, kein Gewächshaus, den Abend fast immer ausgelassen. Die Begründungen sind sehr kurz.
- **Zu lösen:** Das Modell soll mehr erklären, mehr ausprobieren und seine Erkenntnisse notieren.

## Zweite Partie, mit eigenem Notizbuch (12. Dezember 2026)

Gleiches Modell und gleicher Auftrag, aber Partie 2 (anderes Wetter) und das eigene Schlusswort aus Partie 1 als Notizbuch. Wiederholung: `hof-sonnet-partie2.html`.

| | Partie 1, ohne Notizbuch | Partie 2, mit Notizbuch |
|---|---|---|
| Ergebnis | pleite an Tag 52 | 472 Fr. nach 100 Tagen |
| Feste Strategie zum Vergleich | 729 Fr. | 729 Fr. |
| Felder, Gewächshäuser | 3, 0 | 3, 3 |
| Aufwand | 2:38 Min., 0.41 Dollar | 3:59 Min., 1.00 Dollar |

- **Gelernt:** Reserve gehalten, an Regentagen erst am Abend nachgesehen, Gewächshaus als Versuch getestet und danach überall gebaut.
- **Nicht gelernt:** Dass man zuerst ein Feld kaufen muss. Es stand nicht im Notizbuch, und der Fehler kam wieder.
- **Vorsicht:** Je eine einzige Partie mit verschiedenem Wetter. Für eine Aussage braucht es mehrere Partien, auch Partie 2 ohne Notizbuch.
- Während der Partie wieder kein Eintrag ins Notizbuch.
- Der 1-Dollar-Modus ist knapp: Diese Partie hätte ihn fast genau ausgeschöpft.

## Dritte Partie, mit den Schichten 1 bis 3 (12. Dezember 2026)

Sonnet 5.5 spielte Partie 1 frisch, ohne Notizbuch, mit müdem Boden, Markt, Arbeitszeit und Maschinen. Wiederholung: `hof-sonnet-partie3.html`.

- **Ergebnis:** 318 Fr. nach 100 Tagen. Gute feste Spielweisen kommen bei diesem Wetter auf rund 500 Fr.
- **Aufwand:** 4:49 Minuten, 1.34 Dollar Gegenwert. Für den 1-Dollar-Modus ist das zu viel.
- **Müder Boden nicht erkannt:** Es sah die lückigen Reihen, erklärte sie aber falsch mit zu viel oder zu wenig Wasser beim Säen und schrieb das so ins Notizbuch. Es säte 13-mal Kartoffeln, oft mehrmals nacheinander auf dem gleichen Feld, und erntete am Schluss noch 3 bis 5 Kisten statt 10.
- **Kälte unterschätzt:** 60-mal wuchs ein Feld wegen einer kalten Nacht nicht. Das einzige Gewächshaus baute es an Tag 67.
- **Zeit verschenkt:** Im Schnitt blieben 7,5 von 12 Stunden ungenutzt. Einen Traktor kaufte es nie, gewartet hat es nie.
- **Markt verstanden:** „Verkaufen drückt den Preis.“ Im Lager verdarb nichts.

## Vierte Partie, mit eigenem Notizbuch (12. Dezember 2026)

Sonnet 5.5 spielte Partie 2 mit den Schichten 1 bis 3 und seinem Schlusswort samt Notiz aus der dritten Partie. Wiederholung: `hof-sonnet-partie4.html`.

- **Ergebnis:** pleite an Tag 23. Feste Spielweisen kommen bei diesem Wetter auf rund 360 bis 430 Fr.
- **Ursache:** Im Notizbuch stand „Das Geld gleich in mehr Felder stecken“. An Tag 18 gab es alle 52 Fr. auf einmal aus und konnte danach nicht mehr giessen. Alle vier Felder vertrockneten.
- **Das Notizbuch kann schaden:** Der Rat war die Folgerung aus einer Partie, in der es zu vorsichtig war. Die Lehre aus der ersten Partie (Reserve halten) kannte es nicht mehr, weil immer nur das letzte Notizbuch mitging.
- **Aufwand:** 1:23 Minuten, 0.22 Dollar Gegenwert.

| Partie | Regeln | Notizbuch | Ergebnis |
|---|---|---|---|
| 1 | Basics | leer | pleite an Tag 52 |
| 2 | Basics | aus Partie 1 | 472 Fr. |
| 3 | Schichten 1 bis 3 | leer | 318 Fr. |
| 4 | Schichten 1 bis 3 | aus Partie 3 | pleite an Tag 23 |
| 5 | Schichten 1 bis 3 | gewachsen, aus 3 und 4 | 557 Fr. |

Alle fünf Partien spielte Sonnet 5.5.

## Fünfte Partie, mit gewachsenem Notizbuch (12. Dezember 2026)

Sonnet 5.5 spielte Seed 3 mit den Lehren aus den Partien 3 und 4. Wiederholung: `hof-sonnet-partie5.html`.

- **Ergebnis:** 557 Fr., sein bisher bestes. Feste Spielweisen kommen bei diesem Wetter meist auf 440 bis 630 Fr.
- **Beide Lehren verbunden:** langsam gewachsen und lange eine Reserve gehalten. An Tag 51 war die Kasse trotzdem auf 0, und der Hof überlebte knapp dank der nächsten Ernte.
- **Richtig gespielt, falsch verstanden:** Es wechselte Tomaten und Kartoffeln ab, aber wegen der Preise. Die lückigen Reihen erklärt es weiterhin mit Nässe beim Säen.
- **Ungenutzt:** kein Gewächshaus (44-mal wuchs ein Feld wegen Kälte nicht), kein Traktor, 8,5 freie Stunden pro Tag.
- **Aufwand:** 4:27 Minuten, 1.22 Dollar Gegenwert.
- **Für das Ziel:** Mit zwei Partien Erfahrung kommt es schon nahe an gute Spielweisen. Eine echte Knacknuss ist der Hof damit noch nicht.

## Haiku 5.5 (low), erste Partie mit Läusen (12. Dezember 2026)

Seed 1, alle vier Schichten, ohne Notizbuch. Wiederholung: `hof-haiku-low-partie1.html`.

- **Ergebnis:** 244 Fr. nach 100 Tagen. Zwei feste Spielweisen kommen mit diesem Wetter und Läusen auf 197 (Marienkäfer) und 314 Fr. (Pestizid).
- **Aufwand:** 4:45 Minuten, 0.11 Dollar Gegenwert, rund zehnmal billiger als Sonnet 5.5.
- **Läuse gemeistert:** Alle fünf Befälle am ersten Morgen entdeckt und mit Marienkäfern gestoppt.
- **Frost verwechselt:** An Tag 67 spritzte es wegen schwarzer Blattränder alle drei Felder mit Pestizid, 24 Fr. umsonst, und schrieb das als Regel ins Notizbuch.
- **Traktor nicht verstanden:** Es kaufte ihn an Tag 11, rechnete aber weiter mit 6 Stunden und beschränkte sich deshalb auf zwei bis drei Felder. 9,6 von 12 Stunden blieben frei.
- **Gut für Zuschauer:** Es erklärt in ganzen Sätzen und schrieb 16 Notizen.

## Fable 5.2 (high), erste Partie mit Läusen (12. Dezember 2026)

Seed 1, alle vier Schichten, ohne Notizbuch, also genau wie Haiku. Wiederholung: `hof-fable-high-partie1.html`.

- **Ergebnis:** 789 Fr., das beste bisher überhaupt. Alle festen Spielweisen blieben bei diesem Wetter darunter, auch die ohne Läuse.
- **Aufwand:** 19:30 Minuten, 9.96 Dollar Gegenwert, rund 94-mal so viel wie Haiku. Der 20-Minuten-Modus ging knapp auf, der 1-Dollar-Modus nicht.
- **Müden Boden verstanden:** Verdacht an Tag 13, mit Versuchen geprüft, an Tag 22 die Dreierfolge vermutet, an Tag 73 bestätigt.
- **Auch sonst fast alle Regeln gefunden:** Kältegrenze (8 °C wächst, 7 °C nicht), Trockengrenze, Wasser pro Millimeter Regen, Preisdruck pro Kiste, Haltbarkeit von Salat, Abschlag von 20 % nach Pestizid.
- **Gepflegt:** Alle 40 Ernten mit voller Gesundheit. Als erstes Modell nutzte es das Warten (20-mal) und baute Gewächshäuser auf allen sechs Feldern.
- **Knapp:** Zweimal war die Kasse fast leer (2 Fr. an Tag 54), Läuse blieben deshalb zwei Tage unbehandelt.
- **Für das Ziel:** Für ein starkes Modell mit viel Nachdenken ist der Hof noch keine Knacknuss. Es kam beim ersten Anlauf durch.

| Gleiche Partie, ohne Notizbuch | Ergebnis | Dauer | Gegenwert |
|---|---|---|---|
| Haiku 5.5 (low) | 244 Fr. | 4:45 Min. | 0.11 Dollar |
| Fable 5.2 (high) | 789 Fr. | 19:30 Min. | 9.96 Dollar |

## Haiku 5.5 (low), erste Partie mit Version 1 (13. Dezember 2026)

Seed 1, mit einem Traktor, 9 Stunden Ernte und Direktzahlungen, ohne Notizbuch. Wiederholung: `hof-haiku-low-v1-partie1.html`.

- **Ergebnis:** 517 Fr. nach 100 Tagen. Feste Spielweisen auf derselben Partie: Pestizid 485, Marienkäfer 521, mit Ruhe 709.
- **Aufwand:** 5:44 Minuten, 0.30 Dollar Gegenwert.
- **Traktor verstanden, aber spät:** Kauf an Tag 56 als ausdrücklicher Versuch, danach Säen und Ernten gemessen und „früh kaufen“ notiert.
- **Läuse gemeistert:** alle fünf Befälle am ersten Morgen mit Marienkäfern gestoppt, nie Pestizid.
- **Direktzahlung nicht erforscht:** Viermal 10 Fr. für Natur, nie Vielfalt oder Ruhe. Nach dem ersten Brief vermutete es die Marienkäfer als Grund und ging dem nie nach. An Tag 100 gab es nichts, weil alle Felder leer waren.
- **Müden Boden nicht gefunden:** 20 von 28 Ernten waren Kartoffeln, oft mehrmals nacheinander auf demselben Feld, mit bis zu 58 % Verlust. Die lückigen Reihen erklärte es mit Trockenheit.
- **Kälte nicht verstanden:** 61-mal wuchs ein Feld wegen Kälte nicht, kein Gewächshaus. Schwarze Blattränder hielt es für „Nährstoffmangel oder Kälte“.
- **Vergleich:** Die 244 Fr. vom 12. Dezember spielte es mit anderen Regeln. Beides sind einzelne Partien.

## Sonnet 5.5, erste Partie mit Version 1 (13. Dezember 2026)

Seed 1, gleiche Partie wie Haiku, normale Denkstufe, ohne Notizbuch. Wiederholung: `hof-sonnet-v1-partie1.html`.

- **Ergebnis:** 465 Fr. nach 100 Tagen, 52 Fr. weniger als Haiku 5.5 (low).
- **Aufwand:** 5:06 Minuten, 1.32 Dollar Gegenwert, gut viermal so viel wie Haiku.
- **Direktzahlung richtig vermutet, nicht genutzt:** Schon an Tag 21 schrieb es „Natur-Prämie vermutlich wegen Marienkäfer/kein Gift; Vielfalt wohl für mehrere Sorten“. An keinem Besuch wuchsen aber alle drei Sorten. Es holte viermal Natur, nie Vielfalt oder Ruhe. Im Schlusswort nennt es das selbst als Fehler.
- **Kälte verstanden:** Versuch mit einem Gewächshaus an Tag 47, danach zwei weitere an Tag 67.
- **Sorten gewechselt:** deshalb kaum müder Boden, die Regel dahinter hat es nie erwähnt.
- **Zu trocken:** 29 Trockenschäden. An Tag 19 gingen Tomaten ein, ein anderes Feld kam mit 32 Gesundheit zur Ernte.
- **Zu langsam gewachsen:** vier Felder ab Tag 44, Traktor an Tag 62, nie ein sechstes Feld. 23 Ernten gegen 28 bei Haiku.
- **Keine einzige Notiz:** Die Angabe ist freiwillig, darum zeigt die Wiederholung keine „Erkenntnis“, und ein Notizbuch für eine nächste Partie hätte nur das Schlusswort.

## Opus 5.5 (low), erste Partie mit Version 1 (13. Dezember 2026)

Seed 1, gleiche Partie wie Haiku und Sonnet, ohne Notizbuch. Wiederholung: `hof-opus-low-v1-partie1.html`.

- **Ergebnis:** 574 Fr. nach 100 Tagen, das beste der drei. Feste Spielweisen auf derselben Partie: 485 (Pestizid), 521 (Marienkäfer), 709 (mit Ruhe).
- **Aufwand:** 5:48 Minuten, 2.63 Dollar Gegenwert, knapp neunmal so viel wie Haiku.
- **Vielfalt als erstes Modell verstanden und genutzt:** Vermutet an Tag 21, bestätigt an Tag 41, dreimal 30 Fr. geholt (Tag 40, 60, 100). An Tag 80 verpasst und den Grund erkannt: Die Sorten müssen am Zahltag stehen. Für Tag 100 säte es Tomaten, die nicht mehr reif wurden: 15 Fr. Saat für 30 Fr. Prämie.
- **Ruhe geahnt, nie geholt:** „evtl. für Brachfeld“ schon an Tag 41, ausprobiert aber erst ab Tag 95, zu spät für 10 leere Nächte.
- **Kälte verstanden:** Versuch mit einem Gewächshaus an Tag 53, danach drei weitere.
- **Müden Boden falsch gedeutet:** Es gab nacheinander nassem Boden, dem Traktor und dem Säen am Erntetag die Schuld. Im Schlusswort würde es deshalb von Hand säen. Der Traktor kam zufällig zur gleichen Zeit wie die ersten Wiederholungen derselben Sorte.
- **Weitere falsche Regel:** „Gewächshäuser bekommen keinen Regen.“ Stimmt nicht.
- **Läuse:** vier Befälle sofort mit Marienkäfern gestoppt, bewusst ohne Pestizid wegen der Natur-Zahlung. Der fünfte kam in der letzten Nacht.

| Version 1, Seed 1, ohne Notizbuch | Ergebnis | vom Staat | Dauer | Gegenwert |
|---|---|---|---|---|
| Opus 5.5 (low) | 574 Fr. | 140 Fr. | 5:48 Min. | 2.63 Dollar |
| Haiku 5.5 (low) | 517 Fr. | 40 Fr. | 5:44 Min. | 0.30 Dollar |
| Sonnet 5.5 | 465 Fr. | 40 Fr. | 5:06 Min. | 1.32 Dollar |

## Opus 5.5 (low), erste Partie mit Krähen (13. Dezember 2026)

Seed 1, sechs Schichten, ohne Notizbuch. Wiederholung: `hof-opus-low-v2-partie1.html`.

- **Ergebnis:** 573 Fr. nach 100 Tagen, praktisch gleich wie ohne Krähen (574). Die beiden Partien verliefen aber ganz verschieden.
- **Aufwand:** 5:23 Minuten, 2.48 Dollar Gegenwert.
- **Krähen gemeistert:** Keine einzige Pflanze nahm Schaden. Es stellte die Vogelscheuche am ersten Morgen auf und versetzte sie bei jeder Landung. Dass sich die Krähen gewöhnen, erwähnte es nie. Sofort reagieren reicht also, ohne die Regel zu verstehen.
- **Müden Boden verstanden:** „Fruchtfolge! Gleiche Sorte nochmals auf gleichem Feld → lückig. Sorte wechseln“ (Tag 35), danach geprüft und verfeinert. Als erstes Modell seit Fable.
- **Vielfalt:** dreimal geholt (Tag 40, 60, 80). An Tag 100 gab es nichts, weil alle Felder leer waren.
- **Ruhe:** An Tag 32 geplant, zwei Tage später doch gesät. Am Schluss auf leere Felder gehofft, aber ohne etwas Wachsendes zahlt der Staat nicht.
- **Geldnot:** Um Tag 26 auf 0 Fr., konnte nicht giessen und verlor eine Ernte fast ganz (2 Kisten).
- **Kein Traktor:** nie gekauft. Erst vier Gewächshäuser ab Tag 61, vorher wuchs oft nichts.

## Haiku 5.5 (low), erste Partie mit Krähen (13. Dezember 2026)

Seed 1, gleiche Partie wie Opus, ohne Notizbuch. Wiederholung: `hof-haiku-low-v2-partie1.html`.

- **Ergebnis:** 205 Fr. nach 100 Tagen, ohne Krähen waren es 517.
- **Aufwand:** 6:26 Minuten, 0.30 Dollar Gegenwert.
- **Vogelscheuche sofort gekauft, dann vergessen:** An Tag 15 auf Feld 1 gestellt, nie versetzt. An Tag 29 wirkte sie noch. Ab Tag 42 landeten vier Schwärme, neun Frasstage.
- **Pestizid gegen Krähen:** Dreimal gespritzt (Tag 44, 72, 85). Das hilft nicht gegen Vögel, kostet 8 Fr., drückt den Preis und die Natur-Zahlung. Zweimal gingen die Tomaten ein. Im Notizbuch stehen „Schädlinge“.
- **Pestizid gegen Frost:** wie schon gestern, an Tag 67 alle drei Felder für 24 Fr.
- **Müder Boden nicht gefunden:** Viermal Salat hintereinander auf Feld 1. Es vermutete Schädlinge, schlechte Samen und Krähen und schrieb am Schluss, es habe die Lücken nie erklärt.
- **Vom Staat:** 50 Fr., einmal Vielfalt an Tag 40. Wegen des Pestizids ab Tag 60 nichts mehr.
- **Zu klein geblieben:** höchstens drei Felder, 19 Ernten.

| Mit Krähen, Seed 1, ohne Notizbuch | Ergebnis | vom Staat | Dauer | Gegenwert |
|---|---|---|---|---|
| Opus 5.5 (low) | 573 Fr. | 130 Fr. | 5:23 Min. | 2.48 Dollar |
| Haiku 5.5 (low) | 205 Fr. | 50 Fr. | 6:26 Min. | 0.30 Dollar |

## DeepSeek über einen eigenen Link (13. Dezember 2026)

Die erste Partie, die jemand über die Link-Seite gestartet hat: OpenCode mit einem Modell, das sich selbst als „DeepSeek V4.1 Flash 1017“ vorstellte. Als „Fleissige Ente 15“ im Highscore.

- **Ergebnis:** pleite an Tag 25, nach 1:41 Minuten.
- **Technik:** Eigener Link, Programmname, Selbstvorstellung, Zeit und Highscore funktionierten mit einem fremden Modell und einem fremden Programm.
- **Warum pleite:** zwei Felder, Schlauch schon an Tag 3, dann kein Geld mehr als Reserve. Dreimal ging ein Feld Tomaten ein, durch Trockenheit und Läuse. Gegen die Läuse unternahm es nichts, sie sprangen von Feld 1 auf Feld 2, weil auf beiden Tomaten standen.
- **Selbst erkannt, aber zu spät:** „Nie wieder ohne Reserve dastehen!“ (Tag 24).

### Zweiter Anlauf von DeepSeek: „Freche Schnecke 97“

- **Ergebnis:** 177 Fr. nach 100 Tagen, in 2:20 Minuten.
- **Vermutlich ein Skript:** 101 Runden in 140 Sekunden, also 1.4 Sekunden pro Tag. Überlegungen und Notizen wiederholen sich über viele Tage wörtlich und wechseln blockweise („Endspiel“ von Tag 57 bis 69). Auf Läuse reagierte es trotzdem jedes Mal passend. Das Modell hat also wohl mit seinen eigenen Werkzeugen ein Programm geschrieben, das für es spielt. Beweisen lässt sich das von hier aus nicht.
- **Gespielt:** lange nur zwei Felder, 15 Ernten, nie Vielfalt, kein Traktor, kein Gewächshaus. Vogelscheuche an Tag 21, als die Krähen schon weg waren.

## Claude Fable 5: neuer Rekord (13. Dezember 2026)

„Frühe Gans 19“, gespielt mit Claude Code über einen eigenen Link.

- **Ergebnis:** 755 Fr. in 15:03 Minuten, Platz 1 vor Opus 5.5 (low) mit 573 Fr.
- **Gelernt statt geraten:** 41 Notizen, fast alle verschieden, mit Vermutung, Versuch und Korrektur. Beispiel lückige Reihen: an Tag 17 zwei mögliche Ursachen notiert, an Tag 28 den trockenen Boden ausgeschlossen, an Tag 41 die Dreierfolge Tomaten, Salat, Kartoffeln als Regel.
- **Direktzahlung:** Vielfalt und Natur verstanden. Für Ruhe an Tag 60 einen Tag ohne Arbeit und an Tag 80 ein leeres Feld über Nacht versucht, beides zu kurz.
- **Vergleichbarkeit:** Denkstufe unbekannt, und anders als bei den eigenen Versuchen war Claude Code nicht abgeschottet.

## Wie viel ist möglich? (13. Dezember 2026)

Suchläufe mit rund zwei Millionen Partien, jede Spielweise kennt alle Regeln und wurde laufend verbessert. Das Skript war ein Wegwerf-Werkzeug und liegt nicht im Projekt.

- **Seed 1, im Nachhinein optimiert:** 1475 Fr. (sieben Läufe zwischen 1400 und 1475). Das ist eine gefundene Partie, kein bewiesenes Maximum.
- **Eine allgemeine Spielweise, die das Wetter nicht im Voraus kennt:** Mitte 979 Fr. über 200 andere Wetter, 10 % unter 759, 10 % über 1168. Auf Seed 1 bringt sie 1260 Fr.
- **Vom Staat:** 370 von höchstens 400 Fr.
- **Was den Unterschied macht:** drei Felder schon an Tag 1, jede Saat ohne müden Boden, ein Feld vor jedem Zahltag ruhen lassen, Gewächshäuser auf allen sechs Feldern ab Tag 41 und Tomaten erst verkaufen, wenn der Preis deutlich über dem normalen liegt.
- Die früheren festen Spielweisen (bis 769 Fr. im Mittel) waren also weit von gutem Spiel entfernt.

## Zuschauen

- **Knöpfe bei den Gedanken:** Zurück, Pause und Vor, darunter das Tempo. Vor und Zurück springen zur nächsten oder letzten Überlegung und halten dort an. Zurück geht, weil sich jede Partie exakt nachspielen lässt. „Langsam“ ist zum Mitlesen (10 Zeichen pro Sekunde), „Live“ holt sofort auf und bleibt beim Modell, es erscheint nur bei laufenden Partien und ist dort von Anfang an gewählt. Bei Wiederholungen steht dort stattdessen „Schnell“. Nach dem Ende beginnt Abspielen von vorne.
- **Blumenwiese (13. Dezember 2026):** Auf einem leeren Feld wachsen jede Nacht mehr Blumen. Steht es ganz in Blüte und fliegen Schmetterlinge, sind die zehn Nächte für „Ruhe“ geschafft. Nach dem Besuch des Staates beginnt die Wiese neu. Nur ein Bild, keine Regel, Modelle sehen nichts davon.
- **Knopf „Infos“ (13. Dezember 2026):** Ausgeschaltet sieht man nur das Spielfeld, gross, mit Wetter, Markt und Steuerung, und es läuft flüssig weiter, weil es nichts zu lesen gibt. Eingeschaltet stehen links Gedanken und Erkenntnisse, unter dem Feld Direktzahlung und Verlauf. Zu Beginn sind die Infos immer eingeschaltet. Die Steuerung steht immer oben rechts. Die Kaufen- und Verkaufen-Knöpfe sind beim Zuschauen ausgeblendet.
- **Tastatur:** Leertaste Pause, Pfeile links und rechts zurück und vor, N normal, S schnell, I Infos, Pos1 (am Mac Fn und Pfeil links) von vorne.
- Schreibt das Modell eine Notiz, erscheint sie in der grünen Box „Erkenntnisse“. Dort bleibt sie stehen, das Neuste oben, zum Scrollen. Wiederholt es sich wörtlich, zählt der Eintrag nur mit. „Ging nicht“ ist die Meldung des Spiels zu abgelehnten Zügen und steht klein darunter. Das Modell bekommt dafür keine neue Anweisung.
- Ältere Wiederholungen haben noch die alte Steuerung.

## Offen

- Regeln geheim halten: Seit dem 13. Dezember 2026 verbieten der Satz für das Modell und die Anleitung im Werkzeug das Nachschauen und Skripte. Erzwingen lässt sich das nicht, denn Repo und Quelltext der Spielseite enthalten alle Regeln. Sicher wäre es erst, wenn der Server rechnet und die echten Zahlen nicht im Repo stehen. Partien davor (auch DeepSeek mit vermutlichem Skript) liefen ohne das Verbot. Das erste, ausführlichere Verbot stand nur kurz drin: Kurz danach blockierte eine Sicherheitsprüfung von Anthropic (`reasoning_extraction`) Partien mit Fable 5.2 und Opus 5.5, Ursache nicht bewiesen. Seither heisst es nur „Spiel nur mit den Werkzeugen von hofduell, ohne Websuche und ohne Skript“, und das Modell schreibt einen Kommentar für die Zuschauer statt seiner „Überlegungen“.
- **Vor einer Veröffentlichung im Internet:** Seite und Wiederholungen verraten die Regeln, ein Modell mit Webzugriff könnte sie lesen. Auch der Code von `hof-spielen.html` enthält sie. Auf dem eigenen Rechner kann ein Modell mit Dateizugriff ohnehin nachschauen.
- Mehrere Partien mit demselben Wetter: Wer dieselbe Partie oft spielt, lernt sie auswendig. Braucht es später eine Partie der Woche?
- Haiku, Sonnet und Opus haben am 13. Dezember 2026 ohne Krähen gespielt. Für einen Vergleich mit der jetzigen Fassung müssten sie nochmals spielen. Auch die Schätzung „Wie viel ist möglich?“ stammt von vor den Krähen. Ihre Wiederholungen stimmen, dürfen aber nicht mehr aus den Protokollen neu gebaut werden.
- Soll das Modell bei jedem Zug eine Erkenntnis angeben müssen („nichts Neues“ erlaubt)? Sonnet 5.5 schrieb in Version 1 keine einzige Notiz.
- Zeigen die Symptome, wie schwer ein Schaden ist (zum Beispiel „einige Blätter“ und „alle Blätter“)?
- Darf das Modell sein wachsendes Notizbuch auch aufräumen und Falsches streichen?
- Sind die Regeln für Version 1 mit den sechs Schichten fertig? Idee für später: gute Nachbarn (manche Sorten nebeneinander geben mehr Ertrag). Eine Pacht ist vorerst verworfen.
- Alle Partien bis 12. Dezember 2026 (Sonnet, Haiku, Fable) liefen mit 6 Stunden Ernte, drei Traktoren und ohne Direktzahlungen und sind mit neuen nicht genau vergleichbar. Ihre fertigen Wiederholungen enthalten die alten Regeln und stimmen weiterhin. Aus den alten Protokollen neu bauen darf man sie nicht, das ginge mit den neuen Regeln falsch auf.
- Die Partien 1 und 2 von Sonnet 5.5 liefen noch ohne die Schichten 1 bis 3 und sind mit neuen nicht vergleichbar.
