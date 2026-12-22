// Wie viele Leute gerade auf dem Server online sind, alle Lobbys zusammen, nicht nur Freunde. Steht unten rechts in der Lobby.
// Vor dem Beitreten fragt die Seite alle 10 s unter /online nach, danach steht die Zahl in jedem „haus“. Ohne Server (Solo, Tailscale) bleibt die Anzeige unsichtbar.
const TAKT_MS = 10000;

/** server = läuft das Spiel über den Node-Server? */
export function createOnline({ server }) {
  const el = document.getElementById('lbOnline'); let verbunden = false, uhr = 0;
  const zeige = (n) => {
    el.hidden = !Number.isInteger(n); if (el.hidden) return;
    el.classList.toggle('on', n > 0); el.querySelector('span').textContent = n ? `${n} Spieler online` : 'Noch niemand online';
  };
  async function fragen() {
    if (verbunden) return;
    if (!document.hidden) {
      let n = null; try { const r = await fetch('/online', { cache: 'no-store', signal: AbortSignal.timeout(5000) }); if (r.ok) n = (await r.json()).n; } catch (e) {} // Server weg: keine alte Zahl stehen lassen
      if (verbunden) return; zeige(n);
    }
    uhr = setTimeout(fragen, TAKT_MS);
  }
  if (server) fragen();
  return {
    /** Jede Nachricht vom Server, nur „haus“ zählt */
    onNet(m) { if (m.t !== 'haus') return; verbunden = true; clearTimeout(uhr); zeige(m.online); },
    /** Verbindung verloren: wieder nachfragen */
    getrennt() { if (!verbunden) return; verbunden = false; zeige(null); fragen(); },
  };
}
