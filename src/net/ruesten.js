// Rüstung und Inventar auf dem Server: anlegen, ablegen, reparieren, Treffer abfangen, Gegenstände prüfen und weitergeben.
// Nachricht an alle: ruest { id, r: { weste: { r, h }, helm: { r, h } } }. In `hp` stehen ab (abgefangen), rh ([Weste, Helm] danach) und rb ('weste' | 'helm', gerade zerstört).
import { WEAPONS, AMMO } from '../game/weapons.js';
import { GEAR, gearItem } from '../game/gear.js';
import { AUFSAETZE, sauber } from '../game/aufsaetze.js';
import { RUESTUNG, TEILE, REPARATUR, ruestungsTeil, abgefangen } from '../game/ruestung.js';
import { MEDS } from './heilmittel.js';

export const GEBEN_WEIT = 6; // m, so nah muss ein Mitspieler zum Übergeben stehen
export const melde = (game, p) => game.broadcast({ t: 'ruest', id: p.id, r: p.ruest || {} });
const lege = (game, p, it) => { const [x, y, z] = p.state?.p || [0, 0, 0], a = Math.random() * 6.283; const item = game.addItem({ ...it, x: x + Math.cos(a) * 0.8, z: z + Math.sin(a) * 0.8, y }); game.broadcast({ t: 'items', items: [item] }); return item; };

/** Rüstung anziehen. Das bisherige Teil fällt zu Boden, wenn es noch hält. */
export function legeAn(game, p, item) {
  const t = ruestungsTeil(item?.r, item?.h); if (!t) return false; const n = RUESTUNG[t.r].teil, alt = p.ruest?.[n];
  if (alt?.h > 0) lege(game, p, { k: 'r', ...alt });
  p.ruest = { ...p.ruest, [n]: t }; melde(game, p); return true;
}
/** Teil ausziehen. → Gegenstand oder null (zerstörte Teile sind danach weg) */
export function zieheAus(game, p, teil) {
  const t = TEILE.includes(teil) && p.ruest?.[teil]; if (!t) return null; const { [teil]: _, ...rest } = p.ruest; p.ruest = rest; melde(game, p);
  return t.h > 0 ? { k: 'r', ...t } : null;
}
export function repariere(game, p) {
  if (!p.ruest) return; const r = {}; for (const n of TEILE) if (p.ruest[n]) { const d = RUESTUNG[p.ruest[n].r]; r[n] = { r: p.ruest[n].r, h: Math.min(d.halt, Math.round(p.ruest[n].h + d.halt * REPARATUR)) }; }
  p.ruest = r; melde(game, p);
}
/** Treffer durch die Rüstung schicken. → { dmg: was übrig bleibt, meldung: Zusatzfelder für hp } */
export function durchRuestung(p, dmg, kopf) {
  const ab = abgefangen(p.ruest, dmg - (p.shield || 0), kopf); if (!ab) return { dmg, meldung: null };
  const n = kopf ? 'helm' : 'weste', t = p.ruest[n]; t.h -= ab;
  return { dmg: dmg - ab, meldung: { ab, rh: TEILE.map(k => p.ruest[k]?.h ?? 0), ...(t.h <= 0 && { rb: n }) } };
}
/** Beim Ausscheiden: was noch hält, fällt zu Boden. */
export const ruestungsBeute = (p) => TEILE.map(n => p.ruest?.[n]).filter(t => t?.h > 0).map(t => ({ k: 'r', ...t }));

/** Gegenstand aus einer Nachricht (drop, gib) prüfen. Rüstung kommt vom Server selbst: teil statt Werten. → Gegenstand oder null */
export function gegenstand(game, p, msg) {
  const n = Math.min(9999, msg.n | 0);
  switch (msg.k) {
    case 'w': return WEAPONS[msg.w] ? waffe(msg.w, msg.mag, msg.auf) : null;
    case 'g': return GEAR[msg.g] ? gearItem(msg.g, msg.r, Math.max(1, n)) : null;
    case 'm': return MEDS[msg.m] && n > 0 ? { k: 'm', m: msg.m, n } : null;
    case 'a': return AMMO[msg.a] && n > 0 ? { k: 'a', a: msg.a, n } : null;
    case 'u': return typeof msg.u === 'string' && Object.hasOwn(AUFSAETZE, msg.u) ? { k: 'u', u: msg.u } : null;
    case 'r': return zieheAus(game, p, msg.teil);
    default: return null;
  }
}
/** Waffe am Boden. */
export function waffe(w, mag, auf) { const l = sauber(w, auf); return { k: 'w', w, mag: mag | 0, ...(l.length && { auf: l }) }; }

/** gib {an, k, …}: einem Mitspieler in der Nähe etwas übergeben. Steht er zu weit weg oder ist es eine Waffe, liegt es danach zwischen beiden am Boden. */
export function gib(game, p, msg, nimm) {
  if (game.modus || !p.alive || p.down || !p.state?.p) return; const o = game.players.get(msg.an | 0), it = gegenstand(game, p, msg); if (!it) return;
  const da = o && o !== p && o.team === p.team && o.alive && !o.down && o.state?.p && Math.hypot(...o.state.p.map((v, i) => v - p.state.p[i])) <= GEBEN_WEIT;
  if (!da) { lege(game, p, it); return; }
  if (o.bot) { const l = lege(game, o, it); nimm(game, o, l, game.now()); return; }
  if (it.k === 'w' || it.k === 'g' || it.k === 'r' && o.ruest?.[RUESTUNG[it.r].teil]?.h > 0) lege(game, o, it); // würde sonst etwas verdrängen, das er behalten will
  else if (it.k === 'r') legeAn(game, o, it); else game.sendTo(o, { t: 'got', item: it });
  game.sendTo(o, { t: 'gegeben', von: p.id, item: it });
}
