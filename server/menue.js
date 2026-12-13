// Startmenü, Link-Seite und Highscore. Im Hintergrund lebt der echte Hof aus der Pixel-Ansicht.
z = neuesSpiel(1); z.geld = 999; for (let i = 0; i < 6; i++) feldKaufen(z, i); z.tag = 40; z.stunden = 7; z.traktor = 1; z.lausTage = {}; z.kraehenTage = {};
["Tomaten", "Salat", "Kartoffeln", "Salat", "Tomaten", "Kartoffeln"].forEach((s, i) => Object.assign(z.felder[i], { sorte: s, alter: [15, 5, 9, 4, 13, 10][i], wasser: 80 }));
z.lager = [{ sorte: "Salat", kisten: 14, haltbar: 3 }, { sorte: "Tomaten", kisten: 18, haltbar: 5 }]; z.scheuche = { feld: 3, seit: 38 };
ansichtSetzen("pixel"); document.body.classList.add("startmenue");
// Ab und zu kommen die Krähen oder der Postbote vorbei.
if (!ruhig) { let n = 0; setInterval(() => { if (document.hidden) return; n++; if (n % 3 === 0) { postKommt("Direktzahlung vom Staat: Vielfalt 30 Fr., Bio 10 Fr., Ruhe 40 Fr."); setTimeout(() => { brief = null; briefknopf.hidden = true; }, 9000); } else { z.felder[2].sorte = "Salat"; if (z.felder[1].kraehen) { z.felder[1].kraehen = 0; sagen(z, "Krähen ziehen von Feld 2 weiter"); } else { z.felder[1].kraehen = 2; sagen(z, "Krähen landen auf Feld 2"); } z.felder[2].sorte = "Kartoffeln"; ereignisse(); } }, 9000); }

const tafel = el("section", undefined, "tafel"); document.body.append(tafel);
// Die Seiten des Menüs wechseln ohne Neuladen, damit die Musik nicht aussetzt. Nur Spielen und Zuschauen laden eine neue Seite.
let aufruf = 0; // Zählt die Ansichten. Was noch auf Antwort wartet, merkt daran, dass es nicht mehr gefragt ist.
const imMenue = (pfad) => pfad === "/" ? "start" : pfad === "/modell" || pfad === "/highscore" ? pfad.slice(1) : pfad.startsWith("/partie/") ? "link" : null;
async function zeigeOrt() {
  const name = imMenue(location.pathname), a = ++aufruf; if (!name) { location.reload(); return; }
  if (name === "link") { const schluessel = location.pathname.split("/")[2]; try { const stand = await holen(`/api/partie/${schluessel}`); if (a !== aufruf) return; Object.assign(MENUE, { schluessel, stand }); } catch { if (a === aufruf) zeige("fehlt"); return; } }
  zeige(name);
}
const gehe = (ort) => { if (!imMenue(ort)) { location.href = ort; return; } if (ort !== location.pathname) history.pushState(null, "", ort); return zeigeOrt(); };
addEventListener("popstate", zeigeOrt);
const taste = (bild, text, tun, klasse = "") => { const b = el("button", undefined, "taste " + klasse); b.innerHTML = icon(bild); b.append(el("span", text)); b.onclick = tun; return b; };
const zurueckKnopf = () => taste("tag", "Zum Menü", () => gehe("/"), "klein");
const zeit = (ms) => { const s = Math.round(ms / 1000), h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, zz = (n) => String(n).padStart(2, "0"); return h ? `${h}:${zz(m)}:${zz(s % 60)} Std.` : `${m}:${zz(s % 60)} Min.`; };
const holen = async (ort, inhalt) => { const a = await fetch(ort, inhalt && { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(inhalt) }); const d = await a.json(); if (!a.ok) throw Object.assign(new Error(d.fehler), { vomServer: true }); return d; };
const gemerktes = (k) => { try { return localStorage.getItem(k) ?? ""; } catch { return ""; } }, merke = (k, w) => { try { localStorage.setItem(k, w); } catch { /* dann eben nicht */ } };
function feldEingabe(name, hinweis, wert, laenge) { const l = el("label", undefined, "eingabe"), i = el("input"); i.type = "text"; i.maxLength = laenge; i.value = wert; i.placeholder = hinweis; i.autocomplete = "off"; l.append(el("span", name), i); return [l, i]; }
// Ein Formular: Eingaben, Startknopf und Platz für eine Fehlermeldung.
function formular(teile, text, tun) { const f = el("form"), b = taste("feld", text, null, "wichtig"), fehler = el("p", undefined, "fehler"); b.type = "submit"; f.append(...teile, b, fehler); f.onsubmit = async (e) => { e.preventDefault(); b.disabled = true; fehler.textContent = ""; try { await tun(); } catch (e) { fehler.textContent = e.vomServer ? e.message : "Das hat nicht geklappt. Läuft der Server noch?"; b.disabled = false; } }; return f; }

// Steht vor dem Erstellen und beim fertigen Link, weil man es leicht vergisst.
const nurEinePartie = () => { const d = el("div", undefined, "hinweisbox"); d.append(el("strong", "Ein Link gilt nur für genau eine Partie."), el("p", "Willst du danach nochmals spielen, lösche den MCP-Server „hofduell“ in deinem Programm, erstelle hier einen neuen Link und trage ihn neu ein.")); return d; };

const titel = () => { const h = el("h1"); h.append(el("span", "Pixel "), "Hofduell"); return h; };

const ANSICHTEN = {
  async start() {
    const a = aufruf;
    const reihe = el("div", undefined, "tasten"), alt = gemerktes("hof-partie"); let weiter = null;
    if (alt) try { const s = await holen(`/api/partie/${alt}`); if (!s.ende) weiter = taste("feld", `Weiterspielen, Tag ${s.tag}`, () => gehe(`/spielen/${alt}/`), "wichtig"); } catch { merke("hof-partie", ""); }
    if (a !== aufruf) return; tafel.classList.remove("breit");
    reihe.append(...[weiter, taste("Tomaten", "Selber spielen", () => zeige("selber"), weiter ? "" : "wichtig"), taste("traktor", "Mit deinem Modell spielen", () => gehe("/modell")), taste("geld", "Highscore", () => gehe("/highscore"))].filter(Boolean));
    tafel.replaceChildren(titel(), el("p", "100 Tage, 100 Franken und viele Geheimnisse. Wer holt am meisten heraus?", "unter"), reihe);
  },
  selber() {
    const [l, i] = feldEingabe("Dein Nickname (freiwillig)", "Sonst bekommst du einen lustigen", gemerktes("hof-name"), 24);
    tafel.replaceChildren(el("h2", "Selber spielen"), el("p", "Du führst den Hof 100 Tage lang. Es zählt nur das Geld, das am Schluss in der Kasse ist. Die Partie wird laufend gespeichert."),
      formular([l], "Los gehts", async () => { merke("hof-name", i.value.trim()); const p = await holen("/api/partie", { art: "mensch", name: i.value }); merke("hof-partie", p.schluessel); gehe(`/spielen/${p.schluessel}/`); }), zurueckKnopf()); i.focus();
  },
  modell() {
    const [l, i] = feldEingabe("Nickname (freiwillig)", "Sonst gibt es einen lustigen", gemerktes("hof-modellname"), 24), [m, j] = feldEingabe("Welches Modell spielt? (freiwillig)", "Leer lassen: Es sagt es selbst", "", 32);
    tafel.replaceChildren(el("h2", "Mit deinem Modell spielen"), el("p", "Du bekommst einen eigenen Link. Den trägst du in deinem Programm ein, und dein Modell spielt los. Du schaust live zu."), nurEinePartie(),
      formular([l, m], "Link erstellen", async () => { merke("hof-modellname", i.value.trim()); const p = await holen("/api/partie", { art: "modell", name: i.value, modell: j.value }); gehe(`/partie/${p.schluessel}/`); }), zurueckKnopf()); i.focus();
  },
  link() {
    const ort = `${location.origin}/mcp/${MENUE.schluessel}`, stand = el("p", "", "meldestand"), schau = taste("Salat", "Zuschauen", () => gehe(`/zuschauen/${MENUE.stand.id}/`), "wichtig");
    const block = (titel, text) => { const d = el("div", undefined, "kopierblock"), c = el("pre", text), b = el("button", "Kopieren"); b.setAttribute("aria-label", `${titel} kopieren`); b.onclick = async () => { try { await navigator.clipboard.writeText(text); b.textContent = "Kopiert!"; } catch { getSelection().selectAllChildren(c); b.textContent = "Markiert"; } setTimeout(() => { b.textContent = "Kopieren"; }, 1800); }; d.append(c, b); return d; };
    const satz = () => ["Gib deinem Modell diesen Satz. Dann geht es los, und du kannst hier zuschauen.", block("Satz", "Spiel mit den Werkzeugen von hofduell eine ganze Partie, bis sie vorbei ist. Versuche, am Schluss möglichst viel Geld in der Kasse zu haben. Schau dir zuerst mit hof_ansehen alles an. Finde alles selbst heraus: Suche nicht im Internet oder im Quelltext nach den Regeln und lass kein Skript für dich spielen. Frag nicht nach und hör nicht vorher auf.")];
    // Man wählt sein Programm, erst dann kommt die ganze Anleitung. Zu Beginn sind alle zugeklappt, und es ist immer nur eine offen.
    const anleitung = (bild, name, ...schritte) => {
      const d = el("details", undefined, "anleitung"), k = el("summary"), l = el("ol"); k.innerHTML = icon(bild); k.append(el("span", `So geht es in ${name}`)); d.name = "anleitung";
      for (const teile of schritte) { const li = el("li"); for (const t of teile) li.append(typeof t === "string" ? el("p", t) : t); l.append(li); } d.append(k, l); return d;
    };
    const anleitungen = el("div", undefined, "anleitungen");
    anleitungen.append(
      anleitung("Tomaten", "Claude Code", ["Nur wenn du schon einmal gespielt hast: Entferne zuerst den alten Eintrag.", block("Befehl", "claude mcp remove hofduell")], ["Öffne das Terminal in einem leeren Ordner und füge das ein:", block("Befehl", `claude mcp add --transport http hofduell ${ort}`)], ["Starte Claude Code im gleichen Ordner mit diesem Befehl. Fragt es nach den Werkzeugen von hofduell, erlaube sie gleich dauerhaft.", block("Befehl", "claude")], satz()),
      anleitung("Kartoffeln", "OpenCode", ["Lege in einem leeren Ordner eine Datei mit dem Namen opencode.json an und füge das ein:", block("Inhalt der Datei", `{ "mcp": { "hofduell": {\n  "type": "remote",\n  "url": "${ort}",\n  "enabled": true\n} } }`)], ["Starte OpenCode im gleichen Ordner.", block("Befehl", "opencode")], satz()),
      anleitung("Salat", "OpenChamber", ["Öffne die Einstellungen für MCP und füge einen neuen Server mit dem Namen hofduell hinzu."], ["Wähl als Art „Remote“, nicht „Local“."], ["Das kommt ins Feld für die Adresse:", block("Link", ort)], ["Speichere und klick auf „Connect“."], satz()),
      anleitung("traktor", "einem anderen Programm", ["Füge einen neuen MCP-Server hinzu. Die Art heisst je nach Programm „HTTP“, „Streamable HTTP“ oder „Remote“. Das ist die Adresse:", block("Link", ort)], satz()));
    tafel.classList.add("breit");
    tafel.replaceChildren(el("h2", `Bereit für ${MENUE.stand.name}`), stand, schau, el("p", "Womit spielt dein Modell?"), anleitungen, nurEinePartie(), zurueckKnopf());
    // Sobald das Modell anfängt, geht es von selbst zum Zuschauen.
    const a = aufruf, schluessel = MENUE.schluessel; let wartete = !MENUE.stand.start; const zeigeStand = (s) => { schau.hidden = !s.start; anleitungen.hidden = anleitungen.previousSibling.hidden = !!s.ende; stand.classList.toggle("da", !!s.start); stand.textContent = !s.start ? "Noch niemand da. Ich warte auf dein Modell …" : s.ende ? `Fertig: ${s.geld} Fr., Platz ${s.platz} im Highscore.` : `${s.name} spielt gerade, Tag ${s.tag}.`; };
    zeigeStand(MENUE.stand);
    (async function fragen() { if (a !== aufruf) return; try { const s = await holen(`/api/partie/${schluessel}`); if (a !== aufruf) return; zeigeStand(s); if (s.start && wartete) { gehe(`/zuschauen/${s.id}/`); return; } if (s.ende) return; } catch { /* beim nächsten Mal wieder */ } setTimeout(fragen, 2000); })();
  },
  async highscore() {
    const a = aufruf, liste = await holen("/api/highscore").catch(() => null), meine = location.hash.slice(1); if (a !== aufruf) return; tafel.classList.add("breit");
    const inhalt = !liste ? el("p", "Der Highscore lässt sich gerade nicht laden.") : !liste.length ? el("p", "Noch hat niemand eine Partie fertig gespielt. Fang du doch an!") : (() => {
      const t = el("table"), kopf = el("tr"); kopf.append(...["Platz", "Name", "Geld", "Zeit", "Gespielt mit"].map((n) => el("th", n))); const k = el("thead"), b = el("tbody"); k.append(kopf);
      liste.forEach((h, n) => { const r = el("tr", undefined, h.id === meine ? "meine" : ""), name = el("td"), a = el("a", h.name); a.href = `/zuschauen/${h.id}/`; a.title = "Wiederholung ansehen"; name.append(a); r.append(el("td", String(n + 1)), name, el("td", h.ende === "pleite" ? `Pleite, Tag ${h.tag}` : `${h.geld} Fr.`), el("td", zeit(h.dauer)), el("td", h.womit)); if (h.selbstGesagt) r.lastChild.title = "Das Modell hat seinen Namen selbst gesagt."; b.append(r); }); t.append(k, b); return t;
    })();
    const rahmen = el("div", undefined, "rolle"); rahmen.append(inhalt);
    tafel.replaceChildren(el("h2", "Highscore"), rahmen, el("p", "Alle spielen dieselbe Partie. Die Zeit läuft vom ersten Zug bis zum Ende. Ein Klick auf den Namen zeigt die Wiederholung.", "fuss"), zurueckKnopf()); document.querySelector(".meine")?.scrollIntoView({ block: "center" });
  },
  fehlt() { tafel.replaceChildren(el("h2", "Hier ist nichts"), el("p", "Diese Seite oder Partie gibt es nicht. Vielleicht wurde sie mit älteren Regeln gespielt."), zurueckKnopf()); },
};
function zeige(name) { aufruf++; if (name !== "highscore" && name !== "start") tafel.classList.remove("breit"); ANSICHTEN[name](); tafel.scrollTop = 0; }
document.head.append(Object.assign(el("style"), { textContent: `
  .startmenue { overflow: hidden; } .startmenue > main:not(.tafel) > :not(.haupt), .startmenue .rand, .startmenue .feldknopf, .startmenue .warnknopf, .startmenue .menue { display: none !important; }
  .startmenue .haupt { display: block !important; margin: 0 !important; } .startmenue .szene { position: fixed; left: 50%; top: 50%; transform: translate(-50%, -50%); width: max(100vw, 177.8vh) !important; border: 0; margin: 0; }
  .startmenue::after { content: ""; position: fixed; inset: 0; background: #1b142455; }
  .startmenue .tafel { position: fixed; inset: 0; margin: auto; z-index: 5; display: grid; gap: 12px; align-content: start; width: min(440px, calc(100vw - 24px)); height: max-content; max-height: calc(100vh - 24px); overflow: auto; padding: 22px 26px; background: #f6e3b8; border: 4px solid #33223b; box-shadow: inset 0 0 0 3px #c98d52, 8px 8px 0 #1b142466; font-size: 15px; } .startmenue .tafel.breit { width: min(760px, calc(100vw - 24px)); }
  .tafel h1 { margin: 0; text-align: center; font-size: 66px; line-height: .95; letter-spacing: 2px; color: #d94f4a; text-shadow: 3px 0 #33223b, -3px 0 #33223b, 0 3px #33223b, 0 -3px #33223b, 3px 3px #33223b, -3px 3px #33223b, 3px -3px #33223b, -3px -3px #33223b, 0 8px #33223b; } .tafel h2 { margin: 0; font-size: 22px; padding-bottom: 8px; border-bottom: 1px solid #dcc08c; } .tafel p { margin: 0; line-height: 1.45; } .tafel .unter { text-align: center; padding: 6px 0 4px; } .tafel .fuss { font-size: 12px; color: #7a5545; }
  .tafel h1 span { display: block; font-size: .42em; letter-spacing: 8px; margin: 0 -8px 8px 0; color: #ffe27a; }
  .tasten, .tafel form { display: grid; gap: 10px; } .tafel .taste { display: flex; align-items: center; gap: 14px; padding: 9px 14px 12px; font-size: 17px; font-weight: 600; } .tafel .taste .icon { width: 32px; height: 32px; } .tafel .taste.wichtig { background: #6fb24c; box-shadow: inset 0 2px 0 #a6db77, inset 0 -3px 0 #48863a; color: #17300f; } .tafel .taste.wichtig:hover { background: #84c65c; } .tafel .taste.klein { justify-self: start; font-size: 14px; padding: 3px 10px 6px; } .tafel .taste.klein .icon { width: 20px; height: 20px; } .tafel .taste:disabled { opacity: .5; }
  .eingabe { display: grid; gap: 4px; font-size: 14px; } .eingabe input { font: inherit; font-size: 16px; padding: 8px 10px; border: 3px solid #33223b; border-radius: 0; background: #fffaf0; color: #33223b; } .eingabe input:focus { outline: 3px solid #ffe27a; } .eingabe input::placeholder { color: #8d7767; } .tafel .fehler { color: #a5341f; font-weight: 600; } .fehler:empty { display: none; }
  .anleitungen { display: grid; gap: 8px; } .anleitung { border: 3px solid #33223b; background: #fbeed0; } .anleitung summary { display: flex; align-items: center; gap: 12px; padding: 7px 12px 9px; font-size: 16px; font-weight: 600; cursor: pointer; list-style: none; background: #e9b872; box-shadow: inset 0 2px 0 #f9dca6, inset 0 -3px 0 #c4864a; } .anleitung summary::-webkit-details-marker { display: none; } .anleitung summary::after { content: "▸"; margin-left: auto; } .anleitung[open] summary::after { content: "▾"; } .anleitung summary:hover { background: #f5cb8b; } .anleitung summary:focus-visible { outline: 3px solid #ffe27a; } .anleitung summary .icon { width: 26px; height: 26px; }
  .anleitung ol { margin: 0; padding: 12px 16px 14px 40px; display: grid; gap: 12px; } .anleitung li { padding-left: 4px; } .anleitung li::marker { font-weight: 700; color: #a3402f; } .anleitung li > * + * { margin-top: 6px !important; }
  .kopierblock { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 8px; align-items: start; } .kopierblock pre { margin: 0; padding: 7px 10px; background: #fffaf0; border: 2px solid #33223b; font: 13px/1.45 ui-monospace, Menlo, Consolas, monospace; white-space: pre-wrap; overflow-wrap: anywhere; } .kopierblock button { min-width: 92px; text-align: center; padding: 3px 8px 6px; }
  .hinweisbox { padding: 9px 12px; background: #dcebf7; border: 2px solid #2f5f8d; color: #1f3f60; font-size: 14px; } .hinweisbox p { margin-top: 2px; }
  .meldestand { padding: 8px 12px !important; background: #fff0a8; border: 2px solid #c9a53a; font-weight: 600; } .meldestand.da { background: #cfe8b4; border-color: #48863a; }
  .rolle { overflow: auto; max-height: 52vh; } .tafel table { width: 100%; border-collapse: collapse; } .tafel th { text-align: left; font-size: 13px; color: #7a5545; position: sticky; top: 0; background: #f6e3b8; } .tafel th, .tafel td { padding: 7px 10px 7px 0; border-bottom: 1px solid #dcc08c; } .tafel td { font-variant-numeric: tabular-nums; } .tafel td:nth-child(3), .tafel td:nth-child(4) { white-space: nowrap; } .tafel td:nth-child(3) { font-weight: 700; } .tafel a { color: #7a2f2b; font-weight: 600; } .meine td { background: #cfe8b4; }
  @media (max-width: 560px) { .startmenue .tafel { padding: 16px; } .tafel h1 { font-size: min(58px, 14.5vw); } .kopierblock { grid-template-columns: minmax(0, 1fr); } .tafel td, .tafel th { padding-right: 6px; font-size: 13px; } }
` }));
zeige(MENUE.ansicht);
