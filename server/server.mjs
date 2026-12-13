// Der Spielserver: Startmenü, selber spielen, eigene MCP-Links für Modelle, Zuschauen und Highscore.
// Aufruf: npm start (http://localhost:5200). PORT ändert den Anschluss. Er ist nur vom eigenen Rechner aus erreichbar.
// Jede Partie ist eine Datei in daten/. Der Schlüssel im Link erlaubt zu spielen, mit der id kann man nur zuschauen.
import crypto from "node:crypto";
import fs from "node:fs";
import http from "node:http";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { alsDaten, einfuegen, zuschauSeite } from "../versuch/seite.mjs";
import { REGELN, neuesProtokoll, partie } from "./kern.mjs";

const PORT = Number(process.env.PORT ?? 5200), SEED = 1; // Alle spielen dieselbe Partie, sonst wäre der Highscore Glückssache.
const ordner = process.env.DATEN ? new URL(process.env.DATEN + "/", "file://") : new URL("../daten/", import.meta.url); fs.mkdirSync(ordner, { recursive: true });
const skript = (n) => fs.readFileSync(new URL(n, import.meta.url), "utf8");
// Die Musik liegt in music/. Gespielt wird nach Namen geordnet, 2 kommt vor 10. Ohne Dateien gibt es einfach keine Musik.
const MUSIKORDNER = new URL("../music/", import.meta.url), TONARTEN = { m4a: "audio/mp4", mp3: "audio/mpeg", ogg: "audio/ogg", wav: "audio/wav" }, endung = (n) => n.split(".").pop().toLowerCase();
const musik = () => { try { return fs.readdirSync(MUSIKORDNER).filter((n) => !n.startsWith(".") && TONARTEN[endung(n)]).sort((a, b) => a.localeCompare(b, "de", { numeric: true })); } catch { return []; } };
// Browser holen Töne in Stücken, darum beantwortet der Server auch Teilanfragen.
function tonSenden(anfrage, antwort, name) {
  const datei = new URL(encodeURIComponent(name), MUSIKORDNER), gross = fs.statSync(datei).size, m = /^bytes=(\d*)-(\d*)$/.exec(anfrage.headers.range ?? ""), kopf = { "content-type": TONARTEN[endung(name)], "accept-ranges": "bytes", "cache-control": "private, max-age=3600" };
  let von = 0, bis = gross - 1; if (m && (m[1] || m[2])) { if (m[1]) { von = Number(m[1]); if (m[2]) bis = Math.min(bis, Number(m[2])); } else von = Math.max(0, gross - Number(m[2])); }
  if (von > bis) { antwort.writeHead(416, { "content-range": `bytes */${gross}` }); return antwort.end(); }
  antwort.writeHead(m ? 206 : 200, { ...kopf, "content-length": bis - von + 1, ...(m && { "content-range": `bytes ${von}-${bis}/${gross}` }) });
  if (anfrage.method === "HEAD") return antwort.end(); const strom = fs.createReadStream(datei, { start: von, end: bis }); strom.on("error", () => antwort.destroy()); antwort.on("close", () => strom.destroy()); strom.pipe(antwort);
}

const ANLEITUNG = `Du führst 100 Tage lang einen kleinen Bauernhof. Dein Ziel: möglichst viel Geld in der Kasse, wenn die 100 Tage vorbei sind. Felder, Gewächshäuser, Geräte und Ware im Lager zählen am Schluss nicht.
Wie der Hof funktioniert, sagt dir niemand. Finde es heraus: beobachte, probiere aus und merke dir, was du lernst.
Schau dir mit hof_ansehen zuerst alles an und sag dabei, welches Modell du bist. Danach spielst du mit dem Werkzeug spielen, bis es meldet, dass die Partie vorbei ist. Hör nicht vorher auf. Schreib deine Überlegungen auf Deutsch in die Felder des Werkzeugs, Menschen lesen sie beim Zuschauen mit.`;

// ---------- Partien ----------
const nachSchluessel = new Map(), nachId = new Map();
const speichern = (p) => { const datei = new URL(`${p.id}.json`, ordner), neu = new URL(`${p.id}.neu`, ordner); fs.writeFileSync(neu, JSON.stringify(p)); fs.renameSync(neu, datei); };
const merken = (p) => { nachSchluessel.set(p.schluessel, p); nachId.set(p.id, p); return p; };
for (const n of fs.readdirSync(ordner)) if (n.endsWith(".json")) try { merken(JSON.parse(fs.readFileSync(new URL(n, ordner), "utf8"))); } catch (e) { console.error(`${n} ist nicht lesbar: ${e.message}`); }

const spiele = new Map(); // laufende Partien im Speicher
function spielVon(p) {
  if (!spiele.has(p.id)) spiele.set(p.id, partie(p.protokoll, (protokoll) => { if (protokoll.ende && !p.schluss) p.schluss = Date.now(); speichern(p); }));
  return spiele.get(p.id);
}
const sauber = (t, n) => typeof t === "string" ? t.replace(/[\u0000-\u001f\u007f​-‏‪-‮⁦-⁩]/g, " ").replace(/\s+/g, " ").trim().slice(0, n) : "";
const WIE = ["Muntere", "Flinke", "Schlaue", "Fleissige", "Freche", "Kluge", "Mutige", "Geduldige", "Lustige", "Frühe"], WER = ["Krähe", "Henne", "Ziege", "Biene", "Kuh", "Ente", "Gans", "Katze", "Schnecke", "Maus"];
const zufall = (l) => l[crypto.randomInt(l.length)];
function neuePartie({ art, name, modell }) {
  const p = { id: crypto.randomBytes(6).toString("hex"), schluessel: crypto.randomBytes(16).toString("hex"), art: art === "mensch" ? "mensch" : "modell", name: sauber(name, 24) || `${zufall(WIE)} ${zufall(WER)} ${crypto.randomInt(1, 100)}`, modell: sauber(modell, 32), harness: "", regeln: REGELN, erstellt: Date.now(), start: null, schluss: null, protokoll: neuesProtokoll(SEED) };
  speichern(p); return merken(p);
}
// Die Zeit läuft vom ersten Zug bis zum Ende der Partie.
const anfangen = (p) => { if (!p.start) { p.start = Date.now(); speichern(p); } };
const womit = (p) => p.art === "mensch" ? "Mensch" : [p.modell, p.harness].filter(Boolean).join(" · ") || "Modell";
// Frühere Stände, bei denen sich nur Wörter geändert haben. Die Partien lassen sich genau gleich nachspielen und zählen weiter.
const GLEICHE_REGELN = ["9d5255db067b"]; // hiess noch „Natur“ statt „Bio“
const spielbar = (p) => p.regeln === REGELN || GLEICHE_REGELN.includes(p.regeln);
function highscore() {
  return [...nachId.values()].filter((p) => p.protokoll.ende && spielbar(p)).map((p) => ({ id: p.id, name: p.name, art: p.art, womit: womit(p), selbstGesagt: !!p.selbstGesagt, geld: p.protokoll.ende === "pleite" ? 0 : p.protokoll.geld, ende: p.protokoll.ende, tag: p.protokoll.tag, dauer: p.schluss - p.start, schluss: p.schluss }))
    .sort((a, b) => b.geld - a.geld || b.tag - a.tag || a.dauer - b.dauer);
}
const stand = (p) => ({ id: p.id, name: p.name, art: p.art, start: p.start, tag: p.protokoll.tag, geld: p.protokoll.geld, ende: p.protokoll.ende, womit: womit(p), dauer: p.schluss ? p.schluss - p.start : null, platz: p.protokoll.ende ? highscore().findIndex((h) => h.id === p.id) + 1 : null });

// ---------- Anfragen ----------
const senden = (antwort, code, inhalt, typ = "application/json") => { antwort.writeHead(code, { "content-type": `${typ}; charset=utf-8`, "cache-control": "no-store", "x-content-type-options": "nosniff", "referrer-policy": "no-referrer" }); antwort.end(typ === "application/json" ? JSON.stringify(inhalt) : inhalt); };
const seite = (antwort, html, code = 200) => { const i = html.lastIndexOf("</body>"); senden(antwort, code, `${html.slice(0, i)}<script>{ const MUSIK = ${alsDaten(musik())};\n${skript("./musik.js")} }</script>\n${html.slice(i)}`, "text/html"); };
async function koerper(anfrage, grenze = 300_000) {
  const teile = []; let n = 0; for await (const t of anfrage) { n += t.length; if (n > grenze) throw Object.assign(new Error("zu gross"), { code: 413 }); teile.push(t); }
  try { return JSON.parse(Buffer.concat(teile).toString("utf8") || "{}"); } catch { throw Object.assign(new Error("kein gültiges JSON"), { code: 400 }); }
}
const menue = (antwort, daten, code) => seite(antwort, einfuegen(`const MENUE = ${alsDaten(daten)};\n${skript("./menue.js")}`, "Pixel Hofduell"), code);

async function mcp(anfrage, antwort, p) {
  if (anfrage.method !== "POST") { antwort.writeHead(405, { allow: "POST" }); antwort.end(); return; }
  const inhalt = await koerper(anfrage), liste = Array.isArray(inhalt) ? inhalt : [inhalt];
  for (const m of liste) {
    if (m?.method === "initialize") { const n = sauber(m.params?.clientInfo?.name, 32); if (n && n !== p.harness && !p.start) { p.harness = n; speichern(p); } }
    if (m?.method === "tools/call") anfangen(p);
  }
  const server = spielVon(p).mcpServer(ANLEITUNG, p.modell ? undefined : (m) => { const n = sauber(m, 32); if (n && !p.modell) { p.modell = n; p.selbstGesagt = true; speichern(p); } }), weg = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined, enableJsonResponse: true });
  antwort.on("close", () => { weg.close(); server.close(); });
  await server.connect(weg); await weg.handleRequest(anfrage, antwort, inhalt);
}

async function bedienen(anfrage, antwort) {
  // Nur der eigene Rechner: Fremde Webseiten sollen im Browser keine Anfragen hierher schicken können.
  const host = anfrage.headers.host ?? "", herkunft = anfrage.headers.origin;
  if (!/^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(host) || (herkunft && herkunft !== `http://${host}`)) return senden(antwort, 403, { fehler: "Nur vom eigenen Rechner aus." });
  const weg = new URL(anfrage.url, `http://${host}`).pathname, [, bereich, wer, was] = weg.split("/"), GET = anfrage.method === "GET", POST = anfrage.method === "POST";
  if (bereich === "mcp") { const p = nachSchluessel.get(wer); return p && p.art === "modell" && spielbar(p) ? mcp(anfrage, antwort, p) : senden(antwort, 404, { fehler: "Diese Partie gibt es nicht." }); }
  if (bereich === "music" && (GET || anfrage.method === "HEAD")) { let n = ""; try { n = decodeURIComponent(wer ?? ""); } catch { /* bleibt leer */ } return musik().includes(n) ? tonSenden(anfrage, antwort, n) : senden(antwort, 404, { fehler: "Dieses Stück gibt es nicht." }); }
  if (GET && weg === "/") return menue(antwort, { ansicht: "start" });
  if (GET && weg === "/highscore") return menue(antwort, { ansicht: "highscore" });
  if (GET && weg === "/modell") return menue(antwort, { ansicht: "modell" });
  if (GET && bereich === "partie") { const p = nachSchluessel.get(wer); return p?.art === "modell" ? menue(antwort, { ansicht: "link", schluessel: p.schluessel, stand: stand(p) }) : menue(antwort, { ansicht: "fehlt" }, 404); }
  if (GET && bereich === "spielen") { const p = nachSchluessel.get(wer); return p?.art === "mensch" && spielbar(p) ? seite(antwort, einfuegen(`const PARTIE = ${alsDaten({ schluessel: p.schluessel, name: p.name, seed: p.protokoll.seed, tage: p.protokoll.runden.map((r) => r.aktionen), offen: p.protokoll.offen ?? [] })};\n${skript("./selber.js")}`, "Pixel Hofduell")) : menue(antwort, { ansicht: "fehlt" }, 404); }
  if (GET && bereich === "zuschauen") {
    const p = nachId.get(wer); if (!p || !spielbar(p)) return was === "protokoll" ? senden(antwort, 404, { fehler: "Diese Partie gibt es nicht." }) : menue(antwort, { ansicht: "fehlt" }, 404);
    const { offen, ...protokoll } = p.protokoll;
    if (was === "protokoll") return senden(antwort, 200, protokoll);
    if (was === undefined) { antwort.writeHead(302, { location: `/zuschauen/${p.id}/` }); return antwort.end(); }
    return seite(antwort, zuschauSeite({ ...protokoll, mensch: p.art === "mensch" }, p.name, !p.protokoll.ende, skript("./zurueck.js")));
  }
  if (bereich === "api") {
    if (GET && wer === "highscore") return senden(antwort, 200, highscore());
    if (POST && wer === "partie") { const p = neuePartie(await koerper(anfrage, 2000)); return senden(antwort, 201, { id: p.id, schluessel: p.schluessel, name: p.name }); }
    const p = nachSchluessel.get(was); if (!p || !spielbar(p)) return senden(antwort, 404, { fehler: "Diese Partie gibt es nicht." });
    if (GET && wer === "partie") return senden(antwort, 200, stand(p));
    if (POST && wer === "zug" && p.art === "mensch") {
      const { aktion, nr } = await koerper(anfrage, 2000), bisher = p.protokoll.runden.reduce((n, r) => n + r.aktionen.length + 1, p.protokoll.offen?.length ?? 0);
      if (nr !== bisher) return senden(antwort, 409, { fehler: "Die Seite ist nicht auf dem neusten Stand." });
      const { art, feld, sorte, kisten, stunden } = aktion ?? {}; anfangen(p);
      if (![feld, kisten, stunden].every((n) => n === undefined || Number.isInteger(n) && n > 0 && n <= 1000) || feld > 6 || (sorte !== undefined && !["Salat", "Kartoffeln", "Tomaten"].includes(sorte)) || !spielVon(p).menschZug({ art, feld, sorte, kisten, stunden })) return senden(antwort, 400, { fehler: "Dieser Zug geht nicht." });
      return senden(antwort, 200, stand(p));
    }
  }
  return GET ? menue(antwort, { ansicht: "fehlt" }, 404) : senden(antwort, 404, { fehler: "Gibt es nicht." });
}
http.createServer((anfrage, antwort) => bedienen(anfrage, antwort).catch((e) => { if (!e.code) console.error(e); if (!antwort.headersSent) senden(antwort, typeof e.code === "number" ? e.code : 500, { fehler: typeof e.code === "number" ? e.message : "Da ging etwas schief." }); else antwort.end(); }))
  .listen(PORT, "127.0.0.1", () => console.log(`Pixel Hofduell läuft: http://localhost:${PORT}`));
