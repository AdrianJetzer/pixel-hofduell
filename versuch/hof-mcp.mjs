// Kleiner MCP-Server für den Versuch: Ein Modell spielt den Hof aus hof-spielen.html.
// Aufruf: node hof-mcp.mjs <protokoll.json> [seed] [notizbuch.txt]
// Das Notizbuch kommt nur ins Protokoll, damit Zuschauer es sehen. Das Modell bekommt es mit dem Auftrag.
// Das Modell sieht nur, was sicht() zeigt: Symptome statt Ursachen, keine Gesundheit, keine Tipps.
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z as zod } from "zod";

const html = fs.readFileSync(new URL("../hof-spielen.html", import.meta.url), "utf8");
const logik = html.match(/<script id="logik">([\s\S]*?)<\/script>/)[1];
const S = new Function(logik + ";return { R, neuesSpiel, feldKaufen, saeen, giessen, ernten, gewaechshausKaufen, tagVergeht, nachtVergeht, vorhersage, reif, naechsterPreis, besitz, marktpreis, verkaufen, imLager };")();
const { R } = S;

const SYMPTOME = {
  trocken: "Blätter hängen schlaff", nass: "Blätter sind gelb und matschig", frost: "Blattränder sind schwarz", ueberreif: "Früchte sind weich und fleckig",
};
const wieViele = (n) => (n < 25 ? "Bei einigen Pflanzen: " : n < 60 ? "Bei vielen Pflanzen: " : "Bei fast allen Pflanzen: ");
function feldText(f, i) {
  if (!f.gekauft) return null;
  const teile = [`Feld ${i + 1}${f.gewaechshaus ? " (mit Gewächshaus)" : ""}: ${f.sorte ?? "leer"}`, `Wasser im Boden ${f.wasser} von 100`];
  if (f.sorte) {
    teile.push(S.reif(f) ? "reif" : `Wachstum ${f.alter} von ${R.sorten[f.sorte].tage}`);
    const sym = Object.keys(SYMPTOME).filter((a) => f.schaeden[a] > 0).map((a) => wieViele(f.schaeden[a]) + SYMPTOME[a]);
    if (f.muede[f.sorte] > 0) sym.push("Die Reihen sind lückig, es wachsen weniger Pflanzen als sonst");
    teile.push(sym.length ? sym.join("; ") : "Pflanzen sehen gesund aus");
  }
  return teile.join(", ");
}
export function sicht(z) {
  if (z.ende) return z.ende === "pleite" ? `Der Hof ist pleite an Tag ${z.tag}. Die Partie ist vorbei.` : `Die 100 Tage sind vorbei. Du hast ${z.geld} Fr. in der Kasse.`;
  const morgen = z.phase === "morgen", v = S.vorhersage(z), zeilen = [`Tag ${z.tag} von ${R.tage}, ${morgen ? "Morgen" : "Abend"}. Geld: ${z.geld} Fr.`];
  const wetter = v.map((w, k) => `${k === 0 ? (morgen ? "heute" : "morgen") : "Tag " + w.tag} ${w.typ}, ${w.max} °C, nachts ${w.min} °C, ${w.mm} mm Regen`);
  if (!morgen) wetter.unshift(`heute Nacht ${z.plan[z.tag - 1].vorhersagen[0].min} °C`);
  zeilen.push("Wetterbericht: " + wetter.join(" | "), ...z.felder.map(feldText).filter(Boolean));
  zeilen.push("Marktpreise heute pro Kiste: " + Object.keys(R.sorten).map((n) => `${n} ${S.marktpreis(z, n).toFixed(2)} Fr.`).join(", "));
  zeilen.push("Lager: " + (z.lager.map((l) => `${l.kisten} Kisten ${l.sorte}, seit ${R.sorten[l.sorte].haltbar - l.haltbar} Tagen eingelagert`).join("; ") || "leer"));
  const p = S.naechsterPreis(z); zeilen.push(p < Infinity ? `Ein weiteres Feld kostet ${p} Fr.` : "Dir gehören alle 6 Felder.");
  return zeilen.join("\n");
}

const [, , protokollDatei, seed = "1", notizbuch] = process.argv;
const z = S.neuesSpiel(Number(seed)), protokoll = { seed: Number(seed), runden: [], notizen: [], notizbuch: notizbuch ? fs.readFileSync(notizbuch, "utf8").trim() : null, ende: null };
const sichern = () => { protokoll.ende = z.ende; protokoll.tag = z.tag; protokoll.geld = z.geld; fs.writeFileSync(protokollDatei, JSON.stringify(protokoll, null, 1)); };

function ausfuehren({ art, feld, sorte, kisten }) {
  if (art === "verkaufen") { if (!sorte || !kisten) return [false, "Gib Sorte und Anzahl Kisten an."]; const da = S.imLager(z, sorte), vor = z.geld; if (!da) return [false, `Im Lager ist nichts von ${sorte}.`]; S.verkaufen(z, sorte, kisten); return [true, `${Math.min(da, kisten)} Kisten ${sorte} verkauft, +${z.geld - vor} Fr.`]; }
  if (!feld) return [false, "Gib ein Feld an."];
  const i = feld - 1, f = z.felder[i], vorher = z.log.length, geld = z.geld, name = `Feld ${feld}`;
  if (art === "feld_kaufen") { if (f.gekauft) return [false, `${name} gehört dir schon.`]; S.feldKaufen(z, i); return z.log.length > vorher ? [true, `${name} gekauft, −${geld - z.geld} Fr.`] : [false, "Zu wenig Geld."]; }
  if (!f.gekauft) return [false, `${name} gehört dir nicht.`];
  if (art === "saeen") { if (!sorte) return [false, "Gib eine Sorte an."]; if (f.sorte) return [false, `Auf ${name} wächst schon etwas.`]; S.saeen(z, i, sorte); return z.log.length > vorher ? [true, `${name}: ${sorte} gesät, −${geld - z.geld} Fr.`] : [false, "Zu wenig Geld."]; }
  if (art === "giessen") { if (f.wasser >= 100) return [false, `${name}: Der Boden nimmt kein Wasser mehr auf.`]; S.giessen(z, i); return z.log.length > vorher ? [true, `${name} gegossen, −${geld - z.geld} Fr., Wasser jetzt ${f.wasser}`] : [false, "Zu wenig Geld."]; }
  if (art === "ernten") { if (!f.sorte) return [false, `Auf ${name} wächst nichts.`]; if (!S.reif(f)) return [false, `${name} ist noch nicht reif.`]; const s = f.sorte, da = S.imLager(z, s); S.ernten(z, i); return [true, `${name}: ${s} geerntet, ${S.imLager(z, s) - da} Kisten ins Lager gebracht`]; }
  if (f.gewaechshaus) return [false, `${name} hat schon ein Gewächshaus.`]; S.gewaechshausKaufen(z, i); return z.log.length > vorher ? [true, `${name}: Gewächshaus gebaut, −${geld - z.geld} Fr.`] : [false, "Zu wenig Geld."];
}
function vergehen() {
  const sorten = z.felder.map((f) => f.sorte), alt = z.lager.map((l) => ({ ...l })), w = z.plan[z.tag - 1].echt, tag = z.phase === "morgen";
  tag ? S.tagVergeht(z) : S.nachtVergeht(z);
  const weg = z.felder.flatMap((f, i) => (sorten[i] && !f.sorte ? [`Feld ${i + 1}: Die Pflanzen sind eingegangen.`] : []));
  if (!tag) for (const l of alt) if (l.haltbar <= 1) weg.push(`Im Lager sind ${l.kisten} Kisten ${l.sorte} verdorben.`);
  return [tag ? `Der Tag war ${w.typ === "Regen" ? "regnerisch" : w.typ === "Gewitter" ? "gewittrig" : w.typ}, ${w.max} °C${w.mm ? `, ${w.mm} mm Regen` : ""}.` : `Die Nacht hatte ${w.min} °C.`, ...weg].join(" ");
}

const server = new McpServer({ name: "hof", version: "0.1.0" });
const text = (t) => ({ content: [{ type: "text", text: t }] });
server.registerTool("hof_ansehen", { description: "Zeigt den Hof, den Wetterbericht und die Preise. Kostet keine Zeit.", inputSchema: {} }, async () =>
  text(sicht(z) + "\n\nPreise: " + Object.entries(R.sorten).map(([n, s]) => `${n} säen ${s.saat} Fr., Wachstum ${s.tage}`).join("; ") + `; giessen ${R.giessen.preis} Fr. pro Feld; Gewächshaus ${R.gewaechshaus} Fr. pro Feld.`));
const aktion = zod.object({
  art: zod.enum(["feld_kaufen", "saeen", "giessen", "ernten", "verkaufen", "gewaechshaus_bauen"]), feld: zod.number().int().min(1).max(6).optional().describe("Überall ausser beim Verkaufen"),
  sorte: zod.enum(["Salat", "Kartoffeln", "Tomaten"]).optional().describe("Beim Säen und Verkaufen"), kisten: zod.number().int().min(1).optional().describe("Nur beim Verkaufen"), warum: zod.string().min(3).describe("Warum du das machst, ein kurzer Satz"),
});
server.registerTool("spielen", {
  description: "Führt deine Aktionen der Reihe nach aus und lässt danach die Zeit vergehen: am Morgen den Tag, am Abend die Nacht. Während die Zeit vergeht, kannst du nichts tun. Zuschauer lesen deine Überlegungen mit.",
  inputSchema: {
    ueberlegung: zod.string().min(10).describe("Was du dir jetzt überlegst und warum du so spielst, ein bis drei Sätze"),
    versuch: zod.string().optional().describe("Nur wenn du etwas ausprobierst: was du herausfinden willst"),
    aktionen: zod.array(aktion).max(20).describe("Leer, wenn du nichts tun willst"),
    notiz: zod.string().optional().describe("Etwas, das du gelernt hast und dir merken willst"),
    abend_auslassen: zod.boolean().optional().describe("Nur am Morgen: gleich bis zum nächsten Morgen, ohne am Abend nachzusehen"),
  },
}, async ({ ueberlegung, versuch, aktionen, notiz, abend_auslassen }) => {
  if (z.ende) return text(sicht(z));
  const runde = { tag: z.tag, phase: z.phase, ueberlegung, versuch, notiz, aktionen: [], phasen: 1 }, aus = [];
  for (const a of aktionen) { const [ok, t] = ausfuehren(a); runde.aktionen.push({ ...a, ok, ergebnis: t }); aus.push((ok ? "" : "Ging nicht: ") + t); }
  if (notiz) protokoll.notizen.push({ tag: z.tag, text: notiz });
  const morgen = z.phase === "morgen"; aus.push(vergehen());
  if (morgen && abend_auslassen && !z.ende) { aus.push(vergehen()); runde.phasen = 2; }
  runde.danach = { geld: z.geld, tag: z.tag }; protokoll.runden.push(runde); sichern();
  return text(aus.join("\n") + "\n\n" + sicht(z));
});
if (process.argv[1] === fileURLToPath(import.meta.url)) { sichern(); await server.connect(new StdioServerTransport()); }
