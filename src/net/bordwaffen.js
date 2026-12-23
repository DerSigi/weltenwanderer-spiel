// Bordwaffen auf dem Server: Panzerung, Vorrat, Granaten der Panzerkanone und Explosionen.
// Kanone: Der Fahrer meldet `bordschuss {f, p, r}` (Mündung, Richtung), der Server rechnet Flug und Einschlag und schickt `granate {id, f, p, v}` und `einschlag {id, p}`.
// Turm-MG und Bordkanonen treffen wie Handwaffen beim Schützen und kommen als `shot`, `hit` und `fztreffer` mit w = Kennung aus BORDWAFFEN.
import { Vector3 } from 'three';
import { WORLD_SIZE, WATER_LEVEL } from '../world/terrain.js';
import { FAHRZEUGE, BORDWAFFEN, muendung, strahlTreffer, insFahrzeug } from '../game/fahrphysik.js';
import { schaden, meldeVorrat } from './fahrbetrieb.js';

const _a = new Vector3(), _b = new Vector3(), luft = new Set(['bus']);
/** Bordwaffe, die dieser Spieler gerade bedient: { f, d, w, id } oder null. */
export function bordwaffe(game, p) { const f = p.sitz && game.fz.get(p.sitz.f), s = f && !f.wrack && FAHRZEUGE[f.a].sitze[p.sitz.i]; return s?.waffe ? { f, d: FAHRZEUGE[f.a], id: s.waffe, w: BORDWAFFEN[s.waffe] } : null; }
/** Sitzt unter Panzerung: Kugeln und Splitter von außen erreichen ihn nicht, bis der Panzer zerstört ist. */
export const geschuetzt = (game, v) => { const f = v.sitz && game.fz.get(v.sitz.f); return !!f && !f.wrack && !!FAHRZEUGE[f.a].sitze[v.sitz.i].dicht; };
/** Schaden, der durch das Blech kommt. von = [x, y, z] des Schützen: hinten ist die Panzerung am dünnsten. */
export function durchschlag(f, dmg, von, w) {
  const P = FAHRZEUGE[f.a].panzerung; if (!P || w === 'kanone') return dmg; let k = P.seite;
  if (von) { const q = insFahrzeug(f.z, von[0] - f.z.x, von[1] - f.z.y, von[2] - f.z.z), l = Math.hypot(q.x, q.z) || 1; k = -q.z / l > 0.7 ? P.vorn : q.z / l > 0.7 ? P.hinten : P.seite; }
  return dmg * k * (BORDWAFFEN[w]?.durch || 1);
}
const verfeindet = (game, f, team) => !f.s.some(id => id && game.players.get(id)?.team === team);

/** Kanone abfeuern. p, r = Mündung und Richtung in der Welt. Gibt false zurück, wenn sie noch lädt oder leer ist. */
export function feuern(game, p, ort = null, richtung = null) {
  const b = bordwaffe(game, p), jetzt = game.now(); if (!b || !b.w.fall || !p.alive || p.down || (game.phase !== 'match' && game.phase !== 'lobby')) return false; const { f, w } = b;
  if (jetzt - (f.schussT || -1e9) < w.takt * 1000 - 150 || !(f.mun > 0)) return false;
  const m = muendung(f.a, f.z), ok = (l) => Array.isArray(l) && l.length === 3 && l.every(Number.isFinite), l = ok(richtung) ? Math.hypot(...richtung) : 0;
  if (ok(ort) && Math.hypot(ort[0] - m.p.x, ort[1] - m.p.y, ort[2] - m.p.z) < 6) m.p = { x: ort[0], y: ort[1], z: ort[2] }; if (l > 0.5) m.r = { x: richtung[0] / l, y: richtung[1] / l, z: richtung[2] / l };
  f.schussT = jetzt; f.mun--; p.schussT = jetzt; const g = { id: game.granatNr = (game.granatNr || 0) + 1, f: f.id, by: p.id, team: p.team, x: m.p.x, y: m.p.y, z: m.p.z, vx: m.r.x * w.v, vy: m.r.y * w.v, vz: m.r.z * w.v, t: 0 };
  (game.granaten ||= []).push(g); const r2 = (v) => +v.toFixed(2); game.broadcast({ t: 'granate', id: g.id, f: f.id, by: p.id, p: [g.x, g.y, g.z].map(r2), v: [g.vx, g.vy, g.vz].map(r2), m: f.mun });
  // Zwischen Drehpunkt und Mündung darf keine Wand stehen: sonst schösse das Rohr durch Mauern
  const z = f.z; _a.set(z.x, z.y + 1.9, z.z); _b.set(g.x, g.y, g.z).sub(_a); const n = _b.length(), h = game.collision?.raycast(_a, _b.divideScalar(n), n); if (h && !h.gelaende) { game.granaten.pop(); explodiere(game, g, [h.point.x, h.point.y, h.point.z], null); } else fliege(game, g, 0.04);
  return true;
}
/** Granate dt Sekunden weiterfliegen lassen. true = noch unterwegs. */
function fliege(game, g, dt) {
  const w = BORDWAFFEN.kanone, l = Math.hypot(g.vx, g.vy, g.vz) * dt; _a.set(g.x, g.y, g.z); _b.set(g.vx, g.vy - w.fall * dt / 2, g.vz).normalize(); let t = l, wen = null, was = false;
  const h = game.collision?.raycast(_a, _b, l); if (h) { t = h.distance; was = true; }
  if (_b.y < 0 && g.y + _b.y * l < WATER_LEVEL && g.y > WATER_LEVEL) { const q = (WATER_LEVEL - g.y) / _b.y; if (q < t) { t = q; was = true; } }
  for (const f of game.fz.values()) { if (f.id === g.f) continue; const q = strahlTreffer(f.a, f.z, _a, _b, t); if (q != null && q <= t) { t = q; wen = f; was = true; } }
  for (const v of game.players.values()) { // Volltreffer auf Personen
    if (!v.alive || !v.state?.p || v.team === g.team || luft.has(v.state.po) || geschuetzt(game, v) || (game.phase === 'match' && !v.inMatch)) continue; const x = v.state.p[0] - g.x, y = v.state.p[1] + 0.9 - g.y, z = v.state.p[2] - g.z, q = Math.max(0, Math.min(t, x * _b.x + y * _b.y + z * _b.z));
    if (Math.hypot(x - _b.x * q, (y - _b.y * q) * 0.55, z - _b.z * q) < 0.55) { t = q; wen = v; was = true; }
  }
  if (was) { explodiere(game, g, [g.x + _b.x * t, g.y + _b.y * t, g.z + _b.z * t], wen); return false; }
  g.x += g.vx * dt; g.y += g.vy * dt - w.fall * dt * dt / 2; g.z += g.vz * dt; g.vy -= w.fall * dt; g.t += dt;
  if (g.t * w.v < w.range && Math.max(Math.abs(g.x), Math.abs(g.z)) < WORLD_SIZE / 2 + 60) return true; explodiere(game, g, [g.x, g.y, g.z], null); return false;
}
function explodiere(game, g, p, wen) {
  g.weg = true; const w = BORDWAFFEN.kanone, by = game.players.get(g.by) || null; game.broadcast({ t: 'einschlag', id: g.id, p: p.map(v => +v.toFixed(2)) });
  for (const f of [...game.fz.values()]) {
    if (f.id === g.f || f.wrack || (game.phase === 'match' && !verfeindet(game, f, g.team))) continue;
    if (f === wen) { schaden(game, f, w.fz, by, 'kanone'); continue; } const d = Math.max(0, Math.hypot(f.z.x - p[0], f.z.y + 0.9 - p[1], f.z.z - p[2]) - 1.5); if (d < w.radius) schaden(game, f, w.fz * 0.3 * (1 - d / w.radius) * (FAHRZEUGE[f.a].panzerung ? 0.3 : 1), by, 'kanone');
  }
  if (game.phase !== 'match') return; const l = Math.hypot(g.vx, g.vy, g.vz) || 1; _a.set(p[0] - g.vx / l * 0.4, p[1] - g.vy / l * 0.4 + 0.15, p[2] - g.vz / l * 0.4);
  for (const v of [...game.players.values()]) {
    if (!v.alive || !v.inMatch || !v.state?.p || v.team === g.team || luft.has(v.state.po) || geschuetzt(game, v)) continue;
    if (v === wen) { game.damage(v, w.direkt, by, 'kanone', false, p); continue; } _b.set(v.state.p[0], v.state.p[1] + 0.9, v.state.p[2]).sub(_a); const d = _b.length(); if (d >= w.radius) continue;
    const wand = d > 0.6 && game.collision?.raycast(_a, _b.divideScalar(d), d - 0.3); game.damage(v, Math.round(w.dmg * (1 - d / w.radius * 0.75) * (wand ? 0.2 : 1)), by, 'kanone', false, p);
  }
}
/** Alle Granaten in der Luft, je Takt aus tickFahrzeuge. */
export function tickGranaten(game, dt) { if (!game.granaten?.length) return; for (const g of [...game.granaten]) for (let k = 0, n = Math.ceil(dt / 0.05); k < n && !g.weg; k++) if (!fliege(game, g, dt / n)) break; game.granaten = game.granaten.filter(g => !g.weg); }

/** Nachrichten vom Client, bevor sie weitergehen. true = erledigt oder ungültig. */
export function bordNachricht(game, p, m) {
  if (m.t === 'bordschuss') { feuern(game, p, m.p, m.r); return true; }
  if ((m.t !== 'shot' && m.t !== 'hit' && m.t !== 'fztreffer') || !Object.hasOwn(BORDWAFFEN, m.w)) { if (m.t !== 'hit') return false; const v = game.players.get(m.target); return !!v && geschuetzt(game, v); }
  const b = bordwaffe(game, p); if (!b || b.id !== m.w || b.w.fall) return true; const { f, w } = b;
  if (m.t === 'shot') { if (w.mun) { if (!(f.mun > 0)) return true; if (--f.mun % 50 === 0) meldeVorrat(game, f); } return false; }
  if (m.t === 'hit') { const v = game.players.get(m.target); if (v && geschuetzt(game, v)) return true; m.dmg = Math.min(w.dmg * 2, +m.dmg || 0); return false; }
  m.dmg = Math.min(w.fz, +m.dmg || 0); return false;
}
