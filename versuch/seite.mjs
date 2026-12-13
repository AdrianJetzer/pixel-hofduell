// Baut die Zuschau-Seite: das Spiel plus Protokoll plus zuschauen.js. live: Es kommen noch Runden dazu.
import fs from "node:fs";
const lesen = (n) => fs.readFileSync(new URL(n, import.meta.url), "utf8");
export function einfuegen(skript, titel) {
  const html = lesen("../hof-spielen.html"), ende = html.lastIndexOf("</body>"), sicher = titel.replace(/[<>&]/g, "");
  return (html.slice(0, ende) + "<script>" + skript + "</script>\n" + html.slice(ende)).replace("<title>Pixel Hofduell</title>", () => `<title>${sicher}</title>`);
}
// Daten in einem Skript: Nichts darin darf das Skript vorzeitig beenden.
export const alsDaten = (d) => JSON.stringify(d).replaceAll("<", "\\u003c").replaceAll("\u2028", "\\u2028").replaceAll("\u2029", "\\u2029");
export const zuschauSeite = (protokoll, modell, live, zusatz = "") => einfuegen(`const LIVE = ${live};\nconst PROTOKOLL = ${alsDaten({ ...protokoll, modell })};\n${lesen("./zuschauen.js")}\n${zusatz}`, `${modell} · Pixel Hofduell`);
