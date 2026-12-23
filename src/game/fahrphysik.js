// Fahrphysik und Stellplätze. Läuft gleich im Browser (Fahrer rechnet sein Fahrzeug selbst) und auf dem Server
// (Bots und führerlose Fahrzeuge). Ohne three.js: ein Zustand z ist ein flaches Objekt.
//   x,y,z Ort · ya,ni,ro Gier-, Nick-, Rollwinkel (Drehfolge YXZ wie die Kamera) · vx,vy,vz Tempo · st Lenkeinschlag -1..1
//   n Drehzahl 0..1 (Rotor) · b am Boden · nass steht zu tief im Wasser · tu,hr Turm und Rohr gegen die Wanne (nur Panzer)
// eingabe: gas -1..1, lenk -1..1 (rechts +), hoch -1..1 (Helikopter), bremse, an (jemand steuert), blick { ya, ni } = Ziel für Turm bzw. Flugzeugnase
import { heightAt, roadDist, ROADS, pads, LOBBY, WORLD_SIZE, MAP_ID, WATER_LEVEL, extraMap } from '../world/terrain.js';
import { makeRng } from '../world/noise.js';
import { FAHRZEUGE, BORDWAFFEN } from './fahrzeugDaten.js';

export { FAHRZEUGE, BORDWAFFEN };
const G = 14, klemme = (v, a, b) => Math.max(a, Math.min(b, v)), weich = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
export const winkel = (a) => Math.atan2(Math.sin(a), Math.cos(a));
export const neuerZustand = (x, y, z, ya = 0) => ({ x, y, z, ya, ni: 0, ro: 0, vx: 0, vy: 0, vz: 0, st: 0, n: 0, b: true, nass: false });
export const RUHE = { gas: 0, lenk: 0, hoch: 0, bremse: false, an: false };

// ---------- Umrechnen ----------
/** Fahrzeugpunkt → Welt. */
export function zurWelt(z, [px, py, pz], aus = {}) {
  let x = px * Math.cos(z.ro) - py * Math.sin(z.ro), y = px * Math.sin(z.ro) + py * Math.cos(z.ro), w = pz;
  const y2 = y * Math.cos(z.ni) - w * Math.sin(z.ni); w = y * Math.sin(z.ni) + w * Math.cos(z.ni);
  aus.x = z.x + x * Math.cos(z.ya) + w * Math.sin(z.ya); aus.y = z.y + y2; aus.z = z.z - x * Math.sin(z.ya) + w * Math.cos(z.ya); return aus;
}
/** Weltvektor → Fahrzeugachsen (ohne Verschiebung). */
export function insFahrzeug(z, x, y, w, aus = {}) {
  const a = x * Math.cos(z.ya) - w * Math.sin(z.ya), c = x * Math.sin(z.ya) + w * Math.cos(z.ya);
  const b = y * Math.cos(z.ni) + c * Math.sin(z.ni), c2 = -y * Math.sin(z.ni) + c * Math.cos(z.ni);
  aus.x = a * Math.cos(z.ro) + b * Math.sin(z.ro); aus.y = -a * Math.sin(z.ro) + b * Math.cos(z.ro); aus.z = c2; return aus;
}
/** Turmpunkt (gegen die Drehachse gemessen) → Fahrzeugkoordinaten. */
export function vomTurm(d, z, [x, y, w]) { const t = z.tu || 0, s = Math.sin(t), c = Math.cos(t), p = d.turm.p; return [p[0] + x * c + w * s, p[1] + y, p[2] - x * s + w * c]; }
/** Sitzfläche in Fahrzeugkoordinaten; Plätze im Turm drehen mit. */
export function sitzPunkt(d, z, i) { const s = d.sitze[i], t = d.turm?.p; return s.turm ? vomTurm(d, z, [s.p[0] - t[0], s.p[1] - t[1], s.p[2] - t[2]]) : s.p; }
/** Mündung und Schussrichtung der Fahrerwaffe in der Welt: { p, r }. n = Nummer des Schusses (Rohre abwechselnd). */
export function muendung(art, z, n = 0) {
  const d = FAHRZEUGE[art]; let p, v; if (d.turm) { const h = z.hr || 0, l = d.rohr; p = vomTurm(d, z, [l.p[0], l.p[1] + Math.sin(h) * l.l, l.p[2] - Math.cos(h) * l.l]); const t = z.tu || 0; v = [-Math.sin(t) * Math.cos(h), Math.sin(h), -Math.cos(t) * Math.cos(h)]; } else { p = d.muendungen[n % d.muendungen.length]; v = [0, 0, -1]; }
  const a = zurWelt(z, p), b = zurWelt(z, [p[0] + v[0], p[1] + v[1], p[2] + v[2]]); return { p: a, r: { x: b.x - a.x, y: b.y - a.y, z: b.z - a.z } };
}
/** Boden unter einem Punkt: Gelände oder Bauwerk (Brücke, Bohlen), das höchstens hub über y liegt. */
export function bodenUnter(col, x, y, z, hub = 0.55) {
  const h = heightAt(x, z), f = col ? col.floorBelow(x, y + hub, z, hub + 2.5) : null; return f != null && f > h ? f : h;
}
const _f = { x: 0, y: 0, z: 0 };

// ---------- Stöße ----------
/** Stößt das Fahrzeug aus Wänden und anderen Fahrzeugen. Gibt das Aufpralltempo zurück. */
function stoesse(d, z, w) {
  let hart = 0; const s = Math.sin(z.ya), c = Math.cos(z.ya), sn = Math.sin(z.ni);
  const weg = (dx, dz) => {
    const l = Math.hypot(dx, dz); if (l < 1e-4) return; z.x += dx; z.z += dz;
    const v = (z.vx * dx + z.vz * dz) / l; if (v < 0) { z.vx -= v * dx / l * 1.15; z.vz -= v * dz / l * 1.15; hart = Math.max(hart, -v); }
  };
  for (const [kx, kz, r, u, o] of d.koerper) {
    _f.x = z.x + kx * c + kz * s; _f.z = z.z - kx * s + kz * c; _f.y = z.y + u - kz * sn;
    if (w.col) {
      const q = w.col.capsule(_f, o - u, r); weg(q.dx, q.dz);
      if (d.art === 'luft' && Math.abs(q.dy) > 1e-3) { if (q.dy * z.vy < 0) { hart = Math.max(hart, Math.abs(z.vy)); z.vy = 0; } z.y += q.dy; }
    }
    for (const a of w.andere || []) {
      if (a.z === z || Math.abs(a.z.x - z.x) > 10 || Math.abs(a.z.z - z.z) > 10 || Math.abs(a.z.y - z.y) > 2.6) continue;
      const S = Math.sin(a.z.ya), C = Math.cos(a.z.ya), D = FAHRZEUGE[a.a]; if (d.schwer && !D.schwer) continue; // der Panzer schiebt sie weg (fahrbetrieb.js)
      for (const [ax, az, ar] of D.koerper) { const dx = _f.x - (a.z.x + ax * C + az * S), dz = _f.z - (a.z.z - ax * S + az * C), l = Math.hypot(dx, dz), t = r + ar - l; if (t > 0 && l > 1e-3) weg(dx / l * t, dz / l * t); }
    }
  }
  const lim = WORLD_SIZE / 2 - 8; for (const [p, v] of [['x', 'vx'], ['z', 'vz']]) if (Math.abs(z[p]) > lim) { z[p] = Math.sign(z[p]) * lim; z[v] = 0; }
  return hart;
}

// ---------- Rechenschritte ----------
function schrittLand(d, z, e, dt, w) {
  let s = Math.sin(z.ya), c = Math.cos(z.ya), vf = -z.vx * s - z.vz * c, vs = z.vx * c - z.vz * s, om = 0, hart = 0;
  z.st = klemme(z.st + klemme(e.lenk - z.st, -dt * 3.6, dt * 3.6), -1, 1);
  if (z.b) {
    const nass = z.nass ? 0.15 : 1;
    if (e.gas > 0) vf += (vf < -0.5 ? d.bremse : d.kraft * nass * Math.max(0, 1 - (vf / d.vmax) ** 2)) * e.gas * dt;
    else if (e.gas < 0) vf += (vf > 0.5 ? d.bremse : vf > -d.vrueck ? d.kraft * 0.6 * nass : 0) * e.gas * dt;
    vf -= Math.sin(z.ni) * 10 * dt;
    const roll = (e.bremse || !e.an ? 9 : e.gas ? 0.3 : 1.6) * dt; vf = Math.abs(vf) <= roll ? 0 : vf - Math.sign(vf) * roll; vf *= Math.exp(-(z.nass ? 1.6 : 0.03) * dt);
    vs *= Math.exp(-(e.bremse ? d.gleit : d.griff) * dt);
    if (d.kette) om = z.st * d.dreh * (vf < -0.5 ? -1 : 1) * (1 - 0.35 * Math.min(1, Math.abs(vf) / d.vmax)) * nass; // Ketten gegeneinander: dreht auch im Stand
    else om = klemme(vf * Math.tan(z.st * d.lenkung) / d.radstand, -d.quer / Math.max(1, Math.abs(vf)), d.quer / Math.max(1, Math.abs(vf))); if (e.bremse) om *= 1.35;
  } else om = z.st * 0.35 * Math.min(1, Math.abs(vf) / 8);
  z.om = om; z.vx = -s * vf + c * vs; z.vz = -c * vf - s * vs; z.ya = winkel(z.ya - om * dt); s = Math.sin(z.ya); c = Math.cos(z.ya);
  // Steile Wand im Gelände (steht nicht in der Kollisionswelt)
  const v = Math.hypot(z.vx, z.vz); if (v > 0.3) { const l = d.laenge / 2 + 0.4, hx = z.x + z.vx / v * l, hz = z.z + z.vz / v * l; if (heightAt(hx, hz) - z.y > l * 1.25) { hart = v; z.vx *= -0.15; z.vz *= -0.15; } }
  z.x += z.vx * dt; z.z += z.vz * dt; hart = Math.max(hart, stoesse(d, z, w));
  // Räder auf den Boden
  const [a, b] = d.achsen, q = d.spur / 2, hoehe = (px, pz) => bodenUnter(w.col, z.x + px * c + pz * s, z.y, z.z - px * s + pz * c);
  let v0, h0, l0, r0; if (d.zwei) { v0 = hoehe(0, a); h0 = hoehe(0, b); l0 = r0 = 0; } else { const p = [hoehe(-q, a), hoehe(q, a), hoehe(-q, b), hoehe(q, b)]; v0 = (p[0] + p[1]) / 2; h0 = (p[2] + p[3]) / 2; l0 = (p[0] + p[2]) / 2; r0 = (p[1] + p[3]) / 2; }
  const ziel = (v0 + h0) / 2, alt = z.y; z.vy -= G * dt; let y = z.y + z.vy * dt;
  if (y <= ziel || (z.b && y - ziel < 0.09 + 0.008 * v)) {
    if (!z.b && z.vy < -9) hart = Math.max(hart, -z.vy * 0.8);
    y = ziel > alt ? Math.min(ziel, alt + (3 + v * 1.3) * dt) : ziel; z.vy = weich(z.vy, klemme((y - alt) / dt, -14, 9), z.b ? 14 : 60, dt); z.b = true;
  } else z.b = false;
  z.y = y;
  if (z.b) { z.ni = weich(z.ni, Math.atan2(v0 - h0, b - a), 11, dt); z.ro = weich(z.ro, d.zwei ? (e.an || v > 1 ? -Math.atan(om * vf / 11) : -0.17) : Math.atan2(r0 - l0, d.spur) + klemme(om * vf * 0.004, -0.05, 0.05), d.zwei ? 7 : 11, dt); }
  else { z.ni = weich(z.ni, klemme(z.vy * 0.02, -0.35, 0.25), 1.5, dt); }
  if (d.turm) { // Turm und Rohr folgen dem Blick, der Panzer darf sich darunter drehen und neigen
    z.tu ??= 0; z.hr ??= 0;
    if (e.an && e.blick) { const { ya, ni } = e.blick, q = insFahrzeug(z, -Math.sin(ya) * Math.cos(ni), Math.sin(ni), -Math.cos(ya) * Math.cos(ni), {}), T = d.turm; z.tu = winkel(z.tu + klemme(winkel(Math.atan2(-q.x, -q.z) - z.tu), -T.dreh * dt, T.dreh * dt)); z.hr = klemme(z.hr + klemme(Math.asin(klemme(q.y, -1, 1)) - z.hr, -T.heben * dt, T.heben * dt), T.runter, T.hoch); }
  }
  z.nass = z.y < WATER_LEVEL - 0.75; return hart;
}
function schrittWasser(d, z, e, dt, w) {
  let s = Math.sin(z.ya), c = Math.cos(z.ya), vf = -z.vx * s - z.vz * c, vs = z.vx * c - z.vz * s, hart = 0;
  z.uhr = (z.uhr || 0) + dt; z.st = klemme(z.st + klemme(e.lenk - z.st, -dt * 2.6, dt * 2.6), -1, 1);
  const grund = bodenUnter(w.col, z.x, z.y, z.z, 0.3) + d.tiefgang, bug = heightAt(z.x - s * 2.6, z.z - c * 2.6) + 0.2, auf = Math.max(grund, bug) > WATER_LEVEL + 0.05;
  if (e.gas > 0) vf += (vf < 0 ? d.bremse : d.kraft * Math.max(0, 1 - (vf / d.vmax) ** 2)) * e.gas * dt; else if (e.gas < 0) vf += (vf > 0 ? d.bremse : vf > -d.vrueck ? d.kraft * 0.5 : 0) * e.gas * dt;
  vf *= Math.exp(-(auf ? 2.6 : e.gas ? 0.05 : 0.35) * dt); vs *= Math.exp(-(auf ? 6 : d.griff) * dt); if (!e.an && Math.abs(vf) < 0.05) vf = 0;
  const om = z.st * 0.95 * klemme(vf / 5, -0.6, 1) * klemme(d.quer / Math.max(1, Math.abs(vf)), 0, 1); z.om = om;
  z.vx = -s * vf + c * vs; z.vz = -c * vf - s * vs; z.ya = winkel(z.ya - om * dt);
  const v = Math.hypot(z.vx, z.vz); if (v > 0.2) { const hx = z.x + z.vx / v * 3, hz = z.z + z.vz / v * 3; if (heightAt(hx, hz) > WATER_LEVEL + 0.75) { hart = v * 0.6; z.vx *= -0.2; z.vz *= -0.2; } }
  z.x += z.vx * dt; z.z += z.vz * dt; hart = Math.max(hart, stoesse(d, z, w));
  const welle = Math.sin(z.uhr * 1.3 + z.x * 0.1) * 0.04 + Math.sin(z.uhr * (2 + v * 0.35)) * 0.012 * Math.min(v, 14) * 0.5;
  const ziel = Math.max(WATER_LEVEL + (auf ? 0 : welle), grund); z.vy -= G * dt; let y = z.y + z.vy * dt;
  if (y <= ziel || (z.b && y - ziel < 0.25)) { y = weich(z.y, ziel, 9, dt); z.vy = 0; z.b = true; } else z.b = false; z.y = y;
  z.ni = weich(z.ni, auf ? klemme((bug - 0.2 - grund + d.tiefgang) / 2.6, -0.1, 0.25) : klemme(vf / d.vmax, -0.3, 1) * 0.06 + (e.gas > 0 ? 0.05 * (1 - klemme(vf / d.vmax, 0, 1)) : 0) + Math.sin(z.uhr * 1.7) * 0.012, 3, dt);
  z.ro = weich(z.ro, -om * 0.28 + Math.sin(z.uhr * 1.1) * 0.02, 4, dt); return hart;
}
function schrittLuft(d, z, e, dt, w) {
  let s = Math.sin(z.ya), c = Math.cos(z.ya), vf = -z.vx * s - z.vz * c, vs = z.vx * c - z.vz * s, hart = 0;
  z.n = klemme(z.n + (e.an ? 0.34 : -0.12) * dt, 0, 1); const trag = klemme((z.n - 0.7) / 0.25, 0, 1), fliegt = !z.b && trag > 0.2;
  z.st = klemme(z.st + klemme(e.lenk - z.st, -dt * 3, dt * 3), -1, 1);
  if (fliegt) {
    const zv = e.gas > 0 ? e.gas * d.vmax : e.gas * d.vrueck, nah = Math.abs(zv - vf); vf += klemme(zv - vf, -1, 1) * Math.min(d.kraft * (e.gas ? 1 : 0.55), nah * 2) * trag * dt;
    vs *= Math.exp(-d.griff * (1 + Math.abs(vf) / 30) * dt);
  } else if (z.b) { vf *= Math.exp(-5 * dt); vs *= Math.exp(-6 * dt); }
  const om = fliegt ? z.st * (1.25 - 0.45 * klemme(vf / d.vmax, 0, 1)) * trag : 0; z.om = weich(z.om || 0, om, 4, dt); z.ya = winkel(z.ya - z.om * dt);
  z.vx = -s * vf + c * vs; z.vz = -c * vf - s * vs;
  if (z.b && !(e.hoch > 0 && trag > 0.6)) z.vy = 0;
  else { const zy = e.an ? (e.hoch > 0 ? d.steigen : d.sinken) * e.hoch : -5; z.vy += (klemme(zy - z.vy, -9, 9) * trag - 9 * (1 - trag)) * dt; z.vy = Math.max(z.vy, -26); }
  if (z.y > d.decke && z.vy > 0) z.vy *= Math.exp(-6 * dt);
  z.x += z.vx * dt; z.z += z.vz * dt; const vor = z.vy; z.y += z.vy * dt; hart = stoesse(d, z, w);
  s = Math.sin(z.ya); c = Math.cos(z.ya); let g = -1e9; const h = [];
  for (const pz of d.achsen) for (const px of [-0.95, 0.95]) { const b = bodenUnter(w.col, z.x + px * c + pz * s, z.y, z.z - px * s + pz * c, 0.7); h.push(b); g = Math.max(g, b); }
  g = Math.max(g - 0.05, (h[0] + h[1] + h[2] + h[3]) / 4);
  if (z.y <= g + 0.02 && vor <= 0.01) { if (!z.b) hart = Math.max(hart, -vor * 1.1, Math.hypot(z.vx, z.vz) * 0.45); z.y = g; z.vy = 0; z.b = true; } else z.b = z.b && z.y <= g + 0.04;
  if (z.b) { z.ni = weich(z.ni, Math.atan2(h[0] + h[1] - h[2] - h[3], 2 * (d.achsen[1] - d.achsen[0])), 6, dt); z.ro = weich(z.ro, Math.atan2(h[1] + h[3] - h[0] - h[2], 3.8), 6, dt); }
  else { z.ni = weich(z.ni, trag > 0.2 ? -klemme(e.gas * 0.2 + vf / d.vmax * 0.12, -0.2, 0.32) : 0.1, 2.2, dt); z.ro = weich(z.ro, -z.om * klemme(Math.abs(vf) / 22, 0.12, 1) * 0.55, 2.6, dt); if (trag < 0.3) z.ya = winkel(z.ya + 2.2 * dt * (1 - trag)); }
  z.nass = z.y < WATER_LEVEL - 0.5; return hart;
}
/** Jagdflugzeug: schwebt bis etwa 20 m/s auf den Hubdüsen (hoch, gas), darüber trägt der Flügel und die Nase folgt eingabe.blick. */
function schrittJet(d, z, e, dt, w) {
  z.n = klemme(z.n + (e.an ? 0.5 : -0.2) * dt, 0, 1); let hart = 0; const trag = klemme((z.n - 0.7) / 0.25, 0, 1), v0 = Math.hypot(z.vx, z.vy, z.vz), f0 = klemme((v0 - 18) / 16, 0, 1), flug = f0 * f0 * (3 - 2 * f0) * trag;
  z.st = klemme(z.st + klemme(e.lenk - z.st, -dt * 3, dt * 3), -1, 1);
  // Nase drehen: Ziel ist der Blick, A und D helfen nach. Am Rand der Karte dreht sie von selbst um, oben flacht sie ab.
  let zya = e.blick && e.an ? e.blick.ya : z.ya, zni = (e.blick && e.an ? klemme(e.blick.ni, -1.15, 1.1) : 0) * flug; const rand = WORLD_SIZE / 2 - 130, aussen = Math.abs(z.x) > rand && z.x * z.vx > 0 || Math.abs(z.z) > rand && z.z * z.vz > 0;
  z.rand = aussen && flug > 0.3; if (z.rand) zya = Math.atan2(z.x, z.z); if (zni > 0) zni *= klemme((d.decke - z.y) / 30, 0, 1);
  const rate = d.wende * (1 + 0.15 * (1 - flug)), frei = !z.b && trag > 0.2;
  const om = frei ? klemme(klemme(-winkel(zya - z.ya) * 2.4, -1, 1) * rate + (z.rand ? 0 : z.st * rate * 0.6), -rate, rate) : 0; z.om = weich(z.om || 0, om, 5, dt); z.ya = winkel(z.ya - z.om * dt);
  if (trag > 0.2 && !z.b) z.ni += klemme((zni - z.ni) * 3, -d.nicken, d.nicken) * dt; else if (!z.b) z.ni = weich(z.ni, -0.9, 0.5, dt);
  const s = Math.sin(z.ya), c = Math.cos(z.ya), cn = Math.cos(z.ni), sn = Math.sin(z.ni), hoehe = z.hg ?? 0;
  // Schweben
  let vf = -z.vx * s - z.vz * c, vs = z.vx * c - z.vz * s, hy = z.vy;
  if (!z.b) { if (e.gas > 0) vf += d.kraft * 0.75 * trag * dt; else if (e.gas < 0) vf += (vf > 0 ? -d.bremse : vf > -d.vrueck ? -5 : 0) * trag * dt; else vf *= Math.exp(-0.9 * dt); vs *= Math.exp(-1.8 * dt); } else { vf *= Math.exp(-3 * dt); vs *= Math.exp(-6 * dt); }
  const hoch = e.an ? (e.hoch || (e.gas > 0 && hoehe < 5 ? 0.7 : 0)) : 0; // wer am Boden Gas gibt, hebt von selbst ab
  if (z.b && !(hoch > 0 && trag > 0.6)) hy = 0; else hy += klemme((hoch > 0 ? d.steigen : d.sinken) * hoch - hy, -11, 11) * trag * dt - 11 * (1 - trag) * dt;
  // Fliegen: Tempo längs der Nase, im Sturzflug schneller
  const laengs = Math.max(0, -s * cn * z.vx + sn * z.vy - c * cn * z.vz), rest = Math.exp(-3.2 * dt); let v = laengs; if (e.gas > 0) v += d.kraft * Math.max(0, 1 - (v / d.vmax) ** 2) * dt; else if (e.gas < 0) v -= d.bremse * dt; v = Math.min(d.vmax * 1.25, v - sn * 7 * dt - Math.max(0, v - d.vmax) * 0.5 * dt);
  const fx = -s * cn * v + (z.vx + s * cn * laengs) * rest, fy = sn * v + (z.vy - sn * laengs) * rest, fz = -c * cn * v + (z.vz + c * cn * laengs) * rest; // Seitwärtsrutschen klingt ab
  z.vx = (-s * vf + c * vs) * (1 - flug) + fx * flug; z.vy = Math.max(-40, hy * (1 - flug) + fy * flug); z.vz = (-c * vf - s * vs) * (1 - flug) + fz * flug;
  if (z.y > d.decke && z.vy > 0) z.vy *= Math.exp(-6 * dt);
  z.x += z.vx * dt; z.y += z.vy * dt; z.z += z.vz * dt; hart = stoesse(d, z, w);
  // Boden und Wasser: Aufprall zählt senkrecht zum Hang, bei Tempo auch das Schleifen
  let g = -1e9; const h = []; for (const pz of d.achsen) for (const px of [-d.spur / 2, d.spur / 2]) { const b = bodenUnter(w.col, z.x + px * c + pz * s, z.y, z.z - px * s + pz * c, 0.9); h.push(b); g = Math.max(g, b); }
  const bug = heightAt(z.x - s * 5 * cn, z.z - c * 5 * cn) - (z.y + 1 + sn * 5); g = Math.max(g - 0.05, (h[0] + h[1] + h[2] + h[3]) / 4); z.hg = z.y - Math.max(g, WATER_LEVEL);
  const tempo = Math.hypot(z.vx, z.vy, z.vz); if (tempo > 22 && z.y < WATER_LEVEL - 0.2) { hart = Math.max(hart, tempo * 0.8); z.vx *= 0.3; z.vz *= 0.3; z.vy = 0; }
  if (bug > 0 && tempo > 12) { hart = Math.max(hart, tempo * 0.8); z.vx *= -0.1; z.vz *= -0.1; z.vy = 1; }
  if (z.y <= g + 0.02 && z.vy <= 0.01) {
    if (!z.b) { const e1 = 2, nx = heightAt(z.x - e1, z.z) - heightAt(z.x + e1, z.z), nz = heightAt(z.x, z.z - e1) - heightAt(z.x, z.z + e1), l = Math.hypot(nx, 2 * e1, nz), q = -(z.vx * nx + z.vy * 2 * e1 + z.vz * nz) / l; hart = Math.max(hart, q * 1.1, -z.vy * 1.1, tempo > 24 ? tempo * 0.5 : 0); }
    z.y = g; z.vy = 0; z.b = true;
  } else z.b = z.b && z.y <= g + 0.04;
  if (z.b) { z.ni = weich(z.ni, Math.atan2(h[0] + h[1] - h[2] - h[3], 2 * (d.achsen[1] - d.achsen[0])), 6, dt); z.ro = weich(z.ro, Math.atan2(h[1] + h[3] - h[0] - h[2], 2 * d.spur), 6, dt); }
  else z.ro = weich(z.ro, -z.om * (0.18 + 0.95 * flug), 3.2, dt);
  z.nass = z.y < WATER_LEVEL - 0.5; return hart;
}
/** Ein Zeitabschnitt in festen Teilschritten. w = { col, andere: [{a, z}] }. Gibt das härteste Aufpralltempo (m/s) zurück. */
export function simuliere(art, z, e, dt, w, feinheit = 1 / 60) {
  if (!(dt > 0)) return 0;
  const d = FAHRZEUGE[art], n = Math.max(1, Math.ceil(dt / feinheit - 0.01)), f = d.art === 'land' ? schrittLand : d.art === 'wasser' ? schrittWasser : d.jet ? schrittJet : schrittLuft; let hart = 0;
  for (let i = 0; i < n; i++) hart = Math.max(hart, f(d, z, e, dt / n, w)); return hart;
}
/** Steht still und braucht keine Rechnung mehr. */
export const ruht = (art, z) => z.b && Math.hypot(z.vx, z.vz) < 0.05 && Math.abs(z.vy) < 0.3 && z.n <= 0;

// Zustand fürs Netz
export const packen = (z) => [z.x, z.y, z.z, z.ya, z.ni, z.ro, z.vx, z.vy, z.vz, z.st, z.n].map((v, i) => +v.toFixed(i > 2 && i < 6 ? 3 : 2)).concat(z.b ? 1 : 0, z.tu != null ? [+z.tu.toFixed(3), +z.hr.toFixed(3)] : []);
export function entpacken(a, z = {}) { if (!Array.isArray(a) || a.length < 12 || !a.every(Number.isFinite)) return null; [z.x, z.y, z.z, z.ya, z.ni, z.ro, z.vx, z.vy, z.vz, z.st, z.n] = a; z.b = !!a[11]; if (a.length > 13) { z.tu = a[12]; z.hr = a[13]; } z.nass = z.y < WATER_LEVEL - 0.75; return z; }

// ---------- Trefferkörper ----------
/** Strahl gegen die Karosserie: Abstand oder null. o, r: {x,y,z} in Weltkoordinaten. */
const _o = {}, _r = {};
export function strahlTreffer(art, z, o, r, weit) {
  const d = FAHRZEUGE[art]; if (Math.hypot(o.x - z.x, o.y - z.y, o.z - z.z) > weit + d.laenge) return null;
  insFahrzeug(z, o.x - z.x, o.y - z.y, o.z - z.z, _o); insFahrzeug(z, r.x, r.y, r.z, _r); let best = null;
  for (const [cx, cy, cz, hx, hy, hz] of d.boxen) {
    let a = 0, b = weit; for (const [p, q, m, h] of [[_o.x, _r.x, cx, hx], [_o.y, _r.y, cy, hy], [_o.z, _r.z, cz, hz]]) {
      if (Math.abs(q) < 1e-6) { if (Math.abs(p - m) > h) { b = -1; break; } continue; }
      const t1 = (m - h - p) / q, t2 = (m + h - p) / q; a = Math.max(a, Math.min(t1, t2)); b = Math.min(b, Math.max(t1, t2));
    }
    if (a <= b && a > 0 && (best == null || a < best)) best = a;
  }
  return best;
}
/** Fußgänger (Fußpunkt p, Radius r) aus der Karosserie schieben. Gibt null oder { dx, dz, auf } zurück; auf = Standhöhe obendrauf. */
export function fussgaenger(art, z, p, r = 0.35, h = 1.8) {
  const d = FAHRZEUGE[art], dx = p.x - z.x, dz = p.z - z.z; if (Math.abs(dx) > d.laenge || Math.abs(dz) > d.laenge) return null;
  const s = Math.sin(z.ya), c = Math.cos(z.ya), x = dx * c - dz * s, w = dx * s + dz * c, y = p.y - z.y; let best = null;
  for (const [cx, cy, cz, hx, hy, hz] of d.boxen) {
    const ex = hx + r - Math.abs(x - cx), ez = hz + r - Math.abs(w - cz), oben = cy + hy; if (ex <= 0 || ez <= 0 || y > oben + 0.02 || y + h < cy - hy) continue;
    if (y > oben - 0.42) { best = best || {}; best.auf = Math.max(best.auf ?? -1e9, z.y + oben); continue; }
    const X = ex < ez ? Math.sign(x - cx || 1) * ex : 0, Z = ex < ez ? 0 : Math.sign(w - cz || 1) * ez;
    best = best || {}; best.dx = (best.dx || 0) + X * c + Z * s; best.dz = (best.dz || 0) - X * s + Z * c; if (best.dx || best.dz) return best;
  }
  return best;
}

// ---------- Stellplätze ----------
/** Feste Plätze der aktiven Karte: an Wegen, neben Orten, am Ufer und am Übungsplatz. col = Hinderniswelt. */
export function stellplaetze(col) {
  const rng = makeRng(5150 + [...MAP_ID].reduce((a, b) => a * 7 + b.charCodeAt(0), 0) % 9999), aus = [], k = (WORLD_SIZE / 1600) ** 2, lim = WORLD_SIZE / 2 - 40;
  const frei = (art, x, z, ya, min = 14) => {
    if (Math.abs(x) > lim || Math.abs(z) > lim || aus.some(p => Math.hypot(p.x - x, p.z - z) < min)) return false;
    const d = FAHRZEUGE[art], h = heightAt(x, z), s = Math.sin(ya), c = Math.cos(ya); if (h < 1.4 || h > 150) return false;
    for (const dz of [-1, 1]) for (const dx of [-1, 1]) if (Math.abs(heightAt(x + dx * c + dz * 2 * s, z - dx * s + dz * 2 * c) - h) > (d.art === 'luft' ? 0.4 : 0.75)) return false;
    if (!col) return true;
    if (col.floorBelow(x, h + 12, z, 11.8) != null) return false;
    const rund = (y, H, r) => { const q = col.capsule({ x, y, z }, H, r); return Math.abs(q.dx) + Math.abs(q.dy) + Math.abs(q.dz) < 1e-3; };
    if (art === 'heli') return rund(h + 0.4, 10, 4.8); if (art === 'jet') return rund(h + 0.4, 12, 5.8);
    for (const [kx, kz, r, u, o] of d.koerper) { const q = col.capsule({ x: x + kx * c + kz * s, y: h + u, z: z - kx * s + kz * c }, o - u, r + 0.3); if (Math.abs(q.dx) + Math.abs(q.dy) + Math.abs(q.dz) > 1e-3) return false; }
    return true;
  };
  const stelle = (a, x, z, ya, y = heightAt(x, z)) => aus.push({ a, x: +x.toFixed(2), y: +y.toFixed(2), z: +z.toFixed(2), ya: +winkel(ya).toFixed(3) });
  // Übungsplatz: von jeder Landart eins in Laufweite (Norden bleibt für die Zielpuppen frei)
  for (const a of ['auto', 'motorrad', 'heli', 'auto']) { let ok = false; for (let r = 9; r < 75 && !ok; r += 3) for (let i = 0; i < 20 && !ok; i++) { const w = i * 0.314 + r; if (Math.cos(w) < -0.45 && r < 40) continue; const x = LOBBY.x + Math.sin(w) * r, z = LOBBY.z + Math.cos(w) * r; if (frei(a, x, z, w + Math.PI, a === 'heli' ? 15 : 9)) { stelle(a, x, z, w + Math.PI); ok = true; } /* schaut vom Platz weg, vorn ist frei */ } }
  // Straßen: am Rand, in Fahrtrichtung
  let nr = 0; for (const weg of ROADS) for (let i = 0; i < weg.length - 1; i++) {
    const [ax, az] = weg[i], [bx, bz] = weg[i + 1], l = Math.hypot(bx - ax, bz - az), tx = (bx - ax) / l, tz = (bz - az) / l;
    for (let s = 35 + rng() * 30; s < l - 10; s += 95 + rng() * 60) { const a = nr % 5 < 3 ? 'auto' : 'motorrad'; for (let j = 0; j < 10; j++) { const q = (j % 2 ? 1 : -1) * (3.6 + j * 0.25), t = s + j * 1.5, x = ax + tx * t + tz * q, z = az + tz * t - tx * q, ya = Math.atan2(-tx, -tz) + (rng() < 0.5 ? Math.PI : 0) + (rng() - 0.5) * 0.3; if (roadDist(x, z) > 2.6 && frei(a, x, z, ya)) { stelle(a, x, z, ya); nr++; break; } } }
  }
  // Stadtkarten: am Bordstein, dazu Helikopter auf Kreuzungen und Plätzen. Der Boden ist dort Kollision auf fester Höhe, nicht das Gelände.
  const stadt = extraMap()?.stadt && col ? extraMap() : null;
  if (stadt) {
    const y = stadt.ebene, leer = (x, z, r, u, o) => { const q = col.capsule({ x, y: y + u, z }, o - u, r); return Math.abs(q.dx) + Math.abs(q.dy) + Math.abs(q.dz) < 1e-3; };
    const eben = (x, z) => { const f = col.floorBelow(x, y + 1, z, 2); return f != null && Math.abs(f - y) < 0.05; }, weg = (x, z, min) => !aus.some(p => Math.hypot(p.x - x, p.z - z) < min);
    for (const b of stadt.bloecke) for (let v = 0, da = 0; v < 6 && !da; v++) {
      const a = nr % 5 < 3 ? 'auto' : 'motorrad', d = FAHRZEUGE[a], laengs = rng() < 0.5, s = rng() < 0.5 ? 1 : -1, t = (rng() - 0.5) * ((laengs ? b.d : b.w) - 14), q = s * ((laengs ? b.w : b.d) / 2 + d.breite / 2 + 0.45);
      const x = b.x + (laengs ? q : t), z = b.z + (laengs ? t : q), ya = (laengs ? 0 : Math.PI / 2) + (rng() < 0.5 ? Math.PI : 0), sn = Math.sin(ya), c = Math.cos(ya); if (!weg(x, z, 75)) continue;
      if (!eben(x, z) || !d.koerper.every(([kx, kz, r, u, o]) => { const px = x + kx * c + kz * sn, pz = z - kx * sn + kz * c; return eben(px, pz) && leer(px, pz, r + 0.2, Math.max(u, 0.12), o); })) continue;
      if (![3, 5, 7].every(l => leer(x - sn * l, z - c * l, 0.8, 0.2, 1.4))) continue; // nach vorn frei zum Losfahren
      stelle(a, x, z, ya, y); nr++; da = 1;
    }
    for (let i = 0, da = 0; i < 400 && da < 4; i++) { const g = stadt.zellen[Math.floor(rng() * stadt.zellen.length)], x = g.x + (rng() - 0.5) * g.w, z = g.z + (rng() - 0.5) * g.d; if (weg(x, z, 14) && !aus.some(p => p.a === 'heli' && Math.hypot(p.x - x, p.z - z) < 220) && eben(x, z) && leer(x, z, 4.9, 0.12, 14)) { stelle('heli', x, z, Math.round(rng() * 4) * Math.PI / 2, y); da++; } }
  }
  // Helikopter: neben Orten auf freier, ebener Fläche
  let helis = 0; const orte = pads.filter(p => p.r > 20).map(p => [rng(), p]).sort((a, b) => a[0] - b[0]);
  for (const [, p] of orte) { if (helis >= Math.max(2, Math.round(6 * k))) break; if (aus.some(q => q.a === 'heli' && Math.hypot(q.x - p.x, q.z - p.z) < 260 * Math.sqrt(k))) continue;
    for (let i = 0; i < 40; i++) { const w = rng() * 6.28, r = p.r * (0.3 + rng() * 0.9), x = p.x + Math.sin(w) * r, z = p.z + Math.cos(w) * r; if (frei('heli', x, z, w)) { stelle('heli', x, z, w); helis++; break; } } }
  // Boote: im flachen Wasser, Bug vom Ufer weg
  let boote = 0; for (let i = 0; i < 9000 && boote < Math.max(5, Math.round(12 * k)); i++) {
    const x = (rng() - 0.5) * 2 * lim, z = (rng() - 0.5) * 2 * lim, h = heightAt(x, z); if (h > -0.7 || h < -2.4 || aus.some(p => p.a === 'boot' && Math.hypot(p.x - x, p.z - z) < 150 * Math.sqrt(k))) continue;
    const w = rng() * 6.28, ux = Math.sin(w), uz = Math.cos(w); if (heightAt(x + ux * 11, z + uz * 11) < 0.7 || heightAt(x - ux * 14, z - uz * 14) > -1) continue;
    if (col) { const q = col.capsule({ x, y: 0, z }, 5, 2.6); if (Math.abs(q.dx) + Math.abs(q.dz) + Math.abs(q.dy) > 1e-3) continue; }
    stelle('boot', x, z, w, WATER_LEVEL); boote++;
  }
  // Panzer und Jagdflugzeuge zuletzt und mit eigenem Zufall, damit alle anderen Plätze bleiben, wo sie waren: je eins am Übungsplatz, wenige auf der Karte
  const zz = makeRng(7717 + [...MAP_ID].reduce((a, b) => a * 7 + b.charCodeAt(0), 0) % 9999), abstand = (a, x, z, m) => !aus.some(p => (p.a === a || p.a === 'panzer' && a === 'jet') && Math.hypot(p.x - x, p.z - z) < m);
  for (const a of ['panzer', 'jet']) {
    const r0 = a === 'jet' ? 15 : 12; for (let r = 18, ok = false; r < 110 && !ok; r += 4) for (let i = 0; i < 24 && !ok; i++) { const w = i * 0.262 + r, x = LOBBY.x + Math.sin(w) * r, z = LOBBY.z + Math.cos(w) * r; if (!(Math.cos(w) < -0.45 && r < 50) && frei(a, x, z, w + Math.PI, r0)) { stelle(a, x, z, w + Math.PI); ok = true; } }
    const soll = a === 'panzer' ? Math.max(2, Math.round(4 * k)) : Math.max(1, Math.round(3 * k)); let da = 0;
    if (stadt) { for (let i = 0; i < 900 && da < (a === 'panzer' ? 3 : 2); i++) { const g = stadt.zellen[Math.floor(zz() * stadt.zellen.length)], x = g.x + (zz() - 0.5) * g.w, z = g.z + (zz() - 0.5) * g.d, r = a === 'jet' ? 5.9 : 3.9, y = stadt.ebene, f = col.floorBelow(x, y + 1, z, 2); if (f == null || Math.abs(f - y) > 0.05 || !abstand(a, x, z, 200) || aus.some(p => Math.hypot(p.x - x, p.z - z) < 13)) continue; const q = col.capsule({ x, y: y + 0.12, z }, 13.8, r); if (Math.abs(q.dx) + Math.abs(q.dy) + Math.abs(q.dz) < 1e-3) { stelle(a, x, z, Math.round(zz() * 4) * Math.PI / 2, y); da++; } } continue; }
    for (const [, p] of pads.filter(p => p.r > 14).map(p => [zz(), p]).sort((x, y) => x[0] - y[0])) { if (da >= soll) break; for (let i = 0; i < 40; i++) { const w = zz() * 6.28, r = p.r * (0.4 + zz()), x = p.x + Math.sin(w) * r, z = p.z + Math.cos(w) * r; if (abstand(a, x, z, 230 * Math.sqrt(k)) && frei(a, x, z, w)) { stelle(a, x, z, w); da++; break; } } }
  }
  return aus;
}
