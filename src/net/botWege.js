// Fortbewegung der Bots im Battle Royale: zu einem Ort gehen (offene Karten über wegsuche.js, Eisenhafen über navnetz.js), über
// Kanten springen, von Dächern herunterkommen, sich mit Wurfanker und Sprungplatte bewegen, Seilwinden und Seilrutschen fahren.
import { Vector3 } from 'three';
import { heightAt } from '../world/terrain.js';
import { SEIL_HANG, seilHoehe } from '../world/interaktiv.js';
import { botTuer } from './interaktiv.js';
import { wegsuche } from './wegsuche.js';

export const TEMPO = { schleichen: 2, gehen: 2.9, laufen: 4.7, sprinten: 6.6 };
export const flach = (a, b) => Math.hypot(a[0] - b[0], a[2] - b[2]);
const richtung = (a, b) => Math.atan2(a[0] - b[0], a[2] - b[2]), v = new Vector3(), d = new Vector3();

// Suche eine freie Richtung vor dem Spieler. Kleine Schritte vermeiden das
// Durchqueren schmaler Wände selbst bei niedriger Server-Frequenz.
export function walk(pos, angle, dist, col, ai, genau = false) {
  const [x, y, z] = pos;
  for (const turn of genau ? [0, 0.3, -0.3] : [0, .48, -.48, 1, -1, 1.56, -1.56, 2.1]) {
    const a = angle + turn * ai.turn;
    const px = x - Math.sin(a) * dist, pz = z - Math.cos(a) * dist;
    const ground = heightAt(px, pz);
    const floor = col.floorBelow(px, y + .42, pz, 1.12);
    const py = Math.max(ground, floor ?? -Infinity);
    if (py < -.5 || Math.abs(py - y) > .62) continue;
    // Kapsel ab Stufenhöhe: Schwellen und Stufen halten nicht auf (Bots kommen so durch Haustüren)
    const hit = col.capsule(v.set(px, py + .45, pz), 1.36, .36);
    if (Math.hypot(hit.dx, hit.dz) > .04 || Math.abs(hit.dy) > .04) continue;
    pos[0] = px; pos[1] = py; pos[2] = pz;
    return true;
  }
  ai.turn *= -1;
  return false;
}
/** In eine Richtung gehen, ohne Ziel (Ausweichen im Gefecht). Gibt zurück, ob es voranging. */
export function treib(game, bot, winkel, tempo, dt) {
  let rest = Math.min(1.1, dt * tempo * mult(bot)), ging = false; botTuer(game, bot, winkel);
  while (rest > 0.02) { const m = Math.min(0.31, rest); if (!walk(bot.state.p, winkel, m, game.collision, bot.ai)) break; rest -= m; ging = true; }
  return ging;
}
const mult = (bot) => (bot.ai.tempo || 1) * (bot.hp < 30 ? 0.85 : 1);

// ---------- In der Luft: Sprünge, Wurfanker, Sprungplatte ----------
/** Bogen von hier nach ziel, wenn die Bahn frei ist. hoch = Scheitel über der Geraden. */
export function springen(game, bot, ziel, hoch = 0.9, tempo = 6) {
  const { ai, state: s } = bot, a = s.p.slice(), n = 6, col = game.collision, L = flach(a, ziel), ort = (k) => [a[0] + (ziel[0] - a[0]) * k, a[1] + (ziel[1] - a[1]) * k + 4 * hoch * k * (1 - k), a[2] + (ziel[2] - a[2]) * k];
  let alt = a; for (let i = 1; i <= n; i++) { const p = ort(i / n); for (const h of [0.5, 1.5]) { v.set(alt[0], alt[1] + h, alt[2]); d.set(p[0] - alt[0], p[1] - alt[1], p[2] - alt[2]); const l = d.length(); if (l > 0.01 && col.raycast(v, d.divideScalar(l), l)) return false; } alt = p; }
  const r = col.capsule(v.set(ziel[0], ziel[1] + 0.45, ziel[2]), 1.36, 0.34); if (Math.hypot(r.dx, r.dz) > 0.06) return false;
  ai.bogen = { a, b: ziel.slice(), hoch, k: 0, dauer: Math.max(0.35, L / tempo, 2 * Math.sqrt(2 * hoch / 20), a[1] - ziel[1] > 1 ? Math.sqrt(2 * (a[1] - ziel[1]) / 20) : 0) }; return true;
}
/** Laufenden Sprung oder Seilfahrt weiterbewegen. true, solange der Bot damit beschäftigt ist. */
export function unterwegs(game, bot, dt) {
  const { ai, state: s } = bot; s.lu = 0;
  if (ai.bogen) {
    const o = ai.bogen; o.k = Math.min(1, o.k + dt / o.dauer); s.p = [0, 1, 2].map(i => o.a[i] + (o.b[i] - o.a[i]) * o.k + (i === 1 ? 4 * o.hoch * o.k * (1 - o.k) : 0)); s.lu = 1; if (s.po !== 'aim') s.po = 'run';
    if (o.k >= 1) { ai.bogen = null; s.lu = 0; } return true;
  }
  const f = ai.seil; if (!f) return false;
  let rest = f.tempo[f.i] * dt; s.po = 'seil';
  while (rest > 0 && f.i < f.weg.length - 1) { const a = s.p, b = f.weg[f.i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), m = Math.min(1, rest / (l || 1e-6)); if (flach(a, b) > 0.05) s.y = richtung(a, b); s.p = a.map((q, i) => q + (b[i] - q) * m); rest -= l; if (m >= 1) f.i++; }
  if (f.i >= f.weg.length - 1) { ai.seil = null; s.po = 'idle'; s.p[1] = Math.max(heightAt(s.p[0], s.p[2]), game.collision.floorBelow(s.p[0], s.p[1] + 0.6, s.p[2], 3) ?? -9); ai.gang = null; }
  return true;
}
/** Seilwinde hinauf oder hinab, dieselbe Bahn wie beim Menschen (interaktivClient.js). */
export function winde(bot, w, hoch) {
  const x = w.oben[0] + w.dx * 0.3, z = w.oben[2] + w.dz * 0.3, y = w.aus[1] + 1.2, drin = [w.aus[0], y, w.aus[2]], oben = [x, y, z];
  bot.ai.seil = { i: 0, weg: [bot.state.p.slice(), ...(hoch ? [[x, w.fuss + 0.25, z], oben, drin, w.aus] : [drin, oben, [x, w.fuss + 0.1, z]])], tempo: hoch ? [3, 5.5, 3.5, 5] : [3.5, 3.5, 7] };
}
/** Seilrutsche hinunter. */
export function rutsche(bot, s) {
  const seil = []; for (let i = 0; i <= 12; i++) { const k = (0.4 + (s.len - 1.8) * i / 12) / s.len; seil.push([s.a[0] + s.dx * s.len * k, seilHoehe(s, k) - SEIL_HANG, s.a[2] + s.dz * s.len * k]); }
  const weg = [bot.state.p.slice(), [s.oben[0], s.oben[1] + 1.25, s.oben[2]], [s.a[0], s.oben[1] + 1.2, s.a[2]], ...seil]; bot.ai.seil = { i: 0, weg, tempo: weg.map((_, i) => i < 2 ? 3.5 : i === 2 ? 4 : 13) };
}

// ---------- Zu einem Ort gehen ----------
/** Einen Schritt auf t zu, höchstens strecke Meter. 'da', 'geht' oder 'fest'. */
function schritt(game, bot, t, strecke, eng = 0.3) {
  const { ai, state: s } = bot; let rest = strecke;
  while (rest > 0.02) {
    const L = flach(s.p, t); if (L < eng) return 'da';
    if (Math.abs(t[1] - s.p[1]) > 0.62 && L < 1.7) { const a = richtung(s.p, t); if (walk(s.p, a, Math.min(0.31, rest, L), game.collision, ai, true)) { s.y = a; rest -= 0.31; continue; } return springen(game, bot, t, t[1] > s.p[1] ? t[1] - s.p[1] + 0.35 : 0.25, 4.5) ? 'geht' : 'fest'; } // Hang, sonst Absatz hinauf oder hinunter
    const a = richtung(s.p, t); botTuer(game, bot, a); const m = Math.min(0.31, rest, L); if (!walk(s.p, a, m, game.collision, ai)) return L < 2.4 && Math.abs(t[1] - s.p[1]) < 1.1 && springen(game, bot, t, 1.1, 4.5) ? 'geht' : 'fest'; s.y = a; rest -= m; // Geländer oder Zaun davor: hinüberspringen
  }
  return 'geht';
}
/**
 * Zum Ort ziel ([x, y, z]) gehen. tempo in m/s, nah = Abstand, der genügt.
 * Rückgabe: 'da', 'geht' oder 'nein' (kein Weg; der Aufrufer soll sich etwas anderes suchen).
 */
export function gehen(game, bot, ziel, now, dt, { tempo = TEMPO.laufen, nah = 1, meide = null } = {}) {
  const { ai, state: s } = bot, N = game.collision.navi, W = wegsuche(game.collision), L = flach(s.p, ziel); let g = ai.gang;
  if (L <= nah && Math.abs(s.p[1] - ziel[1]) < 1.6) { s.po = 'idle'; ai.gang = null; return 'da'; }
  if (!g || flach(g.ziel, ziel) > Math.max(1.5, L * 0.12) || Math.abs(g.ziel[1] - ziel[1]) > 1.5) { if (g?.suche) g.suche.aus = true; g = ai.gang = { ziel: ziel.slice(), weg: null, i: 0, suche: null, grob: null, gi: 0, teil: null, prob: 0, mp: s.p.slice(), mt: now, stadt: null }; }
  // Bot-weit gezählt, denn das Ziel wechselt vielleicht ständig: lange nicht vom Fleck gekommen? Dann irgendwie freikommen.
  const st = ai.stelle || (ai.stelle = { p: s.p.slice(), t: now, n: 0 }); if (flach(st.p, s.p) + Math.abs(st.p[1] - s.p[1]) > 1.2 || now - st.zuletzt > 1500) { st.p = s.p.slice(); st.t = now; st.n = 0; }
  if (!st.kreis || flach(st.kreis, s.p) > 8 || L < 10 || now - st.zuletzt > 1500) { st.kreis = s.p.slice(); st.seit = now; } st.zuletzt = now;
  if (now - st.seit > 10000) { st.seit = now - 6000; if (s.p[1] < 1.5) for (let i = 0; i < 8; i++) if (heightAt(s.p[0] + Math.cos(i * .785) * 4, s.p[2] + Math.sin(i * .785) * 4) < -0.8) { ai.wasserBis = now + 25000; ai.wasserAb = now + 3000; } if (befreien(game, bot, ziel, 4)) return 'geht'; } // läuft nur im Kreis (Podest mit Geländer, Hof): hinüberspringen
  if (now - st.t > 3500) { st.t = now - 1500; if (befreien(game, bot, ziel, st.n++)) return 'geht'; }
  if (ai.wasserBis > now && now > ai.wasserAb && heightAt(s.p[0], s.p[2]) > -0.3) ai.wasserBis = 0; // Strand erreicht
  if (s.p[1] < -0.55 && heightAt(s.p[0], s.p[2]) < -0.5 || ai.wasserBis > now && s.p[1] < 1.5) return schwimmen(game, bot, ziel, dt);
  if (g.nein > now) { s.po = 'idle'; return 'nein'; }
  const strecke = Math.min(1.1, dt * tempo * mult(bot)); s.po = tempo > 3 ? 'run' : tempo > 2.2 ? 'walk' : 'crouchWalk';
  // Kommt er voran?
  if (now - g.mt > 1300) {
    const weit = flach(s.p, g.mp) + Math.abs(s.p[1] - g.mp[1]); g.mt = now; g.mp = s.p.slice();
    if (weit < 0.7) { g.prob++; merkeEnge(bot, g, now); g.weg = null; g.eng = true; if (g.prob > 1) huepfen(game, bot, g.teil || ziel); if (g.prob > 6) { g.nein = now + 3000; return 'nein'; } } else if (weit > 3) g.prob = Math.max(0, g.prob - 1);
  }
  if (N && (L > 6 || Math.abs(ziel[1] - s.p[1]) > 1.3 || g.stadt || !g.netz && L > 2 && (g.prob || g.fehl || g.suche?.zahl > 400))) { // Stadt: auf dem Netz bis zum nächsten Punkt am Ziel, der Rest wie draußen
    const r = stadtweg(game, bot, g, ziel, strecke, N); if (r !== 'da') return r === 'nein' ? (g.nein = now + 3000, r) : r; g.stadt = null; g.netz = true; g.weg = null; if (g.suche) { g.suche.aus = true; g.suche = null; }
  }
  // Grobe Richtung für weite Wege
  if (!N && !g.grob && L > 42) { if ((game.grobRest ??= 3) <= 0) { if (schritt(game, bot, ziel, strecke) === 'fest') s.po = 'idle'; return 'geht'; } game.grobRest--; g.grob = W.grob(s.p, ziel, meide) || [ziel]; g.gi = 0; }
  if (g.grob && !g.weg && !g.suche) { // weitester Punkt voraus, zu dem man geradeaus kommt
    while (g.gi < g.grob.length - 1 && flach(s.p, g.grob[g.gi]) < 7) g.gi++;
    let k = -1; if (!g.eng) for (let i = Math.min(g.grob.length - 1, g.gi + 2); i >= g.gi && k < 0; i--) if (flach(s.p, g.grob[i]) < 32 && W.gerade(s.p, g.grob[i], i === g.grob.length - 1)) k = i;
    if (k >= 0) { g.gi = k; g.teil = g.grob[k]; g.weg = [g.teil]; g.i = 0; } else g.teil = g.grob[Math.min(g.grob.length - 1, g.gi + 1)];
  } else if (!g.grob) g.teil = ziel;
  if (!g.weg) {
    if (!g.suche) { if (!g.eng && W.gerade(s.p, g.teil, g.teil === ziel)) { g.weg = [g.teil]; g.i = 0; } else g.suche = W.suche(s.p, g.teil, g.teil === ziel ? Math.max(0.6, nah * 0.8) : 4, 3200, ai.enge?.bis > now ? ai.enge.z : null); }
    if (g.suche?.fertig) {
      const q = g.suche; g.suche = null; g.eng = false;
      if (q.weg) { g.weg = q.weg; g.i = 0; } if (!q.ganz) { g.fehl = (g.fehl || 0) + 1; if (g.fehl > 1 && runter(game, bot)) return 'geht'; if (g.fehl > 3 || !q.weg && g.fehl > 1) { if (!runter(game, bot)) { g.nein = now + 3000; return 'nein'; } } else if (g.grob && g.gi < g.grob.length - 1) g.gi++; }
    }
    if (!g.weg) { if (g.suche && flach(s.p, g.teil) > 6) { if (schritt(game, bot, g.teil, strecke) === 'fest') s.po = 'idle'; } else s.po = 'idle'; return 'geht'; } // solange gerechnet wird, schon einmal losgehen
  }
  let rest = strecke;
  while (rest > 0.02) {
    const t = g.weg[g.i], vor = s.p.slice(), r = schritt(game, bot, t, rest, g.i < g.weg.length - 1 ? 0.35 : g.teil === ziel ? Math.min(nah, 0.5) : 3); rest -= flach(vor, s.p);
    if (ai.bogen) return 'geht'; if (r === 'fest') { g.fest = (g.fest || 0) + 1; if (g.fest > 3) { g.fest = 0; merkeEnge(bot, g, now); g.weg = null; g.eng = true; } s.po = 'idle'; return 'geht'; } g.fest = 0;
    if (r !== 'da') break; if (++g.i >= g.weg.length) { g.weg = null; if (g.grob && g.gi < g.grob.length - 1) g.gi++; if (flach(s.p, ziel) <= nah && Math.abs(s.p[1] - ziel[1]) < 1.6) { ai.gang = null; s.po = 'idle'; return 'da'; } break; }
  }
  return 'geht';
}
/** Hier passt er nicht durch: die Zelle vor ihm eine Weile meiden, damit die nächste Suche einen anderen Weg nimmt. */
function merkeEnge(bot, g, now) {
  const { ai, state: s } = bot, t = g.weg?.[g.i], L = t && flach(s.p, t); if (!L || L < 0.05) return; const ich = Math.round(s.p[0] / 0.75) + ',' + Math.round(s.p[2] / 0.75);
  if (!(ai.enge?.bis > now)) ai.enge = { z: new Set() }; ai.enge.bis = now + 20000;
  for (const m of [0.5, 0.9, 1.3]) { const k = Math.round((s.p[0] + (t[0] - s.p[0]) / L * m) / 0.75) + ',' + Math.round((s.p[2] + (t[2] - s.p[2]) / L * m) / 0.75); if (k !== ich) { ai.enge.z.add(k); return; } }
}
/** Eisenhafen: Netzwege durch Haustüren und Treppenhäuser. */
function stadtweg(game, bot, g, ziel, strecke, N) {
  const { ai, state: s } = bot, o = g.stadt; if (!o) {
    const k = N.naechster(...ziel, { weit: 2 }), sicht = N.naechster(...s.p, { sicht: true, weit: 1 }), a = sicht < 0 ? N.naechster(...s.p, { weit: 2 }) : sicht, weg = k < 0 || a < 0 ? null : N.weg(a, k); if (!weg) return runter(game, bot) ? 'geht' : 'nein';
    g.stadt = { weg, i: weg.length > 1 && Math.abs(N.p[weg[1] * 3 + 1] - s.p[1]) < .3 && N.freieLinie(...s.p, weg[1]) ? 1 : 0 }; return stadtweg(game, bot, g, ziel, strecke, N);
  }
  let rest = strecke;
  while (rest > 1e-3) {
    if (o.i >= o.weg.length) return 'da';
    const k = o.weg[o.i], tx = N.p[k * 3], ty = N.p[k * 3 + 1], tz = N.p[k * 3 + 2], [x, y, z] = s.p, L = Math.hypot(tx - x, tz - z);
    if (L < .02) { s.p = [tx, ty, tz]; o.i++; continue; }
    const m = Math.min(L, rest, 0.8), px = x + (tx - x) * m / L, pz = z + (tz - z) * m / L; rest -= m;
    botTuer(game, bot, Math.atan2(x - tx, z - tz)); s.p = [px, N.col.floorBelow(px, y + .75, pz, 1.7) ?? y + (ty - y) * m / L, pz]; s.y = Math.atan2(x - tx, z - tz);
  }
  return 'geht';
}
/** Ganz verkeilt (Abhang, Nische, Balkon): zum nächsten freien Platz springen, erst nah und hüpfend, dann weiter und auch hinunter. */
function befreien(game, bot, ziel, n) {
  const s = bot.state, W = wegsuche(game.collision), a = richtung(s.p, ziel), R = Math.min(3 + n * 2, 12); bot.ai.gang = null; if (n < 1 && huepfen(game, bot, ziel)) return true;
  for (let i = 0; i < 20; i++) {
    const w = a + (i % 2 ? 1 : -1) * i * 0.32, l = 1.2 + Math.random() * R, x = s.p[0] - Math.sin(w) * l, z = s.p[2] - Math.cos(w) * l; for (const h of [0, 1.6, -3, -7]) { const o = W.zelle(Math.round(x / 0.75), Math.round(z / 0.75), s.p[1] + h); if (o && o.y - s.p[1] < 1.6 && springen(game, bot, [o.x, o.y, o.z], Math.max(n > 1 ? 1.7 : 1, o.y - s.p[1] + 0.5), 5)) return true; }
  }
  if (runter(game, bot)) return true; if (n < 8) return false;
  for (let l = 1.5; l < 7; l += 0.5) for (let i = 0; i < 12; i++) { // letzter Ausweg nach über 15 s: über das Hindernis klettern, auch wenn der Bogen es streift
    const w = a + i * 0.524, o = W.zelle(Math.round((s.p[0] - Math.sin(w) * l) / 0.75), Math.round((s.p[2] - Math.cos(w) * l) / 0.75), s.p[1] - 0.5); if (!o || o.y > s.p[1] - 0.4 && l < 4.5 || o.y - s.p[1] > 1.6) continue;
    bot.ai.bogen = { a: s.p.slice(), b: [o.x, o.y, o.z], hoch: 1.2, k: 0, dauer: Math.max(0.8, l / 4) }; return true;
  }
  return false;
}
/** Im tiefen Wasser: zum nächsten Ufer in Richtung des Ziels schwimmen, eine Steilküste nur zur Not. */
function schwimmen(game, bot, ziel, dt) {
  const s = bot.state, a = richtung(s.p, ziel); let best = a, bw = 1e9; const h = (w, r) => heightAt(s.p[0] - Math.sin(w) * r, s.p[2] - Math.cos(w) * r);
  for (let i = 0; i < 16; i++) { const w = a + i * Math.PI / 8; for (let r = 3; r < 150; r += 3) if (h(w, r) > -0.3) { const k = r + (1 - Math.cos(w - a)) * 9 + (h(w, r + 4) > 3.2 ? 200 : 0); if (k < bw) { bw = k; best = w; } break; } }
  const m = Math.min(1, dt * 2.6), x = s.p[0] - Math.sin(best) * m, z = s.p[2] - Math.cos(best) * m; s.y = best; s.po = 'walk'; bot.ai.gang = null; s.p = [x, Math.max(heightAt(x, z), -1.1), z]; return 'geht';
}
/** Festgefahren: über das Hindernis oder zur Seite springen. */
function huepfen(game, bot, ziel) {
  const s = bot.state, W = wegsuche(game.collision), a = richtung(s.p, ziel);
  for (const w of [0, 0.6, -0.6, 1.3, -1.3, 2.2, -2.2]) for (const l of [2.2, 1.5, 3]) {
    const x = s.p[0] - Math.sin(a + w) * l, z = s.p[2] - Math.cos(a + w) * l, o = W.zelle(Math.round(x / 0.75), Math.round(z / 0.75), s.p[1]); if (!o || o.y - s.p[1] > 1.05) continue;
    if (springen(game, bot, [o.x, o.y, o.z], Math.max(0.9, o.y - s.p[1] + 0.35), 5)) return true;
  }
  return false;
}
/** Vom Dach oder Turm hinunter, wenn kein Weg führt. */
function runter(game, bot) {
  const s = bot.state, h = s.p[1] - heightAt(s.p[0], s.p[2]); if (h < 0.6 || h > 14) return false;
  for (let i = 0; i < 24; i++) {
    const a = i * 2.4, r = 2 + i * 0.35, x = s.p[0] + Math.cos(a) * r, z = s.p[2] + Math.sin(a) * r, y = game.collision.floorBelow(x, s.p[1] + 0.3, z, 16) ?? heightAt(x, z), b = Math.max(y, heightAt(x, z));
    if (s.p[1] - b > Math.min(1.2, h * 0.7) && b > -0.3 && (springen(game, bot, [x, b, z], 0.6, 5) || i < 12 && springen(game, bot, [x, b, z], 1.3, 5))) { bot.ai.gang = null; return true; }
  }
  return false;
}
/** Ein freier Standplatz in der Nähe von p (oder null). */
export function standplatz(game, p) { const o = wegsuche(game.collision).bei(p, 2); return o && [o.x, o.y, o.z]; }
