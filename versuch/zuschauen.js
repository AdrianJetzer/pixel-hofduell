// Zuschauen bei einer echten Partie: PROTOKOLL enthält, was das Modell getan und dazu geschrieben hat.
// Ist LIVE gesetzt, kommen laufend neue Runden vom Server dazu.
const TUN = { feld_kaufen: (i) => feldKaufen(z, i), saeen: (i, s) => saeen(z, i, s), giessen: (i) => giessen(z, i), ernten: (i) => ernten(z, i), gewaechshaus_bauen: (i) => gewaechshausKaufen(z, i), verkaufen: (i, s, n) => verkaufen(z, s, n), traktor_kaufen: () => maschineKaufen(z, "traktor"), bewaesserung_kaufen: () => maschineKaufen(z, "bewaesserung"), warten: (i, s, n, std) => vergehen(z, std), pestizid_spritzen: (i) => spritzen(z, i), marienkaefer_aussetzen: (i) => kaeferAussetzen(z, i), feld_raeumen: (i) => feldRaeumen(z, i), vogelscheuche_stellen: (i) => scheucheStellen(z, i) };
const NAME = { feld_kaufen: (f) => `Feld ${f} kaufen`, saeen: (f, s) => `${s} auf Feld ${f} säen`, giessen: (f) => `Feld ${f} giessen`, ernten: (f) => `Feld ${f} ernten`, gewaechshaus_bauen: (f) => `Gewächshaus auf Feld ${f} bauen`, verkaufen: (f, s, n) => `${n} Kisten ${s} verkaufen`, traktor_kaufen: () => "Traktor kaufen", bewaesserung_kaufen: () => "Bessere Bewässerung kaufen", warten: (f, s, n, std) => `${std} Stunden warten`, pestizid_spritzen: (f) => `Feld ${f} mit Pestizid spritzen`, marienkaefer_aussetzen: (f) => `Marienkäfer auf Feld ${f} aussetzen`, feld_raeumen: (f) => `Feld ${f} räumen`, vogelscheuche_stellen: (f) => `Vogelscheuche auf Feld ${f} stellen` };
const nenne = (a) => NAME[a.art](a.feld ?? "?", a.sorte ?? "?", a.kisten ?? "?", a.stunden ?? "?");
const ausRunde = (r) => {
  return [
    { fehl: [...new Set(r.aktionen.filter((a) => !a.ok).map((a) => a.ergebnis))].join(" "), text: r.ueberlegung, versuch: r.versuch, notiz: r.notiz, was: r.aktionen.length ? r.aktionen.map((a) => nenne(a)).join(", ") : r.tagende ? "Nichts, den Tag beenden" : "Nichts", lesen: true },
    ...r.aktionen.filter((a) => a.ok).map((a) => ({ i: a.feld ? a.feld - 1 : null, menue: 1, was: nenne(a), text: a.warum, versuch: r.versuch, tun: () => TUN[a.art](a.feld - 1, a.sorte, a.kisten, a.stunden) })),
    { zeit: true, tagende: r.tagende, danach: r.danach },
  ];
};
const zuege = PROTOKOLL.runden.flatMap(ausRunde);
let fertig = PROTOKOLL.ende !== null || !LIVE;
async function nachladen() {
  try { const p = await (await fetch("protokoll")).json(); for (const r of p.runden.slice(PROTOKOLL.runden.length)) { PROTOKOLL.runden.push(r); zuege.push(...ausRunde(r)); } if (fertig !== (p.ende !== null)) { fertig = true; druecken(); } } catch { /* beim nächsten Mal wieder */ }
  if (!fertig) setTimeout(nachladen, 2000);
}
let zugNr = 0; const notizen = [];
// Zuschauen: spielt über dieselben Funktionen wie die Knöpfe und zeigt die Überlegung dazu.
const leiste = el("section", undefined, "seite schau"), spruch = el("div", undefined, "gedanke");
spruch.setAttribute("aria-live", "polite");
// Ein Gedanke hat: was (der Zug), warum (die Begründung) und, wenn etwas ausprobiert wird, versuch (was es herausfinden will). Notizen des Modells stehen als Erkenntnisse in ihrer eigenen Box.
function gedankeZeigen({ was, warum, versuch, fehl }) {
  const zeilen = [["Was ich mache", was], ["Warum", warum], ["Ich probiere aus", versuch], ["Ging nicht", fehl]].filter(([, t]) => t);
  spruch.replaceChildren(el("h2", PROTOKOLL.mensch ? `Was ${PROTOKOLL.modell} macht` : "Was sich das Modell jetzt überlegt"), ...zeilen.map(([name, text]) => { const d = el("div", undefined, { "Ich probiere aus": "gzeile versuch", "Ging nicht": "gzeile fehl" }[name] ?? "gzeile"); d.append(el("span", name), el("span", text)); return d; }));
}
const BEREIT = { was: "Noch nichts, ich warte auf Start.", warum: `Dann siehst du die Partie von ${PROTOKOLL.modell}${PROTOKOLL.mensch ? "" : ", mit seinen eigenen Worten"}.` };
gedankeZeigen(BEREIT);
// ---------- Tempo ----------
// zeichen: so viele Zeichen liest man pro Sekunde. pausen: Faktor für alles ohne Text, auch für die Animationen.
// Live wartet nicht auf den Leser, holt sofort auf und bleibt beim Modell. Das gibt es nur, solange die Partie läuft.
const TEMPI = { Langsam: { zeichen: 10, pausen: 1.4 }, Normal: { zeichen: 15, pausen: 1 }, Schnell: { zeichen: 110, pausen: .35 }, Live: { live: true, pausen: .3 } };
// Läuft die Partie noch, ist man gleich live dabei. Wiederholungen beginnen gemütlich.
let spielt = false, tempo = fertig ? TEMPI.Langsam : TEMPI.Live, wache = 0, laeuftSchon = false, haelt = false, wunsch = false, eilt = false; // haelt: eine Überlegung steht da. eilt: unterwegs zur nächsten. wunsch: noch eine weiter.
// Zu sehen sind Zurück, Pause und Vor und zwei Tempi: bei laufenden Partien Live und Langsam, bei Wiederholungen Langsam und Schnell. Der Rest geht über die Tastatur, siehe ganz unten.
const sichtbar = (name) => name === "Langsam" || name === (fertig ? "Schnell" : "Live");
const zeichenknopf = (zeichen, name) => { const b = el("button", zeichen); b.title = name; b.setAttribute("aria-label", name); return b; };
const zurueck = zeichenknopf("❙◀", "Zurück zur letzten Überlegung"), start = zeichenknopf("▶", "Abspielen"), vor = zeichenknopf("▶❙", "Vor zur nächsten Überlegung");
const tempi = Object.entries(TEMPI).map(([name, t]) => { const b = el("button", name); b.onclick = () => { if (z.ende) springen(0); spielt = true; tempo = t; druecken(); anwerfen(); }; b.wahl = t; return b; });
function druecken() {
  if (tempo.live && fertig && z.ende) tempo = TEMPI.Langsam;
  for (const b of tempi) { b.setAttribute("aria-pressed", String(b.wahl === tempo)); b.hidden = !sichtbar(b.textContent) && !(tempo.live && b.wahl === tempo); }
  start.textContent = spielt ? "❚❚" : "▶"; start.title = spielt ? "Pause" : z.ende ? "Nochmals von vorne" : "Weiter abspielen"; start.setAttribute("aria-label", start.title); start.classList.toggle("weiter", !spielt);
  for (const [b, aus] of [[zurueck, vorige() < 0], [vor, !!z.ende]]) b.setAttribute("aria-disabled", String(aus));
}
// Die Schleife läuft auch in der Pause weiter und wartet dort nur. So wirkt jeder Knopf sofort.
function anwerfen() { if (laeuftSchon || z.ende) return; laeuftSchon = true; const nr = wache; spielen(nr).finally(() => { if (nr === wache) laeuftSchon = false; }); }
start.onclick = () => { if (z.ende) springen(0); spielt = !spielt; druecken(); anwerfen(); };
// Vor und Zurück halten an, damit man in Ruhe lesen kann.
vor.onclick = () => { if (z.ende) return; spielt = false; if (haelt || eilt) wunsch = true; else eilt = true; ablauf = []; druecken(); anwerfen(); };
zurueck.onclick = () => { const ziel = vorige(); if (ziel >= 0) springen(ziel); };
function vorige() { for (let i = zugNr - 1; i >= 0; i--) if (zuege[i].lesen) return i; return -1; }
// Spielt die Partie lautlos bis zu einer Stelle nach. Das geht, weil gleiche Züge immer die gleiche Partie ergeben.
function springen(ziel) {
  schlussWeg(); wache++; spielt = false; haelt = wunsch = eilt = false; laeuftSchon = false; z = neuesSpiel(PROTOKOLL.seed); notizen.length = 0;
  for (const g of zuege.slice(0, ziel)) { if (g.lesen) { if (g.notiz) notizen.unshift([z.tag, g.notiz]); } else if (g.zeit) { if (g.tagende) tagesende(); } else g.tun(); }
  zugNr = ziel; notizenZeigen(); pixelNeu(); zeigen(); druecken(); anwerfen();
}
const rueckstand = () => zuege.length - zugNr;
// Wartet, bis dauer() Sekunden im jetzigen Tempo vergangen sind. Beim Vorblättern geht alles sofort weiter bis zur nächsten Überlegung (halt).
async function warten(nr, dauer, halt) {
  if (halt) { eilt = false; haelt = true; }
  for (let anteil = 0, vorher = performance.now(); nr === wache;) {
    if (halt && wunsch) { haelt = wunsch = false; eilt = true; return true; } if (!halt && eilt) return true;
    const jetzt = performance.now(), soll = tempo.live && rueckstand() > 8 ? 0 : dauer();
    if (spielt) { anteil += soll > 0 ? (jetzt - vorher) / 1000 / soll : 1; if (anteil >= 1) { if (halt) haelt = false; return true; } }
    vorher = jetzt; await new Promise((f) => setTimeout(f, 40));
  }
  return false;
}
const pausen = () => infos || tempo.live ? tempo.pausen : Math.min(.7, tempo.pausen);
const pause = (nr, s) => warten(nr, () => s * pausen());
// Ohne Infos gibt es nichts zu lesen, dann geht es flüssig weiter.
let infos = true;
const lesen = (nr, zeichen, halt) => warten(nr, () => tempo.live ? .3 : !infos ? (halt ? .6 : 1) * pausen() : 1.2 * tempo.pausen + zeichen / tempo.zeichen, halt);
const menueZu = () => { if (gewaehlt !== null) { gewaehlt = null; menueZeigen(); } };
async function spielen(nr) {
  let atem = 0;
  while (nr === wache && !z.ende) {
    if (tempo.live && ++atem % 15 === 0) await new Promise((f) => setTimeout(f, 0));
    if (tempo.live && rueckstand() > 8) ablauf = [];
    while (ablauf.length && nr === wache && !(tempo.live && rueckstand() > 8)) await new Promise((f) => setTimeout(f, 60));
    if (nr !== wache) return;
    const g = zuege[zugNr];
    if (!g) {
      if (!fertig) {
        // Im Live-Tempo bleibt die letzte Überlegung stehen, bis die nächste kommt.
        if (!tempo.live && !spruch.textContent.includes("denkt gerade nach")) { menueZu(); if (!await pause(nr, 1.5)) return; if (!tempo.live && zugNr >= zuege.length && !fertig) gedankeZeigen({ was: "…", warum: `${PROTOKOLL.modell} denkt gerade nach. Du bist live dabei.` }); }
        await new Promise((f) => setTimeout(f, 300)); continue;
      }
      spielt = false; druecken(); gedankeZeigen({ was: "Ende der Aufzeichnung", warum: `Das Modell hat an Tag ${z.tag} aufgehört, mit ${z.geld} Fr.` }); return;
    }
    if (g.zeit) {
      menueZu(); if (!await pause(nr, .4)) return;
      zugNr++; if (g.tagende) { pixelZeit(tagesende()); for (const a of ablauf) a.dauer *= eilt ? .2 : .7 * pausen(); zeigen(); }
      if (z.geld !== g.danach.geld || z.tag !== g.danach.tag) { spielt = false; druecken(); gedankeZeigen({ was: "Angehalten", warum: "Die Wiederholung weicht vom Protokoll ab." }); wache++; laeuftSchon = false; return; }
    } else if (g.lesen) {
      menueZu(); druecken();
      gedankeZeigen({ was: g.was, warum: g.text, versuch: g.versuch, fehl: g.fehl }); if (g.notiz) { notizen.unshift([z.tag, g.notiz]); notizenZeigen(true); }
      if (!await lesen(nr, g.was.length + g.text.length + g.fehl.length + (g.versuch?.length ?? 0) + (g.notiz?.length ?? 0), true)) return; zugNr++;
    } else {
      if (!tempo.live) gedankeZeigen({ was: g.was, warum: g.text, versuch: g.versuch }); gewaehlt = g.i; menueZeigen();
      if (!await lesen(nr, g.was.length + g.text.length)) return; g.tun(); zugNr++; zeigen(); if (!await pause(nr, .7)) return;
    }
  }
  if (z.ende && nr === wache) { spielt = false; gewaehlt = null; menueZeigen(); gedankeZeigen({ was: "Fertig", warum: z.ende === "pleite" ? `Pleite an Tag ${z.tag}.` : `${z.geld} Fr. nach 100 Tagen, mit ${besitz(z)} Feldern.`, versuch: undefined }); druecken(); for (let n = 0; ablauf.length && nr === wache && n < 100; n++) await new Promise((f) => setTimeout(f, 60)); if (nr === wache) schlussZeigen(z, [`${PROTOKOLL.modell} ${z.ende === "pleite" ? "hat kein Geld mehr, um weiterzumachen." : "hat den Hof bis zum Schluss geführt."}`], SCHLUSSWAHL); }
}
amEnde = () => {}; // Beim Zuschauen kommt der Dialog erst, wenn die letzte Nacht gezeigt ist.
const SCHLUSSWAHL = [["Nochmals", () => start.click()]]; // Der Spielserver hängt „Zum Highscore“ an.
// Oben rechts steht immer die Steuerung: Zurück, Pause, Vor, das Tempo und der Schalter für die Infos.
const schalter = el("div", undefined, "schalter"); schalter.append(zurueck, start, vor);
const infoknopf = el("button", "Infos"); infoknopf.title = "Gedanken, Erkenntnisse, Direktzahlung und Verlauf ein- oder ausblenden";
infoknopf.onclick = () => infosSetzen(!infos);
function infosSetzen(an) { infos = an; document.body.classList.toggle("ohneinfos", !an); infoknopf.setAttribute("aria-pressed", String(an)); }
const tempowahl = el("div", undefined, "tempowahl"); tempowahl.append(...["Live", "Langsam", "Schnell"].map((n) => tempi.find((b) => b.textContent === n)), infoknopf);
const steuerung = el("section", undefined, "seite steuerung"); steuerung.setAttribute("aria-label", "Steuerung"); steuerung.append(schalter, tempowahl);
// Kopf und Wetter gehören zusammen, damit die Steuerung rechts daneben Platz hat.
const kopfwetter = el("div", undefined, "kopfwetter"); document.querySelector(".kopf").before(kopfwetter); kopfwetter.append(document.querySelector(".kopf"), $("wetter")); kopfwetter.after(steuerung);
leiste.append(spruch);
const heft = el("section", undefined, "seite heft"), heftTitel = el("h2"), heftListe = el("ul"); heft.append(heftTitel, heftListe); heft.hidden = !!PROTOKOLL.mensch; // Menschen schreiben keine Notizen.
// Links neben dem Feld stehen Gedanken und Erkenntnisse, unter dem Feld Direktzahlung und Verlauf.
const verlauf = document.querySelector(".rand aside"); verlauf.classList.add("verlauf");
const lese = el("div", undefined, "lese"); lese.append(leiste, heft); $("ende").after(lese);
const nebenbei = el("div", undefined, "nebenbei"); nebenbei.append($("staat"), verlauf); document.querySelector(".szene").after(nebenbei);
// Das Neuste steht oben. Schreibt das Modell mehrmals das Gleiche, bleibt es ein einziger Eintrag, der mitzählt.
function notizenZeigen(neu) {
  const alle = new Map(); for (const [tag, text] of [...notizen].reverse()) { const e = alle.get(text); if (e) { e.mal++; e.zuletzt = tag; } else alle.set(text, { tag, text, mal: 1, zuletzt: tag }); }
  const oben = heftListe.scrollTop, hoch = heftListe.scrollHeight;
  heftTitel.textContent = alle.size ? `Erkenntnisse (${alle.size})` : "Erkenntnisse";
  heftListe.replaceChildren(
    ...[...alle.values()].reverse().map(({ tag, text, mal, zuletzt }) => { const li = el("li", undefined, neu && text === notizen[0][1] ? "neu" : ""), b = el("b", mal > 1 ? `Tag ${tag}, ${mal}-mal notiert` : `Tag ${tag}`); if (mal > 1) b.title = `Zuletzt an Tag ${zuletzt}`; li.append(b, el("span", text)); return li; }),
    ...(alle.size || PROTOKOLL.notizbuch ? [] : [el("li", "Noch keine. Sobald das Modell etwas lernt und aufschreibt, steht es hier.", "leer")]),
    ...(PROTOKOLL.notizbuch ?? "").split("\n").filter(Boolean).map((t) => el("li", t.replace(/^(- |## )/, "").replaceAll("**", ""), t.startsWith("## ") ? "kapitel" : "")));
  if (oben > 4) heftListe.scrollTop = oben + heftListe.scrollHeight - hoch; // Wer gerade weiter unten liest, bleibt dort.
}
z = neuesSpiel(PROTOKOLL.seed); notizenZeigen();
document.head.append(Object.assign(el("style"), { textContent: `
  .pixel .unten, .pixel .wechsel, .pixel .kopf .rechts, .pixel .rand, .pixel .verkauf, .pixel .maschine button, .menue { display: none !important; }
  .gedanke h2 { margin-bottom: 5px; } .gzeile { display: grid; grid-template-columns: 144px 1fr; gap: 8px; margin-bottom: 2px; } .gzeile span:first-child { color: #7a5545; } .gzeile:nth-child(2) span:last-child { font-weight: 700; }
  .versuch { background: #fff0a8; box-shadow: 0 0 0 3px #fff0a8; margin: 5px 0; } .fehl { font-size: 12px; color: #8a5545; }
  .pixel .heft { display: flex; flex-direction: column; background: #dcecc0; box-shadow: inset 0 0 0 3px #7fae58; } .pixel .heft > h2 { border-color: #a9c888; }
  .heft ul { margin: 0 -6px 0 0; padding: 0 6px 0 0; list-style: none; overflow: auto; overscroll-behavior: contain; min-height: 0; flex: 1; scrollbar-width: thin; scrollbar-color: #7fae58 transparent; } .heft li { padding: 5px 0; border-top: 1px solid #a9c888; overflow-wrap: anywhere; } .heft li b { display: block; font-size: 12px; color: #3f6b2a; } .heft .kapitel { font-weight: 700; color: #a3402f; } .heft .leer { color: #5d6b4a; }
  .heft .neu { animation: neu 2.5s ease-out; } @keyframes neu { from { background: #fff0a8; box-shadow: 0 0 0 4px #fff0a8; } } @media (prefers-reduced-motion: reduce) { .heft .neu { animation: none; } }
  .pixel .steuerung { display: grid; gap: 5px; padding: 8px 10px; margin: 0; align-content: center; } .schalter { display: grid; grid-template-columns: repeat(3, 1fr); gap: 5px; } .tempowahl { display: grid; grid-auto-flow: column; grid-auto-columns: 1fr; gap: 5px; }
  .steuerung button { text-align: center; padding: 1px 4px 4px; white-space: nowrap; } .schalter button { font-family: system-ui, sans-serif; font-size: 12px; line-height: 21px; } .schalter [aria-disabled=true] { opacity: .45; cursor: default; } .pixel .steuerung button:focus-visible { outline: 2px solid #ffe27a; outline-offset: -5px; }
  .tempowahl [aria-pressed=true] { background: #33223b !important; color: #ffe27a; box-shadow: none; }
  .pixel .lese .seite { margin: 0; } .pixel .haupt { margin: 0; } .ohneinfos .lese > *, .ohneinfos .nebenbei { display: none !important; }
  .pixel .kopf { padding: 8px 14px; } .pixel .ware { padding-bottom: 6px; } .pixel .maschine .wort small { white-space: normal; }
  @media (min-width: 900px) {
    .pixel main { --rest: 134px !important; } .pixel main:has(#ende:not([hidden])) { --rest: 170px !important; }
    .pixel .oben { container-type: normal; grid-template-columns: subgrid !important; } .kopfwetter { display: grid; grid-template-columns: auto minmax(0, 1fr); gap: 8px; min-width: 0; } .pixel .reihe > div { display: block !important; } .pixel .stand { height: auto; }
    .lese { display: contents; } .schau { grid-column: 1 / 3; } .pixel .heft { grid-column: 1 / 3; max-height: 190px; }
    .nebenbei { display: grid; gap: 8px; margin-top: 8px; grid-template-columns: minmax(0, 1.5fr) minmax(0, 1fr); } .pixel .nebenbei > .seite { margin: 0; height: 108px; overflow: hidden; } .nebenbei h2 { font-size: 13px; }
  }
  @media (min-width: 1200px) {
    .pixel:not(.ohneinfos) main { grid-template-columns: minmax(300px, 345px) minmax(0, max(440px, calc((100vh - var(--rest) - 116px) * 16 / 9))) minmax(236px, 250px); }
    .pixel:not(.ohneinfos) .oben, .pixel:not(.ohneinfos) #ende { grid-column: 1 / 4; } .pixel:not(.ohneinfos) .kopfwetter { display: contents; } .pixel:not(.ohneinfos) .haupt { grid-column: 2; } .pixel:not(.ohneinfos) .spalte { grid-column: 3; }
    .pixel:not(.ohneinfos) .kopf { gap: 4px 10px; padding: 8px 12px; } .pixel:not(.ohneinfos) .kopf strong { font-size: 17px; } .pixel:not(.ohneinfos) .tagesuhr { flex: 1; width: auto; }
    .pixel:not(.ohneinfos) .lese { display: grid; gap: 8px; grid-column: 1; height: calc(100vh - var(--rest)); grid-template-columns: minmax(0, 1fr); grid-template-rows: fit-content(55%) minmax(120px, 1fr); min-width: 0; }
    .pixel .lese > .seite { grid-column: 1; }
    .pixel .lese .schau { overflow: auto; } .pixel .lese .heft { max-height: none; } .lese .gzeile { grid-template-columns: minmax(0, 1fr); gap: 0; margin-bottom: 7px; } .lese .gedanke { min-height: 190px; }
  }
  @media (min-width: 900px) { .pixel.ohneinfos main { grid-template-columns: minmax(0, max(520px, calc((100vh - var(--rest)) * 16 / 9))) 272px; } }
  @media (min-width: 1200px) and (max-width: 1400px) { .nebenbei { grid-template-columns: minmax(0, 2.2fr) minmax(0, 1fr); } }
  @media (min-width: 900px) and (max-width: 1199px) { .nebenbei { grid-template-columns: minmax(0, 1fr); } }
  @media (max-width: 899px) { .lese, .kopfwetter, .nebenbei { display: contents; } .pixel .steuerung { order: 1; } .pixel .schau { order: 1; } .pixel .heft { order: 3; max-height: 260px; } .pixel #staat, .pixel .verlauf { order: 5; margin: 0; } .gedanke { min-height: 104px; } }
  @media (max-width: 760px) { .gzeile { grid-template-columns: minmax(0, 1fr); gap: 0; margin-bottom: 5px; } }
` }));
// Die Infos sind zu Beginn immer eingeschaltet, auch wenn man sie beim letzten Mal ausgeblendet hat.
ansichtSetzen("pixel"); infosSetzen(true); druecken();
if (!fertig) nachladen();
addEventListener("keydown", (e) => { const tun = { " ": () => start.click(), ArrowRight: () => vor.click(), ArrowLeft: () => zurueck.click(), Home: () => springen(0), i: () => infoknopf.click(), n: () => tempi[1].click(), s: () => tempi[2].click() }[e.key]; if (!tun || e.target.closest?.("button") && e.key === " ") return; e.preventDefault(); tun(); });
start.click();
