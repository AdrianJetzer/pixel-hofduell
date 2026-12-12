// Zuschauen bei einer echten Partie: PROTOKOLL enthält, was das Modell getan und dazu geschrieben hat.
// Ist LIVE gesetzt, kommen laufend neue Runden vom Server dazu.
const TUN = { feld_kaufen: (i) => feldKaufen(z, i), saeen: (i, s) => saeen(z, i, s), giessen: (i) => giessen(z, i), ernten: (i) => ernten(z, i), gewaechshaus_bauen: (i) => gewaechshausKaufen(z, i), verkaufen: (i, s, n) => verkaufen(z, s, n), traktor_kaufen: () => maschineKaufen(z, "traktor"), bewaesserung_kaufen: () => maschineKaufen(z, "bewaesserung"), warten: (i, s, n, std) => vergehen(z, std), pestizid_spritzen: (i) => spritzen(z, i), marienkaefer_aussetzen: (i) => kaeferAussetzen(z, i), feld_raeumen: (i) => feldRaeumen(z, i) };
const NAME = { feld_kaufen: (f) => `Feld ${f} kaufen`, saeen: (f, s) => `${s} auf Feld ${f} säen`, giessen: (f) => `Feld ${f} giessen`, ernten: (f) => `Feld ${f} ernten`, gewaechshaus_bauen: (f) => `Gewächshaus auf Feld ${f} bauen`, verkaufen: (f, s, n) => `${n} Kisten ${s} verkaufen`, traktor_kaufen: () => "Nächsten Traktor kaufen", bewaesserung_kaufen: () => "Bessere Bewässerung kaufen", warten: (f, s, n, std) => `${std} Stunden warten`, pestizid_spritzen: (f) => `Feld ${f} mit Pestizid spritzen`, marienkaefer_aussetzen: (f) => `Marienkäfer auf Feld ${f} aussetzen`, feld_raeumen: (f) => `Feld ${f} räumen` };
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
  try { const p = await (await fetch("protokoll")).json(); for (const r of p.runden.slice(PROTOKOLL.runden.length)) { PROTOKOLL.runden.push(r); zuege.push(...ausRunde(r)); } fertig = p.ende !== null; } catch { /* beim nächsten Mal wieder */ }
  if (!fertig) setTimeout(nachladen, 2000);
}
if (!fertig) nachladen();
let zugNr = 0; const notizen = [];
// Zuschauen: spielt über dieselben Funktionen wie die Knöpfe und zeigt die Überlegung dazu.
const leiste = el("section", undefined, "seite schau"), spruch = el("div", undefined, "gedanke"), reihe = el("div", undefined, "schauknoepfe");
spruch.setAttribute("aria-live", "polite");
// Ein Gedanke hat: was (der Zug), warum (die Begründung) und, wenn etwas ausprobiert wird, versuch (was es herausfinden will).
function gedankeZeigen({ was, warum, versuch, fehl }) {
  const zeilen = [["Was ich mache", was], ["Warum", warum], ["Ich probiere aus", versuch], ["Ging nicht", fehl]].filter(([, t]) => t);
  spruch.replaceChildren(el("h2", "Was sich das Modell jetzt überlegt"), ...zeilen.map(([name, text]) => { const d = el("div", undefined, { "Ich probiere aus": "gzeile versuch", "Ging nicht": "gzeile fehl" }[name] ?? "gzeile"); d.append(el("span", name), el("span", text)); return d; }));
}
const BEREIT = { was: "Noch nichts, ich warte auf Start.", warum: `Dann siehst du die Partie von ${PROTOKOLL.modell}, mit seinen eigenen Worten.` };
gedankeZeigen(BEREIT);
let spielt = false, tempo = .55, wache = 0;
const start = el("button", "▶ Start", "weiter"), tempi = [["Langsam", 1], ["Normal", .55], ["Schnell", .2]].map(([n, t]) => { const b = el("button", n); b.onclick = () => { tempo = t; druecken(); }; b.dataset.t = t; return b; }), neu = el("button", "Von vorne");
function druecken() { tempi.forEach((b) => b.setAttribute("aria-pressed", String(+b.dataset.t === tempo))); start.textContent = z.ende ? "Fertig" : spielt ? "❚❚ Pause" : "▶ " + (z.log.length > 1 ? "Weiter" : "Start"); }
start.onclick = () => { if (z.ende) return; spielt = !spielt; druecken(); if (spielt) spielen(++wache); };
neu.onclick = () => { spielt = false; wache++; z = neuesSpiel(PROTOKOLL.seed); zugNr = 0; notizen.length = 0; notizenZeigen(); pixelNeu(); zeigen(); gedankeZeigen(BEREIT); druecken(); };
const warten = (s) => new Promise((f) => setTimeout(f, s * 1000 * tempo));
async function spielen(nr) {
  const weiter = () => spielt && nr === wache;
  while (weiter() && !z.ende) {
    while (ablauf.length && weiter()) await new Promise((f) => setTimeout(f, 60));
    if (!weiter()) break;
    const g = zuege[zugNr];
    if (!g) {
      if (!fertig) { if (!spruch.textContent.includes("denkt gerade nach")) { if (gewaehlt !== null) { gewaehlt = null; menueZeigen(); } await warten(2.5); if (!weiter()) break; if (zugNr >= zuege.length && !fertig) gedankeZeigen({ was: "…", warum: `${PROTOKOLL.modell} denkt gerade nach. Du bist live dabei.` }); } await new Promise((f) => setTimeout(f, 500)); continue; }
      spielt = false; druecken(); gedankeZeigen({ was: "Ende der Aufzeichnung", warum: `Das Modell hat an Tag ${z.tag} aufgehört, mit ${z.geld} Fr.` }); return;
    }
    if (g.zeit) {
      if (gewaehlt !== null) { gewaehlt = null; menueZeigen(); } await warten(.4); if (!weiter()) break;
      zugNr++; if (g.tagende) { pixelZeit(tagesende()); for (const a of ablauf) a.dauer *= .7 * Math.max(.3, tempo); zeigen(); }
      if (z.geld !== g.danach.geld || z.tag !== g.danach.tag) { spielt = false; druecken(); gedankeZeigen({ was: "Angehalten", warum: "Die Wiederholung weicht vom Protokoll ab." }); return; }
    } else if (g.lesen) {
      if (gewaehlt !== null) { gewaehlt = null; menueZeigen(); }
      gedankeZeigen({ was: g.was, warum: g.text, versuch: g.versuch, fehl: g.fehl }); if (g.notiz) { notizen.unshift([z.tag, g.notiz]); notizenZeigen(); }
      const lang = g.text.length + g.fehl.length + (g.versuch?.length ?? 0) + (g.notiz?.length ?? 0); await warten(Math.min(14, 1.2 + lang / 22)); if (!weiter()) break; zugNr++;
    } else {
      gedankeZeigen({ was: g.was, warum: g.text, versuch: g.versuch }); gewaehlt = g.i; menueZeigen();
      await warten(1.2 + g.text.length / 45); if (!weiter()) break; g.tun(); zugNr++; zeigen(); await warten(.7);
    }
  }
  if (z.ende && nr === wache) { spielt = false; gewaehlt = null; menueZeigen(); gedankeZeigen({ was: "Fertig", warum: z.ende === "pleite" ? `Pleite an Tag ${z.tag}.` : `${z.geld} Fr. nach 100 Tagen, mit ${besitz(z)} Feldern.`, versuch: undefined }); druecken(); }
}
reihe.append(start, ...tempi, neu); leiste.append(spruch, reihe); $("szene").before(leiste);
const heft = el("section", undefined, "seite heft"), heftListe = el("ul"); heft.append(el("h2", "Sein Notizbuch"), heftListe); $("szene").after(heft);
function notizenZeigen() { heftListe.replaceChildren(...(notizen.length ? notizen.map(([tag, text]) => el("li", `Tag ${tag}: ${text}`)) : PROTOKOLL.notizbuch ? [] : [el("li", "Noch leer.")]), ...(PROTOKOLL.notizbuch ?? "").split("\n").filter(Boolean).map((t) => el("li", t.replace(/^(- |## )/, "").replaceAll("**", ""), t.startsWith("## ") ? "kapitel" : ""))); }
z = neuesSpiel(PROTOKOLL.seed); notizenZeigen();
document.head.append(Object.assign(el("style"), { textContent: ".schau{display:flex;flex-wrap:wrap;gap:10px 18px;align-items:center;max-width:1032px;margin:0 auto 8px!important}.gedanke{flex:1 1 420px;min-height:104px}.gedanke h2{margin-bottom:5px}.gzeile{display:grid;grid-template-columns:132px 1fr;gap:8px;margin-bottom:2px}.gzeile span:first-child{color:#7a5545}.gzeile:nth-child(2) span:last-child{font-weight:700}.fehl{color:#a5341f}.heft ul{margin:6px 0 0;padding:0;list-style:none;max-height:130px;overflow:auto}.heft .kapitel{font-weight:700;color:#a3402f}.heft li{padding:3px 0;border-top:1px solid #dcc08c}.versuch{background:#fff0a8;box-shadow:0 0 0 3px #fff0a8}.schauknoepfe{display:flex;gap:6px;flex-wrap:wrap}.schauknoepfe [aria-pressed=true]{background:#33223b!important;color:#ffe27a;box-shadow:none}.pixel .wetter{padding:4px 14px}.pixel main{padding:8px 12px;display:flex;flex-direction:column}.pixel .wetter{order:1}.pixel .unten,.pixel .wechsel,.pixel .kopf .rechts{display:none}.pixel .kopf{padding:4px 16px}.pixel .haupt{margin-top:8px}.pixel .seite.schau{padding:8px 14px}.menue{display:none!important}@media(max-width:760px){.gedanke{flex-basis:100%}}" }));
ansichtSetzen("pixel"); druecken();
if (LIVE) start.click();
