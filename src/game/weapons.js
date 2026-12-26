// Waffen-Definitionen mit Seltenheitsstufen.
import * as THREE from 'three';
import { toon, palette, mesh } from '../world/materials.js';
import { makeRng } from '../world/noise.js';
import * as W from '../weapons/waffen.js';
import { messerModell } from '../weapons/messer.js';
import { beziehe } from '../weapons/saetze.js';
import { baueAn, ganz } from '../weapons/aufsatzModelle.js';

export const RARITIES = {
  common:    { name: 'Gewöhnlich',    color: 0xb0b0b0, css: '#b0b0b0', weight: 40 },
  uncommon:  { name: 'Ungewöhnlich',  color: 0x5fd35f, css: '#5fd35f', weight: 28 },
  rare:      { name: 'Selten',        color: 0x4aa8ff, css: '#4aa8ff', weight: 17 },
  epic:      { name: 'Episch',        color: 0xb15ef0, css: '#b15ef0', weight: 10 },
  legendary: { name: 'Legendär',      color: 0xf5a623, css: '#f5a623', weight: 5 },
  mythic:    { name: 'Mythisch',      color: 0xff4d6d, css: '#ff4d6d', weight: 0 }, // nur Kosmetik, keine Beute
};

// dmg = Schaden pro Kugel/Schrotkorn, rps = Schuss pro Sekunde, spread in Grad (Hüfte), auto = Dauerfeuer
// reload = Sekunden für ein volles Nachladen bei leerem Magazin (bei rl 'shell': pro Patrone),
// rl = Art der Nachlade-Animation (siehe src/game/reloadAnim.js), sound = Waffenart für Klang, Rückstoß und Mündungsfeuer,
// klang = eigene Aufnahme, falls abweichend (siehe src/game/klangDateien.js).
// durchschuss: false = Kugeln bleiben in Holztüren stecken, alle anderen gehen hindurch (siehe src/game/durchschuss.js).
// Balance (Dez. 2026, 100 LP, nur Körpertreffer): Automatikwaffen töten in ~0,4–0,7 s,
// Seltenheit bringt Vorteile bei Reichweite/Präzision statt doppelter DPS.
// Kopftreffer ×2 (AWR ×2,5). Scharfschütze tötet nur mit Kopftreffer sofort.
export const WEAPONS = {
  stechling:    { name: 'P9 Dienstpistole', type: 'Pistole', ammo: '9mm',            rarity: 'common',    build: W.buildStechling,    dmg: 22, rps: 4.5, mag: 15, reload: 1.4, spread: 1.4, pellets: 1,  auto: false, range: 110, zoom: 1.2, rl: 'pistol', sound: 'pistol', durchschuss: false },
  flintbuechse: { name: 'Model 87 Pumpgun', type: 'Pump-Schrotflinte', ammo: '12g',  rarity: 'common',    build: W.buildFlintbuechse, dmg: 11, rps: 1.1, mag: 5,  reload: 0.55, spread: 5.5, pellets: 9,  auto: false, range: 40,  zoom: 1.2, rl: 'shell', sound: 'shotgun' },
  wespe:        { name: 'MPK-9', type: 'Maschinenpistole', ammo: '9mm',   rarity: 'uncommon',  build: W.buildWespe,        dmg: 15, rps: 11,  mag: 30, reload: 1.9, spread: 2.6, pellets: 1,  auto: true,  range: 75,  zoom: 1.3, rl: 'mag', sound: 'smg' },
  grenzer:      { name: 'AR-556', type: 'Sturmgewehr', ammo: '556',        rarity: 'uncommon',  build: W.buildGrenzer,      dmg: 24, rps: 7.5, mag: 30, reload: 2.3, spread: 1.3, pellets: 1,  auto: true,  range: 300, zoom: 1.6, rl: 'mag', sound: 'rifle' },
  dreischlag:   { name: 'BR-7 Battle Rifle', type: 'Feuerstoß-Gewehr', ammo: '762',   rarity: 'rare',      build: W.buildDreischlag,   dmg: 30, rps: 2.2, mag: 24, reload: 2.5, spread: 0.7, pellets: 1,  auto: false, burst: 3, range: 350, zoom: 2.2, rl: 'mag', sound: 'rifle', klang: 'battle' },
  donnerhahn:   { name: '.44 Magnum', type: 'Revolver', ammo: '44',           rarity: 'rare',      build: W.buildDonnerhahn,   dmg: 52, rps: 1.5, mag: 6,  reload: 2.8, spread: 0.6, pellets: 1,  auto: false, range: 160, zoom: 1.4, rl: 'revolver', sound: 'revolver' },
  hornisse:     { name: 'LMG-249', type: 'Leichtes MG', ammo: '556',        rarity: 'epic',      build: W.buildHornisse,     dmg: 23, rps: 9,   mag: 100, reload: 5.0, spread: 2.4, pellets: 1, auto: true,  range: 300, zoom: 1.6, rl: 'box', sound: 'lmg' },
  falkenauge:   { name: 'AWR .300', type: 'Scharfschützengewehr', ammo: '300', rarity: 'epic',    build: W.buildFalkenauge,   dmg: 95, rps: 0.55, mag: 5, reload: 3.3, spread: 4,   pellets: 1,  auto: false, range: 900, zoom: 5, scope: true, head: 2.5, rl: 'bolt', sound: 'sniper' },
  doppelzorn:   { name: 'SxS 12 Doppelflinte', type: 'Doppelflinte', ammo: '12g',       rarity: 'legendary', build: W.buildDoppelzorn,   dmg: 12, rps: 3,   mag: 2,  reload: 2.4, spread: 5,   pellets: 12, auto: false, range: 45,  zoom: 1.2, rl: 'break', sound: 'shotgun', klang: 'doppel' },
  sternbrecher: { name: 'XM-E1 Energiegewehr', type: 'Energiegewehr', ammo: 'cell',      rarity: 'legendary', build: W.buildSternbrecher, dmg: 27, rps: 7,   mag: 40, reload: 2.4, spread: 0.6, pellets: 1,  auto: true,  range: 600, zoom: 2.2, energy: true, rl: 'cell', sound: 'energy' },
};
/** Das Messer hat man immer dabei, es steht nicht in WEAPONS (keine Beute, keine Munition). Kennung: 'messer' oder 'messer:<skin>'. */
export const MESSER_DEF = { name: 'Messer', type: 'Messer', rarity: 'common', nah: true, zoom: 1, rps: 2 };
export const istMesser = (id) => typeof id === 'string' && id.startsWith('messer');
export const waffenDef = (id) => WEAPONS[id] || (istMesser(id) ? MESSER_DEF : undefined);
export const WEAPON_IDS = Object.keys(WEAPONS);
/** Dauer eines vollen Nachladens (z. B. für Bots). Bei Patronen einzeln: Summe aller Patronen. */
export function fullReloadTime(def) { return def.rl === 'shell' ? def.reload * def.mag : def.reload; }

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

const roh = new Map(), modelCache = new Map();
/** Neues 3D-Modell einer Waffe (geteilte Geometrien, eigene Gruppe). auf = Aufsätze (aufsaetze.js), satz = Waffen-Skin (weapons/saetze.js), userData.schluessel = Kennung samt Aufsätzen und Skin. */
export function weaponModel(id, auf = [], satz = null) {
  if (istMesser(id)) return messerModell(id.slice(7));
  const def = WEAPONS[id], k = (auf?.length ? id + '+' + auf.join('+') : id) + (satz ? '@' + satz : '');
  if (satz && !modelCache.has(k)) { const m = beziehe(weaponModel(id, auf), id, satz); m.userData.schluessel = k; modelCache.set(k, m); }
  if (!modelCache.has(k)) {
    const ctx = { THREE, toon, palette, mesh, rng: makeRng(7), rarityColor: RARITIES[def.rarity].color }; if (!roh.has(id)) roh.set(id, def.build(ctx));
    const m = kopie(roh.get(id)); m.userData.schluessel = k; modelCache.set(k, auf?.length ? baueAn(m, id, auf, ctx) : ganz(m));
  }
  return kopie(modelCache.get(k));
}
const kopie = (src) => { const g = src.clone(true); g.userData = { ...src.userData }; return g; };
