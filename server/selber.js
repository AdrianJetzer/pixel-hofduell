// Selber spielen über den Spielserver: Jeder Zug wird hier gespielt und an den Server geschickt, der ihn nachspielt und speichert.
// So bleibt die Partie nach dem Neuladen erhalten, und der Highscore zählt, was wirklich gespielt wurde.
const ZUEGE = {
  feldKaufen: (i) => ({ art: "feld_kaufen", feld: i + 1 }), saeen: (i, s) => ({ art: "saeen", feld: i + 1, sorte: s }), giessen: (i) => ({ art: "giessen", feld: i + 1 }), ernten: (i) => ({ art: "ernten", feld: i + 1 }),
  gewaechshausKaufen: (i) => ({ art: "gewaechshaus_bauen", feld: i + 1 }), verkaufen: (s, n) => ({ art: "verkaufen", sorte: s, kisten: n }), maschineKaufen: (m) => ({ art: m === "traktor" ? "traktor_kaufen" : "bewaesserung_kaufen" }),
  spritzen: (i) => ({ art: "pestizid_spritzen", feld: i + 1 }), kaeferAussetzen: (i) => ({ art: "marienkaefer_aussetzen", feld: i + 1 }), feldRaeumen: (i) => ({ art: "feld_raeumen", feld: i + 1 }), scheucheStellen: (i) => ({ art: "vogelscheuche_stellen", feld: i + 1 }),
};
const TUN = {
  feld_kaufen: (a) => feldKaufen(z, a.feld - 1), saeen: (a) => saeen(z, a.feld - 1, a.sorte), giessen: (a) => giessen(z, a.feld - 1), ernten: (a) => ernten(z, a.feld - 1), gewaechshaus_bauen: (a) => gewaechshausKaufen(z, a.feld - 1), verkaufen: (a) => verkaufen(z, a.sorte, a.kisten),
  traktor_kaufen: () => maschineKaufen(z, "traktor"), bewaesserung_kaufen: () => maschineKaufen(z, "bewaesserung"), pestizid_spritzen: (a) => spritzen(z, a.feld - 1), marienkaefer_aussetzen: (a) => kaeferAussetzen(z, a.feld - 1), feld_raeumen: (a) => feldRaeumen(z, a.feld - 1), vogelscheuche_stellen: (a) => scheucheStellen(z, a.feld - 1), warten: (a) => vergehen(z, a.stunden),
};
// Bisherige Züge nachspielen.
z = neuesSpiel(PARTIE.seed); let nr = 0;
for (const tag of PARTIE.tage) { for (const a of tag) TUN[a.art](a); tagesende(); nr += tag.length + 1; } for (const a of PARTIE.offen) { TUN[a.art](a); nr++; }
try { localStorage.setItem("hof-partie", z.ende ? "" : PARTIE.schluessel); } catch { /* ohne Speicher gibt es kein Weiterspielen im Menü */ }

// Züge gehen der Reihe nach an den Server. Klappt es nicht, wird nicht weitergespielt, sonst ginge etwas verloren.
let kette = Promise.resolve(), kaputt = false;
const meldung = el("div", undefined, "meldung"); meldung.hidden = true; meldung.setAttribute("role", "alert"); document.body.append(meldung);
function schicken(aktion) {
  const dies = nr++;
  kette = kette.then(async () => {
    if (kaputt) return;
    for (let versuch = 0; ; versuch++) {
      try {
        const a = await fetch(`/api/zug/${PARTIE.schluessel}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ aktion, nr: dies }) });
        if (!a.ok) throw Object.assign(new Error((await a.json()).fehler), { endgueltig: true });
        const s = await a.json(); if (s.ende) fertig(s); return;
      } catch (e) { if (e.endgueltig || versuch > 4) { kaputt = true; meldung.textContent = "Der Server hat den letzten Zug nicht bekommen. "; const b = el("button", "Seite neu laden"); b.onclick = () => location.reload(); meldung.append(b); meldung.hidden = false; return; } await new Promise((f) => setTimeout(f, 800)); }
    }
  });
}
for (const name of Object.keys(ZUEGE)) { const echt = window[name]; window[name] = (zustand, ...rest) => { const vorher = zustand.log.length; echt(zustand, ...rest); if (zustand === z && zustand.log.length > vorher) schicken(ZUEGE[name](...rest)); }; }
$("warten").onclick = () => { if (kaputt || z.ende || !z.stunden) return; const n = Math.min(3, z.stunden); vergehen(z, n); schicken({ art: "warten", stunden: n }); zeigen(); };
$("weiter").onclick = () => { if (kaputt || z.ende) return; const t = tagesende(); schicken({ art: "tag_beenden" }); pixelZeit(t); zeigen(); };

// Statt einer neuen Partie führt der Weg zurück ins Menü. Die Partie bleibt gespeichert.
$("neu").hidden = true; $("nochmal").onclick = () => { location.href = "/"; };
const bisher = zeigen; zeigen = () => { bisher(); beschriften($("nochmal"), "tag", "Zum Menü", null, { was: z.ende ? "Zurück ins Startmenü." : "Die Partie bleibt gespeichert, du kannst später weiterspielen." }); };
function fertig(s) {
  try { localStorage.setItem("hof-partie", ""); } catch { /* siehe oben */ }
  const d = el("div", undefined, "schlusstafel"), b = el("button", "Zum Highscore"), m = el("button", "Zum Menü"), reihe = el("div", undefined, "knoepfe");
  b.onclick = () => { location.href = `/highscore#${s.id}`; }; m.onclick = () => { location.href = "/"; }; reihe.append(b, m);
  d.append(el("h2", s.ende === "pleite" ? `Pleite an Tag ${s.tag}` : `Geschafft: ${s.geld} Fr.!`), el("p", `${PARTIE.name}, das ist Platz ${s.platz} im Highscore.`), reihe); document.body.append(d); b.focus();
}
document.head.append(Object.assign(el("style"), { textContent: `
  .meldung { position: fixed; left: 50%; bottom: 16px; transform: translateX(-50%); z-index: 30; background: #fde0d8; color: #8f2a15; border: 3px solid #8f2a15; padding: 10px 14px; display: flex; gap: 10px; align-items: center; }
  .schlusstafel { position: fixed; inset: 0; margin: auto; width: min(420px, calc(100vw - 32px)); height: max-content; z-index: 25; background: #f6e3b8; color: #4a2f28; border: 4px solid #33223b; box-shadow: inset 0 0 0 3px #c98d52, 0 0 0 100vmax #1b142499; padding: 20px 24px; text-align: center; } .schlusstafel h2 { margin: 0; } .schlusstafel .knoepfe { display: flex; gap: 10px; justify-content: center; }
` }));
pixelNeu(); zeigen();
