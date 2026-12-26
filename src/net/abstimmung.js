// Kartenabstimmung nach der Runde: drei andere Karten der Spielart und „Nochmal hier“. Jeder Mensch hat eine Stimme und darf sie ändern, bis es in die Lobby geht.
// Server → Client: `end` trägt wahl { karten: [ids], bis }, danach `wahl` { s: { <Karte>: [Spieler-IDs] } }. Client → Server: `stimme` { k }. Anzeige: src/ui/abstimmung.js.
// Ohne Stimmen bleibt alles, wie der Anführer es eingestellt hat. Hat er für die nächste Runde schon selbst etwas vorgemerkt, gilt das (main.js, vorgemerktesSenden).
import { kartenFuer, mapName } from '../world/terrain.js';
import { modusById } from './modi.js';

const ANDERE = 3;
/** Am Rundenende: Wahl vorbereiten → Feld für `end`, oder null, wenn die Spielart nur eine Karte hat */
export function starteWahl(game, bis, zufall = Math.random) {
  game.wahl = null; const alle = kartenFuer(modusById(game.spielart)).map(m => m.id), andere = alle.filter(id => id !== game.map); if (!andere.length) return null;
  for (let i = andere.length - 1; i > 0; i--) { const j = Math.floor(zufall() * (i + 1)); [andere[i], andere[j]] = [andere[j], andere[i]]; }
  game.wahl = { karten: [...andere.slice(0, ANDERE), game.map], stimmen: new Map() }; return { karten: game.wahl.karten, bis };
}
const stand = (game) => { const s = {}; for (const [id, k] of game.wahl.stimmen) if (game.players.has(id)) (s[k] ||= []).push(id); return s; };
export function stimme(game, p, k) {
  const w = game.wahl; if (!w || game.phase !== 'end' || p.bot || !w.karten.includes(k) || w.stimmen.get(p.id) === k) return;
  w.stimmen.set(p.id, k); game.broadcast({ t: 'wahl', s: stand(game) });
}
/** Zurück in der Lobby: die Karte mit den meisten Stimmen einstellen, bei Gleichstand entscheidet das Los. → Karten-ID oder null */
export function beendeWahl(game, zufall = Math.random) {
  if (!game.wahl) return null; const s = Object.entries(stand(game)), n = s.reduce((a, [, l]) => a + l.length, 0); game.wahl = null; if (!n) return null;
  const hoch = Math.max(...s.map(([, l]) => l.length)), vorn = s.filter(([, l]) => l.length === hoch), id = vorn[Math.floor(zufall() * vorn.length)][0];
  game.zufall = false; if (id !== game.map) game.waehleKarte(id, true); // alle stehen in der Lobby: nur auswählen, geladen wird beim Start
  if (n > 1) game.broadcast({ t: 'toast', text: `Abstimmung: ${mapName(id)}, ${vorn.length > 1 ? 'ausgelost bei Gleichstand' : `${hoch} von ${n} Stimmen`}` });
  return id;
}
