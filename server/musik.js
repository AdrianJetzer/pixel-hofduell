// Musik auf allen Seiten des Spielservers: die Stücke aus music/ der Reihe nach im Kreis, mit einem Knopf zum Ausschalten.
// Im Menü läuft sie ohne Unterbruch. Lädt der Browser eine neue Seite, geht es an der gleichen Stelle weiter, sanft eingeblendet. Spielt ein anderer Tab, schweigt dieser.
if (MUSIK.length) {
  const lies = (wo, k) => { try { return wo.getItem(k); } catch { return null; } }, schreib = (wo, k, w) => { try { wo.setItem(k, w); } catch { /* dann eben ohne merken */ } };
  const ton = new Audio(), funk = "BroadcastChannel" in window ? new BroadcastChannel("hof-musik") : null, ich = String(Math.random());
  let an = lies(localStorage, "hof-musik") !== "aus", fremd = false, gesperrt = false, stueck = 0, fehler = 0;
  const [nr0, stelle] = (lies(sessionStorage, "hof-musikstelle") ?? "0 0").split(" ").map(Number); stueck = nr0 < MUSIK.length ? nr0 : 0;
  const LAUT = .35; ton.volume = stelle > 0 ? 0 : LAUT; ton.preload = "auto";
  const einblenden = () => { const t0 = performance.now(), takt = setInterval(() => { ton.volume = Math.min(LAUT, LAUT * (performance.now() - t0) / 700); if (ton.volume >= LAUT) clearInterval(takt); }, 30); };
  const laden = (nr, ab = 0) => { stueck = nr % MUSIK.length; ton.src = `/music/${encodeURIComponent(MUSIK[stueck])}`; if (ab > 0) ton.addEventListener("loadedmetadata", () => { ton.currentTime = ab; }, { once: true }); };
  const soll = () => an && !fremd && !document.hidden;
  async function spielen() {
    if (!soll()) { ton.pause(); return; }
    try { await ton.play(); gesperrt = false; funk?.postMessage(ich); } catch (e) { if (e.name === "NotAllowedError") gesperrt = true; }
    zeigeKnopf();
  }
  // Nach dem Laden einer Seite erlauben Browser Ton oft erst nach einem Klick oder Tastendruck, egal wo. Der Noten-Knopf kümmert sich selbst darum.
  for (const art of ["click", "keydown"]) addEventListener(art, (e) => { if (gesperrt && !knopf.contains(e.target)) spielen(); }, true);
  ton.onended = () => { laden(stueck + 1); spielen(); };
  ton.onplaying = () => { fehler = 0; if (!ton.volume) einblenden(); };
  ton.onerror = () => { if (++fehler < MUSIK.length) { laden(stueck + 1); spielen(); } }; // Ein kaputtes Stück wird übersprungen.
  if (funk) funk.onmessage = (e) => { if (e.data !== ich) { fremd = true; ton.pause(); zeigeKnopf(); } };
  document.addEventListener("visibilitychange", () => { if (!document.hidden) fremd = false; spielen(); });
  const merkeStelle = () => schreib(sessionStorage, "hof-musikstelle", `${stueck} ${ton.currentTime.toFixed(1)}`); addEventListener("pagehide", merkeStelle); setInterval(merkeStelle, 2000);

  const knopf = document.createElement("button"); knopf.className = "musikknopf"; knopf.type = "button";
  knopf.innerHTML = '<svg viewBox="0 0 16 16" width="26" height="26" shape-rendering="crispEdges" aria-hidden="true"><path d="M5 2h9v9h-1v1h-4v-3h3V5H7v7H6v1H2v-3h3z" fill="#33223b"/><path class="strich" d="M1 1h2v1h1v1h1v1h1v1h1v1h1v1h1v1h1v1h1v1h1v1h1v1h1v1h1v2h-2v-1h-1v-1h-1v-1h-1v-1h-1v-1H9v-1H8V9H7V8H6V7H5V6H4V5H3V4H2V3H1z" fill="#d8352c"/></svg>';
  // Durchgestrichen heisst: ausgeschaltet, oder ein anderer Tab spielt. Hält nur der Browser den Ton zurück, bleibt die Note normal und daneben steht „Klick für Musik“, bis jemand irgendwo klickt.
  const still = () => !an || fremd, wartet = () => !still() && gesperrt;
  const zeigeKnopf = () => { knopf.classList.toggle("aus", still()); knopf.classList.toggle("wartet", wartet()); knopf.title = wartet() ? "Musik ist eingeschaltet. Der Browser spielt sie nach dem ersten Klick." : still() ? "Musik einschalten" : "Musik ausschalten"; knopf.setAttribute("aria-label", knopf.title); };
  knopf.onclick = () => { an = still() || wartet(); fremd = false; schreib(localStorage, "hof-musik", an ? "an" : "aus"); zeigeKnopf(); spielen(); };
  const stil = document.createElement("style"); stil.textContent = ".musikknopf, .pixel .musikknopf { position: fixed; right: 12px; bottom: 12px; z-index: 24; width: 44px; height: 44px; padding: 0; display: grid; place-items: center; background: #e9b872; border: 3px solid #33223b; border-radius: 0; box-shadow: inset 0 2px 0 #f9dca6, inset 0 -3px 0 #c4864a; cursor: pointer; } .musikknopf .strich { display: none; } .musikknopf.aus .strich { display: block; } .musikknopf.aus path:first-child { opacity: .5; } .musikknopf.wartet::after { content: 'Klick für Musik'; position: absolute; right: 50px; top: 50%; transform: translateY(-50%); padding: 5px 9px; white-space: nowrap; font: bold 13px ui-monospace, Menlo, Consolas, monospace; color: #33223b; background: #f9ecc8; border: 3px solid #33223b; }";
  document.head.append(stil); document.body.append(knopf); zeigeKnopf(); laden(stueck, stelle); spielen();
  window.hofMusik = { ton, stand: () => ({ stueck, an, fremd, gesperrt, zeit: ton.currentTime, laeuft: !ton.paused }) };
}
