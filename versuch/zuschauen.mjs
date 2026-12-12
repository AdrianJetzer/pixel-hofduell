// Zuschauen bei einer Partie, live oder als Datei.
// Live:  node zuschauen.mjs <protokoll.json> "<Modell>"            (http://localhost:5190)
// Datei: node zuschauen.mjs <protokoll.json> "<Modell>" <ziel.html>
import fs from "node:fs";
import http from "node:http";

const [, , datei, modell, ziel] = process.argv;
const lesen = () => JSON.parse(fs.readFileSync(datei, "utf8"));
function seite(live) {
  const html = fs.readFileSync(new URL("../hof-spielen.html", import.meta.url), "utf8"), ende = html.lastIndexOf("</body>");
  const daten = JSON.stringify({ ...lesen(), modell }).replaceAll("</", "<\\/");
  const skript = `const LIVE = ${live};\nconst PROTOKOLL = ${daten};\n` + fs.readFileSync(new URL("./zuschauen.js", import.meta.url), "utf8");
  return (html.slice(0, ende) + "<script>" + skript + "</script>\n" + html.slice(ende)).replace("<title>Hof</title>", () => `<title>Hof, ${modell}</title>`);
}
if (ziel) fs.writeFileSync(ziel, seite(false));
else http.createServer((anfrage, antwort) => {
  if (anfrage.url === "/protokoll") { antwort.writeHead(200, { "content-type": "application/json", "cache-control": "no-store" }); antwort.end(fs.readFileSync(datei)); }
  else if (anfrage.url === "/") { antwort.writeHead(200, { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" }); antwort.end(seite(true)); }
  else { antwort.writeHead(404); antwort.end(); }
}).listen(5190, "127.0.0.1");
