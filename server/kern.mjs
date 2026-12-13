// Der gemeinsame Spielkern: die Logik aus hof-spielen.html, was ein Modell davon sieht und was es tun kann.
// Alle benutzen ihn: der kleine MCP-Server für Versuche (versuch/hof-mcp.mjs) und der Spielserver (server/server.mjs).
// Das Modell sieht nur, was sicht() zeigt: Symptome statt Ursachen, keine Gesundheit, keine Tipps.
import crypto from "node:crypto";
import fs from "node:fs";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z as zod } from "zod";

export const html = fs.readFileSync(new URL("../hof-spielen.html", import.meta.url), "utf8");
const logik = html.match(/<script id="logik">([\s\S]*?)<\/script>/)[1];
export const S = new Function(logik + ";return { R, neuesSpiel, feldKaufen, saeen, giessen, ernten, gewaechshausKaufen, vergehen, nachtVergeht, vorhersage, reif, naechsterPreis, besitz, marktpreis, verkaufen, imLager, aufwand, machbar, maschineKaufen, uhrzeit, spritzen, kaeferAussetzen, feldRaeumen, scheucheStellen };")();
export const { R } = S;
// Fingerabdruck der Regeln: Nur Partien mit gleichen Regeln sind vergleichbar und lassen sich nachspielen.
export const REGELN = crypto.createHash("sha256").update(logik.replace(/^\s*\/\/.*$/gm, "").replace(/\s+/g, " ")).digest("hex").slice(0, 12);

const SYMPTOME = {
  trocken: "Blätter hängen schlaff", nass: "Blätter sind gelb und matschig", frost: "Blattränder sind schwarz", ueberreif: "Früchte sind weich und fleckig", laeuse: "Blätter sind angefressen", kraehen: "Blätter und Früchte sind angepickt",
};
const wieViele = (n) => (n < 25 ? "Bei einigen Pflanzen: " : n < 60 ? "Bei vielen Pflanzen: " : "Bei fast allen Pflanzen: ");
function feldText(z, f, i) {
  if (!f.gekauft) return null;
  const teile = [`Feld ${i + 1}${f.gewaechshaus ? " (mit Gewächshaus)" : ""}: ${f.sorte ?? "leer"}`, `Wasser im Boden ${Math.round(f.wasser)} von 100`];
  if (f.sorte) {
    teile.push(S.reif(f) ? "reif" : `Wachstum ${f.alter} von ${R.sorten[f.sorte].tage}`);
    const sym = Object.keys(SYMPTOME).filter((a) => f.schaeden[a] > 0).map((a) => wieViele(f.schaeden[a]) + SYMPTOME[a]);
    if (f.muede[f.sorte] > 0) sym.push("Die Reihen sind lückig, es wachsen weniger Pflanzen als sonst");
    if (f.laeuse) sym.push(f.laeuse < 20 ? "Auf einigen Blättern sitzen kleine grüne Punkte" : f.laeuse < 60 ? "Auf vielen Blättern sitzen kleine grüne Punkte" : "Die Pflanzen sind voller kleiner grüner Punkte");
    teile.push(sym.length ? sym.join("; ") : "Pflanzen sehen gesund aus");
  }
  if (f.kraehen) teile.push("Krähen sitzen auf dem Feld");
  if (z.scheuche?.feld === i) teile.push("Vogelscheuche steht hier");
  if (f.kaefer) teile.push("Marienkäfer krabbeln auf dem Feld");
  return teile.join(", ");
}
export function sicht(z) {
  if (z.ende) return z.ende === "pleite" ? `Der Hof ist pleite an Tag ${z.tag}. Die Partie ist vorbei.` : `Die 100 Tage sind vorbei. Du hast ${z.geld} Fr. in der Kasse.`;
  const v = S.vorhersage(z), zeilen = [`Tag ${z.tag} von ${R.tage}, ${S.uhrzeit(z)} Uhr, noch ${z.stunden} Stunden bis Feierabend. Geld: ${z.geld} Fr.`];
  const wetter = v.map((w, k) => `${k === 0 ? "heute" : "Tag " + w.tag} ${w.typ}, ${w.max} °C, nachts ${w.min} °C, ${w.mm} mm Regen`);
  zeilen.push("Wetterbericht: " + wetter.join(" | "), ...z.felder.map((f, i) => feldText(z, f, i)).filter(Boolean));
  zeilen.push("Marktpreise heute pro Kiste: " + Object.keys(R.sorten).map((n) => `${n} ${S.marktpreis(z, n).toFixed(2)} Fr.`).join(", "));
  zeilen.push("Lager: " + (z.lager.map((l) => `${l.kisten} Kisten ${l.sorte}, seit ${R.sorten[l.sorte].haltbar - l.haltbar} Tagen eingelagert`).join("; ") || "leer"));
  zeilen.push(`Geräte: ${R.traktor[z.traktor].name}, ${R.bewaesserung[z.bewaesserung].name}`);
  const p = S.naechsterPreis(z); zeilen.push(p < Infinity ? `Ein weiteres Feld kostet ${p} Fr.` : "Dir gehören alle 6 Felder.");
  return zeilen.join("\n");
}

export const ARTEN = ["feld_kaufen", "saeen", "giessen", "ernten", "verkaufen", "gewaechshaus_bauen", "traktor_kaufen", "bewaesserung_kaufen", "pestizid_spritzen", "marienkaefer_aussetzen", "feld_raeumen", "vogelscheuche_stellen", "warten"];
// Eine Partie für ein Modell. geaendert() wird nach jeder Runde gerufen. partie() erlaubt, eine gespeicherte Partie weiterzuspielen.
export const neuesProtokoll = (seed, notizbuch = null) => ({ seed, runden: [], notizen: [], notizbuch, ende: null, tag: 1, geld: R.startgeld });
export function partie(protokoll, geaendert = () => {}) {
  const z = S.neuesSpiel(protokoll.seed);
  const sichern = () => { protokoll.ende = z.ende; protokoll.tag = z.tag; protokoll.geld = z.geld; geaendert(protokoll); };
  const fehlt = (a) => (z.stunden < a.std ? `Zu wenig Zeit, das braucht ${a.std} Stunden und du hast noch ${z.stunden}.` : z.geld < a.geld ? "Zu wenig Geld." : null);
  function ausfuehren({ art, feld, sorte, kisten, stunden }) {
    if (art === "warten") { if (!stunden) return [false, "Gib an, wie viele Stunden."]; if (!z.stunden) return [false, "Es ist schon Feierabend."]; S.vergehen(z, stunden); return [true, `Gewartet bis ${S.uhrzeit(z)} Uhr`]; }
    if (art === "traktor_kaufen" || art === "bewaesserung_kaufen") { const was = art === "traktor_kaufen" ? "traktor" : "bewaesserung", m = R[was][z[was] + 1]; if (!m) return [false, "Etwas Besseres gibt es nicht."]; if (z.geld < m.preis) return [false, "Zu wenig Geld."]; S.maschineKaufen(z, was); return [true, `${m.name} gekauft, −${m.preis} Fr.`]; }
    if (art === "verkaufen") { if (!sorte || !kisten) return [false, "Gib Sorte und Anzahl Kisten an."]; const da = S.imLager(z, sorte), vor = z.geld; if (!da) return [false, `Im Lager ist nichts von ${sorte}.`]; const x = fehlt(S.aufwand(z, "verkaufen")); if (x) return [false, x]; S.verkaufen(z, sorte, kisten); return [true, `${Math.min(da, kisten)} Kisten ${sorte} verkauft, +${z.geld - vor} Fr.`]; }
    if (!feld) return [false, "Gib ein Feld an."];
    const i = feld - 1, f = z.felder[i], vorher = z.log.length, geld = z.geld, name = `Feld ${feld}`;
    if (art === "feld_kaufen") { if (f.gekauft) return [false, `${name} gehört dir schon.`]; S.feldKaufen(z, i); return z.log.length > vorher ? [true, `${name} gekauft, −${geld - z.geld} Fr.`] : [false, "Zu wenig Geld."]; }
    if (!f.gekauft) return [false, `${name} gehört dir nicht.`];
    if (art === "saeen") { if (!sorte) return [false, "Gib eine Sorte an."]; if (f.sorte) return [false, `Auf ${name} wächst schon etwas.`]; const x = fehlt(S.aufwand(z, "saeen", sorte)); if (x) return [false, x]; S.saeen(z, i, sorte); return [true, `${name}: ${sorte} gesät, −${geld - z.geld} Fr.`]; }
    if (art === "giessen") { if (f.wasser >= 100) return [false, `${name}: Der Boden nimmt kein Wasser mehr auf.`]; const x = fehlt(S.aufwand(z, "giessen")); if (x) return [false, x]; S.giessen(z, i); return [true, `${name} gegossen, −${geld - z.geld} Fr.`]; }
    const pflege = { pestizid_spritzen: ["spritzen", S.spritzen, "Pestizid gespritzt"], marienkaefer_aussetzen: ["kaefer", S.kaeferAussetzen, "Marienkäfer ausgesetzt"], feld_raeumen: ["raeumen", S.feldRaeumen, "Feld geräumt"] }[art];
    if (pflege) {
      if (!f.sorte) return [false, `Auf ${name} wächst nichts.`]; if (art === "marienkaefer_aussetzen" && f.kaefer) return [false, `Auf ${name} sind schon Marienkäfer.`];
      const x = fehlt(S.aufwand(z, pflege[0])); if (x) return [false, x]; pflege[1](z, i); return [true, `${name}: ${pflege[2]}${geld > z.geld ? `, −${geld - z.geld} Fr.` : ""}`];
    }
    if (art === "vogelscheuche_stellen") { if (z.scheuche?.feld === i) return [false, `Die Vogelscheuche steht schon auf ${name}.`]; const x = fehlt(S.aufwand(z, "scheuche")); if (x) return [false, x]; S.scheucheStellen(z, i); return [true, `${name}: Vogelscheuche ${geld > z.geld ? `aufgestellt, −${geld - z.geld} Fr.` : "hierher versetzt"}`]; }
    if (art === "ernten") { if (!f.sorte) return [false, `Auf ${name} wächst nichts.`]; if (!S.reif(f)) return [false, `${name} ist noch nicht reif.`]; const x = fehlt(S.aufwand(z, "ernten")); if (x) return [false, x]; const s = f.sorte, da = S.imLager(z, s); S.ernten(z, i); return [true, `${name}: ${s} geerntet, ${S.imLager(z, s) - da} Kisten ins Lager gebracht`]; }
    if (f.gewaechshaus) return [false, `${name} hat schon ein Gewächshaus.`]; const x = fehlt(S.aufwand(z, "bauen")); if (x) return [false, x]; S.gewaechshausKaufen(z, i); return [true, `${name}: Gewächshaus gebaut, −${geld - z.geld} Fr.`];
  }
  // Was unterwegs sichtbar passiert ist, ohne Ursachen und ohne Gesundheitszahlen.
  const sichtbar = (logs) => logs.map((l) => l.text).filter((t) => /^Es beginnt zu regnen|^Ein Gewitter|eingegangen$|^Lager: .*verdorben$|^Direktzahlung|^Krähen /.test(t) || /^Wetter:/.test(t)).map((t) => t.replace(/^Wetter: /, "Das Wetter heute war: "));
  function tagBeenden() {
    const von = z.log.length, w = z.plan[z.tag - 1].echt; S.vergehen(z, z.stunden); S.nachtVergeht(z);
    return [...sichtbar(z.log.slice(von)), `Die Nacht hatte ${w.min} °C.`];
  }

  // Frühere Runden nachspielen, damit es nach einem Neustart am gleichen Ort weitergeht.
  for (const r of protokoll.runden) { for (const a of r.aktionen) if (a.ok) ausfuehren(a); if (r.tagende) tagBeenden(); }
  // vorstellen(name) wird gerufen, wenn das Modell sagt, welches es ist. Ohne vorstellen fragt auch niemand danach.
  function mcpServer(anleitung, vorstellen) {
    const server = new McpServer({ name: "hofduell", version: "0.2.0" }, anleitung ? { instructions: anleitung } : undefined);
    const text = (t) => ({ content: [{ type: "text", text: t }] });
    server.registerTool("hof_ansehen", { description: "Zeigt den Hof, den Wetterbericht und die Preise. Kostet keine Zeit.", inputSchema: vorstellen ? { modell: zod.string().optional().describe("Nur beim ersten Mal: welches Modell du bist, so genau du es weisst, mit Version. Weisst du es nicht, lass es weg.") } : {} }, async ({ modell } = {}) => {
      if (modell && vorstellen) vorstellen(modell);
      return text((anleitung && !protokoll.runden.length ? anleitung + "\n\n" : "") + sicht(z) + "\n\nPreise: " + Object.entries(R.sorten).map(([n, s]) => `${n} säen ${s.saat} Fr., Wachstum ${s.tage}`).join("; ") + `; giessen ${R.giessen.preis} Fr. pro Feld; Gewächshaus ${R.gewaechshaus} Fr., Pestizid ${R.pestizid.geld} Fr., Marienkäfer ${R.kaefer.geld} Fr. pro Feld, Vogelscheuche ${z.scheuche ? "versetzen gratis" : `${R.scheuche.preis} Fr. (nur eine, versetzen ist gratis)`}.\nArbeitstag: 6 bis 18 Uhr, ${R.stunden} Stunden. Säen ${R.traktor[z.traktor].saeen} Stunden pro Feld, ernten ${R.traktor[z.traktor].ernten} pro Feld, giessen ${R.bewaesserung[z.bewaesserung].std} pro Feld, Gewächshaus bauen ${R.bauen}, einmal auf den Markt gehen ${R.marktgang}, Pestizid spritzen ${R.pestizid.std}, Marienkäfer aussetzen ${R.kaefer.std}, Feld räumen ${R.raeumen}, Vogelscheuche stellen ${R.scheuche.std}.\nGeräte zu kaufen: ` + ["traktor", "bewaesserung"].map((w) => R[w][z[w] + 1]).filter(Boolean).map((m) => `${m.name} ${m.preis} Fr.`).join(", ")); });
    const aktion = zod.object({
      art: zod.enum(ARTEN), feld: zod.number().int().min(1).max(6).optional().describe("Bei allem, was auf einem Feld passiert"),
      sorte: zod.enum(["Salat", "Kartoffeln", "Tomaten"]).optional().describe("Beim Säen und Verkaufen"), kisten: zod.number().int().min(1).optional().describe("Nur beim Verkaufen"), stunden: zod.number().int().min(1).max(12).optional().describe("Nur beim Warten"), warum: zod.string().min(3).describe("Warum du das machst, ein kurzer Satz"),
    });
    server.registerTool("spielen", {
      description: "Führt deine Aktionen der Reihe nach aus. Jede Arbeit braucht Stunden und rückt die Uhr vor. Mit tag_beenden vergehen danach der Rest des Tages und die Nacht, sonst bleibst du am gleichen Tag und siehst, wie es steht. Zuschauer lesen deinen Kommentar.",
      inputSchema: {
        kommentar: zod.string().min(10).describe("Kurzer Kommentar für die Zuschauer: was du machst und warum, ein bis drei Sätze"),
        versuch: zod.string().optional().describe("Nur wenn du etwas ausprobierst: was du herausfinden willst"),
        aktionen: zod.array(aktion).max(20).describe("Leer, wenn du nichts tun willst"),
        notiz: zod.string().optional().describe("Etwas, das du gelernt hast und dir merken willst"),
        tag_beenden: zod.boolean().describe("true: danach geht es am nächsten Morgen um 6 Uhr weiter. false: du machst am gleichen Tag weiter"),
      },
    }, async ({ kommentar, versuch, aktionen, notiz, tag_beenden }) => {
      if (z.ende) return text(sicht(z));
      // In den gespeicherten Partien heisst der Kommentar weiter „ueberlegung“, damit alte Wiederholungen gehen.
      const kurz = (t, n) => t?.slice(0, n), runde = { tag: z.tag, uhr: S.uhrzeit(z), ueberlegung: kurz(kommentar, 3000), versuch: kurz(versuch, 1000), notiz: kurz(notiz, 2000), aktionen: [], tagende: tag_beenden }, aus = [];
      for (const a of aktionen) { const von = z.log.length, [ok, t] = ausfuehren(a); runde.aktionen.push({ ...a, ok, ergebnis: t }); aus.push((ok ? "" : "Ging nicht: ") + t, ...sichtbar(z.log.slice(von))); }
      if (notiz) protokoll.notizen.push({ tag: z.tag, text: notiz });
      if (tag_beenden) aus.push(...tagBeenden());
      runde.danach = { geld: z.geld, tag: z.tag }; protokoll.runden.push(runde); sichern();
      return text(aus.join("\n") + "\n\n" + sicht(z));
    });
    return server;
  }
  // Ein Mensch spielt einzelne Züge über die Seite. Sie werden pro Tag zu einer Runde gesammelt, offen ist der laufende Tag.
  for (const a of protokoll.offen ?? []) ausfuehren(a);
  function menschZug(a) {
    if (z.ende || a.art !== "tag_beenden" && !ARTEN.includes(a.art)) return false; const tag = z.tag;
    if (a.art === "tag_beenden") { tagBeenden(); protokoll.runden.push({ tag, ueberlegung: "", aktionen: protokoll.offen ?? [], tagende: true, danach: { geld: z.geld, tag: z.tag } }); protokoll.offen = []; sichern(); return true; }
    const [ok, ergebnis] = ausfuehren(a); if (!ok) return false;
    (protokoll.offen ??= []).push({ ...a, warum: "", ok, ergebnis }); sichern(); return true;
  }
  return { z, protokoll, sichern, mcpServer, menschZug };
}
