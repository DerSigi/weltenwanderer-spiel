// Bots mit Fahrzeugen: hinlaufen, einsteigen, Teamkollegen mitnehmen, fahren, fliegen, vom Beifahrerplatz schießen, aussteigen.
// Der Bot setzt nur ai.eingabe (Gas, Lenkung …), gerechnet wird in fahrbetrieb.js mit derselben Physik wie beim Menschen.
import { Vector3 } from 'three';
import { heightAt } from '../world/terrain.js';
import { FAHRZEUGE, winkel, bodenUnter } from '../game/fahrphysik.js';
import { einsteigen, aussteigen, sitzwechsel, sitzOrt } from './fahrbetrieb.js';
import { landing } from './bots.js';
import { sicht, schiesse } from './botKampf.js';
import { richte } from './botZielen.js';
import { gehen, TEMPO } from './botWege.js';
import { kanonier, mgSchuetze, jagdflug } from './botBord.js';

const klemme = (v, a, b) => Math.max(a, Math.min(b, v)), weit = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const kollegen = (game, bot) => [...game.players.values()].filter(o => o !== bot && o.team === bot.team && o.alive && o.inMatch && !o.down && !o.sitz && o.state?.p && !['bus', 'fall', 'glide'].includes(o.state.po));

/** Zu Fuß: lohnt sich ein Fahrzeug? Läuft hin und steigt ein. true = Bot ist damit beschäftigt. */
export function zumFahrzeug(game, bot, now, dt, ziel) {
  const { ai, state: s } = bot; if (now < (ai.meide || 0)) return false; const [x, , z] = s.p;
  if (!ai.wagen && now > (ai.suche || 0)) {
    ai.suche = now + 1500; let best = null, bd = 75; const lang = weit([x, z], ziel) > 65;
    for (const f of game.fz.values()) {
      if (f.wrack || !f.s.includes(0) || f.hp < 200 || (ai.nie || []).includes(f.id)) continue; const freund = f.s.some(id => id && game.players.get(id)?.team === bot.team), fremd = f.s.some(id => id && game.players.get(id)?.team !== bot.team);
      if (fremd || (!freund && (!lang || f.reserviert > now))) continue; const hin = weit([x, z], [f.z.x, f.z.z]), d = hin * (freund ? 0.4 : 1); if (!freund && hin + weit([f.z.x, f.z.z], ziel) * 0.4 > weit([x, z], ziel) * 0.9) continue; if (d < bd) { bd = d; best = f; }
    }
    if (best) { ai.wagen = best.id; ai.wagenBis = now + 22000; if (!best.s[0]) best.reserviert = now + 20000; }
  }
  const f = ai.wagen && game.fz.get(ai.wagen); if (!f) { ai.wagen = 0; return false; }
  if (now > ai.wagenBis || f.wrack || !f.s.includes(0)) { (ai.nie ||= []).push(ai.wagen); ai.wagen = 0; return false; }
  const d = weit([x, z], [f.z.x, f.z.z]); s.y = Math.atan2(x - f.z.x, z - f.z.z);
  if (d < FAHRZEUGE[f.a].laenge / 2 + (f.a === 'boot' ? 11 : 1.6)) {
    ai.wagen = 0; if (!einsteigen(game, bot, f.id)) { ai.meide = now + 8000; return false; }
    Object.assign(ai, { fahrtSeit: now, steckt: 0, fest: 0, zurueck: 0, fahrziel: null, flug: 'hoch', warte: bot.sitz.i === 0 && kollegen(game, bot).some(o => weit([o.state.p[0], o.state.p[2]], [x, z]) < 45) ? now + 8000 : 0, mut: 1 - ai.typ.druck * (.6 + Math.random() * .4) }); return true;
  }
  const y = Math.max(heightAt(f.z.x, f.z.z), f.z.y), r = gehen(game, bot, [f.z.x, y, f.z.z], now, dt, { tempo: TEMPO.sprinten, nah: FAHRZEUGE[f.a].laenge / 2 + 1.2 }); if (r === 'nein') { (ai.nie ||= []).push(ai.wagen); ai.wagen = 0; return false; } return true;
}

/** Freie Strecke in Richtung a (Gierwinkel) bis L Meter: 0..1. */
const _a = new Vector3(), _b = new Vector3();
function frei(game, f, a, L, boot) {
  const z = f.z, s = -Math.sin(a), c = -Math.cos(a); let alt = z.y, rest = 1;
  for (let i = 1; i <= 4; i++) { const t = L * i / 4, h = heightAt(z.x + s * t, z.z + c * t); if (boot ? h > -0.75 : h < 0.5 || Math.abs(h - alt) > L / 4 * 0.6 + 0.35) { rest = (i - 1) / 4; break; } alt = h; }
  if (rest === 0) return 0; const l = L * rest; _a.set(z.x, z.y + 0.9, z.z); _b.set(z.x + s * l, (boot ? 0 : heightAt(z.x + s * l, z.z + c * l)) + 0.9, z.z + c * l).sub(_a); const n = _b.length(); _b.divideScalar(n);
  const h = game.collision.raycast(_a, _b, n); return h && !h.gelaende ? rest * Math.max(0, h.distance - 1.5) / n : rest;
}
function lenken(game, f, ai, ziel, tempo, boot) {
  const z = f.z, e = ai.eingabe, v = Math.hypot(z.vx, z.vz), L = 8 + v * 1.1, soll = Math.atan2(z.x - ziel[0], z.z - ziel[1]), now = game.now();
  if (now < ai.zurueck) { e.gas = -1; e.lenk = ai.dreh; return; }
  let best = 0, bk = 1e9; for (const o of [0, .3, -.3, .65, -.65, 1.05, -1.05, 1.6, -1.6, 2.3, -2.3]) { const a = soll + o, w = frei(game, f, a, L, boot), k = Math.abs(o) * 0.7 + (1 - w) * 3 + Math.abs(winkel(a - z.ya)) * 0.12; if (k < bk) { bk = k; best = a; ai.offen = w; } if (o === 0 && w === 1) break; }
  const da = winkel(best - z.ya); e.lenk = klemme(-da * 1.7, -1, 1); const vz = tempo * klemme(ai.offen, 0.25, 1) * (1 - Math.min(0.7, Math.abs(da) * 0.6)); e.gas = v < vz ? 1 : v > vz + 3 ? -0.8 : 0; e.bremse = false;
  ai.fest = v < 1.1 ? (ai.fest || 0) + 0.1 : 0; if (ai.fest > 1.8) { ai.fest = 0; ai.steckt++; ai.zurueck = now + 1300 + Math.random() * 700; ai.dreh = Math.random() < 0.5 ? 1 : -1; }
}
const alleRaus = (game, f, now) => { for (const id of f.s.slice()) { const p = id && game.players.get(id); if (p?.bot && aussteigen(game, p)) { p.ai.meide = now + 25000 + Math.random() * 20000; p.ai.goal = null; } } };

/** Mensch im Team, der gerade in der Nähe zu Fuß unterwegs ist (und nicht mitfährt). */
/** Wo der Mensch im Team zu Fuß unterwegs ist: dorthin fährt ein Bot, statt allein durchs Gelände. */
const zumMenschen = (ai, zone) => { const m = (ai.trupp?.menschen || []).find(o => !o.sitz && o.alive && o.state?.p && !['bus', 'fall', 'glide'].includes(o.state.po)); return m && ai.trupp.befehl?.art !== 'frei' && Math.hypot(m.state.p[0] - zone.x, m.state.p[2] - zone.z) < zone.r ? m.state.p : null; };
const draussen = (ai, hier) => (ai.trupp?.menschen || []).find(m => !m.sitz && !m.down && m.state?.p && !['bus', 'fall', 'glide'].includes(m.state.po) && weit([m.state.p[0], m.state.p[2]], hier) < 60);
/** Bot sitzt im Fahrzeug. */
export function fahrtBot(game, bot, now, dt, zone) {
  const { ai, state: s } = bot, f = game.fz.get(bot.sitz.f), d = FAHRZEUGE[f.a], z = f.z, o = sitzOrt(f, bot.sitz.i); s.p = [+o.x.toFixed(2), +o.y.toFixed(2), +o.z.toFixed(2)]; s.po = 'sitz'; s.pi = 0;
  const ziel = sicht(game, bot, 0.8), blick = z.ya + d.sitze[bot.sitz.i].ya;
  const hier0 = [z.x, z.z];
  if (bot.sitz.i > 0) { // Mitfahrer
    s.w = ai.w; const vorher = s.y; s.y = +blick.toFixed(3); const fahrer = game.players.get(f.s[0]);
    if (d.sitze[bot.sitz.i].waffe) mgSchuetze(game, bot, f, ziel, now, vorher, dt); else if (ziel && richte(bot, vorher, Math.atan2(s.p[0] - ziel.aim.x, s.p[2] - ziel.aim.z), dt)) { schiesse(game, bot, ziel, now, 0.6); }
    // Der Mensch ist ausgestiegen: mit ihm aussteigen statt allein davonzufahren
    if (!fahrer && draussen(ai, hier0)) { if (Math.hypot(z.vx, z.vz) < 3 && aussteigen(game, bot)) ai.meide = now + 6000; return; }
    if (!fahrer && !sitzwechsel(game, bot, 0)) return; if (!fahrer) { Object.assign(ai, { fahrtSeit: now, flug: 'hoch', steckt: 0, fahrziel: null, mut: 1 - ai.typ.druck * (.6 + Math.random() * .4), warte: 0, zurueck: 0 }); }
    else if (!fahrer.bot && now - (f.zuletzt || 0) > 60000 && Math.hypot(z.vx, z.vz) < 1 && ziel) aussteigen(game, bot); return;
  }
  s.w = null; s.y = +z.ya.toFixed(3); const e = ai.eingabe ||= { gas: 0, lenk: 0, hoch: 0, bremse: false, an: true }; e.an = true; e.hoch = 0; if (now < ai.warte && f.s.includes(0)) { e.gas = e.lenk = 0; return; }
  const hier = [z.x, z.z], raus = weit(hier, [zone.x, zone.z]) > zone.r - 25, mitte = [game.zone.ncx, game.zone.ncz], dauer = now - ai.fahrtSeit;
  if (d.jet) return jagdflug(game, bot, f, e, now, raus, mitte, () => aussteigen(game, bot) && (ai.meide = now + 40000));
  if (d.art === 'luft') return fliegen(game, bot, f, e, ai, now, raus, mitte, hier);
  const neuesZiel = () => { const a = Math.random() * 6.28, r = Math.min(game.zone.nr * .7, 260) * Math.sqrt(Math.random()); return [mitte[0] + Math.cos(a) * r, mitte[1] + Math.sin(a) * r]; };
  if (d.art === 'wasser') {
    if (!ai.fahrziel) { const l = game.plaetze.filter(p => p.a === 'boot' && weit([p.x, p.z], hier) > 60).sort((a, b) => weit([a.x, a.z], mitte) - weit([b.x, b.z], mitte)); const p = l[Math.floor(Math.random() * Math.min(3, l.length))]; ai.fahrziel = p ? [p.x, p.z] : hier; }
    lenken(game, f, ai, ai.fahrziel, d.vmax * 0.8, true); if (weit(hier, ai.fahrziel) < 16 || dauer > 80000 || ai.steckt > 2 || f.hp < 150 || (raus && dauer > 15000)) { alleRaus(game, f, now); if (bot.sitz && now > ai.zurueck) { ai.fahrziel = null; ai.steckt = 0; } } return;
  }
  if (d.turm) { // Panzer: Gegner bekämpfen, dabei langsam weiterfahren statt auszusteigen
    kanonier(game, bot, f, e, ziel, now); if (ziel && !raus) { ai.zielT = now; if (ziel.real < 90) { e.gas = 0; e.lenk = 0; e.bremse = true; return; } }
  }
  // Teamkollegen abholen, sonst zur Zone
  const wartet = f.s.includes(0) && !raus && kollegen(game, bot).filter(k => weit([k.state.p[0], k.state.p[2]], hier) < 220 && !(ai.abgeholt || []).includes(k.id)).sort((a, b) => weit([a.state.p[0], a.state.p[2]], hier) - weit([b.state.p[0], b.state.p[2]], hier))[0];
  if (wartet) { const w = [wartet.state.p[0], wartet.state.p[2]]; if (weit(w, hier) < 13) { (ai.abgeholt ||= []).push(wartet.id); ai.warte = now + 6000; if (wartet.bot) { wartet.ai.wagen = f.id; wartet.ai.wagenBis = now + 9000; wartet.ai.meide = 0; } e.gas = 0; e.bremse = true; return; } lenken(game, f, ai, w, 14); if (ai.steckt > 3) (ai.abgeholt ||= []).push(wartet.id); return; }
  const B = ai.trupp?.befehl; if (B?.art === 'ping' && B.p && ai.pingT !== B.t && Math.hypot(B.p[0] - zone.x, B.p[2] - zone.z) < zone.r) { ai.pingT = B.t; ai.fahrziel = [B.p[0], B.p[2]]; ai.fahrtSeit = now; ai.steckt = 0; } // Markierung eines Menschen: dorthin fahren
  if (!raus && B?.art !== 'ping' && draussen(ai, hier)) { e.gas = 0; e.bremse = true; if (Math.hypot(z.vx, z.vz) < 3) alleRaus(game, f, now); return; }
  const m = B?.art !== 'ping' && zumMenschen(ai, zone); if (m) ai.fahrziel = [m[0], m[2]]; else if (!ai.fahrziel) ai.fahrziel = neuesZiel();
  lenken(game, f, ai, raus ? mitte : ai.fahrziel, d.vmax * 0.72); const v = Math.hypot(z.vx, z.vz), da = weit(hier, ai.fahrziel) < 15;
  if (ziel && !raus && ziel.real < 55 && ai.mut < 0.35 && !ziel.other.sitz && !d.turm) { lenken(game, f, ai, [ziel.aim.x, ziel.aim.z], d.vmax * 0.8); return; } // Draufgänger fahren drauf
  if ((ziel && !raus && ziel.real < 60 && dauer > 6000 && !d.turm) || ai.steckt > (raus ? 2 : 4) || f.hp < 170 || (!raus && (da || dauer > (d.turm ? 200000 : 75000) + ai.mut * 60000))) { e.gas = 0; e.bremse = true; if (v < 3) alleRaus(game, f, now); }
}
function fliegen(game, bot, f, e, ai, now, raus, mitte, hier) {
  const z = f.z, col = game.collision, h = z.y - Math.max(0, bodenUnter(col, z.x, z.y, z.z, 1)), v = -z.vx * Math.sin(z.ya) - z.vz * Math.cos(z.ya); e.gas = e.lenk = 0;
  const m = !ai.fahrziel && zumMenschen(ai, game.zone); if (m) { ai.fahrziel = landing(m[0], m[2], col); ai.flug = 'hoch'; }
  if (!ai.fahrziel) { const a = Math.random() * 6.28, r = Math.min(game.zone.nr * .6, 220) * Math.random(); ai.fahrziel = landing(mitte[0] + Math.cos(a) * r, mitte[1] + Math.sin(a) * r, col); ai.flug = 'hoch'; }
  const ziel = [ai.fahrziel[0], ai.fahrziel[2]], d = weit(hier, ziel), da = winkel(Math.atan2(z.x - ziel[0], z.z - ziel[1]) - z.ya); let vor = 0; for (const t of [0, 30, 60, 95]) vor = Math.max(vor, heightAt(z.x - Math.sin(z.ya) * t, z.z - Math.cos(z.ya) * t)); const hoch = vor + 36;
  if (ai.flug === 'hoch') { e.hoch = 1; if (h > 16) ai.flug = 'weg'; return; }
  if (ai.flug === 'weg') {
    e.hoch = klemme((hoch - z.y) * 0.12, -0.6, 1); e.lenk = klemme(-da * 1.6, -1, 1); const steil = z.y < vor + 12; if (d > 14 && Math.abs(da) < 0.6 && !steil) e.gas = d < v * v / 11 + 10 ? -0.3 : klemme(d / 70, 0.2, 1);
    if (d < 16 && Math.abs(v) < 6) ai.flug = 'runter'; else if (now - ai.fahrtSeit > 120000) { ai.fahrziel = null; ai.fahrtSeit = now; } return;
  }
  e.hoch = h > 9 ? -0.7 : -0.32; if (d > 3 && h > 5) { e.lenk = klemme(-da * 1.4, -1, 1); if (Math.abs(da) < 0.5 && d > 5) e.gas = 0.1; }
  if (z.b) { e.hoch = -1; alleRaus(game, f, now); }
}
