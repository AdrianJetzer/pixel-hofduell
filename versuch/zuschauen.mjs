// Zuschauen bei einer Partie, live oder als Datei.
// Live:  node zuschauen.mjs <protokoll.json> "<Modell>"            (http://localhost:5190)
// Datei: node zuschauen.mjs <protokoll.json> "<Modell>" <ziel.html>
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { zuschauSeite } from "./seite.mjs";

const [, , datei, standardname, ziel] = process.argv;
// Steht neben dem Protokoll ein modell.txt, gilt dieser Name.
const name = () => { try { return fs.readFileSync(path.join(path.dirname(datei), "modell.txt"), "utf8").trim(); } catch { return standardname; } };
const lesen = () => JSON.parse(fs.readFileSync(datei, "utf8"));
const seite = (live) => zuschauSeite(lesen(), name(), live);
if (ziel) fs.writeFileSync(ziel, seite(false));
else http.createServer((anfrage, antwort) => {
  if (anfrage.url === "/protokoll") { antwort.writeHead(200, { "content-type": "application/json", "cache-control": "no-store" }); antwort.end(fs.readFileSync(datei)); }
  else if (anfrage.url === "/") { antwort.writeHead(200, { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" }); antwort.end(seite(true)); }
  else { antwort.writeHead(404); antwort.end(); }
}).listen(5190, "127.0.0.1");
