// Kleiner MCP-Server für Versuche: Ein Modell spielt eine Partie über Stdio.
// Aufruf: node hof-mcp.mjs <protokoll.json> [seed] [notizbuch.txt]
// Das Notizbuch kommt nur ins Protokoll, damit Zuschauer es sehen. Das Modell bekommt es mit dem Auftrag.
import fs from "node:fs";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { neuesProtokoll, partie } from "../server/kern.mjs";

const [, , protokollDatei, seed = "1", notizbuch] = process.argv;
const spiel = partie(neuesProtokoll(Number(seed), notizbuch ? fs.readFileSync(notizbuch, "utf8").trim() : null), (p) => fs.writeFileSync(protokollDatei, JSON.stringify(p, null, 1)));
spiel.sichern();
await spiel.mcpServer().connect(new StdioServerTransport());
