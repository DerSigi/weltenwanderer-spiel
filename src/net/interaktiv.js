// Server-Seite für Türen, Tore und Glocken: prüft Abstand und Zustand, meldet Änderungen an alle.
// Winden und Seilrutschen laufen wie Laufen und Klettern im Client (die Position kommt ohnehin über „state“).
import { GRIFF_WEITE } from '../world/tueren.js';
import { REICHWEITE } from '../world/geraete.js';
import { heightAt } from '../world/terrain.js';

const TOLERANZ = 1.2, TAKT = 250; // m Zuschlag für die Netzverzögerung, ms zwischen zwei Handgriffen
const luft = new Set(['bus', 'fall', 'glide', 'seil', 'sitz']);

function schalte(game, T, id, zustand, by) { if (T.setze(id, zustand)) game.broadcast({ t: 'tuer', id, z: zustand, by }); }

/** Nachricht „nutze“: { was: 'tuer' | 'glocke' | 'aufzug' | 'ding', id }. */
export function nutze(game, p, msg) {
  const s = p.state, now = game.now(); if (!p.alive || p.down || !s?.p || luft.has(s.po) || now - (p.genutzt || 0) < TAKT) return;
  const id = msg.id | 0, [x, y, z] = s.p; if (![x, y, z].every(Number.isFinite)) return;
  if (msg.was === 'glocke') {
    const g = game.collision?.glocken?.[id]; if (!g || Math.hypot(g[0] - x, g[1] - y, g[2] - z) > 3.5) return;
    p.genutzt = now; game.broadcast({ t: 'glocke', id, by: p.id }); return;
  }
  if (msg.was === 'aufzug') { // Knopf in der Kabine oder an einem Halt; die Fahrt rechnen danach alle selbst aus der Startzeit
    const V = game.collision?.verkehr; if (!V) return; V.aktuell(); const K = V.koerper[id], n = V.wohin(K, x, y, z); if (n < 0) return;
    p.genutzt = now; if (n === K.nach) return; V.schalte(id, n, now); game.broadcast({ t: 'aufzug', id, n, ab: now }); return;
  }
  if (msg.was === 'ding') { // Lichtschalter, Automat, Radio
    const G = game.collision?.geraete; if (!G?.liste[id] || G.abstand(id, x, y, z) > REICHWEITE + TOLERANZ) return;
    p.genutzt = now; const n = G.naechster(id); G.setze(id, n); game.broadcast({ t: 'ding', id, n, by: p.id }); return;
  }
  const T = game.collision?.tueren, t = T?.liste[id]; if (!t || T.griffAbstand(id, x, y, z) > GRIFF_WEITE[t.typ] + TOLERANZ) return;
  p.genutzt = now;
  if (T.zustand[id]) {
    for (const o of game.players.values()) if (o.alive && o.state?.p && T.versperrt(id, ...o.state.p)) { if (!p.bot) game.sendTo(p, { t: 'toast', text: t.typ === 'haus' ? 'Die Tür ist blockiert' : 'Das Tor ist blockiert' }); return; }
    schalte(game, T, id, 0, p.id);
  } else schalte(game, T, id, -T.seite(t, x, z), p.id); // schwingt vom Öffnenden weg
}

/** Bots öffnen geschlossene Türen, auf die sie zulaufen. */
export function botTuer(game, bot, richtung) {
  const T = game.collision?.tueren; if (!T) return;
  const [x, y, z] = bot.state.p, vx = -Math.sin(richtung), vz = -Math.cos(richtung);
  for (const id of T.zelle(x, z) || []) {
    const t = T.liste[id]; if (T.zustand[id] || y < t.y - 1.3 || y > t.y + t.h) continue;
    const dx = t.x - x, dz = t.z - z, d = Math.hypot(dx, dz); if (d > t.b / 2 + 1.3 || dx * vx + dz * vz < d * 0.4) continue;
    schalte(game, T, id, -T.seite(t, x, z), bot.id); return;
  }
}
export function tuerenZu(game) { game.collision?.tueren?.zuruecksetzen(); game.collision?.verkehr?.zuruecksetzen(); game.collision?.geraete?.zuruecksetzen(); }
/** Beute, die auf einem fahrenden Körper fällt, landet darunter: auf dem Gleis, im Schacht oder auf dem Wasser. Sonst hinge sie nach der Abfahrt in der Luft. */
export function beuteHoehe(game, x, y, z) { const C = game.collision; if (!C?.verkehr || !Number.isFinite(+y)) return y; C.verkehr.aktuell(); return C.verkehr.traegt(+x, +y, +z) ? Math.max(C.floorBelow(+x, +y + 0.5, +z, 130) ?? heightAt(+x, +z), 0) : y; }
