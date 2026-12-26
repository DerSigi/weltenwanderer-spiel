// Ausrüstung der Bots im Battle Royale: Truhen suchen und öffnen, Beute aufheben, tauschen, nachladen, heilen.
// Was ein Bot trägt, steht wie beim Menschen im Zustand (inv, am, md, gr) und fällt beim Ausscheiden zu Boden.
import { kistenBei } from '../world/kistenRaster.js';
import { WEAPONS, AMMO, fullReloadTime } from '../game/weapons.js';
import { GEAR, RANKS, gearRarity, gearTier, activeSynergies } from '../game/gear.js';
import { AUFSAETZE, RANG as AUFSATZRANG, waffeMit, anbauen, aufPlatz, passt } from '../game/aufsaetze.js';
import { RUESTUNG, guete } from '../game/ruestung.js';
import { legeAn } from './ruesten.js';
import { MEDS } from './heilmittel.js';
import { gehen, flach, standplatz, TEMPO } from './botWege.js';

// Grundwert je Waffe und Entfernung, in der sie sich wohlfühlt [von, bis] in Metern
const WERT = { stechling: 1.5, flintbuechse: 2.4, donnerhahn: 3, wespe: 3.6, grenzer: 5, dreischlag: 5, falkenauge: 4.4, hornisse: 5.4, doppelzorn: 4.6, sternbrecher: 7 };
export const BEREICH = { stechling: [0, 28], flintbuechse: [0, 10], donnerhahn: [4, 40], wespe: [0, 26], grenzer: [6, 85], dreischlag: [15, 110], falkenauge: [40, 200], hornisse: [5, 70], doppelzorn: [0, 11], sternbrecher: [5, 120] };
const NAH = new Set(['flintbuechse', 'wespe', 'doppelzorn', 'stechling']), wert = (bot, w) => WERT[w] + (bot.ai.typ.waffen[w] || 0);
const GADGETWERT = { federstiefel: 2, windsohlen: 2.5, lastenkraxe: 1.5, sanitasche: 2.2, pulsorter: 2, spaeher: 2.2, glutregen: 3.5, wurfanker: 2.4, rauchtopf: 2, sprungplatte: 1.6, heilquelle: 3, tarnumhang: 2.8 };

export const leereTaschen = () => ({ inv: [null, null], am: {}, md: {}, gr: [] });
export const waffe = (bot) => bot.state.inv[bot.ai.slot] || null;
/** Waffendefinition mit den Aufsätzen, die an diesem Stück sitzen. */
export const defVon = (it) => waffeMit(it.w, it.x);
export const gadget = (bot, slot) => bot.state.gr.find(g => GEAR[g.g].slot === slot) || null;
const schuesse = (bot, it) => it ? it.m + (bot.state.am[WEAPONS[it.w].ammo] || 0) : 0;
export const bewaffnet = (bot) => bot.state.inv.some(it => schuesse(bot, it) > 0);
/** Synergien und Dauerwirkung der Ausrüstung neu bestimmen (gleiche Regeln wie gearClient.js). */
export function gadgetsWirken(bot) {
  const { ai } = bot, f = gadget(bot, 'feet'), b = gadget(bot, 'back'), x = gadget(bot, 'special'); ai.syn = new Set(activeSynergies({ feet: f, back: b, special: x }).map(s => s.id));
  ai.tempo = (f?.g === 'windsohlen' ? gearTier(f).speed : 1) * (ai.syn.has('gleichklang') ? 1.06 : 1);
  ai.heilen = (b?.g === 'sanitasche' ? gearTier(b).heal : 1) * (ai.syn.has('gleichklang') ? 0.85 : 1); ai.platz = b?.g === 'lastenkraxe' ? gearTier(b).cap : 1;
}
/** Waffe in die Hand nehmen. */
export function ziehen(bot, slot, now) { const { ai, state: s } = bot; if (slot === ai.slot && ai.w === (s.inv[slot]?.w ?? null)) return; ai.slot = slot; ai.w = s.inv[slot]?.w ?? null; s.w = bot.sitz?.i === 0 ? null : ai.w; ai.laden = 0; ai.salve = 0; ai.nextShot = Math.max(ai.nextShot || 0, now + 450); }
/** Zur Entfernung passende Waffe wählen. */
export function waffenwahl(bot, weit, now) {
  const { inv } = bot.state; let best = -1, bw = -1e9;
  inv.forEach((it, i) => { if (!schuesse(bot, it)) return; const [a, b] = BEREICH[it.w], w = wert(bot, it.w) - Math.max(0, a - weit) * 0.12 - Math.max(0, weit - b) * 0.16 + (i === bot.ai.slot ? 0.8 : 0) - (it.m ? 0 : 1.5); if (w > bw) { bw = w; best = i; } });
  if (best >= 0) ziehen(bot, best, now); return best >= 0;
}
/** Nachladen beginnen, falls Munition da ist. */
export function nachladen(bot, now) {
  const { ai, state: s } = bot, it = waffe(bot); if (!it || ai.laden) return false; const d = defVon(it), fehlt = d.mag - it.m; if (fehlt <= 0 || !(s.am[d.ammo] > 0)) return false;
  ai.laden = now + (d.rl === 'shell' ? d.reload * Math.min(fehlt, s.am[d.ammo]) : fullReloadTime(d)) * 1000; return true;
}
export function ladenFertig(bot, now) {
  const { ai, state: s } = bot; if (ai.laden && now >= ai.laden) { const it = waffe(bot); ai.laden = 0; if (it) { const d = defVon(it), n = Math.min(d.mag - it.m, s.am[d.ammo] || 0); it.m += n; s.am[d.ammo] -= n; } } s.rl = ai.laden ? 1 : 0;
}

// ---------- Heilen ----------
/** Passendes Heilmittel für den Zustand oder null. */
export function heilmittel(bot, schild = true) {
  const m = bot.state.md, b = bot.bleed; if (b.heavy && m.tourniquet > 0) return 'tourniquet'; if (b.light && m.bandage > 0) return 'bandage';
  if (bot.hp < 65 && m.medkit > 0) return 'medkit'; if ((bot.hp < 85 || schild && bot.shield < 55) && m.supply > 0) return 'supply'; if (bot.hp < 80 && m.medkit > 0 && bot.hp <= 60) return 'medkit'; if (bot.hp < 75 && m.bandage > 1) return 'bandage';
  if (m.flick > 0 && Object.values(bot.ruest || {}).some(t => t.h < RUESTUNG[t.r].halt * 0.45)) return 'flick'; return null;
}
export function heilen(bot, art, now) { bot.ai.heilt = { art, bis: now + MEDS[art].time * 1000 * (bot.ai.heilen || 1), hp: bot.hp + bot.shield }; bot.ai.laden = 0; }
/** true, solange er sich behandelt. */
export function heiltGerade(game, bot, now) {
  const h = bot.ai.heilt; if (!h) return false; if (now < h.bis) return true;
  bot.ai.heilt = null; if (bot.state.md[h.art] > 0) { bot.state.md[h.art]--; game.handle(bot.conn, { t: 'heal', kind: h.art }); } return false;
}

// ---------- Aufheben ----------
/** Wie gern hätte der Bot diesen Gegenstand? 0 = gar nicht. */
export function reiz(bot, it) {
  const { ai, state: s } = bot, voll = ai.platz || 1; if (it.k === 'c') return 1.4; if (it.k === 'p') return 0; // Reisepässe: botGeschehen.js
  if (it.k === 'w') {
    if (!WEAPONS[it.w]) return 0; if (s.inv.some(o => o?.w === it.w)) return s.inv.some(o => o?.w === it.w && schuesse(bot, o) < WEAPONS[it.w].mag * 2) && it.mag > 4 && s.inv.includes(null) ? 0.5 : 0;
    if (s.inv.includes(null)) return 4 + wert(bot, it.w); const neu = wert(bot, it.w) - Math.min(...s.inv.map((o, i) => wertMit(bot, i, it.w))); return neu > 0.9 ? 1 + neu : 0;
  }
  if (it.k === 'a') { const n = s.am[it.a] || 0, meins = s.inv.some(o => o && WEAPONS[o.w].ammo === it.a); return meins ? (n < AMMO[it.a].max * voll * 0.75 ? (n < AMMO[it.a].stack * 2 ? 3 : 1) : 0) : n < AMMO[it.a].stack ? 0.4 : 0; }
  if (it.k === 'u') return aufsatzPlatz(bot, it.u) ? 1.3 : 0;
  if (it.k === 'r') { const d = RUESTUNG[it.r], alt = guete(bot.ruest?.[d?.teil]), neu = guete(it); return !d || neu < alt + 3 ? 0 : alt ? 1.2 : 2.4; }
  if (it.k === 'm') { const n = s.md[it.m] || 0; if (it.m === 'flick' && !Object.keys(bot.ruest || {}).length) return 0; return n < Math.round(MEDS[it.m].max * voll) ? (n ? 0.9 : 2.2) : 0; }
  if (it.k === 'g') { const alt = gadget(bot, GEAR[it.g].slot), w = (g) => GADGETWERT[g.g] + RANKS.indexOf(gearRarity(g)) * 0.5; return !alt ? 1.5 + w(it) * 0.5 : w(it) > w(alt) + 0.6 ? 1 : 0; }
  return 0;
}
/** An welche Waffe käme dieser Aufsatz? Erst ein freier Platz, dann einer mit einem schlechteren Aufsatz. → Waffe im Inventar oder null */
function aufsatzPlatz(bot, x) {
  const l = bot.state.inv.filter(o => o && passt(x, o.w)), platz = AUFSAETZE[x]?.platz, rang = (id) => AUFSATZRANG.indexOf(AUFSAETZE[id].rarity);
  return l.find(o => !aufPlatz(o.x, platz)) || l.find(o => rang(aufPlatz(o.x, platz)) < rang(x)) || null;
}
/** Wert der Waffe in Platz i, wenn daneben noch neu läge: eine für nah und eine für weit ist am besten. */
function wertMit(bot, i, neu) { const o = bot.state.inv[1 - i], w = bot.state.inv[i].w; return wert(bot, w) + (schuesse(bot, bot.state.inv[i]) ? 0 : -3) + (o && NAH.has(o.w) === NAH.has(neu) ? 1.2 : 0); }

/** Gegenstand vom Boden nehmen. */
export function nimm(game, bot, item, now) {
  const { ai, state: s } = bot; if (game.geschehen?.nimm(bot, item) || !game.items.delete(item.id)) return; game.broadcast({ t: 'itemDel', id: item.id }); const voll = ai.platz || 1, rest = (n, extra) => { if (n > 0) legAb(game, bot, { ...extra, n }); };
  if (item.k === 'w') {
    let i = s.inv.indexOf(null); if (i < 0) { i = wertMit(bot, 0, item.w) <= wertMit(bot, 1, item.w) ? 0 : 1; const o = s.inv[i]; legAb(game, bot, { k: 'w', w: o.w, mag: o.m, auf: o.x }); }
    s.inv[i] = { w: item.w, m: item.mag ?? WEAPONS[item.w].mag, ...(item.auf?.length && { x: item.auf.slice() }) }; ai.slot = -1; if (!waffenwahl(bot, 20, now)) ziehen(bot, i, now); // ohne Munition trotzdem in die Hand
  } else if (item.k === 'a') { const n = Math.min(item.n, Math.round(AMMO[item.a].max * voll) - (s.am[item.a] || 0)); s.am[item.a] = (s.am[item.a] || 0) + n; rest(item.n - n, { k: 'a', a: item.a }); }
  else if (item.k === 'm') { const n = Math.min(item.n, Math.round(MEDS[item.m].max * voll) - (s.md[item.m] || 0)); s.md[item.m] = (s.md[item.m] || 0) + n; rest(item.n - n, { k: 'm', m: item.m }); }
  else if (item.k === 'r') legeAn(game, bot, item);
  else if (item.k === 'u') { const o = aufsatzPlatz(bot, item.u), neu = o && anbauen(o.w, o.x, item.u); if (!neu) { legAb(game, bot, { k: 'u', u: item.u }); return; } o.x = neu.auf; if (neu.alt) legAb(game, bot, { k: 'u', u: neu.alt }); }
  else if (item.k === 'g') { const alt = gadget(bot, GEAR[item.g].slot); if (alt) { s.gr = s.gr.filter(g => g !== alt); legAb(game, bot, { k: 'g', g: alt.g, r: alt.r, n: Math.ceil(alt.n) }); } s.gr = [...s.gr, { g: item.g, r: gearRarity(item), n: item.n ?? (gearTier(item).n || 1) }]; gadgetsWirken(bot); }
}
/** Etwas neben sich legen (Tausch oder Gabe an Mitspieler). Eigene Ablage hebt der Bot nicht gleich wieder auf. */
export function legAb(game, bot, was) {
  const a = Math.random() * 6.283, [x, y, z] = bot.state.p, nr = game.nextItem; game.handle(bot.conn, { t: 'drop', ...was, x: x + Math.cos(a) * 0.9, z: z + Math.sin(a) * 0.9, y });
  if (game.items.has(nr)) (bot.ai.nicht ||= new Set()).add(nr);
}

// ---------- Suchen ----------
/** Was fehlt? 1 = unbewaffnet, 0 = bestens ausgerüstet. */
export function mangel(bot) {
  const { inv, md, am } = bot.state; if (!bewaffnet(bot)) return 1; const gute = inv.filter(it => it && wert(bot, it.w) >= 4.2 && schuesse(bot, it) > 0).length, med = (md.medkit || 0) * 2 + (md.supply || 0) * 1.5 + (md.bandage || 0) * 0.5;
  const knapp = Math.max(...inv.filter(Boolean).map(it => Math.min(1, ((am[WEAPONS[it.w].ammo] || 0) + it.m) / (WEAPONS[it.w].mag * 2.5)))); return Math.min(0.95, (gute ? 0 : 0.35) + (inv.includes(null) ? 0.2 : 0) + (med < 3 ? 0.2 : 0) + (1 - knapp) * 0.35 + (bot.state.gr.length ? 0 : 0.08));
}
const vorn = (k) => [k.x + Math.sin(k.rot) * 0.9, k.y, k.z + Math.cos(k.rot) * 0.9];
/** Nächste lohnende Beute im Umkreis: { art: 'ding' | 'kiste', … } oder null. um = Mittelpunkt (sonst der Bot selbst). */
export function sucheBeute(game, bot, now, weit, um = null) {
  const { ai, state: s } = bot, p = um || s.p, leer = !bewaffnet(bot), Zo = game.zone, sicher = (x, z) => Math.hypot(x - Zo.ncx, z - Zo.ncz) < Zo.nr || now < Zo.waitEnd - 25000 && Math.hypot(x - Zo.cx, z - Zo.cz) < Zo.r - 15; let best = null, bw = 0;
  const reserviert = (game.vergeben ||= new Map()), frei = (id) => { const r = reserviert.get(id); return !r || r.bis < now || r.id === bot.id || r.team !== bot.team && ai.typ.gier + ai.typ.mut > 1.5; };
  for (const it of game.items.values()) { if (Math.abs(it.x - p[0]) > weit || Math.abs(it.z - p[2]) > weit || ai.nicht?.has(it.id) || ai.pech?.get(it.id) > now) continue; const r = reiz(bot, it); if (!r || leer && it.k !== 'w' && r < 2) continue; const L = Math.hypot(it.x - s.p[0], it.z - s.p[2]) + Math.abs((it.y ?? s.p[1]) - s.p[1]) * 2, w = r * (leer && it.k === 'w' ? 3 : 1) / (6 + L); if (L < Math.min(weit, leer && it.k === 'w' ? 150 : 12 + r * 9) && w > bw && frei(it.id) && sicher(it.x, it.z)) { bw = w; best = { art: 'ding', id: it.id, p: [it.x, it.y ?? s.p[1], it.z] }; } }
  const m = mangel(bot); if (m > 0.12) for (const k of kistenBei(game.collision.kisten, p[0], p[2], weit)) {
    if (Math.abs(k.x - p[0]) > weit || Math.abs(k.z - p[2]) > weit || game.opened.has(k.cid) || ai.pech?.get(k.cid) > now) continue; const L = Math.hypot(k.x - s.p[0], k.z - s.p[2]) + Math.abs(k.y - s.p[1]) * 3; if (L > weit * 1.3) continue;
    const w = (k.kind === 'chest' ? 4 + 5 * m : leer ? 0.6 : 2.2 * m) / (9 + L); if (w > bw && frei(k.cid) && sicher(k.x, k.z)) { bw = w; best = { art: 'kiste', id: k.cid, k, p: vorn(k) }; }
  }
  if (best) { best.bis = now + 12000 + flach(best.p, s.p) * 450; reserviert.set(best.id, { id: bot.id, team: bot.team, bis: best.bis }); } return best;
}
/** Zur gewählten Beute gehen und sie nehmen. true = beschäftigt. */
export function hole(game, bot, now, dt, tempo = TEMPO.sprinten) {
  const { ai, state: s } = bot, b = ai.beute; if (!b) return false; const weg = b.art === 'ding' ? !game.items.has(b.id) : game.opened.has(b.id);
  if (weg || now > b.bis) { if (!weg) (ai.pech ||= new Map()).set(b.id, now + 60000); ai.beute = null; ai.sucheAb = 0; return false; }
  if (ai.griff > now) { s.po = 'crouch'; return true; } // Hand an der Truhe
  const ort = b.k ? [b.k.x, b.k.y, b.k.z] : b.p, L = flach(s.p, ort);
  if (L < (b.k ? 1.9 : 1.6) && Math.abs(s.p[1] - ort[1]) < 1.7) {
    s.y = Math.atan2(s.p[0] - ort[0], s.p[2] - ort[2]); if (b.griff == null) { b.griff = true; ai.griff = now + (b.k ? 450 : 180) + Math.random() * 200; s.po = 'crouch'; return true; }
    ai.beute = null; ai.sucheAb = 0; if (b.k) game.handle(bot.conn, { t: 'open', cid: b.k.cid, kind: b.k.kind, x: b.p[0], z: b.p[2], y: b.k.y }); else { const it = game.items.get(b.id); if (it) nimm(game, bot, it, now); } return true;
  }
  const r = gehen(game, bot, b.frei ||= standplatz(game, b.p) || b.p, now, dt, { tempo: L > 6 ? tempo : TEMPO.laufen, nah: 0.7 }); if (r === 'geht') return true;
  if (r === 'da' && !b.nah) { b.nah = true; b.frei = b.p; ai.gang = null; return true; } (ai.pech ||= new Map()).set(b.id, now + 60000); ai.beute = null; ai.gang = null; ai.sucheAb = 0; return false;
}
export const seltenheit = (it) => it.k === 'w' ? WEAPONS[it.w].rarity : it.k === 'g' ? gearRarity(it) : it.k === 'u' ? AUFSAETZE[it.u].rarity : it.k === 'r' ? RUESTUNG[it.r].rarity : 'common';
export const besonders = (it) => RANKS.indexOf(seltenheit(it)) >= 3;
export const benannt = (it) => it.k === 'w' ? WEAPONS[it.w].name : it.k === 'g' ? GEAR[it.g].name : it.k === 'm' ? MEDS[it.m].name : it.k === 'u' ? AUFSAETZE[it.u].name : it.k === 'r' ? RUESTUNG[it.r].name : it.k === 'c' ? 'Wegmünzen' : AMMO[it.a].name;
