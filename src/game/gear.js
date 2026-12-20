// Gadgets: Ausrüstung (passiv, je ein Platz für Füße und Rücken) und Spezialitems (Taste X, mit Ladungen).
// Jedes Gadget gibt es in mehreren Seltenheitsstufen; höhere Stufen wirken stärker.
// Eigene Namen und eigenes Design. Wird vom Server (gamelogic.js) und vom Client (main.js) genutzt.
import * as THREE from 'three';
import { toon, palette, mesh } from '../world/materials.js';
import { makeRng } from '../world/noise.js';
import { RARITIES } from './weapons.js';
import * as M from '../items/gear-models.js';
import * as M2 from '../items/gear-models-2.js';

export const RANKS = ['common', 'uncommon', 'rare', 'epic', 'legendary'];
const pick = (arr) => (r) => arr[RANKS.indexOf(r)];

// slot: 'feet' | 'back' | 'special'. tier(r): Werte je Seltenheit. n = Ladungen beim Fund (Pulsorter: Akku in Sekunden).
// rarity = höchste Stufe (Farbe im Kill-Feed).
export const GEAR = {
  federstiefel: { name: 'Federstiefel', slot: 'feet', build: 'buildFederstiefel', rarities: ['uncommon', 'rare', 'epic', 'legendary'],
    tier: (r) => ({ v: pick([0, 8.5, 9.5, 10.5, 12])(r), jumps: pick([0, 1, 1, 2, 2])(r), push: pick([0, 1.5, 2.5, 3.5, 5])(r) }),
    desc: (t) => `${t.jumps === 2 ? 'Zwei Zusatzsprünge' : 'Doppelsprung'} in der Luft mit Schub nach vorn` },
  windsohlen: { name: 'Windsohlen', slot: 'feet', build: 'buildWindsohlen', rarities: RANKS,
    tier: (r) => ({ speed: pick([1.08, 1.12, 1.16, 1.2, 1.25])(r) }),
    desc: (t) => `+${Math.round((t.speed - 1) * 100)} % Laufgeschwindigkeit` },
  lastenkraxe: { name: 'Lastenkraxe', slot: 'back', build: 'buildLastenkraxe', rarities: ['common', 'uncommon', 'rare', 'epic'],
    tier: (r) => ({ cap: pick([1.25, 1.5, 1.75, 2, 2])(r) }),
    desc: (t) => `+${Math.round((t.cap - 1) * 100)} % Platz für Munition und Heilmittel` },
  sanitasche: { name: 'Sanitasche', slot: 'back', build: 'buildSanitasche', rarities: ['uncommon', 'rare', 'epic', 'legendary'],
    tier: (r) => ({ heal: pick([1, 0.8, 0.65, 0.5, 0.35])(r) }),
    desc: (t) => `Heilen geht ${Math.round((1 - t.heal) * 100)} % schneller` },
  pulsorter: { name: 'Pulsorter', slot: 'special', build: 'buildPulsorter', rarities: ['rare', 'epic', 'legendary'],
    tier: (r) => ({ range: pick([0, 0, 35, 50, 70])(r), n: pick([0, 0, 30, 45, 60])(r) }),
    desc: (t) => `Herzschlag-Radar bis ${t.range} m, Akku ${t.n} s (X an/aus)` },
  spaeher: { name: 'Späherdrohne', slot: 'special', build: 'buildSpaeherdrohne', rarities: ['rare', 'epic', 'legendary'],
    tier: (r) => ({ range: pick([0, 0, 120, 170, 260])(r), time: pick([0, 0, 12000, 18000, 25000])(r), n: 1 }),
    desc: (t) => `Dein Team sieht ${t.time / 1000} s lang alle Gegner im Umkreis von ${t.range} m` },
  glutregen: { name: 'Glutregen-Funk', slot: 'special', build: 'buildGlutregenFunk', rarities: ['epic', 'legendary'],
    tier: (r) => ({ shells: pick([0, 0, 0, 5, 8])(r), n: 1 }),
    desc: (t) => `Luftschlag mit ${t.shells} Einschlägen auf den anvisierten Punkt (bis 250 m)` },
  wurfanker: { name: 'Wurfanker', slot: 'special', build: 'buildWurfanker', rarities: ['uncommon', 'rare', 'epic', 'legendary'],
    tier: (r) => ({ range: pick([0, 30, 35, 42, 50])(r), n: pick([0, 2, 3, 4, 6])(r) }),
    desc: (t) => `Zieht dich zum anvisierten Punkt (bis ${t.range} m)` },
  rauchtopf: { name: 'Rauchtopf', slot: 'special', build: 'buildRauchtopf', rarities: ['common', 'uncommon', 'rare', 'epic'],
    tier: (r) => ({ radius: pick([5, 6, 7, 8.5, 8.5])(r), n: pick([1, 2, 3, 4, 4])(r) }),
    desc: (t) => `Dichte Rauchwolke (${t.radius} m) am anvisierten Punkt` },
  sprungplatte: { name: 'Sprungplatte', slot: 'special', build: 'buildSprungplatte', rarities: ['uncommon', 'rare', 'epic', 'legendary'],
    tier: (r) => ({ v: pick([0, 16, 19, 22, 26])(r), n: pick([0, 1, 2, 2, 3])(r) }),
    desc: () => 'Stellt eine Platte auf, die jeden hochschleudert' },
  heilquelle: { name: 'Heilquelle', slot: 'special', build: 'buildHeilquelle', rarities: ['rare', 'epic', 'legendary'],
    tier: (r) => ({ hps: pick([0, 0, 3, 4, 6])(r), n: 1 }),
    desc: (t) => `Heilt dein Team in 6 m Umkreis 12 s lang um ${t.hps} LP pro Sekunde` },
  tarnumhang: { name: 'Tarnumhang', slot: 'special', build: 'buildTarnumhang', rarities: ['rare', 'epic', 'legendary'],
    tier: (r) => ({ time: pick([0, 0, 6, 9, 12])(r), n: 1 }),
    desc: (t) => `Macht dich ${t.time} s lang für Gegner unsichtbar (außer ganz nah)` },
};
for (const g of Object.values(GEAR)) g.rarity = g.rarities[g.rarities.length - 1];
export const GEAR_IDS = Object.keys(GEAR);
export const SLOT_NAMES = { feet: 'Füße', back: 'Rücken', special: 'Spezial' };

// Synergien: bestimmte Gadgets verstärken sich gegenseitig, wenn man sie gleichzeitig trägt.
// needs: Gadget-IDs, die alle angelegt sein müssen (ein Array darin = eines davon). same: alle drei Plätze gleiche Seltenheit.
// Die Wirkung steckt in gearClient.js (syn('id')); Grenzwerte für den Server in GEAR_FX.max.
export const SYNERGIES = [
  { id: 'luftakrobat', name: 'Luftakrobat', needs: ['federstiefel', 'wurfanker'], desc: 'Wurfanker +30 % Reichweite, nach dem Zug ein Zusatzsprung mehr' },
  { id: 'himmelsstuermer', name: 'Himmelsstürmer', needs: ['federstiefel', 'sprungplatte'], desc: 'Sprungplatten schleudern dich 25 % höher, danach ein Zusatzsprung mehr' },
  { id: 'schattenlaeufer', name: 'Schattenläufer', needs: ['windsohlen', 'tarnumhang'], desc: 'Tarnung hält 50 % länger, getarnt +15 % Tempo' },
  { id: 'nebelwind', name: 'Nebelwind', needs: ['windsohlen', 'rauchtopf'], desc: 'Rauchwolke 25 % größer, in deinem Rauch +15 % Tempo' },
  { id: 'faehrtenleser', name: 'Fährtenleser', needs: ['windsohlen', 'pulsorter'], desc: 'Pulsorter +30 % Reichweite, Akku hält doppelt so lang' },
  { id: 'feldlazarett', name: 'Feldlazarett', needs: ['sanitasche', 'heilquelle'], desc: 'Heilquelle heilt 50 % mehr pro Sekunde' },
  { id: 'stillepflege', name: 'Stille Pflege', needs: ['sanitasche', 'tarnumhang'], desc: 'Getarnt heilst du doppelt so schnell' },
  { id: 'feuerleitung', name: 'Feuerleitstelle', needs: ['lastenkraxe', 'glutregen'], desc: '+3 Einschläge beim Glutregen' },
  { id: 'funkrelais', name: 'Funkrelais', needs: ['lastenkraxe', 'spaeher'], desc: 'Späherdrohne 50 % länger und 25 % weiter' },
  { id: 'packesel', name: 'Packesel', needs: ['lastenkraxe', ['rauchtopf', 'wurfanker', 'sprungplatte']], desc: 'Verbrauchte Ladungen kommen alle 40 s zurück' },
  { id: 'gleichklang', name: 'Gleichklang', same: true, desc: 'Alle drei Plätze in derselben Seltenheit: +6 % Tempo, Heilen 15 % schneller' },
];
export const SYN = Object.fromEntries(SYNERGIES.map(s => [s.id, s]));

/** Aktive Synergien für belegte Plätze ({ feet, back, special } mit { g, r } oder null). */
export function activeSynergies(slots) {
  const items = Object.values(slots).filter(Boolean), ids = items.map(s => s.g);
  return SYNERGIES.filter(sy => {
    if (sy.same) return items.length === 3 && items.every(s => s.r === items[0].r);
    return sy.needs.every(n => Array.isArray(n) ? n.some(x => ids.includes(x)) : ids.includes(n));
  });
}
/** Synergien, in denen ein Gadget vorkommt (für Hinweise beim Aufheben). */
export function synergiesWith(id) { return SYNERGIES.filter(sy => !sy.same && sy.needs.some(n => Array.isArray(n) ? n.includes(id) : n === id)); }

/** Stufe eines Gegenstands (fehlende/ungültige Seltenheit → niedrigste erlaubte). */
export function gearRarity(it) { const d = GEAR[it.g]; return d && d.rarities.includes(it.r) ? it.r : d ? d.rarities[0] : 'common'; }
export function gearTier(it) { return GEAR[it.g].tier(gearRarity(it)); }

// Feste Werte
export const GEAR_FX = {
  strikeRange: 250, strikeDelay: 3500, strikeSpread: 9, strikeGap: 260, strikeRadius: 7, strikeDmg: 110,
  smokeTime: 18000, throwRange: 35,
  padTime: 90000, padRadius: 1.0,
  springTime: 12000, springRadius: 6,
  cloakSeen: 5, // so nah sieht man Getarnte trotzdem
  packeselTime: 40, // Sekunden bis eine Ladung zurückkommt (Synergie Packesel)
  // Obergrenzen, die der Server annimmt (Höchstwerte inklusive Synergien)
  max: { shells: 11, hps: 9, cloak: 18000, smoke: 11, uavRange: 330, uavTime: 38000 },
};

/** Zufälliges Gadget samt Seltenheit, gewichtet nach Seltenheit. */
export function randomGear(rng = Math.random) {
  const pairs = []; for (const id of GEAR_IDS) for (const r of GEAR[id].rarities) pairs.push([id, r, RARITIES[r].weight]);
  let x = rng() * pairs.reduce((s, p) => s + p[2], 0);
  for (const [id, r, w] of pairs) { x -= w; if (x <= 0) return gearItem(id, r); }
  return gearItem(GEAR_IDS[0], GEAR[GEAR_IDS[0]].rarities[0]);
}
/** Bodengegenstand (Spezialitems mit voller Ladung). */
export function gearItem(id, r, n) {
  const it = { k: 'g', g: id, r: GEAR[id].rarities.includes(r) ? r : GEAR[id].rarities[0] };
  it.n = n != null ? n : (gearTier(it).n || 1); return it;
}

const cache = new Map();
/** 3D-Modell eines Gadgets in seiner Seltenheitsfarbe (Klon). */
export function gearModel(id, r) {
  const def = GEAR[id]; const rar = def.rarities.includes(r) ? r : def.rarities[0]; const key = id + ':' + rar;
  if (!cache.has(key)) cache.set(key, (M[def.build] || M2[def.build])({ THREE, toon, palette, mesh, rng: makeRng(11), rarityColor: RARITIES[rar].color }));
  const src = cache.get(key); const g = src.clone(true); g.userData = { ...src.userData };
  return g;
}
