// Prüft den Spielserver von aussen: eigene Links, Züge von Menschen, Zeit, Highscore und Weiterspielen nach einem Neustart. Aufruf: npm test
import { spawn } from "node:child_process";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";

const ok = (n, b) => { console.log(b ? "ok   " : "FEHLER", n); if (!b) process.exitCode = 1; };
const DATEN = fs.mkdtempSync(path.join(os.tmpdir(), "hof-test-")), PORT = "5297", ort = `http://localhost:${PORT}`; let server;
const starten = async (mehr = {}) => { server = spawn(process.execPath, [new URL("../server/server.mjs", import.meta.url).pathname], { env: { ...process.env, DATEN, PORT, ...mehr }, stdio: ["ignore", "pipe", "inherit"] }); await new Promise((f) => server.stdout.once("data", f)); };
const stoppen = () => new Promise((f) => { server.once("exit", f); server.kill(); });
const senden = async (weg, inhalt) => { const a = await fetch(ort + weg, inhalt && { method: "POST", body: JSON.stringify(inhalt) }); return [a.status, await a.json()]; };
const modell = async (schluessel) => { const c = new Client({ name: "testprogramm", version: "1" }); await c.connect(new StreamableHTTPClientTransport(new URL(`${ort}/mcp/${schluessel}`))); return [c, async (name, args = {}) => (await c.callTool({ name, arguments: args })).content[0].text]; };
const tag = (aktionen = []) => ({ ueberlegung: "Ein Test des Servers.", aktionen: aktionen.map((a) => ({ ...a, warum: "Test" })), tag_beenden: true });
try {
  await starten();
  const [, m] = await senden("/api/partie", { art: "modell", name: "  Test\u0000‮Name  ", modell: "Testmodell" }), [, m2] = await senden("/api/partie", { art: "modell" });
  ok(`Name wird gesäubert, sonst gibt es einen lustigen: ${m.name}, ${m2.name}`, m.name === "Test Name" && /^\S+ \S+ \d+$/.test(m2.name)); ok("jede Partie hat ihren eigenen Link", m.schluessel !== m2.schluessel && m.schluessel.length === 32);
  let [c, rufe] = await modell(m.schluessel); ok("vor dem ersten Zug läuft keine Zeit", (await senden(`/api/partie/${m.schluessel}`))[1].start === null);
  ok("am Anfang steht das Ziel dabei", /möglichst viel Geld/.test(await rufe("hof_ansehen")));
  { const [d, r2] = await modell(m2.schluessel); await r2("hof_ansehen", { modell: "Claude\u0000 Test 1" }); await r2("hof_ansehen", { modell: "Anderes" }); await d.close(); ok("ein Modell darf sich einmal vorstellen", (await senden(`/api/partie/${m2.schluessel}`))[1].womit === "Claude Test 1 · testprogramm"); } ok("mit dem ersten Zug beginnt die Zeit", (await senden(`/api/partie/${m.schluessel}`))[1].start > 0);
  await rufe("spielen", tag([{ art: "feld_kaufen", feld: 1 }, { art: "saeen", feld: 1, sorte: "Salat" }])); await c.close();
  const [, h] = await senden("/api/partie", { art: "mensch", name: "Mensch" }), zug = (aktion, nr) => senden(`/api/zug/${h.schluessel}`, { aktion, nr });
  ok("ein Mensch kann Züge schicken", (await zug({ art: "feld_kaufen", feld: 2 }, 0))[0] === 200); ok("unmögliche Züge lehnt der Server ab", (await zug({ art: "ernten", feld: 2 }, 1))[0] === 400 && (await zug({ art: "geld_drucken" }, 1))[0] === 400); ok("derselbe Zug zählt nicht doppelt", (await zug({ art: "feld_kaufen", feld: 3 }, 0))[0] === 409);
  ok("der Modell-Link nimmt keine Menschenzüge und umgekehrt", (await senden(`/api/zug/${m.schluessel}`, { aktion: { art: "tag_beenden" }, nr: 0 }))[0] === 404 && (await fetch(`${ort}/mcp/${h.schluessel}`, { method: "POST", body: "{}" })).status === 404);
  await stoppen(); await starten();
  ok("nach einem Neustart geht es am gleichen Ort weiter", (await senden(`/api/partie/${m.schluessel}`))[1].tag === 2 && (await zug({ art: "saeen", feld: 2, sorte: "Salat" }, 1))[1].geld === 76);
  [c, rufe] = await modell(m.schluessel); let t = await rufe("hof_ansehen"); ok("auch für das Modell", /^Tag 2 von 100/.test(t) && /Feld 1: Salat/.test(t));
  while (!/Partie ist vorbei|Tage sind vorbei/.test(t)) t = await rufe("spielen", tag()); await c.close();
  const [, liste] = await senden("/api/highscore"); ok(`Highscore kennt Geld, Zeit und Programm: ${liste[0]?.geld} Fr., ${liste[0]?.dauer} ms, ${liste[0]?.womit}`, liste.length === 1 && liste[0].dauer > 0 && liste[0].womit === "Testmodell · testprogramm"); ok("und verrät keine Schlüssel", !JSON.stringify(liste).includes(m.schluessel));
  ok("zuschauen geht mit der id, aber nicht mit dem Schlüssel", (await fetch(`${ort}/zuschauen/${m.id}/`)).status === 200 && (await fetch(`${ort}/zuschauen/${m.schluessel}/`)).status === 404);
  const stueck = fs.readdirSync(new URL("../music/", import.meta.url)).find((n) => n.endsWith(".m4a")), teil = await fetch(`${ort}/music/${encodeURIComponent(stueck)}`, { headers: { range: "bytes=100-199" } });
  ok("Musik kommt auch in Teilen", teil.status === 206 && (await teil.arrayBuffer()).byteLength === 100); ok("und nichts ausserhalb des Musikordners", (await fetch(`${ort}/music/..%2Fserver%2Fkern.mjs`)).status === 404);
  ok("fremde Webseiten kommen nicht heran", (await fetch(`${ort}/api/highscore`, { headers: { origin: "https://fremd.example" } })).status === 403);
  // Im Internet: nur unter der eigenen Adresse und mit Grenzen.
  await stoppen(); const alt = `${DATEN}/${m2.id}.json`; fs.utimesSync(alt, 0, 0); await starten({ ADRESSE: "https://hof.example" });
  const netz = (weg, kopf = {}, inhalt) => new Promise((f, nein) => { const a = http.request(`${ort}${weg}`, { method: inhalt ? "POST" : "GET", headers: { host: "hof.example", ...kopf } }, (r) => { let t = ""; r.on("data", (d) => { t += d; }); r.on("end", () => f([r.statusCode, t])); }); a.on("error", nein); a.end(inhalt && JSON.stringify(inhalt)); });
  ok("öffentlich: unter der eigenen Adresse erreichbar", (await netz("/"))[0] === 200 && (await netz("/api/highscore", { origin: "https://hof.example" }))[0] === 200);
  ok("öffentlich: fremde Namen und fremde Seiten nicht", (await netz("/", { host: "localhost" }))[0] === 403 && (await netz("/api/highscore", { origin: "https://fremd.example" }))[0] === 403); ok("die Gesundheitsprüfung geht immer", (await netz("/gesund", { host: "egal" }))[0] === 200);
  const codes = []; for (let i = 0; i < 31; i++) codes.push((await netz("/api/partie", { "x-forwarded-for": "gefaelscht, 10.0.0.1" }, { art: "mensch" }))[0]);
  ok("höchstens 30 neue Partien pro Stunde und Absender", codes.slice(0, 30).every((c) => c === 201) && codes[30] === 429 && (await netz("/api/partie", { "x-forwarded-for": "10.0.0.2" }, { art: "mensch" }))[0] === 201);
  ok("nie benutzte Links verschwinden nach einer Woche, fertige Partien bleiben", !fs.existsSync(alt) && fs.existsSync(`${DATEN}/${m.id}.json`));
} finally { await stoppen(); fs.rmSync(DATEN, { recursive: true, force: true }); }
