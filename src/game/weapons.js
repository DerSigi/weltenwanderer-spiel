// Waffen-Definitionen mit Seltenheitsstufen.
import * as THREE from 'three';
import { toon, palette, mesh } from '../world/materials.js';
import { makeRng } from '../world/noise.js';
import * as A from '../weapons/models-a.js';
import * as B from '../weapons/models-b.js';

export const RARITIES = {
  common:    { name: 'Gewöhnlich',    color: 0xb0b0b0, css: '#b0b0b0', weight: 40 },
  uncommon:  { name: 'Ungewöhnlich',  color: 0x5fd35f, css: '#5fd35f', weight: 28 },
  rare:      { name: 'Selten',        color: 0x4aa8ff, css: '#4aa8ff', weight: 17 },
  epic:      { name: 'Episch',        color: 0xb15ef0, css: '#b15ef0', weight: 10 },
  legendary: { name: 'Legendär',      color: 0xf5a623, css: '#f5a623', weight: 5 },
};

// dmg = Schaden pro Kugel/Schrotkorn, rps = Schuss pro Sekunde, spread in Grad (Hüfte), auto = Dauerfeuer
export const WEAPONS = {
  stechling:    { name: 'P9 Dienstpistole', type: 'Pistole', ammo: '9mm',            rarity: 'common',    build: A.buildStechling,    dmg: 24, rps: 5,   mag: 12, reload: 1.3, spread: 1.4, pellets: 1,  auto: false, range: 120, zoom: 1.2, sound: 'pistol' },
  flintbuechse: { name: 'Model 87 Pumpgun', type: 'Pump-Schrotflinte', ammo: '12g',  rarity: 'common',    build: A.buildFlintbuechse, dmg: 10, rps: 1.1, mag: 5,  reload: 3.4, spread: 6,   pellets: 9,  auto: false, range: 40,  zoom: 1.2, sound: 'shotgun' },
  wespe:        { name: 'MPK-9', type: 'Maschinenpistole', ammo: '9mm',   rarity: 'uncommon',  build: A.buildWespe,        dmg: 17, rps: 12,  mag: 30, reload: 2.0, spread: 2.4, pellets: 1,  auto: true,  range: 90,  zoom: 1.3, sound: 'smg' },
  grenzer:      { name: 'AR-556', type: 'Sturmgewehr', ammo: '556',        rarity: 'uncommon',  build: A.buildGrenzer,      dmg: 29, rps: 8,   mag: 30, reload: 2.3, spread: 1.2, pellets: 1,  auto: true,  range: 300, zoom: 1.6, sound: 'rifle' },
  dreischlag:   { name: 'BR-7 Battle Rifle', type: 'Feuerstoß-Gewehr', ammo: '762',   rarity: 'rare',      build: A.buildDreischlag,   dmg: 34, rps: 2.2, mag: 24, reload: 2.4, spread: 0.7, pellets: 1,  auto: false, burst: 3, range: 350, zoom: 2.2, sound: 'rifle' },
  donnerhahn:   { name: '.44 Magnum', type: 'Revolver', ammo: '44',           rarity: 'rare',      build: B.buildDonnerhahn,   dmg: 56, rps: 1.6, mag: 6,  reload: 2.6, spread: 0.6, pellets: 1,  auto: false, range: 160, zoom: 1.4, sound: 'revolver' },
  hornisse:     { name: 'LMG-249', type: 'Leichtes MG', ammo: '556',        rarity: 'epic',      build: B.buildHornisse,     dmg: 31, rps: 10,  mag: 75, reload: 4.4, spread: 2.0, pellets: 1,  auto: true,  range: 300, zoom: 1.6, sound: 'lmg' },
  falkenauge:   { name: 'AWR .300', type: 'Scharfschützengewehr', ammo: '300', rarity: 'epic',    build: B.buildFalkenauge,   dmg: 105, rps: 0.6, mag: 5, reload: 3.2, spread: 4,   pellets: 1,  auto: false, range: 900, zoom: 5, scope: true, head: 2.5, sound: 'sniper' },
  doppelzorn:   { name: 'SxS 12 Doppelflinte', type: 'Doppelflinte', ammo: '12g',       rarity: 'legendary', build: B.buildDoppelzorn,   dmg: 13, rps: 3,   mag: 2,  reload: 2.2, spread: 5,   pellets: 12, auto: false, range: 45,  zoom: 1.2, sound: 'shotgun' },
  sternbrecher: { name: 'XM-E1 Energiegewehr', type: 'Energiegewehr', ammo: 'cell',      rarity: 'legendary', build: B.buildSternbrecher, dmg: 38, rps: 6,   mag: 40, reload: 2.5, spread: 0.5, pellets: 1,  auto: true,  range: 600, zoom: 2.2, energy: true, sound: 'energy' },
};
export const WEAPON_IDS = Object.keys(WEAPONS);

// Munitionsarten: stack = Menge pro Paket am Boden, max = Höchstmenge im Inventar
export const AMMO = {
  '9mm':  { name: '9 mm',         stack: 30, max: 240, build: 'buildAmmo9mm' },
  '12g':  { name: '12 Gauge',     stack: 10, max: 60,  build: 'buildAmmo12g' },
  '556':  { name: '5,56 mm',      stack: 30, max: 300, build: 'buildAmmo556' },
  '762':  { name: '7,62 mm',      stack: 30, max: 240, build: 'buildAmmo762' },
  '44':   { name: '.44 Magnum',   stack: 12, max: 72,  build: 'buildAmmo44' },
  '300':  { name: '.300 Magnum',  stack: 8,  max: 40,  build: 'buildAmmo300' },
  'cell': { name: 'Energiezelle', stack: 20, max: 160, build: 'buildAmmoCell' },
};
export const AMMO_IDS = Object.keys(AMMO);

/** Zufällige Waffe, gewichtet nach Seltenheit (rng: 0..1-Funktion). */
export function randomWeaponId(rng = Math.random) {
  const total = WEAPON_IDS.reduce((s, id) => s + RARITIES[WEAPONS[id].rarity].weight / countOf(WEAPONS[id].rarity), 0);
  let r = rng() * total;
  for (const id of WEAPON_IDS) { r -= RARITIES[WEAPONS[id].rarity].weight / countOf(WEAPONS[id].rarity); if (r <= 0) return id; }
  return WEAPON_IDS[0];
}
function countOf(rarity) { return WEAPON_IDS.filter(id => WEAPONS[id].rarity === rarity).length; }

const modelCache = new Map();
/** Neues 3D-Modell einer Waffe (geteilte Geometrien, eigene Gruppe). */
export function weaponModel(id) {
  const def = WEAPONS[id];
  if (!modelCache.has(id)) modelCache.set(id, def.build({ THREE, toon, palette, mesh, rng: makeRng(7), rarityColor: RARITIES[def.rarity].color }));
  const src = modelCache.get(id); const g = src.clone(true); g.userData = { ...src.userData };
  return g;
}
