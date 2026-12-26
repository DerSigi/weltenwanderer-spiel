// Bots für die Spielarten der kleinen Karte (modi.js). Sie laufen auf dem Wegenetz (rasternetz.js) durch Türen und Treppenhäuser,
// verfolgen das Ziel der jeweiligen Spielart und kämpfen mit Reaktionszeit statt sofort zu treffen.
import { Vector3 } from 'three';
import { fullReloadTime } from '../game/weapons.js';
import { waffeMit, zufallsAufbau } from '../game/aufsaetze.js';
import { BOT_SKIN_IDS, GLIDER_IDS, SIEGPOSE_IDS, botAusweis } from './skinIds.js';
import { Rasternetz } from './rasternetz.js';
import { botTuer } from './interaktiv.js';
import { melde } from './bots.js';
import { neuerTyp } from './botTypen.js';
import { botName } from './botNamen.js';
import { rauchDazwischen, getarnt } from './botKampf.js';
import { richte, zielzeit } from './botZielen.js';
import { messerZielArena, messerWeg, messerPause, zustechen } from './botMesser.js';
import { trupp, melden, aufraeumen } from './botTeam.js';
import { heightAt } from '../world/terrain.js';

const KLASSEN_FOLGE = ['sturm', 'stoss', 'flinte', 'sturm', 'schuetze', 'stoss', 'schwer'];
const TEMPO = 4.6, SICHT = 70, _a = new Vector3(), _d = new Vector3();
const zufall = (l) => l[Math.floor(Math.random() * l.length)];

/** Wegenetz der aktiven Karte, je Kollisionswelt einmal gebaut (schon in der Lobby, in kleinen Scheiben). */
const netze = new WeakMap();
export function arenaNetz(game, arena) {
  let e = netze.get(game.collision);
  if (!e || e.map !== game.map || e.geo !== game.collision.geo) netze.set(game.collision, e = { map: game.map, geo: game.collision.geo, netz: new Rasternetz(game.collision, heightAt, [...arena.spawns.frei, ...arena.spawns[1], ...arena.spawns[2], ...(arena.bombe ? [...arena.bombe.angreifer, ...arena.bombe.verteidiger] : [])], arena.grenze, arena.hoch) });
  return e.netz;
}
class Kopf { // Gedächtnis eines Bots
  constructor(i) { this.i = i; this.angriff = true; this.seite = i % 2 ? 1 : -1; this.typ = neuerTyp(); this.koennen = 0.55 + this.typ.koennen * 0.45; }
  neu(w) { Object.assign(this, { weg: [], knoten: -1, zielT: 0, ziel: null, gesehen: 0, zielId: 0, bemerkt: 0, frei: 0, gemeldet: null, messer: null }); this.waffe(w); }
  waffe(w) { this.w = w; this.auf = this.ohneAufsatz ? [] : zufallsAufbau(w); this.mag = waffeMit(w, this.auf).mag; this.schussT = Math.max(this.schussT || 0, 0); this.laden = 0; this.messer = null; }
}

export function spawnArenaBots(game, modus) {
  for (let i = 0, n = game.botCount; i < n; i++) neuerBot(game, modus, i);
}
/** Ein Bot tritt der Runde bei; team legt sein Team fest (sonst teilt der Modus zu). */
export function neuerBot(game, modus, i, team = 0) {
  const id = game.nextId++, ai = new Kopf(i), skin = BOT_SKIN_IDS[(id * 7 + i) % BOT_SKIN_IDS.length];
  const bot = { id, bot: true, name: botName(game, skin), color: [0x3f6fa8, 0xb5533c, 0x5f8f3e, 0xc9a55a, 0x8a4fb0, 0x2f9c9c][i % 6], skin, glider: GLIDER_IDS[(id * 3 + i) % GLIDER_IDS.length], siegpose: SIEGPOSE_IDS[(id * 7 + i) % SIEGPOSE_IDS.length], ausweis: botAusweis(id * 3 + i, skin),
    team: 0, hp: 100, shield: 0, klasse: zufall(KLASSEN_FOLGE), conn: { send() {} }, ai };
  ai.ohneAufsatz = modus.id === 'gungame'; // dort haben alle dieselbe Waffe
  modus.aufnehmen(bot); if (team) bot.team = team; ai.angriff = modus.zahl(bot.team) % 3 !== 0; // zwei von drei greifen an
  game.players.set(id, bot);
  game.broadcast({ t: 'join', id, name: bot.name, bot: true, color: bot.color, skin: bot.skin, glider: bot.glider, siegpose: bot.siegpose, ausweis: bot.ausweis, team: bot.team, alive: true, state: null }); return bot;
}
/** Ein Bot verlässt die laufende Runde. */
export function botWeg(game, bot) {
  game.modus.weg(bot); bot.alive = bot.inMatch = false; // andere Bots haben ihn vielleicht noch im Blick
  game.players.delete(bot.id); game.broadcast({ t: 'leave', id: bot.id, name: bot.name, bot: true });
}

const augen = (p, s) => _a.set(p[0], p[1] + (String(s).startsWith('crouch') ? 0.9 : 1.45), p[2]);
function sieht(game, bot, o) {
  const s = bot.state.p, q = o.state.p, von = new Vector3(s[0], s[1] + 1.5, s[2]), nach = augen(q, o.state.po);
  const d = _d.copy(nach).sub(von), weit = d.length(); if (weit > SICHT || weit < 0.01) return weit < 0.01;
  if (getarnt(o, weit, game.now()) || rauchDazwischen(game, von, nach)) return false;
  return !game.collision.raycast(von, d.divideScalar(weit), weit - 0.1);
}
function gegner(game, bot, now) {
  const ai = bot.ai, s = bot.state, l = [];
  for (const o of game.players.values()) {
    if (o.team === bot.team || !o.alive || !o.inMatch || !o.state?.p || now < (o.schutz || 0) - 800) continue;
    const q = o.state.p, d = Math.hypot(q[0] - s.p[0], q[1] - s.p[1], q[2] - s.p[2]); if (d > SICHT + 3) continue;
    // Hinter dem Rücken bemerkt ein Bot nur, wer nah ist oder ihn gerade getroffen hat
    const w = Math.atan2(s.p[0] - q[0], s.p[2] - q[2]) - s.y, vorn = Math.cos(w) > -0.1;
    if (!vorn && d > 6 && !(bot.vonId === o.id && now - (bot.treffT || 0) < 1500)) continue;
    l.push({ o, d, wert: d - (o.id === ai.zielId ? 6 : 0) });
  }
  // Der Reihe nach vom nächsten an: der erste sichtbare ist das Ziel. Im Gedränge höchstens zehn Sichtstrahlen, die letzten reihum an die Entfernteren.
  l.sort((a, b) => a.wert - b.wert);
  for (let i = 0; i < l.length && i < 10; i++) { const z = l[i < 7 || l.length <= 10 ? i : 7 + Math.floor(Math.random() * (l.length - 7))]; if (sieht(game, bot, z.o)) return z; }
  return null;
}

/** Wohin will der Bot? Liefert [x, y, z, Umkreis] je nach Spielart. */
function vorhaben(game, modus, bot) {
  const { ai } = bot, team = bot.team, p = bot.state.p, gegnerTeam = 3 - team, A = modus.arena;
  const weit = (q) => Math.hypot(q[0] - p[0], q[2] - p[2]) + Math.abs(q[1] - p[1]) * 2;
  // Ein Mensch im Team ruft (Markierung oder „folgt mir“): wer hilfsbereit oder nah dran ist, kommt mit
  const B = ai.trupp?.befehl, chef = B && game.players.get(B.by), ruf = B?.art === 'folge' ? chef?.alive && chef.state?.p : B && ['ping', 'warte', 'los'].includes(B.art) && game.now() - B.t < 20000 && B.p;
  if (ruf && !modus.traegt(bot) && (ai.typ.hilfe > 0.5 || weit(ruf) < 25)) return [...ruf, 4];
  if (modus.botZiel) return modus.botZiel(bot, weit);
  if (modus.flaggen) {
    const eigen = modus.flaggen[team - 1], fremd = modus.flaggen[gegnerTeam - 1];
    if (fremd.by === bot.id) return eigen.st === 'heim' ? [...A.flaggen[team], 0.4] : [...A.flaggen[team], 6]; // heim mit der Beute, sonst dort warten
    if (eigen.st === 'liegt' && (!ai.angriff || weit(eigen.p) < 30)) return [...eigen.p, 0.4];
    if (eigen.st === 'weg' && (!ai.angriff || fremd.st === 'weg')) return [...eigen.p, 2];                     // Dieb jagen
    if (ai.angriff) return fremd.st === 'weg' ? [...fremd.p, 5] : [...fremd.p, 0.4];                            // Träger begleiten oder Flagge holen
    return [...A.flaggen[team], 11];
  }
  if (modus.huegel) { const h = A.huegel[modus.huegel.i]; return [h[0], h[1], h[2], h[3] * 0.8]; }
  if (modus.orte) {
    const l = modus.orte.map(o => ({ o, w: weit(o.p) + (o.team === team && o.von !== gegnerTeam ? 45 : 0) + Math.random() * 25 })).sort((a, b) => a.w - b.w)[0].o;
    return [l.p[0], l.p[1], l.p[2], l.p[3] * 0.7];
  }
  if (modus.marken) { let m = null, d = 28; for (const k of modus.marken.values()) if (weit(k.p) < d) { d = weit(k.p); m = k; } if (m) return [...m.p, 0.3]; }
  // Sonst: zu einem der näheren Gegner, gelegentlich ein Rundgang
  const l = [...game.players.values()].filter(o => o.team !== team && o.alive && o.inMatch && o.state?.p).sort((a, b) => weit(a.state.p) - weit(b.state.p));
  if (l.length && Math.random() < 0.8) return [...zufall(l.slice(0, 3)).state.p, 4];
  return [...zufall(A.spawns.frei).slice(0, 3), 3];
}
function planen(game, modus, bot, netz, now) {
  const ai = bot.ai, z = vorhaben(game, modus, bot);
  let ziel = -1;
  for (let i = 0; i < 6 && ziel < 0; i++) { const a = Math.random() * 6.283, r = Math.sqrt(Math.random()) * z[3]; ziel = netz.naechster([z[0] + Math.cos(a) * r, z[1], z[2] + Math.sin(a) * r], 3); if (ziel >= 0 && Math.abs(netz.y[ziel] - z[1]) > 1.6 && i < 5) ziel = -1; }
  if (ai.knoten < 0) ai.knoten = netz.naechster(bot.state.p, 6);
  // Eigene Vorlieben je Bot und Runde, damit nicht alle dieselbe Straße nehmen
  const s = ai.i * 1.7 + (bot.tode || 0) * 2.3, X = netz.x, Z = netz.z;
  ai.weg = netz.weg(ai.knoten, ziel, n => 1.35 + 0.35 * Math.sin(X[n] * 0.11 + s) * Math.cos(Z[n] * 0.13 - s)) || [];
  ai.zielT = now + (z[4] || (modus.flaggen || modus.marken ? 2500 : 4500)) + Math.random() * 1500; ai.wacht = null; ai.steht = !!z[4];
  if (z[4] && modus.wachtRichtung) ai.wacht = modus.wachtRichtung(bot, netz, ziel);
}
/** Den geplanten Weg entlang, Ecken werden auf freier Fläche abgekürzt. Immer auf dem Netz, daher nie in Wänden. */
function laufen(bot, netz, strecke) {
  const ai = bot.ai, p = bot.state.p; let bewegt = 0;
  while (strecke > 1e-3 && ai.weg.length) {
    let k = 0; while (k < 7 && k + 1 < ai.weg.length && netz.gerade(ai.knoten, ai.weg[k + 1])) k++;
    if (k > 0) ai.weg.splice(0, k);
    const n = ai.weg[0], dx = netz.x[n] - p[0], dy = netz.y[n] - p[1], dz = netz.z[n] - p[2], d = Math.hypot(dx, dz);
    if (d <= strecke) { p[0] = netz.x[n]; p[1] = netz.y[n]; p[2] = netz.z[n]; strecke -= Math.max(d, 1e-3); bewegt += d; ai.knoten = n; ai.weg.shift(); continue; }
    const f = strecke / d; p[0] += dx * f; p[1] += dy * f; p[2] += dz * f; bewegt += strecke; ai.dreh = Math.atan2(-dx, -dz);
    // unterwegs auf langer Geraden: Knoten mitführen
    const m = netz.naechster(p, 1); if (m >= 0 && Math.abs(netz.y[m] - p[1]) < 0.3 && netz.gerade(m, n)) ai.knoten = m;
    break;
  }
  return bewegt;
}
function seitwaerts(bot, netz, q, weg = false) { // im Gefecht auf Nachbarknoten ausweichen, weg = rückwärts vom Gegner fort
  const ai = bot.ai, p = bot.state.p, dx = q[0] - p[0], dz = q[2] - p[2], l = Math.hypot(dx, dz) || 1, sx = weg ? -dx / l : -dz / l * ai.seite, sz = weg ? -dz / l : dx / l * ai.seite;
  if (ai.knoten < 0) return;
  let n = ai.knoten; const w = [];
  for (let i = 0; i < (weg ? 7 : 3); i++) { const m = netz.kanten[n].filter(k => (netz.x[k] - netz.x[n]) * sx + (netz.z[k] - netz.z[n]) * sz > 0.45); if (!m.length) { if (!i) ai.seite *= -1; break; } n = m[0]; w.push(n); }
  ai.weg = w;
}
/** Neuer Gegner in Sicht: erst bemerken (ai.bemerkt), dann anlegen, ab ai.frei schießen. Gegen Zombies ohne Anlegen, sonst überrennen sie das Team. */
function sehen(bot, z, now) {
  const { ai } = bot, haelt = ai.steht && !ai.weg.length, r = ai.typ.reaktion;
  if (z.o.zombie) { ai.bemerkt = ai.frei = now; ai.schussT = Math.max(ai.schussT, now + ((haelt ? 180 : 280) + Math.random() * 420) * r / 520); return; }
  ai.bemerkt = now + r * (0.7 + Math.random() * 0.5) * (haelt ? 0.6 : 1) * (bot.vonId === z.o.id || now - ai.gesehen < 1500 ? 0.7 : 1); // wer Stellung hält, beschossen wird oder schon kämpft, reagiert schneller
  ai.frei = ai.bemerkt + zielzeit(ai.typ, z.d, waffeMit(ai.w, ai.auf)) * (haelt ? 0.6 : 1); // die Waffe liegt dort schon an
  ai.schussT = Math.max(ai.schussT, ai.frei);
}
function schiessen(game, bot, z, now, modusTraegt, modusRuhe) {
  const ai = bot.ai, d = waffeMit(ai.w, ai.auf), s = bot.state; if (now < ai.schussT || ai.laden > now) return;
  if (z.d > d.range * 0.9) return;
  const kraft = d.dmg * d.pellets, fall = z.d > d.range * 0.5 ? 1 - 0.5 * (z.d - d.range * 0.5) / (d.range * 0.5) : 1, streu = d.pellets > 1 ? Math.max(0.25, Math.min(1, 9 / Math.max(z.d, 1))) : 1;
  const bewegt = z.o.state.po === 'run' || z.o.state.po === 'slide' ? (modusTraegt ? 0.45 : 0.7) : 1, ruhig = !modusRuhe ? 1 : (ai.steht && s.po === 'aim' ? 1.35 : s.po === 'run' ? 0.6 : 1) * (z.o.ai?.steht && z.o.state.po === 'aim' ? 0.75 : 1), trifft = Math.random() < Math.max(0.12, 0.6 - z.d * 0.008) * bewegt * ai.koennen * ruhig * (z.o.zombie ? 1 : Math.min(1, 0.5 + (now - ai.frei) / 2400)); // Sprengsatz: wer eine Stellung hält, trifft besser als wer rennt, und ist hinter Deckung schwerer zu treffen
  const von = new Vector3(s.p[0], s.p[1] + 1.42, s.p[2]), nach = augen(z.o.state.p, z.o.state.po).clone().setY(z.o.state.p[1] + (String(z.o.state.po).startsWith('crouch') ? 0.8 : 1.2));
  if (!trifft) { const v = 0.35 + z.d * 0.02; nach.x += (Math.random() < 0.5 ? -1 : 1) * v; nach.z += (Math.random() < 0.5 ? -1 : 1) * v; nach.y += Math.random() * 0.8; const r = nach.clone().sub(von), l = r.length(), h = game.collision.raycast(von, r.divideScalar(l), 60); nach.copy(von).addScaledVector(r, h ? h.distance : 60); }
  bot.schutz = 0; game.broadcast({ t: 'shot', id: bot.id, a: von.toArray().map(v => +v.toFixed(2)), b: nach.toArray().map(v => +v.toFixed(2)), w: ai.w, ...(d.leise && { l: 1 }) });
  // Schussfolge so, dass jede Waffe auf ähnlich viel Schaden je Sekunde kommt
  ai.schussT = now + Math.max(280, Math.min(2300, kraft / 45 * 1000)) * (0.8 + Math.random() * 0.6);
  if (--ai.mag <= 0) { ai.mag = d.mag; ai.laden = now + fullReloadTime(d) * 1000; }
  if (trifft) { z.o.vonId = bot.id; game.damage(z.o, Math.max(1, Math.round(kraft * fall * streu)), bot, ai.w, false); }
}

export function updateArenaBots(game, modus, now, teil = 0, teile = 1) {
  const uhr = game.botTakt ||= [], dt = Math.min(0.2, Math.max(0, (now - ((teile > 1 ? uhr[teil] ?? game.lastBotTick : game.lastBotTick) || now)) / 1000)); if (teile > 1) uhr[teil] = now; else game.lastBotTick = now;
  const bots = [...game.players.values()].filter(p => p.bot && p.alive && !p.zombie && !p.down && (teile < 2 || p.id % teile === teil)); if (!bots.length) return;
  const netz = arenaNetz(game, modus.arena), list = []; if (!netz.bauen(50 / teile)) return; let planungen = 0; const beginn = performance.now(), ab = game.planAb = ((game.planAb || 0) + 7) % bots.length;
  for (let nr = 0; nr < bots.length; nr++) { const bot = bots[(nr + ab) % bots.length]; // reihum beginnen, damit bei knapper Rechenzeit jeder zum Planen kommt
    if (game.phase !== 'match') break; if (!bot.alive) continue;
    if (bot.team && modus.teams > 0) { trupp(game, bot, now); aufraeumen(game, bot, now); }
    const { ai, state: s } = bot, hand = !!bot.aktion, warten = now < modus.t0 || hand; // hand: legt oder entschärft gerade
    if ((now + ai.i * 100) % 200 < 100 || !ai.sicht?.o.alive) ai.sicht = warten && !hand ? null : gegner(game, bot, now); // Sicht jeden zweiten Takt prüfen
    let z = ai.sicht && ai.sicht.o.alive ? ai.sicht : null; const traegt = !!modus.traegt(bot);
    if (z) { if (ai.zielId !== z.o.id || now - ai.gesehen > 1500) { ai.zielId = z.o.id; ai.weiter = modus.botZiel ? bot.team === modus.angriff && !ai.steht && Math.random() < 0.25 + ai.typ.druck * 0.4 : !!(modus.flaggen ? ai.angriff : modus.huegel || modus.orte) && Math.random() < 0.5 + ai.typ.druck * 0.5; sehen(bot, z, now); if (ai.trupp?.menschen.length && !modus.def.koop) melden(game, bot, { other: z.o, real: z.d }, now); } ai.gesehen = now; if (now < ai.bemerkt) z = null; } // noch nicht bemerkt: weiter wie bisher
    const messer = !!z && !warten && !traegt && messerZielArena(bot, z, now); messerPause(bot, now, !!z && !messer); if (messer) { ai.zielT = Math.max(ai.zielT, now + 900); messerWeg(bot, netz, z.o, now); }
    const zielt = z && !messer && !z.o.zombie && now < ai.frei; let visier = true; // zielt: legt noch an
    if (!warten && planungen < 4 && (!planungen || performance.now() - beginn < 6) && (now >= ai.zielT || !ai.weg.length && !ai.steht && now >= ai.zielT - 3000 && !z)) { planungen++; planen(game, modus, bot, netz, now); }
    // Mit einem Ziel vor Augen laufen die meisten weiter und schießen dabei, statt stehen zu bleiben
    const kampf = z && !messer && !traegt && !(ai.steht && !ai.weg.length && ai.wacht != null) && !(ai.weiter && ai.weg.length) && z.d < 32 && !(modus.marken && z.d > 12 && ai.weg.length < 6);
    if (kampf && (!ai.weg.length || now > (ai.seiteT || 0))) { ai.seiteT = now + 700 + Math.random() * 900; if (Math.random() < 0.4) ai.seite *= -1; const angst = modus.def.koop ? z.d < 7 : !modus.botZiel && bot.hp < ai.typ.flucht && z.d > 4; if (z.d > 9 && !angst && !modus.botZiel && Math.random() < ai.typ.druck * 0.6) { const k = netz.naechster(z.o.state.p, 2); if (k >= 0 && ai.knoten >= 0 && netz.gerade(ai.knoten, k)) ai.weg = [k]; else seitwaerts(bot, netz, z.o.state.p); } else seitwaerts(bot, netz, z.o.state.p, angst); ai.duckt = !modus.botZiel && Math.random() < ai.typ.deckung * 0.6; // Mutige rücken vor, Vorsichtige weichen angeschlagen zurück und ducken sich
      ai.zielT = Math.max(ai.zielT, now + 900); }
    if (!warten && ai.weg.length && ai.dreh != null) botTuer(game, bot, ai.dreh);
    const strecke = warten ? 0 : laufen(bot, netz, dt * TEMPO * (messer ? 1.35 : kampf || zielt ? 0.55 : z ? 0.85 : 1));
    if (z && !hand) visier = richte(bot, s.y || 0, Math.atan2(s.p[0] - z.o.state.p[0], s.p[2] - z.o.state.p[2]), dt) || !!z.o.zombie; else if (strecke > 0.01 && ai.dreh != null) s.y = ai.dreh; else if (ai.wacht != null && !warten) s.y = ai.wacht + Math.sin(now / 1300 + ai.i) * 0.5;
    s.pi = hand ? -0.7 : z ? Math.atan2(z.o.state.p[1] - s.p[1], Math.max(1, z.d)) : 0;
    s.po = hand ? 'crouch' : strecke > 0.02 ? (zielt ? 'aim' : kampf ? 'walk' : 'run') : z ? (ai.duckt ? 'crouch' : 'aim') : 'idle'; s.w = ai.w; s.rl = ai.laden > now ? 1 : 0;
    if (messer) { if (strecke < 0.02) s.po = 'idle'; zustechen(game, bot, { other: z.o, real: z.d }, now, visier); } else if (z && !warten && visier) schiessen(game, bot, z, now, !!modus.traegt(z.o), !!modus.botZiel); // laufende Flaggenträger sind schwerer zu treffen
    melde(list, bot, s);
  }
  if (list.length) game.broadcast({ t: 'states', l: list });
}
