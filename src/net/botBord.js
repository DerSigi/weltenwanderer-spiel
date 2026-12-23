// Bots an Bordwaffen: Turm richten und Kanone abfeuern, Turm-MG, Jagdflugzeug fliegen und im Anflug schießen. Aufgerufen aus botfahrt.js.
import { Vector3 } from 'three';
import { heightAt, WORLD_SIZE } from '../world/terrain.js';
import { FAHRZEUGE, BORDWAFFEN, winkel, muendung } from '../game/fahrphysik.js';
import { schaden, meldeVorrat } from './fahrbetrieb.js';
import { feuern, durchschlag, geschuetzt } from './bordwaffen.js';
import { richte, anlegen } from './botZielen.js';
import { kaempfer, laerm, getarnt, rauchDazwischen } from './botKampf.js';

const klemme = (v, a, b) => Math.max(a, Math.min(b, v)), streu = () => Math.random() + Math.random() - 1, r2 = (v) => +v.toFixed(2), _a = new Vector3(), _d = new Vector3();
const richtung = (z, p, h) => { const dx = p.x - z.x, dy = p.y - z.y - h, dz = p.z - z.z; return { ya: Math.atan2(-dx, -dz), ni: Math.atan2(dy, Math.hypot(dx, dz)), weit: Math.hypot(dx, dy, dz) }; };
const frei = (game, a, b) => { _d.copy(b).sub(a); const l = _d.length(); return l < 0.01 || !game.collision.raycast(a, _d.divideScalar(l), l); };

/** Panzerfahrer: Rohr auf den Gegner, feuern, sobald es steht. Ohne Gegner zeigt der Turm nach vorn. */
export function kanonier(game, bot, f, e, ziel, now) {
  const { ai } = bot, z = f.z, w = BORDWAFFEN.kanone; e.blick ||= { ya: z.ya, ni: 0 };
  if (!ziel) { e.blick.ya = z.ya; e.blick.ni = 0; ai.rohrAb = 0; return; }
  if (ai.rohrZiel !== ziel.other.id) { ai.rohrZiel = ziel.other.id; ai.rohrAb = now + 700 + ai.typ.reaktion; ai.rohrFehler = null; }
  const fehler = ai.rohrFehler ||= [streu() * 2.6 / ai.typ.koennen, streu() * 0.8, streu() * 2.6 / ai.typ.koennen], v = ziel.other.sitz && game.fz.get(ziel.other.sitz.f)?.z, t = ziel.real / w.v;
  const p = { x: ziel.aim.x + fehler[0] + (v ? v.vx * t : 0), y: ziel.aim.y - 0.7 + fehler[1] * 0.4 + w.fall * t * t / 2, z: ziel.aim.z + fehler[2] + (v ? v.vz * t : 0) }, q = richtung(z, p, 1.9); e.blick.ya = q.ya; e.blick.ni = q.ni;
  const m = muendung(f.a, z), da = Math.abs(winkel(Math.atan2(-m.r.x, -m.r.z) - q.ya)), dn = Math.abs(Math.asin(klemme(m.r.y, -1, 1)) - q.ni);
  if (now > ai.rohrAb && da < 0.025 && dn < 0.05 && feuern(game, bot)) { laerm(game, bot.state.p, bot); ai.rohrFehler = null; ai.rohrAb = now + 600 + Math.random() * 1400; }
}

/** Schüsse einer schnellen Bordwaffe: Leuchtspur für alle, Treffer nach Wahrscheinlichkeit p. */
function garbe(game, bot, f, id, von, ziel, p, n) {
  const w = BORDWAFFEN[id], q = ziel.other, wagen = q.sitz && game.fz.get(q.sitz.f); let treffer = 0;
  for (let i = 0; i < n; i++) { if (w.mun && !(f.mun > 0)) break; if (w.mun && --f.mun % 50 === 0) meldeVorrat(game, f); const da = Math.random() < p; if (da) treffer++; const s = 0.4 + ziel.real * 0.014, b = [ziel.aim.x + (da ? 0 : streu() * s * 2), ziel.aim.y - (da ? 0 : Math.random() * 0.8), ziel.aim.z + (da ? 0 : streu() * s * 2)]; game.broadcast({ t: 'shot', id: bot.id, a: [von.x, von.y, von.z].map(r2), b: b.map(r2), w: id }); }
  bot.schussT = game.now(); laerm(game, bot.state.p, bot); if (!treffer) return;
  if (wagen && (geschuetzt(game, q) || Math.random() < 0.75)) schaden(game, wagen, durchschlag(wagen, w.fz * treffer, bot.state.p, id), bot, id); else game.damage(q, w.dmg * treffer, bot, id, false);
}
/** Turm-MG: Feuerstöße mit Pausen. */
export function mgSchuetze(game, bot, f, ziel, now, vorher, dt) {
  const { ai, state: s } = bot; s.w = null; if (!ziel || ziel.real > 150) { ai.mgAb = now + 500; return; }
  const q = richtung({ x: s.p[0], y: s.p[1], z: s.p[2] }, ziel.aim, 0.6); s.pi = +q.ni.toFixed(3); const da = richte(bot, vorher, q.ya, dt); s.y = +s.y.toFixed(3); if (!anlegen(bot, ziel.other.id, ziel.real, null, now) || !da || now < (ai.mgAb || 0)) return;
  if (!(ai.mgRest > 0)) ai.mgRest = 6 + Math.floor(Math.random() * 9); garbe(game, bot, f, 'turmmg', { x: s.p[0] - Math.sin(q.ya) * 1.3, y: s.p[1] + 0.5, z: s.p[2] - Math.cos(q.ya) * 1.3 }, ziel, klemme(0.3 - ziel.real * 0.0016, 0.05, 0.3) * ai.typ.koennen, 1); if (--ai.mgRest <= 0) ai.mgAb = now + 500 + Math.random() * 900;
}

// ---------- Jagdflugzeug ----------
/** Lohnendes Ziel im Umkreis: Gegner in Fahrzeugen zuerst, dann Fußgänger im Freien. */
function luftziel(game, bot, z) {
  _a.set(z.x, z.y + 1, z.z); let best = null, bw = 1e9;
  for (const o of kaempfer(game)) { if (o.team === bot.team || o.down || getarnt(o, 99, game.now())) continue; const [x, y, w] = o.state.p, d = Math.hypot(x - z.x, y - z.y, w - z.z); if (d > 380 || d < 60) continue; const da = Math.abs(winkel(Math.atan2(z.x - x, z.z - w) - z.ya)), k = d + da * 90 - (o.sitz ? 120 : 0) + (geschuetzt(game, o) ? 80 : 0); if (k < bw) { bw = k; best = o; } }
  if (!best) return null; const p = new Vector3(best.state.p[0], best.state.p[1] + 1, best.state.p[2]); return frei(game, _a.clone(), p) && !rauchDazwischen(game, _a, p) ? best : null;
}
/** Bot fliegt. raus = außerhalb der Zone, aussteigen(true) = mit dem Schirm abspringen. */
export function jagdflug(game, bot, f, e, now, raus, mitte, springe) {
  const { ai } = bot, z = f.z, d = FAHRZEUGE[f.a], v = Math.hypot(z.vx, z.vy, z.vz), grund = Math.max(0, heightAt(z.x, z.z)), h = z.y - grund, dauer = now - ai.fahrtSeit; e.blick ||= { ya: z.ya, ni: 0 }; e.gas = 1; e.lenk = e.hoch = 0;
  if (ai.flug === 'hoch') { e.gas = 0; e.hoch = 1; e.blick.ya = z.ya; if (h > 26) { ai.flug = 'kreis'; ai.kreis = Math.random() < 0.5 ? 1 : -1; } return; }
  if (dauer > 100000 + ai.mut * 40000 || f.hp < d.hp * 0.3 || !(f.mun > 0) && dauer > 20000) { // Schluss: über der Zone abspringen
    const L = Math.hypot(z.x - mitte[0], z.z - mitte[1]); if ((L < Math.max(60, game.zone.nr * 0.6) || f.hp < d.hp * 0.15 || dauer > 170000) && h > 45 && springe()) return; e.blick.ya = Math.atan2(z.x - mitte[0], z.z - mitte[1]); e.blick.ni = z.y < grund + 90 ? 0.35 : 0; hindernis(); return;
  }
  if (ai.flug === 'kreis') {
    if (now > (ai.zielAb || 0) && v > 45 && h > 45) { ai.zielAb = now + 700; const o = luftziel(game, bot, z); if (o) { ai.flug = 'anflug'; ai.luftziel = o.id; ai.anflugBis = now + 9000; } }
    const R = klemme(game.zone.nr * 0.8, 130, 300), a = Math.atan2(z.x - mitte[0], z.z - mitte[1]) + ai.kreis * 0.7, p = { x: mitte[0] + Math.sin(a) * R, y: Math.max(grund, 20) + 95, z: mitte[1] + Math.cos(a) * R }, q = richtung(z, p, 0); e.blick.ya = q.ya; e.blick.ni = klemme((p.y - z.y) * 0.012, -0.4, 0.45);
  } else if (ai.flug === 'anflug') {
    const o = game.players.get(ai.luftziel); if (!o?.alive || !o.state?.p || now > ai.anflugBis) { ai.flug = 'kreis'; return; }
    const w = o.sitz && game.fz.get(o.sitz.f)?.z, aim = new Vector3(...o.state.p); aim.y += 0.8; const t = Math.hypot(aim.x - z.x, aim.y - z.y, aim.z - z.z) / 420; if (w) aim.add(_d.set(w.vx * t, w.vy * t, w.vz * t)); const q = richtung(z, aim, 1.3); e.blick.ya = q.ya; e.blick.ni = q.ni; if (v > 60) e.gas = 0;
    const da = Math.hypot(winkel(q.ya - z.ya), q.ni - z.ni); if (q.weit < 85 || h < 26) { ai.flug = 'weg'; ai.wegBis = now + 3800 + Math.random() * 2500; ai.wegYa = z.ya + (Math.random() - 0.5) * 1.2; return; }
    if (q.weit < 300 && da < 0.07) { const m = muendung(f.a, z, ai.rohrNr = (ai.rohrNr || 0) + 1); garbe(game, bot, f, 'bordkanone', m.p, { other: o, aim, real: q.weit }, klemme(0.13 - q.weit * 0.0003, 0.03, 0.12) * ai.typ.koennen * (o.sitz ? 2 : 1), 1 + (Math.random() < 0.45 ? 1 : 0)); }
  } else { e.blick.ya = ai.wegYa; e.blick.ni = 0.5; if (now > ai.wegBis || h > 130) ai.flug = 'kreis'; }
  hindernis();
  function hindernis() { // Berge und Häuser voraus: hochziehen
    let vor = 0; for (const t of [0, 25, 55, 90, 130]) { const x = z.x - Math.sin(z.ya) * t, y = z.z - Math.cos(z.ya) * t; if (Math.max(Math.abs(x), Math.abs(y)) < WORLD_SIZE / 2) vor = Math.max(vor, heightAt(x, y) + (ai.flug === 'anflug' ? t < 60 ? 24 : -999 : 38)); }
    if (z.y < vor) e.blick.ni = Math.max(e.blick.ni, klemme((vor - z.y) * 0.05 + 0.15, 0, 0.95)); else if (ai.flug !== 'anflug' && v > 20) { _a.set(z.x, z.y + 1, z.z); _d.set(z.vx, z.vy, z.vz).normalize(); const t = game.collision.raycast(_a, _d, 90); if (t && !t.gelaende) e.blick.ni = 0.9; }
  }
}
