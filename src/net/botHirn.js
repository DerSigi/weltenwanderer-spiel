// Entscheidungen der Bots im Battle Royale: was ist jetzt am wichtigsten? Reihenfolge in denken():
// Sprung/Seilfahrt, Gas, Gefecht, Teammitglied aufhelfen, heilen, Befehle und Markierungen von Menschen, Beute, Truppführer folgen,
// Geräuschen nachgehen, Fahrzeug, umherziehen und auflauern. Persönlichkeiten stehen in botTypen.js.
import { startRevive, stopHelping, REVIVE_RANGE, able } from './revive.js';
import { nutze } from './interaktiv.js';
import { zumFahrzeug } from './botfahrt.js';
import { gehen, unterwegs, winde, rutsche, flach, standplatz, TEMPO } from './botWege.js';
import { bewaffnet, ladenFertig, nachladen, waffe, defVon, heilmittel, heilen, heiltGerade, mangel, sucheBeute, hole, besonders, benannt, reiz, waffenwahl } from './botBeute.js';
import { sicht, hoere, schiesse, gefecht, flucht, nutzeGadget, kaempfer, getarnt } from './botKampf.js';
import { trupp, sag, markiere, melden, aufraeumen, gabe } from './botTeam.js';
import { geschehen } from './botGeschehen.js';
import { messerZiel, messern, wegstecken } from './botMesser.js';
import { WEAPONS } from '../game/weapons.js';
import { heightAt as boden } from '../world/terrain.js';

const richtung = (a, b) => Math.atan2(a[0] - b[0], a[2] - b[2]), rnd = (a, b) => a + Math.random() * (b - a);
const inZone = (z, p, rand = 0) => Math.hypot(p[0] - z.x, p[2] - z.z) <= z.r - rand;

export function denken(game, bot, now, dt, zone) {
  const { ai, state: s } = bot, t = ai.typ, T = trupp(game, bot, now), Z = game.zone; wegstecken(bot, now); ladenFertig(bot, now); aufraeumen(game, bot, now); s.pi = 0;
  if (unterwegs(game, bot, dt)) return; if (ai.turm && s.p[1] < ai.turm.w.aus[1] - 1.5) ai.turm = null;
  if (now < (ai.gelandet || 0)) { s.po = 'crouch'; return; }
  const gas = !inZone(zone, s.p), eng = !inZone(zone, s.p, Math.min(18, zone.r * .3)), spaet = Math.hypot(s.p[0] - Z.ncx, s.p[2] - Z.ncz) > Z.nr;
  let z = sicht(game, bot); const nahkampf = z && messerZiel(bot, z, now); if (z && !nahkampf) wegstecken(bot, now, true); if (z && !nahkampf && !bewaffnet(bot) && !(z.other.state.w && z.real < 32) && !(bot.vonId === z.other.id && now - (bot.treffT || -1e9) < 3000)) z = null; // wer selbst nichts hat, kümmert sich um unbewaffnete und ferne Gegner nicht
  ai.ziel = z?.other || null;
  if (z) { ai.feind = { id: z.other.id, p: z.other.state.p.slice(), t: now, real: z.real }; if (!z.other.down) melden(game, bot, z, now); }
  const raus = Math.max(0, Math.hypot(s.p[0] - Z.ncx, s.p[2] - Z.ncz) - Z.nr) * (game.collision.navi ? 340 : 240); // so lange braucht er etwa bis in die nächste Zone (ms)
  const beschuss = now - (bot.treffT || -1e9) < 1500; if (beschuss && !z) { const o = game.players.get(bot.vonId); if (o?.state?.p && ai.schreck !== bot.treffT) { ai.schreck = bot.treffT; ai.feind = { id: o.id, geahnt: !(ai.feind?.id === o.id && !ai.feind.geahnt && now - ai.feind.t < 5000), p: [o.state.p[0] + rnd(-4, 4), o.state.p[1], o.state.p[2] + rnd(-4, 4)], t: now }; ai.sehAb = 0; ai.beute = ai.beute && !bewaffnet(bot) ? ai.beute : null; if (Math.random() < .5) sag(game, bot, 'getroffen'); } }
  const frisch = ai.feind && now - ai.feind.t < 6000 ? ai.feind : null, nah = frisch ? flach(frisch.p, s.p) : 1e9;

  // Teammitglied am Boden: nächster und hilfsbereitester geht, solange kein Gegner nah ist oder jemand anders ihn beschäftigt
  let mate = hilfsbeduerftig(game, bot, T, now); if (mate && (z && z.real < 30 && !z.other.down && !T.leute.some(o => o !== bot && able(o) && o.ai?.ziel) || gas && zone.r > 5 && flach(mate.state.p, s.p) > 12)) mate = null;
  if (bot.helping && (!mate || bot.helping !== mate.id)) stopHelping(game, bot);
  if (heiltGerade(game, bot, now)) { // Behandlung läuft; bei Treffern bricht ab, wer noch kämpfen will
    if (beschuss && z && (z.real < 20 || t.mut > .6) || gas && zone.r > 5 && Z.dmg > 3) ai.heilt = null; else { s.po = 'crouch'; return; }
  }
  if (mate && aufhelfen(game, bot, mate, T, now, dt, frisch)) return;
  if (gas && (!z || Z.dmg >= 4 || !bewaffnet(bot) || z.real > 35)) { if (!ai.gasT || now - ai.gasT > 30000) { ai.gasT = now; sag(game, bot, 'gas'); } ai.turm && abstieg(game, bot, dt, now); if (!ai.seil && !ai.bogen) zurZone(game, bot, now, dt, zone); if (z && !ai.seil) nebenbei(game, bot, z, now); return; }
  const M = !bot.ai.ziel?.down && T.fuehrer !== bot && !T.fuehrer?.bot && able(T.fuehrer || {}) && T.fuehrer.state?.p && !['bus', 'fall', 'glide'].includes(T.fuehrer.state.po) && T.befehl?.art !== 'warte' ? flach(T.fuehrer.state.p, s.p) : 0; // Abstand zum Menschen, dem er folgt
  if (nahkampf && ai.messer.anlass === 'leer' && ai.beute && flach(ai.beute.p, s.p) < z.real * .7 && hole(game, bot, now, dt)) return; // die Waffe liegt näher als der Gegner
  if (z && nahkampf) { ai.wache = 0; ai.beute = null; ai.kampf = null; messern(game, bot, z, now, dt); return; }
  if (z && M > 45 && z.real > 28 && !beschuss) { nebenbei(game, bot, z, now); const c = T.fuehrer.state.p; if (gehen(game, bot, ai.folgt?.p && flach(ai.folgt.p, c) < 14 ? ai.folgt.p : (ai.folgt = { c: c.slice(), p: standplatz(game, c) || c.slice() }).p, now, dt, { tempo: TEMPO.sprinten, nah: 2 }) !== 'nein') return; }
  if (z) { ai.wache = 0; if (!bewaffnet(bot) && (ai.beute || beuteSuchen(game, bot, now, 60) || beuteSuchen(game, bot, now, 170)) && (flach(ai.beute.p, s.p) < Math.max(z.real * .7, flach(ai.beute.p, z.other.state.p) - 2) || Math.cos(richtung(s.p, ai.beute.p) - richtung(s.p, z.other.state.p)) < .3) && hole(game, bot, now, dt)) return; ai.beute = null; gefecht(game, bot, z, now, dt); return; }

  // ---- Kein Gegner in Sicht ----
  if (ai.kampf) { if (ai.kampf.art === 'flucht' && now < ai.kampf.bis + 2500 && frisch && nah < 60) { if (now < ai.kampf.bis) { flucht(game, bot, frisch.p, now, dt); return; } } else if (now > ai.kampf.bis) ai.kampf = null; }
  if (!ai.laden && waffe(bot) && waffe(bot).m < defVon(waffe(bot)).mag * (frisch ? .5 : .85)) nachladen(bot, now); if (!frisch && waffe(bot) && ai.w && !ai.laden && now > (ai.wechselAb || 0)) { ai.wechselAb = now + 3000; const i = s.inv.findIndex(o => o && o.m < defVon(o).mag * .5 && s.am[WEAPONS[o.w].ammo] > 0); if (i >= 0 && i !== ai.slot) { ai.slot = i; ai.w = s.w = s.inv[i].w; nachladen(bot, now); } else waffenwahl(bot, 25, now); }
  const mittel = now > (ai.heilAb || 0) && heilmittel(bot, !frisch); if (mittel && !(frisch && nah < 14 && t.mut > .5)) { if (!(frisch && nah < 40 && t.mut < .75) || ai.versteckt || now - frisch.t > 2500) { ai.versteckt = false; ai.heilAb = now + 400; heilen(bot, mittel, now); s.po = 'crouch'; return; } flucht(game, bot, frisch.p, now, dt); if (s.po === 'crouch' && !ai.bogen) ai.versteckt = true; return; }
  if (now > (ai.gadgetAb || 0)) nutzeGadget(game, bot, 'ruhe', frisch?.p || T.feind?.p, now); wittern(game, bot, now);
  if (ai.turm) { aufDemTurm(game, bot, now, dt, spaet || eng); return; }
  if (eng || spaet && now > Z.waitEnd - raus * (1.2 - .5 * t.mut) - 20000 * (1 - t.mut)) { if (ai.beute && !eng && hole(game, bot, now, dt)) return; if (!eng && beuteSuchen(game, bot, now, 14) && hole(game, bot, now, dt)) return; zurZone(game, bot, now, dt, zone); return; }

  const B = T.befehl, chef = T.fuehrer !== bot && T.fuehrer?.state?.p && !['bus', 'fall', 'glide'].includes(T.fuehrer.state.po) ? T.fuehrer : null, mensch = chef && !chef.bot;
  const geschenk = gabe(game, bot, now); if (geschenk) { gehen(game, bot, geschenk, now, dt, { tempo: TEMPO.sprinten, nah: 2.4 }); return; }
  if (!bewaffnet(bot)) { // ohne Waffe: nichts ist wichtiger als die nächste Truhe
    if (frisch && nah < 18) { flucht(game, bot, frisch.p, now, dt); return; } const ruf = mensch && B?.art === 'folge' ? (flach(chef.state.p, s.p) > 40 ? 25 : 45) : 170; // „folgt mir“: nur noch mitnehmen, was am Weg liegt
    if (ai.beute || beuteSuchen(game, bot, now, Math.min(60, ruf)) || ruf > 60 && beuteSuchen(game, bot, now, ruf) || !T.menschen.length && beuteSuchen(game, bot, now, 480)) if (hole(game, bot, now, dt)) return;
  }
  if (B && !(B.art === 'folge') && befolgen(game, bot, T, B, now, dt, zone)) return;
  if (game.geschehen && !(frisch && nah < 25) && geschehen(game, bot, now, dt, chef, mensch, B?.art === 'frei' ? 90 : 26)) return; // Aufträge, zweite Chance, Händler, Lieferungen
  // Dem Team zu Hilfe
  if (!frisch && T.feind && now - T.feind.t < 5000 && T.feind.von !== bot.id && bewaffnet(bot) && M < 40 && flach(T.feind.p, s.p) < 90 && (t.hilfe > .45 || mensch)) { ai.feind = { ...T.feind, geahnt: true }; if (flach(T.feind.p, s.p) > 24) { gehen(game, bot, T.feind.p, now, dt, { tempo: TEMPO.sprinten, nah: 18 }); return; } }
  if (frisch && bewaffnet(bot) && M < 32 && nachsetzen(game, bot, frisch, nah, now, dt)) return;
  const leine = mensch ? (B?.art === 'frei' ? 90 : B?.art === 'folge' ? 9 : 26) : chef ? 48 : 1e9, zumChef = chef ? flach(chef.state.p, s.p) : 0;
  if (chef?.sitz && zumFahrzeug(game, bot, now, dt, [chef.state.p[0], chef.state.p[2]])) return;
  if (ai.beute && (!chef || flach(ai.beute.p, chef.state.p) < leine + 14)) { if (hole(game, bot, now, dt)) return; } else ai.beute = null;
  if (zumChef < leine * 1.15 && beuteSuchen(game, bot, now, Math.min(leine, 22 + 45 * t.gier * mangel(bot) + 12 * t.gier), mensch ? chef.state.p : null) && hole(game, bot, now, dt)) return;
  if (chef && folgen(game, bot, chef, T, mensch, leine, zumChef, now, dt)) return;
  umherziehen(game, bot, now, dt, zone, chef, frisch);
}

/** Nebenbei schießen, während er vor dem Gas wegläuft. */
function nebenbei(game, bot, z, now) { if (z.real < 40 && bewaffnet(bot)) schiesse(game, bot, z, now, .7); }

function zurZone(game, bot, now, dt, zone) {
  const { ai, state: s } = bot, Z = game.zone; let g = ai.zonenziel;
  if (!g || g.nr !== Z.idx || now > g.bis) { const c = ai.trupp?.fuehrer !== bot && ai.trupp?.fuehrer?.state?.p, r = Z.nr * (.25 + .5 * (1 - ai.typ.druck)), a = Math.atan2(s.p[2] - Z.ncz, s.p[0] - Z.ncx) + rnd(-.5, .5); let p = null; if (c && Math.hypot(c[0] - Z.ncx, c[2] - Z.ncz) < Z.nr && flach(c, s.p) < 120) p = c.slice(); else for (let i = 0; i < 8 && !p; i++) { const w = a + i * .5, h = landeplatz(game, Z.ncx + Math.cos(w) * r * (1 - i * .1), Z.ncz + Math.sin(w) * r * (1 - i * .1)); if (h) p = h; } g = ai.zonenziel = { nr: Z.idx, p: p || [Z.ncx, s.p[1], Z.ncz], bis: now + 25000 }; ai.gang = null; ai.beute = null; ai.goal = null; }
  if (!bot.ai.trupp?.menschen.length && flach(g.p, s.p) > 70 && zumFahrzeug(game, bot, now, dt, [g.p[0], g.p[2]])) return;
  const r = gehen(game, bot, g.p, now, dt, { tempo: TEMPO.sprinten, nah: 3 }); if (r === 'nein') g.bis = 0; if (r === 'da') { g.bis = Math.min(g.bis, now + 4000); s.po = 'crouch'; }
}
/** Begehbarer Punkt bei (x, z) auf dem Boden, in der Stadt ein Punkt im Freien. */
function landeplatz(game, x, z) { const N = game.collision.navi; if (N) { const k = N.zufall(x, z, 25, 'frei'); return k >= 0 ? N.punkt(k) : null; } return standplatz(game, [x, boden(x, z), z]); }

// ---------- Aufhelfen ----------
function hilfsbeduerftig(game, bot, T, now) {
  let best = null, bd = 95; for (const o of T.leute) { if (o === bot || !o.down || !o.state?.p || bot.ai.pech?.get('h' + o.id) > now) continue; if (o.down.helper && o.down.helper !== bot.id) continue; const L = flach(o.state.p, bot.state.p); if (L > bd) continue; const eher = T.leute.some(k => k !== bot && k.bot && able(k) && !k.sitz && k.ai.mate === o.id && now - k.ai.mateT < 800); if (!eher) { bd = L; best = o; } }
  if (best) { if (bot.ai.mate !== best.id) { bot.ai.mateSeit = now; sag(game, bot, 'helfe', { name: best.name }, !best.bot); } bot.ai.mate = best.id; bot.ai.mateT = now; } else bot.ai.mate = 0; return best;
}
function aufhelfen(game, bot, mate, T, now, dt, frisch) {
  const { ai, state: s } = bot, q = mate.state.p, L = flach(q, s.p); if (now - ai.mateSeit > 32000 && bot.helping !== mate.id) { (ai.pech ||= new Map()).set('h' + mate.id, now + 20000); return false; }
  if (L < REVIVE_RANGE * .7 && Math.abs(q[1] - s.p[1]) < 1.6) { if (frisch && !bot.helping) nutzeGadget(game, bot, 'hilfe', frisch.p, now); s.po = 'crouch'; s.y = richtung(s.p, q); if (bot.helping !== mate.id) startRevive(game, bot, mate.id); return true; }
  if (bot.helping) stopHelping(game, bot); const r = gehen(game, bot, q, now, dt, { tempo: TEMPO.sprinten, nah: REVIVE_RANGE * .6 }); if (r === 'nein') (ai.pech ||= new Map()).set('h' + mate.id, now + 8000); return r !== 'nein';
}

// ---------- Beute ----------
function beuteSuchen(game, bot, now, weit, um = null) {
  const { ai } = bot; if (ai.beute) return true; if (now < (ai.sucheAb || 0) && weit <= (ai.sucheWeit || 0)) return false; ai.sucheAb = now + 900 + Math.random() * 700; ai.sucheWeit = weit;
  ai.beute = sucheBeute(game, bot, now, weit, um); if (ai.beute) ai.sucheAb = 0;
  // Was er selbst nicht braucht, aber gut ist, zeigt er den Menschen im Team
  if (ai.trupp?.menschen.length && now > (ai.zeigAb || 0)) { ai.zeigAb = now + 4000; for (const it of game.items.values()) if (besonders(it) && flach([it.x, 0, it.z], bot.state.p) < 14 && !reiz(bot, it) && !(ai.trupp.gezeigt ||= new Set()).has(it.id) && !ai.nicht?.has(it.id)) { ai.trupp.gezeigt.add(it.id); if (markiere(game, bot, [it.x, it.y ?? bot.state.p[1], it.z], 20000)) sag(game, bot, 'beute', { was: benannt(it) }, true); break; } }
  return !!ai.beute;
}

// ---------- Befehle von Menschen ----------
function befolgen(game, bot, T, B, now, dt, zone) {
  const { ai, state: s } = bot; if (B.art === 'frei') return false;
  if (B.art === 'warte') { const p = ai.posten || s.p; if (flach(p, s.p) > 4) { gehen(game, bot, p, now, dt, { nah: 2 }); return true; } if (beuteSuchen(game, bot, now, 7) && hole(game, bot, now, dt)) return true; umsehen(bot, now); return true; }
  if (B.art === 'zurueck') { const q = T.feind?.p || ai.feind?.p; if (q && flach(q, s.p) < 70) { flucht(game, bot, q, now, dt); return true; } return false; }
  if (!B.p) return false; const L = flach(B.p, s.p); if (!inZone(zone, B.p)) return false;
  if (B.art === 'ping' && L > 3 && [...game.fz.values()].some(f => !f.wrack && Math.hypot(f.z.x - B.p[0], f.z.z - B.p[2]) < 6) && zumFahrzeug(game, bot, now, dt, [B.p[0] + 200, B.p[2]])) return true; // Markierung auf einem Fahrzeug: einsteigen
  if (L < 16) { B.da ||= now; if (B.art === 'ping' && now - B.da > 14000) { T.befehl = null; return false; } if (ai.beute && hole(game, bot, now, dt)) return true; if (beuteSuchen(game, bot, now, 14, B.p) && hole(game, bot, now, dt)) return true; } else if (ai.beute && !bewaffnet(bot)) return false; else ai.beute = null;
  const i = T.leute.indexOf(bot), a = i * 2.1; ai.pingPlatz = ai.pingPlatz?.t === B.t ? ai.pingPlatz : { t: B.t, p: standplatz(game, [B.p[0] + Math.sin(a) * 2.5, B.p[1], B.p[2] + Math.cos(a) * 2.5]) || B.p };
  const r = gehen(game, bot, ai.pingPlatz.p, now, dt, { tempo: L > 12 ? TEMPO.sprinten : TEMPO.laufen, nah: 1.5 }); if (r === 'nein') { if (ai.pingPlatz.p !== B.p) { ai.pingPlatz.p = B.p; ai.gang = null; return true; } return false; } if (r === 'da') umsehen(bot, now); return true;
}
/** Beim Menschen bzw. Truppführer bleiben, jeder auf seiner Seite. */
function folgen(game, bot, chef, T, mensch, leine, L, now, dt) {
  const { ai, state: s } = bot, c = chef.state.p, v = ai.chefP ? flach(ai.chefP, c) / Math.max(.1, (now - ai.chefT) / 1000) : 0; if (!ai.chefP || now - ai.chefT > 1000) { ai.chefV = v; ai.chefP = c.slice(); ai.chefT = now; }
  const weit = mensch ? 7 : 13, steht = (ai.chefV || 0) < 1; if (L < weit * (steht ? 1.3 : .8) && Math.abs(c[1] - s.p[1]) < 2.5) { if (!mensch) return false; umsehen(bot, now, c); return true; }
  if (!mensch && L < leine) return false; const i = T.leute.indexOf(bot), a = (chef.state.y || 0) + (i % 2 ? 2.4 : -2.4) + i * .3, r = mensch ? 3.5 : 6, W = ai.folgt; // schräg hinter ihm
  if (!W || flach(W.c, c) > (L > 30 ? 8 : 3)) ai.folgt = { c: c.slice(), p: standplatz(game, [c[0] - Math.sin(a) * r, c[1], c[2] - Math.cos(a) * r]) || c.slice() };
  if (L > 130 && zumFahrzeug(game, bot, now, dt, [c[0], c[2]])) return true; const g = gehen(game, bot, ai.folgt.p, now, dt, { tempo: mensch && L > 16 ? 7.5 : L > 11 ? TEMPO.sprinten : TEMPO.laufen, nah: 1.6 }); if (g === 'nein') { ai.folgt.p = c.slice(); return false; } if (g === 'da') umsehen(bot, now, c); return true;
}
function umsehen(bot, now, weg = null) {
  const { ai, state: s } = bot; if (now > (ai.blickAb || 0)) { ai.blickAb = now + rnd(1200, 3500); ai.blick = weg && Math.random() < .6 ? richtung(weg, s.p) + rnd(-.9, .9) + Math.PI : (ai.blick ?? s.y) + rnd(-1.4, 1.4); ai.hocken = Math.random() < .25 + ai.typ.lauer * .4; }
  let d = (ai.blick ?? s.y) - s.y; d = Math.atan2(Math.sin(d), Math.cos(d)); s.y += Math.max(-.35, Math.min(.35, d)); s.po = ai.hocken ? 'crouch' : 'idle';
}

// ---------- Gegner suchen ----------
/** Späherdrohne und Pulsorter zeigen Gegner in der Nähe ungefähr. */
function wittern(game, bot, now) {
  const { ai, state: s } = bot, r = ai.radar?.bis > now ? { p: s.p, r: ai.radar.r } : ai.drohne?.bis > now ? ai.drohne : null; if (!r || now < (ai.witterAb || 0)) return; ai.witterAb = now + 1500; let best = null, bd = Math.min(r.r, 110);
  for (const o of kaempfer(game)) { if (o.team === bot.team || getarnt(o, 99, now)) continue; const L = flach(o.state.p, s.p); if (L < bd && flach(o.state.p, r.p) < r.r) { bd = L; best = o; } } if (best) ai.feind = { id: best.id, p: [best.state.p[0] + rnd(-2, 2), best.state.p[1], best.state.p[2] + rnd(-2, 2)], t: now, ahnung: true };
}
/** Gegner gerade aus den Augen verloren: nachsetzen, abwarten oder umgehen. */
function nachsetzen(game, bot, f, L, now, dt) {
  const { ai, state: s } = bot, t = ai.typ; if (ai.jagd?.id !== f.id || now > ai.jagd.bis) ai.jagd = { id: f.id, bis: now + 7000, art: bot.hp + bot.shield > t.flucht && Math.random() < t.druck * .8 + t.neugier * .35 ? 'hin' : 'lauern' };
  if (ai.jagd.art === 'hin') { const r = gehen(game, bot, f.p, now, dt, { tempo: L > 25 ? TEMPO.sprinten : L > 10 ? TEMPO.laufen : TEMPO.gehen, nah: 2.5 }); if (r !== 'geht') ai.feind = null; if (L < 25) s.y = richtung(s.p, f.p); return true; }
  if (L > 55 && t.lauer < .5) return false; s.y = richtung(s.p, f.p) + Math.sin(now * .001 + bot.id) * .25; s.po = 'crouch'; return true; // Winkel halten
}

// ---------- Umherziehen, lauern, Türme ----------
function umherziehen(game, bot, now, dt, zone, chef, frisch) {
  const { ai, state: s } = bot, t = ai.typ;
  if (ai.wache > now && !(ai.wacheOrt && flach(ai.wacheOrt, s.p) > 2)) { umsehenAufWache(game, bot, now); return; }
  const h = !frisch && now > (ai.hoerAb || 0) && hoere(game, bot, now, 160); if (h) { ai.hoerAb = now + 4000; if (Math.random() < t.neugier && bewaffnet(bot) && bot.hp > 60) { ai.plan = { p: h.p, bis: now + 25000, art: 'schuss' }; ai.gang = null; } else if (t.mut < .35 && h.weit < 70) { ai.plan = null; ai.feind = { id: h.id, p: h.p, t: now, ahnung: true }; ai.jagd = null; } else if (h.weit < 60) s.y = richtung(s.p, h.p); }
  let p = ai.plan; if (!p || now > p.bis) p = ai.plan = neuerPlan(game, bot, now, chef); if (!p) { umsehen(bot, now); return; }
  if (p.art !== 'schuss' && !ai.trupp?.menschen.length && Math.random() < .02 + t.fahrt * .1 || ai.wagen) if (zumFahrzeug(game, bot, now, dt, [p.p[0], p.p[2]])) return;
  const eilig = p.art === 'schuss' || flach(p.p, s.p) > 60, r = gehen(game, bot, p.p, now, dt, { tempo: eilig ? TEMPO.sprinten : TEMPO.laufen, nah: p.nah || 1.2 }); if (r === 'geht') return;
  ai.plan = null; if (r === 'nein') { ai.gang = null; return; } if (p.art === 'turm') { if (Math.hypot(p.w.oben[0] - s.p[0], p.w.oben[2] - s.p[2]) < 2.6) { winde(bot, p.w, true); ai.turm = { w: p.w, bis: now + rnd(25000, 60000) }; (game.gadgets ||= {}).winde = (game.gadgets.winde || 0) + 1; } return; }
  if (Math.random() < t.lauer || p.art === 'lauer') { ai.wache = now + rnd(5000, 9000 + 26000 * t.lauer); ai.wacheOrt = s.p.slice(); ai.blick = p.blick ?? s.y; ai.tuerZu = Math.random() < .3 + t.lauer * .5; } else ai.wache = now + rnd(200, 1500);
}
function umsehenAufWache(game, bot, now) {
  const { ai } = bot; umsehen(bot, now); if (ai.typ.lauer > .4) bot.state.po = 'crouch'; const T = game.collision.tueren; if (!ai.tuerZu || !T) return; ai.tuerZu = false; // Tür hinter sich zumachen
  const [x, y, z] = bot.state.p, id = T.naechste(x, y, z, i => T.zustand[i] !== 0); if (id >= 0) { nutze(game, bot, { was: 'tuer', id }); (game.gadgets ||= {}).tuerZu = (game.gadgets.tuerZu || 0) + 1; }
}
function neuerPlan(game, bot, now, chef) {
  const { ai, state: s } = bot, t = ai.typ, Z = game.zone, N = game.collision.navi, col = game.collision, passt = (x, z) => Math.hypot(x - Z.ncx, z - Z.ncz) < Z.nr * .9, um = chef ? chef.state.p : null, R = um ? 32 : Math.max(20, Math.min(Z.nr * .8, 150)); ai.gang = null;
  if (!um && !N && Math.random() < t.turm * (ai.w === 'falkenauge' ? 1 : .6)) { const l = (col.interaktiv?.winden || []).filter(w => passt(w.oben[0], w.oben[2]) && flach(w.oben, s.p) < 220 && ![...game.players.values()].some(o => o.ai?.turm?.w === w)).sort((a, b) => flach(a.oben, s.p) - flach(b.oben, s.p)); if (l.length) { const w = l[0]; for (const q of [[0, 1.9], [1.3, 1.2], [-1.3, 1.2]]) { const p = standplatz(game, [w.oben[0] + w.dx * q[1] + w.dz * q[0], w.fuss, w.oben[2] + w.dz * q[1] - w.dx * q[0]]); if (p) return { art: 'turm', w, p, bis: now + 60000, nah: 1 }; } } }
  // Mutige gehen in die Mitte und dorthin, wo andere sind, Vorsichtige an den Rand
  let x, z; for (let i = 0; i < 12; i++) { const a = Math.random() * 6.283, q = um ? Math.sqrt(Math.random()) * R : Z.nr * (t.mut > .7 ? .55 * Math.random() : .35 + .5 * Math.random()); x = (um ? um[0] : Z.ncx) + Math.cos(a) * q; z = (um ? um[2] : Z.ncz) + Math.sin(a) * q; if (passt(x, z) && (um || Math.hypot(x - s.p[0], z - s.p[2]) < 170 || i > 8)) break; }
  if (N) { const w = Math.random(); let k = N.zufall(x, z, Math.min(R, 60), w < .35 + t.lauer * .5 ? 'fenster' : w < .75 ? 'haus' : 'frei'); if (k < 0) k = N.zufall(x, z, R, 'frei'); return k < 0 ? null : { p: N.punkt(k), bis: now + 60000, art: N.fenster.has(k) && Math.random() < t.lauer + .3 ? 'lauer' : 'weg', blick: N.fenster.get(k) }; }
  if (Math.random() < .3 + t.lauer * .5) { let best = null, bd = um ? R : 70; for (const k of col.kisten) { const L = Math.hypot(k.x - x, k.z - z) + Math.random() * 15; if (L < bd && passt(k.x, k.z)) { bd = L; best = k; } } if (best) { const p = standplatz(game, [best.x + Math.sin(best.rot) * 1.1, best.y, best.z + Math.cos(best.rot) * 1.1]); if (p) return { p, bis: now + 60000, art: Math.random() < t.lauer ? 'lauer' : 'weg', blick: best.rot + Math.PI }; } } // Truhen stehen in und an Häusern
  const p = landeplatz(game, x, z); return p && p[1] > .3 ? { p, bis: now + 50000, art: 'weg' } : null;
}
function aufDemTurm(game, bot, now, dt, weg) {
  const { ai } = bot; if (!weg && now < ai.turm.bis && !(ai.trupp?.fuehrer !== bot && ai.trupp?.menschen.length)) { umsehen(bot, now); return; } abstieg(game, bot, dt, now);
}
function abstieg(game, bot, dt, now) { // lieber die Seilrutsche als die Winde
  const { ai, state: s } = bot, w = ai.turm.w, r = (game.collision.interaktiv?.rutschen || []).find(o => flach(o.oben, w.aus) < 6 && Math.abs(o.oben[1] - w.aus[1]) < 1.5); ai.turm = null; ai.plan = null; if (r && Math.random() < .8) { rutsche(bot, r); (game.gadgets ||= {}).rutsche = (game.gadgets.rutsche || 0) + 1; } else winde(bot, w, false); s.po = 'seil';
}
