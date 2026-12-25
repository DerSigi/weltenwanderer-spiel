// Sehen, hören, schießen und Gefechtstaktik der Bots im Battle Royale.
// Wie sich ein Bot im Gefecht verhält (stürmen, Deckung, Flanke, Rückzug), entscheidet taktik() aus Lage und Persönlichkeit (botTypen.js).
import { Vector3 } from 'three';
import { heightAt } from '../world/terrain.js';
import { WEAPONS } from '../game/weapons.js';
import { GEAR_FX, gearTier } from '../game/gear.js';
import { cast } from '../game/field/tactics.mjs';
import { schaden } from './fahrbetrieb.js';
import { durchschlag, geschuetzt } from './bordwaffen.js';
import { richte, anlegen, imVisier } from './botZielen.js';
import { gehen, treib, springen, flach, standplatz, TEMPO } from './botWege.js';
import { waffe, defVon, waffenwahl, nachladen, bewaffnet, gadget, gadgetsWirken, BEREICH } from './botBeute.js';

const inDerLuft = new Set(['bus', 'fall', 'glide']);
export const steht = o => o.alive && o.inMatch && o.state?.p && !inDerLuft.has(o.state.po);
/** Wer gerade am Boden mitspielt. Während updateBots einmal je Takt gesammelt, damit nicht jeder Bot alle Spieler durchgeht. */
export const kaempfer = game => game.kaempfer || [...game.players.values()].filter(steht);
export const zielpunkt = o => { const [x, y, z] = o.state.p, po = String(o.state.po); return new Vector3(x, y + (po === 'sitz' ? .5 : po === 'prone' || po.startsWith('down') ? .35 : po.startsWith('crouch') ? .9 : 1.2), z); };
const SICHT = 135, PRUEFEN = 10; // Meter; höchstens so viele Sichtstrahlen je Bot und Blick
const kandidaten = [], _a = new Vector3(), _d = new Vector3();

/** Liegt eine Rauchwolke zwischen zwei Punkten? */
export function rauchDazwischen(game, a, b) {
  if (!game.rauch?.length) return false; const now = game.now(), dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, q = dx * dx + dy * dy + dz * dz || 1;
  for (const r of game.rauch) { if (r.bis < now || r.ab > now) continue; const k = Math.max(0, Math.min(1, ((r.x - a.x) * dx + (r.y + 1.5 - a.y) * dy + (r.z - a.z) * dz) / q)); if (Math.hypot(a.x + dx * k - r.x, a.y + dy * k - r.y - 1.5, a.z + dz * k - r.z) < r.r * 0.85) return true; }
  return false;
}
export const getarnt = (o, weit, now) => (o.getarnt || 0) > now && weit > GEAR_FX.cloakSeen;
const frei = (game, a, b) => { _d.copy(b).sub(a); const l = _d.length(); return l < .01 || !game.collision.raycast(a, _d.divideScalar(l), l); };

/** Nächster sichtbarer Gegner: { other, aim, real } oder null. hoch = Augenhöhe über dem Standpunkt (im Fahrzeug über dem Sitz). */
export function sicht(game, bot, hoch = 1.48) {
  const { ai } = bot, s = bot.state, [x, y, z] = s.p, now = game.now(), imWagen = hoch < 1;
  if (!imWagen && s.po?.startsWith('crouch')) hoch = 1.05;
  const eye = new Vector3(x, y + hoch, z), typ = ai.typ;
  if (now < (ai.sehAb || 0)) {
    const o = ai.ziel; if (!o || !steht(o)) return null;
    const aim = zielpunkt(o); return { other: o, aim, real: aim.distanceTo(eye) };
  }
  const liste = kaempfer(game); ai.sehAb = now + (game.collision.navi || liste.length > 120 ? 190 : 90) + Math.random() * 110; // in der Stadt und im Gedränge seltener suchen
  // Erst alle in Reichweite nach Abstand ordnen, dann der Reihe nach die Sicht prüfen: der erste freie Strahl ist das Ziel
  const l = kandidaten, R = SICHT * (ai.w === 'falkenauge' ? 1.6 : 1); l.length = 0;
  for (const other of liste) {
    if (other.team === bot.team || !steht(other)) continue;
    const p = other.state.p, dx = p[0] - x, dz = p[2] - z; if (dx * dx + dz * dz > R * R) continue;
    const real = Math.hypot(dx, p[1] - y, dz); if (real > R || getarnt(other, real, now)) continue;
    // Hinter dem Rücken bemerkt er nur, wer nah ist, rennt oder ihn gerade getroffen hat
    if (!imWagen && Math.cos(Math.atan2(-dx, -dz) - s.y) < -0.05 && real > (other.state.po === 'run' ? 13 : String(other.state.po).startsWith('crouch') ? 2.5 : 6) && !(bot.vonId === other.id && now - (bot.treffT || 0) < 2500) && ai.feind?.id !== other.id) continue;
    l.push({ other, d: real + (other.down ? 40 : 0) - (ai.feind?.id === other.id ? 8 : 0) - (ai.trupp?.fokus === other.id ? 10 : 0) + (geschuetzt(game, other) ? 60 : 0) }); // Stehende Gegner zuerst, das Team schießt gern auf denselben
  }
  l.sort((a, b) => a.d - b.d);
  for (let i = 0; i < l.length && i < PRUEFEN; i++) {
    // Die letzten Prüfungen gehen reihum an die Entfernteren, damit in einer Menge hinter Wänden keiner dauerhaft übersehen wird
    const k = i < PRUEFEN - 3 || l.length <= PRUEFEN ? i : PRUEFEN - 3 + Math.floor(Math.random() * (l.length - PRUEFEN + 3));
    const other = l[k].other, aim = zielpunkt(other), real = aim.distanceTo(eye);
    if (real < .01 || !frei(game, eye, aim) || rauchDazwischen(game, eye, aim)) continue;
    // Bemerken dauert: je weiter weg und je tiefer geduckt, desto länger; wer schießt, fällt eher auf
    if (!(ai.feind?.id === other.id && !ai.feind.geahnt && now - ai.feind.t < 5000)) {
      const po = String(other.state.po), dauer = typ.reaktion * (.55 + real / 65) * (po.startsWith('crouch') ? 1.4 : po === 'prone' ? 2.2 : 1) * (now - (other.schussT || -1e9) < 900 || bot.vonId === other.id ? .7 : 1);
      if (ai.auffall?.id !== other.id || now - ai.auffall.zuletzt > 1200) ai.auffall = { id: other.id, t: now, zuletzt: now }; ai.auffall.zuletzt = now; if (now - ai.auffall.t < dauer) return null;
    }
    return { other, aim, real };
  }
  return null;
}

// ---------- Gehör ----------
export const LEISE_WEIT = 35; // m, so weit hören Bots einen Schuss mit Schalldämpfer (sonst bis 150)
/** Schuss merken, damit Bots in der Nähe ihn hören. leise = Schalldämpfer. */
export function laerm(game, p, von, leise = false) { if (!p || game.phase !== 'match' || game.modus) return; const now = game.now(), l = game.laerm ||= []; if (l.length && now - l[0].t > 6000) l.splice(0, l.findIndex(o => now - o.t <= 6000) < 0 ? l.length : l.findIndex(o => now - o.t <= 6000)); const alt = l.find(o => o.id === von.id); if (alt) { alt.t = now; alt.leise = leise; alt.p = [p[0], p[1], p[2]]; } else l.push({ leise, p: [p[0], p[1], p[2]], t: now, id: von.id, team: von.team }); }
/** Letztes fremdes Geräusch in Hörweite: { p (ungenau), t, weit } oder null. */
export function hoere(game, bot, now, weit = 150) {
  let best = null, bd = weit; for (const o of game.laerm || []) { if (o.team === bot.team || now - o.t > 4000) continue; const L = flach(o.p, bot.state.p); if (o.leise && L > LEISE_WEIT) continue; if (L < bd) { bd = L; best = o; } }
  if (!best) return null; const u = bd * 0.12; return { p: [best.p[0] + (Math.random() - .5) * u, best.p[1], best.p[2] + (Math.random() - .5) * u], t: best.t, weit: bd, id: best.id };
}

// ---------- Schießen ----------
const reichweite = (w) => w.pellets > 1 ? w.range * 0.6 : Math.min(w.scope ? 230 : 130, w.range * 0.9);
/** Chance, dass eine Kugel trifft: Zielfehler (wird mit der Zeit kleiner) gegen die Breite des Gegners. */
function chance(bot, w, z, now) {
  const { ai } = bot, seit = Math.max(0, now - (ai.anlegen?.ab ?? now)) / 1000, po = String(z.other.state.po), ich = bot.state.po;
  let fehler = (w.scope ? 0.5 : 1.15) + 2.4 * Math.exp(-seit * 1.5); fehler += w.scope ? 0 : w.spread * 0.3 * (w.zielStreu ?? 1); if (w.rueck) fehler *= 0.85 + 0.15 * w.rueck; if (w.tiefStreu && ich === 'crouch') fehler *= 0.92; fehler *= ich === 'run' ? 1.7 : ich === 'walk' ? 1.15 : ich === 'crouch' || ich === 'prone' ? 0.85 : 1;
  fehler *= (po === 'run' ? 1.35 : po === 'slide' || z.other.state.lu ? 1.6 : 1) / ai.typ.koennen; const breit = Math.atan((po === 'prone' ? 0.22 : po.startsWith('crouch') ? 0.28 : 0.34) / Math.max(1, z.real)) * 57.3;
  return Math.min(0.46, 1 - Math.exp(-((breit / fehler) ** 2)));
}
/** Anlegen und schießen, wenn die Waffe bereit ist. genau = Faktor auf die Trefferchance (aus dem Fahrzeug unruhiger). */
export function schiesse(game, bot, z, now, genau = 1) {
  const { ai, state: s } = bot, weit = z.real, hand = waffe(bot), fertig = anlegen(bot, z.other.id, weit, hand ? defVon(hand) : WEAPONS[ai.w], now);
  if (!waffenwahl(bot, weit, now) || !fertig) return; const it = waffe(bot), w = defVon(it);
  if (weit > reichweite(w) || now < (ai.nextShot || 0)) return;
  // Fähigkeiten (src/game/field/tactics.mjs, gemeinsame Abklingzeit 12 s):
  // Barriere bei schwachem Schild im Gefecht, sonst Fokus (+35 % Schaden für 3,5 s).
  bot.weapon = it.w; bot.ammo = it.m;
  if (bot.shield < 25 && bot.hp < 85 && cast(bot, 'barrier', now)) { game.broadcast({ t: 'hp', id: bot.id, hp: bot.hp, sh: bot.shield, by: 0, dmg: 0, heal: true }); game.skillsUsed = (game.skillsUsed || 0) + 1; }
  else if (weit < 45 && it.m > 0 && cast(bot, 'focus', now)) game.skillsUsed = (game.skillsUsed || 0) + 1;
  if (it.m <= 0) { nachladen(bot, now); return; } if (ai.laden) { if (w.rl !== 'shell') return; ai.laden = 0; } // Patronen einzeln: Nachladen lässt sich abbrechen
  if (!(ai.salve > 0)) ai.salve = !w.auto ? 1 : weit < 12 ? 7 + Math.floor(Math.random() * 7) : weit < 38 ? 4 + Math.floor(Math.random() * 4) : 2 + Math.floor(Math.random() * 3);
  const eye = _a.set(s.p[0], s.p[1] + (bot.sitz ? .8 : s.po === 'crouch' ? 1.02 : s.po === 'prone' ? 0.35 : 1.48), s.p[2]).clone(), wagen = z.other.sitz && game.fz.get(z.other.sitz.f), tempo = wagen ? Math.hypot(wagen.z.vx, wagen.z.vz) : 0;
  const p = chance(bot, w, z, now) * genau / (1 + tempo * .05), fall = weit > w.range * .5 ? Math.max(.5, 1 - .5 * (weit - w.range * .5) / (w.range * .5)) : 1, fokus = now < (bot.focusUntil || 0) ? 1.35 : 1; let dmg = 0, kopf = false;
  for (let k = 0; k < (w.burst || 1) && it.m > 0; k++) {
    it.m--; let treffer = 0; if (w.pellets > 1) { const q = Math.min(.8, p * 1.7); for (let i = 0; i < w.pellets; i++) if (Math.random() < q) treffer++; if (Math.random() > .55 + p) treffer = Math.floor(treffer * .3); } else if (Math.random() < p) treffer = 1;
    const h = treffer === 1 && w.pellets === 1 && Math.random() < .07 * ai.typ.koennen; if (h) kopf = true; dmg += treffer * w.dmg * fall * fokus * (h ? w.head || 2 : 1);
    const end = z.aim.clone(), v = 0.35 + weit * .018; if (!treffer) end.add(_d.set((Math.random() < .5 ? -1 : 1) * v, Math.random() * .9, (Math.random() < .5 ? -1 : 1) * v));
    game.broadcast({ t: 'shot', id: bot.id, a: eye.toArray().map(q => +q.toFixed(2)), b: end.toArray().map(q => +q.toFixed(2)), w: it.w, ...(w.leise && { l: 1 }) });
  }
  bot.schussT = now; laerm(game, s.p, bot, !!w.leise); ai.salve--; const takt = 1000 / w.rps * (w.auto ? 1 : w.scope ? 1.25 + Math.random() * .8 : 1.1 + Math.random() * .5);
  ai.nextShot = Math.max(now - 90, ai.nextShot || 0) + takt + (w.auto && ai.salve <= 0 ? (180 + Math.random() * 330) * (.7 + weit / 45) : 0); if (it.m <= 0) nachladen(bot, now);
  if (!(dmg > 0)) return; dmg = Math.max(1, Math.round(dmg));
  if (wagen && (geschuetzt(game, z.other) || Math.random() < .6)) schaden(game, wagen, durchschlag(wagen, dmg, s.p, it.w), bot, it.w); // Blech fängt ab
  else game.damage(z.other, dmg, bot, it.w, kopf);
}

// ---------- Deckung ----------
/** Liegt der Ort in der jetzigen Zone? Niemand sucht im Gas Schutz. */
const imKreis = (game, p) => { const z = game.zoneNow?.(game.now()); return !z || Math.hypot(p[0] - z.x, p[2] - z.z) < z.r - 2; };
/** Platz in der Nähe, der geduckt vor q schützt (gern so, dass man im Stehen darüber schießen kann), oder null. */
export function deckung(game, bot, q, weit = 11, ganz = false) {
  const p = bot.state.p, feind = new Vector3(q[0], q[1] + 1.45, q[2]), W = new Vector3(); let best = null, bw = -1e9; const a0 = Math.random() * 6.283, weg = Math.atan2(p[0] - q[0], p[2] - q[2]);
  for (let i = 0; i < 12; i++) {
    const a = a0 + i * 2.4, r = 1 + (weit - 1) * Math.sqrt((i + .5) / 12), o = standplatz(game, [p[0] + Math.sin(a) * r, p[1], p[2] + Math.cos(a) * r]); if (!o) continue;
    if (frei(game, feind, W.set(o[0], o[1] + .85, o[2]))) continue; const offen = frei(game, feind, W.set(o[0], o[1] + 1.5, o[2])), w = (ganz ? (offen ? -6 : 3) : offen ? 4 : 0) - flach(o, p) * .45 + Math.cos(a - weg) * 1.5 + Math.min(6, flach(o, q) * .15);
    if (w > bw && imKreis(game, o)) { bw = w; best = { p: o, offen }; }
  }
  return best;
}

// ---------- Gadgets ----------
const special = (game, bot, m) => { const g = gadget(bot, 'special'); game.handle(bot.conn, { t: 'special', ...m }); if (--g.n <= 0) { if (bot.ai.syn?.has('packesel')) bot.ai.packT ||= game.now() + 40000; else { bot.state.gr = bot.state.gr.filter(o => o !== g); gadgetsWirken(bot); } } bot.ai.gadgetAb = game.now() + 5000; game.gadgets = game.gadgets || {}; game.gadgets[g.g] = (game.gadgets[g.g] || 0) + 1; return true; };
/** Punkt zum Hinschwingen: in Richtung a, höchstens weit Meter, gern etwas höher. */
function schwung(game, bot, a, weit) {
  const p = bot.state.p; for (const r of [weit, weit * .75, weit * .5]) for (const w of [0, .35, -.35, .8, -.8]) {
    const x = p[0] - Math.sin(a + w) * r, z = p[2] - Math.cos(a + w) * r, h = heightAt(x, z); if (h < .3) continue; const y = Math.max(h, game.collision.floorBelow(x, p[1] + 9, z, 14) ?? -9); if (y - p[1] > 9) continue;
    if (springen(game, bot, [x, y, z], Math.max(1.5, r * .12), 19)) return true;
  } return false;
}
/** Spezialitem einsetzen, wenn die Lage passt. lage: 'angriff' | 'flucht' | 'ruhe' | 'hilfe'. q = Ort des Gegners. */
export function nutzeGadget(game, bot, lage, q, now) {
  const { ai, state: s } = bot, g = gadget(bot, 'special'); if (!g || now < (ai.gadgetAb || 0) || ai.bogen || ai.seil) return false; ai.gadgetAb = now + 500;
  if (g.n <= 0) { if (ai.packT && now > ai.packT) { g.n = 1; ai.packT = 0; } return false; }
  const t = gearTier(g), L = q ? flach(q, s.p) : 1e9, syn = (id) => ai.syn?.has(id), ort = (p) => ({ x: +p[0].toFixed(2), y: +p[1].toFixed(2), z: +p[2].toFixed(2) }), hin = q ? Math.atan2(s.p[0] - q[0], s.p[2] - q[2]) : s.y;
  switch (g.g) {
    case 'spaeher': if (lage === 'flucht' || lage === 'hilfe' || !q && Math.random() > .03) return false; ai.drohne = { p: s.p.slice(), r: t.range, bis: now + t.time }; return special(game, bot, { s: 'spaeher', ...ort(s.p), range: t.range * (syn('funkrelais') ? 1.25 : 1), time: t.time * (syn('funkrelais') ? 1.5 : 1) });
    case 'pulsorter': { // läuft, solange Gegner in der Nähe sein könnten; verrät ihren ungefähren Ort
      if (!q && !hoere(game, bot, now, 90) && Math.random() > .05) return false; g.n -= syn('faehrtenleser') ? .25 : .5; ai.radar = { r: t.range * (syn('faehrtenleser') ? 1.3 : 1), bis: now + 700 }; if (g.n <= 0) { s.gr = s.gr.filter(o => o !== g); gadgetsWirken(bot); } (game.gadgets ||= {}).pulsorter = (game.gadgets.pulsorter || 0) + 1; return false;
    }
    case 'glutregen': if (lage !== 'angriff' || L < 20 || L > 180 || Math.random() > .35) return false; return special(game, bot, { s: 'glutregen', ...ort(q), shells: t.shells + (syn('feuerleitung') ? 3 : 0) });
    case 'rauchtopf': { if (lage === 'ruhe' || lage === 'angriff' && !(ai.typ.druck > .6 && L > 18 && L < 45 && Math.random() < .25)) return false; const k = lage === 'hilfe' ? Math.min(3, L * .3) : Math.min(8, L * .45); return special(game, bot, { s: 'rauch', ...ort([s.p[0] - Math.sin(hin) * k, s.p[1], s.p[2] - Math.cos(hin) * k]), r: t.radius * (syn('nebelwind') ? 1.25 : 1) }); }
    case 'heilquelle': { let n = 0; for (const o of ai.trupp?.leute || [bot]) if (!o.down && o.state?.p && flach(o.state.p, s.p) < 6) n += 100 - o.hp; if (n < 40 || lage === 'angriff' && L < 25) return false; return special(game, bot, { s: 'quelle', ...ort(s.p), hps: t.hps * (syn('feldlazarett') ? 1.5 : 1), r: g.r }); }
    case 'tarnumhang': if (lage === 'ruhe' || lage === 'angriff' && !(ai.typ.druck > .5 && L > 12 && L < 40)) return false; return special(game, bot, { s: 'tarn', time: t.time * 1000 * (syn('schattenlaeufer') ? 1.5 : 1) });
    case 'wurfanker': case 'sprungplatte': {
      if (lage === 'ruhe' || lage === 'hilfe' || lage === 'angriff' && !(ai.typ.druck > .5 && L > 20 && L < 60 && bot.hp > 60)) return false; const anker = g.g === 'wurfanker', a = lage === 'flucht' ? hin + Math.PI : hin, w = anker ? t.range * (syn('luftakrobat') ? 1.3 : 1) * .9 : t.v * .9; if (!schwung(game, bot, a, lage === 'flucht' ? w : Math.min(w, L - 7))) return false;
      if (anker) { ai.gadgetAb = now + 5000; if (--g.n <= 0 && !syn('packesel')) { s.gr = s.gr.filter(o => o !== g); gadgetsWirken(bot); } (game.gadgets ||= {}).wurfanker = (game.gadgets.wurfanker || 0) + 1; return true; } return special(game, bot, { s: 'platte', ...ort(s.p), v: t.v, r: g.r });
    }
  }
  return false;
}

// ---------- Taktik ----------
/** Wie steht es? > 0 gut für uns, < 0 schlecht. */
function lage(game, bot, z, now) {
  const { ai } = bot, ich = bot.hp + bot.shield, T = ai.trupp; let wir = 0, die = 0;
  if (T) for (const o of T.leute) if (o !== bot && !o.down && o.state?.p && flach(o.state.p, bot.state.p) < 45) wir++; for (const o of kaempfer(game)) if (o !== z.other && o.team === z.other.team && !o.down && flach(o.state.p, z.other.state.p) < 30) die++;
  const w = waffe(bot), b = w && BEREICH[w.w]; return (ich - 85) / 100 + (wir - die) * .35 + (z.other.down ? 1 : 0) + (now - (z.other.treffT || 0) < 3000 && z.other.hp < 50 ? .35 : 0) + (b ? (z.real > b[1] ? -.3 : 0) : -1.5) + (ai.laden ? -.25 : 0) + (z.other.state.rl ? .3 : 0);
}
const WAHL = [['druck', (t, L) => t.druck * 1.2 + L * .5], ['deckung', (t, L) => t.deckung * .95 - L * .15], ['halten', (t) => .35 + t.weite * .2], ['flanke', (t, L) => (t.id === 'taktiker' ? .75 : .3) + t.druck * .3 + L * .2]];
/** Gefecht mit sichtbarem Gegner: bewegen und schießen. */
export function gefecht(game, bot, z, now, dt) {
  const { ai, state: s } = bot, t = ai.typ, q = z.other.state.p, L = z.real, w = waffe(bot), b = w ? BEREICH[w.w] : [0, 20], turm = !!ai.turm, blick = s.y, zielt = bewaffnet(bot) && !imVisier(bot, z.other.id, now), lauf = zielt ? TEMPO.gehen : TEMPO.laufen; let k = ai.kampf; // zielt: legt noch an und geht dabei langsamer
  if (!k || now >= k.bis || k.id !== z.other.id && now > k.ab + 900 || now - (bot.treffT || 0) < 150 && k.art === 'halten' && Math.random() < .3) {
    const l = lage(game, bot, z, now), leben = bot.hp + bot.shield, allein = !ai.trupp || ai.trupp.leute.length < 2; let art = null;
    if (!turm && geschuetzt(game, z.other)) art = 'flucht'; // gegen einen Panzer hilft kein Gewehr
    else if (!turm && (!bewaffnet(bot) || leben < t.flucht && l < .25 && L > 5 && game.zone.nr > 25 || l < -1.1 * t.mut - .35)) art = 'flucht';
    else if (turm) art = 'turm'; else { let bw = -9; for (const [n, f] of WAHL) { if (n === 'flanke' && (allein && t.id !== 'taktiker' || L < 14 || L > 70)) continue; const x = f(t, l) + Math.random() * .45; if (x > bw) { bw = x; art = n; } } if (z.other.down && art === 'deckung') art = 'halten'; }
    k = ai.kampf = { art, id: z.other.id, ab: now, bis: now + (art === 'flucht' ? 4500 : art === 'deckung' ? 5000 : 1800) + Math.random() * 1500, seite: Math.random() < .5 ? 1 : -1, hock: Math.random() }; ai.gang = null;
    if (art === 'deckung') { k.d = deckung(game, bot, q); if (!k.d) k.art = 'halten'; } if (art === 'flanke') { const a = Math.atan2(s.p[0] - q[0], s.p[2] - q[2]) + k.seite * (.8 + Math.random() * .5), r = Math.max(8, Math.min(L * .7, b[1] * .7)); k.p = standplatz(game, [q[0] + Math.sin(a) * r, q[1], q[2] + Math.cos(a) * r]); if (!k.p) k.art = 'druck'; }
  }
  if (k.art === 'flucht') { flucht(game, bot, q, now, dt); if (bewaffnet(bot) && L < 30 && !ai.bogen) schiesse(game, bot, z, now, .7); return; }
  if (now > (ai.gadgetAb || 0)) nutzeGadget(game, bot, 'angriff', q, now); if (ai.bogen) { schiesse(game, bot, z, now, .5); return; }
  const wunsch = Math.max(2.5, Math.min(b[1] * .8, Math.max(b[0] + 2, (b[0] + b[1]) * .32 * t.weite))), hin = Math.atan2(s.p[0] - q[0], s.p[2] - q[2]); let po = 'aim';
  const pendeln = (tempo) => { if (now > (k.dreh || 0)) { k.dreh = now + 500 + Math.random() * 900; if (Math.random() < .55) k.seite *= -1; } const a = hin + k.seite * 1.5 + (L > wunsch * 1.25 ? -k.seite * .6 : L < wunsch * .6 ? k.seite * .8 : 0); if (!treib(game, bot, a, tempo, dt)) { k.seite *= -1; return 'aim'; } return tempo > 3 ? 'run' : 'walk'; };
  if (k.art === 'turm') po = ai.laden || bot.hp < 40 ? 'crouch' : 'aim';
  else if (k.art === 'druck' && L > Math.max(3, wunsch * .55)) { const r = L > 30 ? gehen(game, bot, q, now, dt, { tempo: zielt ? lauf : TEMPO.sprinten, nah: 3 }) : null; if (r === 'nein') k.bis = 0; po = r ? s.po : treib(game, bot, hin + Math.sin(now * .003 + bot.id) * .55, lauf, dt) ? 'run' : (gehen(game, bot, q, now, dt, { tempo: lauf, nah: 3 }), s.po); }
  else if (k.art === 'flanke' && flach(s.p, k.p) > 1.5) { if (gehen(game, bot, k.p, now, dt, { tempo: lauf, nah: 1.2 }) === 'nein') k.art = 'druck'; po = s.po; }
  else if (k.art === 'deckung' && k.d) {
    if (!k.da) { const r = gehen(game, bot, k.d.p, now, dt, { tempo: TEMPO.sprinten, nah: .6 }); po = s.po; if (r === 'da') { k.da = now; k.bis = now + 3500 + Math.random() * 3500; } else if (r === 'nein') k.art = 'halten'; }
    else po = ai.laden || !k.d.offen || (now - k.da) % 2300 < 800 ? 'crouch' : 'aim'; // auftauchen, schießen, wegducken
  } else if (L > b[1] * 1.15 && k.art !== 'halten') { gehen(game, bot, q, now, dt, { nah: wunsch }); po = s.po; }
  else if (L > 45 && t.druck < .3) po = t.id === 'schuetze' && k.hock < .4 ? 'prone' : 'crouch'; else po = pendeln(L < 9 ? 3.4 : k.hock < .3 ? 1.7 : TEMPO.gehen);
  if (po === 'walk' && k.hock < .3) po = 'crouchWalk';
  // Hüpfen im Nahkampf, mit Federstiefeln öfter
  if (L < 14 && ['run', 'walk'].includes(po) && now > (ai.hopsAb || 0)) { ai.hopsAb = now + 1500 + Math.random() * 2500; const f = gadget(bot, 'feet')?.g === 'federstiefel'; if (Math.random() < t.sprung + (f ? .4 : 0)) { const o = standplatz(game, [s.p[0] - Math.sin(hin + k.seite * 1.2) * (f ? 4 : 2.4), s.p[1], s.p[2] - Math.cos(hin + k.seite * 1.2) * (f ? 4 : 2.4)]); if (o && springen(game, bot, o, f ? 2 : 1.05, 5)) (game.gadgets ||= {}).federstiefel = (game.gadgets.federstiefel || 0) + (f ? 1 : 0); } }
  if (zielt && L > 4 && (po === 'walk' || po === 'run')) po = 'aim'; // Waffe schon im Anschlag, das sieht der Gegner
  s.po = po; s.pi = Math.atan2(q[1] - s.p[1], Math.max(1, flach(q, s.p))); if (richte(bot, blick, hin, dt)) schiesse(game, bot, z, now);
}
/** Weg vom Gegner: Gadget, dann hinter etwas Festes, dort heilt er sich (botHirn.js). */
export function flucht(game, bot, q, now, dt) {
  const { ai, state: s } = bot; if (nutzeGadget(game, bot, 'flucht', q, now) && ai.bogen) return; let f = ai.fluchtziel;
  if (!f || now > f.bis) {
    const d = deckung(game, bot, q, 16, true), weg = Math.atan2(s.p[0] - q[0], s.p[2] - q[2]); let p = d?.p; if (!p || flach(p, q) < flach(s.p, q) - 3) for (const w of [0, .5, -.5, 1, -1]) { p = standplatz(game, [s.p[0] + Math.sin(weg + w) * 22, s.p[1], s.p[2] + Math.cos(weg + w) * 22]); if (p && imKreis(game, p)) break; p = null; }
    f = ai.fluchtziel = { p, bis: now + 3500 }; ai.gang = null;
  }
  if (!f.p) { if (!treib(game, bot, Math.atan2(q[0] - s.p[0], q[2] - s.p[2]), TEMPO.sprinten, dt)) s.po = 'idle'; else s.po = 'run'; s.y = Math.atan2(q[0] - s.p[0], q[2] - s.p[2]); return; }
  const r = gehen(game, bot, f.p, now, dt, { tempo: TEMPO.sprinten, nah: .8 }); if (r === 'nein') f.bis = 0; if (r === 'da') s.po = 'crouch';
}
