// Lässt ein Modell unbeaufsichtigt eine Partie spielen und führt sein Notizbuch weiter.
// Aufruf: node partie.mjs <modell> <seed> <spieler> [--effort low|medium|high|xhigh|max] [--grenze <Dollar>] [--nur-vorbereiten]
// Beispiel: node partie.mjs sonnet 3 sonnet, oder node partie.mjs haiku 1 haiku-low --effort low
// Alles liegt in laeufe/hof-<spieler>/: notizbuch.md wächst über alle Partien, jede Partie hat ihren eigenen Ordner.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const hier = path.dirname(fileURLToPath(import.meta.url)), laeufe = path.join(hier, "../../laeufe");
const [modell, seedText, spieler, ...schalter] = process.argv.slice(2), seed = Number(seedText), effort = schalter.includes("--effort") ? schalter[schalter.indexOf("--effort") + 1] : null;
const grenze = schalter.includes("--grenze") ? Number(schalter[schalter.indexOf("--grenze") + 1]) : 5; // Kostenbremse in Dollar Gegenwert
if (!(grenze > 0) || !/^[\w.-]+$/.test(modell ?? "") || !Number.isInteger(seed) || seed < 1 || !/^[\w-]+$/.test(spieler ?? "") || (schalter.includes("--effort") && !["low", "medium", "high", "xhigh", "max"].includes(effort))) { console.error("Aufruf: node partie.mjs <modell> <seed> <spieler> [--effort low|medium|high|xhigh|max] [--grenze <Dollar>] [--nur-vorbereiten]"); process.exit(1); }

const basis = path.join(laeufe, `hof-${spieler}`), buch = path.join(basis, "notizbuch.md");
fs.mkdirSync(basis, { recursive: true });
const nummer = 1 + Math.max(0, ...fs.readdirSync(basis).map((n) => Number(n.match(/^partie(\d+)$/)?.[1] ?? 0)));
const ordner = path.join(basis, `partie${nummer}`), datei = (n) => path.join(ordner, n);
fs.mkdirSync(ordner);
// Immer die genaue Version nennen: Die Kurzformen der Kommandozeile können auf ein älteres Modell zeigen.
const MODELLE = { haiku: ["claude-haiku-5-5", "Haiku 5.5"], sonnet: ["claude-sonnet-5-5", "Sonnet 5.5"], opus: ["claude-opus-5-5", "Opus 5.5"], fable: ["claude-fable-5-2", "Fable 5.2"] };
const [kennung, modellname] = MODELLE[modell] ?? [modell, modell];
fs.writeFileSync(datei("modell.txt"), modellname + (effort ? ` (${effort})` : ""));

// Der Auftrag bleibt immer gleich, nur das Notizbuch kommt dazu. Wir verändern keine seiner Notizen.
const bisher = fs.existsSync(buch) ? fs.readFileSync(buch, "utf8").trim() : "";
let auftrag = fs.readFileSync(path.join(hier, "auftrag.txt"), "utf8").trim();
if (bisher) auftrag += `\n\nDu hast auf diesem Hof schon gespielt, jedes Mal mit anderem Wetter. Das alles steht seither in deinem Notizbuch:\n\n${bisher}`;
fs.writeFileSync(datei("auftrag.txt"), auftrag + "\n");
if (bisher) fs.writeFileSync(datei("notizbuch.txt"), bisher);
fs.writeFileSync(datei("mcp.json"), JSON.stringify({ mcpServers: { hof: { command: process.execPath, args: [path.join(hier, "hof-mcp.mjs"), datei("protokoll.json"), String(seed), ...(bisher ? [datei("notizbuch.txt")] : [])] } } }));
fs.writeFileSync(datei("protokoll.json"), JSON.stringify({ seed, runden: [], notizen: [], notizbuch: bisher || null, ende: null, tag: 1, geld: 100 }));
// Die Live-Ansicht folgt immer der neusten Partie.
const live = path.join(laeufe, "hof-live"); fs.rmSync(live, { force: true }); fs.symlinkSync(path.relative(laeufe, ordner), live);
console.log(`Partie ${nummer} vorbereitet: ${path.relative(process.cwd(), ordner)}, Notizbuch ${bisher ? bisher.length + " Zeichen" : "leer"}`);
if (schalter.includes("--nur-vorbereiten")) process.exit(0);

// Leerer Arbeitsordner ausserhalb des Projekts, keine eingebauten Werkzeuge, nur der Hof.
const leer = fs.mkdtempSync(path.join(os.tmpdir(), "hof-"));
const umgebung = Object.fromEntries(["HOME", "PATH", "USER"].map((n) => [n, process.env[n]])), aus = fs.openSync(datei("verlauf.jsonl"), "w"), fehler = fs.openSync(datei("fehler.txt"), "w");
spawnSync("claude", ["-p", auftrag, "--model", kennung, ...(effort ? ["--effort", effort] : []), "--tools", "", "--strict-mcp-config", "--mcp-config", datei("mcp.json"), "--allowedTools", "mcp__hof__hof_ansehen,mcp__hof__spielen", "--setting-sources", "", "--disable-slash-commands",
  "--system-prompt", "Du spielst ein Spiel über die Werkzeuge, die dir zur Verfügung stehen. Schreib Deutsch mit Schweizer Rechtschreibung.", "--max-budget-usd", String(grenze), "--output-format", "stream-json", "--verbose"],
  { cwd: leer, env: { ...umgebung, TERM: "xterm", LANG: "de_CH.UTF-8" }, stdio: ["ignore", aus, fehler] });

const p = JSON.parse(fs.readFileSync(datei("protokoll.json"), "utf8"));
const verlauf = fs.readFileSync(datei("verlauf.jsonl"), "utf8").split("\n").filter(Boolean).map((z) => JSON.parse(z)), ergebnis = verlauf.findLast((z) => z.type === "result");
const gespielt = verlauf.find((z) => z.type === "system" && z.model)?.model; if (gespielt !== kennung) console.error(`Achtung: Gespielt hat ${gespielt}, bestellt war ${kennung}.`);
if (!p.ende || !ergebnis || ergebnis.is_error) { console.error(`Partie nicht zu Ende gespielt, Notizbuch bleibt unverändert. ${ergebnis?.result ?? ""}`); process.exit(1); }
anhaengen(buch, nummer, p, ergebnis.result);
console.log(`${p.ende}, Tag ${p.tag}, ${p.geld} Fr., ${Math.round(ergebnis.duration_ms / 1000)} s, ${ergebnis.total_cost_usd.toFixed(2)} Dollar Gegenwert`);

function anhaengen(ziel, nr, protokoll, schlusswort) {
  const ausgang = protokoll.ende === "pleite" ? `pleite an Tag ${protokoll.tag}` : `${protokoll.geld} Fr. nach 100 Tagen`;
  const unterwegs = protokoll.notizen.map((n) => `- Notiz von Tag ${n.tag}: ${n.text}`).join("\n");
  fs.appendFileSync(ziel, `${fs.existsSync(ziel) ? "\n" : ""}## Partie ${nr}: ${ausgang}\n\n${schlusswort.trim()}\n${unterwegs ? unterwegs + "\n" : ""}`);
}
