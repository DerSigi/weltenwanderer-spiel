// Ausrüstung (passiv, je ein Platz für Füße und Rücken) und Spezialitems (Taste X, mit Ladungen).
// Eigene Namen und eigenes Design. Wird vom Server (gamelogic.js) und vom Client (main.js) genutzt.
import * as THREE from 'three';
import { toon, palette, mesh } from '../world/materials.js';
import { makeRng } from '../world/noise.js';
import { RARITIES } from './weapons.js';
import * as M from '../items/gear-models.js';

// slot: 'feet' | 'back' | 'special'. n = Ladungen beim Fund (Pulsorter: Akku in Sekunden).
export const GEAR = {
  federstiefel: { name: 'Federstiefel',   slot: 'feet',    rarity: 'epic',      build: 'buildFederstiefel', desc: 'Doppelsprung in der Luft' },
  windsohlen:   { name: 'Windsohlen',     slot: 'feet',    rarity: 'rare',      build: 'buildWindsohlen',   desc: '+15 % Laufgeschwindigkeit' },
  lastenkraxe:  { name: 'Lastenkraxe',    slot: 'back',    rarity: 'uncommon',  build: 'buildLastenkraxe',  desc: '+50 % Platz für Munition und Heilmittel' },
  sanitasche:   { name: 'Sanitasche',     slot: 'back',    rarity: 'rare',      build: 'buildSanitasche',   desc: 'Heilen geht 40 % schneller' },
  pulsorter:    { name: 'Pulsorter',      slot: 'special', rarity: 'rare',      build: 'buildPulsorter',    n: 40, desc: 'Herzschlag-Radar: zeigt Gegner bis 45 m (Akku 40 s, X an/aus)' },
  spaeher:      { name: 'Späherdrohne',   slot: 'special', rarity: 'epic',      build: 'buildSpaeherdrohne', n: 1, desc: 'Zeigt dem Team 20 s lang alle Gegner im Umkreis von 160 m' },
  glutregen:    { name: 'Glutregen-Funk', slot: 'special', rarity: 'legendary', build: 'buildGlutregenFunk', n: 1, desc: 'Luftschlag auf den anvisierten Punkt (bis 250 m)' },
};
export const GEAR_IDS = Object.keys(GEAR);
export const SLOT_NAMES = { feet: 'Füße', back: 'Rücken', special: 'Spezial' };

// Spielwerte an einer Stelle
export const GEAR_FX = {
  sprintMult: 1.15,        // Windsohlen
  doubleJumpV: 6.2,        // Federstiefel: Sprunggeschwindigkeit des zweiten Sprungs
  capMult: 1.5,            // Lastenkraxe
  healMult: 0.6,           // Sanitasche: Heilzeit-Faktor
  pulseRange: 45,          // Pulsorter
  droneRange: 160, droneTime: 20000,
  strikeRange: 250, strikeDelay: 3500, strikeShells: 7, strikeSpread: 9, strikeGap: 260, strikeRadius: 7, strikeDmg: 110,
};

/** Zufälliges Ausrüstungsteil, gewichtet nach Seltenheit (wie bei Waffen). */
export function randomGearId(rng = Math.random) {
  const w = (id) => RARITIES[GEAR[id].rarity].weight;
  let r = rng() * GEAR_IDS.reduce((s, id) => s + w(id), 0);
  for (const id of GEAR_IDS) { r -= w(id); if (r <= 0) return id; }
  return GEAR_IDS[0];
}
/** Bodengegenstand für ein Teil (Spezialitems mit voller Ladung). */
export function gearItem(id, n) { return { k: 'g', g: id, n: n != null ? n : (GEAR[id].n || 1) }; }

const cache = new Map();
/** 3D-Modell eines Ausrüstungsteils (Klon). */
export function gearModel(id) {
  const def = GEAR[id];
  if (!cache.has(id)) cache.set(id, M[def.build]({ THREE, toon, palette, mesh, rng: makeRng(11), rarityColor: RARITIES[def.rarity].color }));
  const src = cache.get(id); const g = src.clone(true); g.userData = { ...src.userData };
  return g;
}
