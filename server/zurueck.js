// Auf der Zuschau-Seite des Spielservers: ein Weg zurück ins Menü.
{ const b = el("button", "Zum Menü", "zummenue"); b.onclick = () => { location.href = "/"; }; $("spalte").append(b); document.head.append(Object.assign(el("style"), { textContent: ".zummenue { text-align: center; }" })); }
SCHLUSSWAHL.unshift(["Zum Highscore", () => { location.href = `/highscore#${location.pathname.split("/")[2]}`; }]);
