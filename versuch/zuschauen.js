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
const leiste = el("section", undefined, "seite schau"), spruch = el("div", undefined, "gedanke"), reihe = el("div", undefined, "schauknoepfe");
spruch.setAttribute("aria-live", "polite");
// Ein Gedanke hat: was (der Zug), warum (die Begründung) und, wenn etwas ausprobiert wird, versuch (was es herausfinden will). Schreibt das Modell eine Notiz, ist das die Erkenntnis.
function gedankeZeigen({ was, warum, versuch, notiz, fehl }) {
  const zeilen = [["Was ich mache", was], ["Warum", warum], ["Ich probiere aus", versuch], ["Erkenntnis", notiz], ["Ging nicht", fehl]].filter(([, t]) => t);
  spruch.replaceChildren(el("h2", "Was sich das Modell jetzt überlegt"), ...zeilen.map(([name, text]) => { const d = el("div", undefined, { "Ich probiere aus": "gzeile versuch", "Erkenntnis": "gzeile erkenntnis", "Ging nicht": "gzeile fehl" }[name] ?? "gzeile"); d.append(el("span", name), el("span", text)); return d; }));
}
const BEREIT = { was: "Noch nichts, ich warte auf Start.", warum: `Dann siehst du die Partie von ${PROTOKOLL.modell}, mit seinen eigenen Worten.` };
gedankeZeigen(BEREIT);
// ---------- Tempo ----------
// zeichen: so viele Zeichen liest man pro Sekunde. pausen: Faktor für alles ohne Text, auch für die Animationen.
// Live wartet nicht auf den Leser, holt sofort auf und bleibt beim Modell. Das gibt es nur, solange die Partie läuft.
const TEMPI = { Langsam: { zeichen: 10, pausen: 1.4 }, Normal: { zeichen: 15, pausen: 1 }, Schnell: { zeichen: 110, pausen: .35 }, Live: { live: true, pausen: .3 } };
let spielt = false, tempo = TEMPI.Langsam, wache = 0, laeuftSchon = false, haelt = false, wunsch = false, eilt = false; // haelt: eine Überlegung steht da. eilt: unterwegs zur nächsten. wunsch: noch eine weiter.
// Zu sehen sind Zurück, Pause und Vor und darunter das Tempo: Live oder Langsam. Normal und Schnell gehen nur über die Tastatur, siehe ganz unten.
const SICHTBAR = ["Live", "Langsam"];
const zeichenknopf = (zeichen, name) => { const b = el("button", zeichen); b.title = name; b.setAttribute("aria-label", name); return b; };
const zurueck = zeichenknopf("❙◀", "Zurück zur letzten Überlegung"), start = zeichenknopf("▶", "Abspielen"), vor = zeichenknopf("▶❙", "Vor zur nächsten Überlegung");
const tempi = Object.entries(TEMPI).map(([name, t]) => { const b = el("button", name); b.onclick = () => { if (z.ende) springen(0); spielt = true; tempo = t; druecken(); anwerfen(); }; b.wahl = t; return b; });
function druecken() {
  if (tempo.live && fertig && z.ende) tempo = TEMPI.Langsam;
  for (const b of tempi) { b.setAttribute("aria-pressed", String(b.wahl === tempo)); b.hidden = !SICHTBAR.includes(b.textContent) || !!b.wahl.live && fertig && tempo !== b.wahl; }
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
  wache++; spielt = false; haelt = wunsch = eilt = false; laeuftSchon = false; z = neuesSpiel(PROTOKOLL.seed); notizen.length = 0;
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
const pause = (nr, s) => warten(nr, () => s * tempo.pausen);
const lesen = (nr, zeichen, halt) => warten(nr, () => tempo.live ? .3 : 1.2 * tempo.pausen + zeichen / tempo.zeichen, halt);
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
      zugNr++; if (g.tagende) { pixelZeit(tagesende()); for (const a of ablauf) a.dauer *= eilt ? .2 : .7 * tempo.pausen; zeigen(); }
      if (z.geld !== g.danach.geld || z.tag !== g.danach.tag) { spielt = false; druecken(); gedankeZeigen({ was: "Angehalten", warum: "Die Wiederholung weicht vom Protokoll ab." }); wache++; laeuftSchon = false; return; }
    } else if (g.lesen) {
      menueZu(); druecken();
      gedankeZeigen({ was: g.was, warum: g.text, versuch: g.versuch, notiz: g.notiz, fehl: g.fehl }); if (g.notiz) { notizen.unshift([z.tag, g.notiz]); notizenZeigen(); }
      if (!await lesen(nr, g.was.length + g.text.length + g.fehl.length + (g.versuch?.length ?? 0) + (g.notiz?.length ?? 0), true)) return; zugNr++;
    } else {
      if (!tempo.live) gedankeZeigen({ was: g.was, warum: g.text, versuch: g.versuch }); gewaehlt = g.i; menueZeigen();
      if (!await lesen(nr, g.was.length + g.text.length)) return; g.tun(); zugNr++; zeigen(); if (!await pause(nr, .7)) return;
    }
  }
  if (z.ende && nr === wache) { spielt = false; gewaehlt = null; menueZeigen(); gedankeZeigen({ was: "Fertig", warum: z.ende === "pleite" ? `Pleite an Tag ${z.tag}.` : `${z.geld} Fr. nach 100 Tagen, mit ${besitz(z)} Feldern.`, versuch: undefined }); druecken(); }
}
const schalter = el("div", undefined, "schalter"); schalter.append(zurueck, start, vor); reihe.append(schalter, ...SICHTBAR.map((n) => tempi.find((b) => b.textContent === n))); leiste.append(spruch, reihe);
const heft = el("section", undefined, "seite heft"), heftListe = el("ul"); heft.append(el("h2", "Sein Notizbuch"), heftListe); 
// Gedanken und Notizbuch stehen links neben dem Feld, in kleineren Fenstern darüber.
const lese = el("div", undefined, "lese"); lese.append(leiste, heft); $("ende").after(lese);
function notizenZeigen() { heftListe.replaceChildren(...(notizen.length ? notizen.map(([tag, text]) => el("li", `Tag ${tag}: ${text}`)) : PROTOKOLL.notizbuch ? [] : [el("li", "Noch leer.")]), ...(PROTOKOLL.notizbuch ?? "").split("\n").filter(Boolean).map((t) => el("li", t.replace(/^(- |## )/, "").replaceAll("**", ""), t.startsWith("## ") ? "kapitel" : ""))); }
z = neuesSpiel(PROTOKOLL.seed); notizenZeigen();
document.head.append(Object.assign(el("style"), { textContent: ".schau{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:10px 16px;align-items:start;margin:0 auto 8px!important}.gedanke{min-height:104px}.gedanke h2{margin-bottom:5px}.gzeile{display:grid;grid-template-columns:144px 1fr;gap:8px;margin-bottom:2px}.gzeile span:first-child{color:#7a5545}.gzeile:nth-child(2) span:last-child{font-weight:700}.fehl{font-size:12px;color:#8a5545}.erkenntnis{background:#cfe8b4;box-shadow:0 0 0 3px #cfe8b4;margin:5px 0}.erkenntnis span:last-child{font-weight:700}.heft ul{margin:6px 0 0;padding:0;list-style:none;max-height:130px;overflow:auto}.heft .kapitel{font-weight:700;color:#a3402f}.heft li{padding:3px 0;border-top:1px solid #dcc08c}.versuch{background:#fff0a8;box-shadow:0 0 0 3px #fff0a8;margin:5px 0}.schauknoepfe{display:grid;gap:5px;width:118px}.pixel .schauknoepfe button:focus-visible{outline:2px solid #ffe27a;outline-offset:-5px}.schauknoepfe button{text-align:center;padding:3px 4px 5px}.schalter{display:grid;grid-template-columns:repeat(3,1fr);gap:4px}.schalter button{font-family:system-ui,sans-serif;font-size:12px;line-height:20px;padding:1px 0 3px;white-space:nowrap}.schalter [aria-disabled=true]{opacity:.45;cursor:default}.schauknoepfe [aria-pressed=true]{background:#33223b!important;color:#ffe27a;box-shadow:none}@media(max-width:899px){.lese{display:contents}.pixel .schau{order:1}.pixel .heft{order:3}}.pixel .unten,.pixel .wechsel,.pixel .kopf .rechts{display:none}.pixel .kopf{padding:8px 14px}.pixel .oben{grid-template-columns:auto minmax(0,1fr)!important}@media(min-width:900px){.pixel .reihe>div{display:block!important}.lese{display:grid;gap:8px;grid-column:1/3;align-content:start;min-width:0}.pixel .lese .seite{margin:0!important}.pixel .haupt{grid-column:1}.pixel .spalte{grid-column:2}}@media(min-width:1200px){.pixel main{--rest:244px!important;grid-template-columns:minmax(290px,400px) minmax(0,max(520px,calc((100vh - var(--rest))*16/9))) minmax(268px,320px)}.pixel .oben,.pixel #ende{grid-column:1/4}.pixel .oben{container-type:normal;grid-template-columns:subgrid!important}.pixel .kopf{gap:4px 12px}.pixel .tagesuhr{flex:1;width:auto}.pixel .wetter{grid-column:2/4}.lese{grid-column:1;height:calc(100vh - 128px);grid-template-rows:minmax(0,auto) minmax(90px,1fr)}.lese .seite{overflow:auto}.lese .heft ul{max-height:none}.lese .gzeile{grid-template-columns:minmax(0,1fr);gap:0;margin-bottom:7px}.lese .gedanke{min-height:250px}.pixel .haupt{grid-column:2}.pixel .spalte{grid-column:3}.pixel .rand{grid-template-columns:minmax(0,1fr)}.pixel .rand>#staat{height:88px}}@media(min-width:1700px){.pixel .rand{grid-template-columns:minmax(0,1.5fr) minmax(0,1fr)}.pixel .rand>#staat{height:108px}}.pixel .haupt{margin-top:0}.pixel .seite.schau{padding:8px 14px}.menue{display:none!important}@media(max-width:760px){.gzeile{grid-template-columns:minmax(0,1fr);gap:0;margin-bottom:5px}}" }));
ansichtSetzen("pixel"); druecken();
if (!fertig) nachladen();
addEventListener("keydown", (e) => { const tun = { " ": () => start.click(), ArrowRight: () => vor.click(), ArrowLeft: () => zurueck.click(), Home: () => springen(0), n: () => tempi[1].click(), s: () => tempi[2].click() }[e.key]; if (!tun || e.target.closest?.("button") && e.key === " ") return; e.preventDefault(); tun(); });
start.click();
