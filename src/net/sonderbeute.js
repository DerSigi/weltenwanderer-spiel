// Seltene Beute für Lieferungen vom Himmel, Beuteportale, Tresore und Händler.
// Weitere Arten: in SONDERBEUTE eine Funktion (rang, rng) => Gegenstand ohne Ort oder null ergänzen, dazu ihre Seltenheit in stufeVon.
import { WEAPONS, WEAPON_IDS, AMMO } from '../game/weapons.js';
import { GEAR, GEAR_IDS, RANKS, gearItem, gearRarity } from '../game/gear.js';
import { AUFSAETZE, zufallsAufsatz } from '../game/aufsaetze.js';
import { RUESTUNG, zufallsRuestung } from '../game/ruestung.js';

const aus = (l, rng) => l[Math.floor(rng() * l.length)], rang = (s) => RANKS.indexOf(s);
export const SONDERBEUTE = [
  (stufe, rng) => { const u = zufallsAufsatz(rng, null, stufe); return u && { k: 'u', u }; },
  (stufe, rng) => zufallsRuestung(rng, stufe),
];

/** Seltenheit eines Gegenstands, für Preis und Farbe. */
export function stufeVon(it) { return it.k === 'w' ? WEAPONS[it.w].rarity : it.k === 'g' ? gearRarity(it) : it.k === 'u' ? AUFSAETZE[it.u].rarity : it.k === 'r' ? RUESTUNG[it.r].rarity : 'rare'; }

/** Waffe ab der Seltenheit mindestens. */
export function selteneWaffe(mindestens, rng = Math.random) {
  const l = WEAPON_IDS.filter(w => rang(WEAPONS[w].rarity) >= rang(mindestens)), w = aus(l.length ? l : WEAPON_IDS, rng); return { k: 'w', w, mag: WEAPONS[w].mag };
}
export function munition(w, stapel = 1) { const a = WEAPONS[w].ammo; return { k: 'a', a, n: AMMO[a].stack * stapel }; }
export function seltenesGadget(mindestens, rng = Math.random) {
  const m = rang(mindestens), l = GEAR_IDS.filter(g => GEAR[g].rarities.some(r => rang(r) >= m)), g = aus(l, rng); return gearItem(g, aus(GEAR[g].rarities.filter(r => rang(r) >= m), rng));
}
/** Ein seltenes Stück außer Waffen: Gadget oder etwas aus SONDERBEUTE. */
export function seltenes(mindestens, rng = Math.random) {
  if (SONDERBEUTE.length && rng() < 0.6) { const it = aus(SONDERBEUTE, rng)(mindestens, rng); if (it) return it; } return seltenesGadget(mindestens, rng);
}

/** Inhalt einer Lieferung vom Himmel. */
export function lieferung(muenzen, rng = Math.random) {
  const w = selteneWaffe('epic', rng); return [w, munition(w.w, 2), seltenes('epic', rng), seltenes('rare', rng), { k: 'm', m: 'supply', n: 2 }, { k: 'm', m: 'medkit', n: 1 }, { k: 'c', n: muenzen }];
}
export function tresorinhalt(rng = Math.random) { const w = selteneWaffe('rare', rng); return [w, munition(w.w), seltenes('rare', rng), { k: 'm', m: 'supply', n: 1 }]; }
/** Was das Beuteportal beim n-ten Mal ausspuckt: abwechselnd Waffe mit Munition, seltenes Stück, Heilung, Münzen. */
export function portalbeute(n, rng = Math.random) {
  const art = n % 4; if (art === 0) { const w = selteneWaffe(n ? 'rare' : 'epic', rng); return [w, munition(w.w)]; } if (art === 1) return [seltenes('rare', rng)]; if (art === 2) return [{ k: 'm', m: rng() < 0.6 ? 'supply' : 'medkit', n: 1 }]; return [{ k: 'c', n: 20 }];
}
