// Bots mit dem Messer, für alle Spielarten gleich. Es gelten die Werte der Menschen (HIEBE in nahkampf.js): Schaden, Takt, Reichweite, Treffer von hinten.
// Gezogen wird es aus drei Anlässen: gar keine Waffe, Magazin leer oder Nachladen bei einem Gegner dicht vor ihm, oder ein Gegner, der ihm den Rücken zudreht.
// Ob er es wagt, hängt an der Persönlichkeit (botTypen.js: druck, mut). Test: node tools/test-bots-messer.mjs
import { Vector3 } from 'three';
import { HIEBE, vonHinten } from '../game/nahkampf.js';
import { fullReloadTime } from '../game/weapons.js';
import { waffeMit } from '../game/aufsaetze.js';
import { MESSER_IDS, NUR_FUER } from './skinIds.js';
import { richte } from './botZielen.js';
import { gehen, treib, flach, TEMPO } from './botWege.js';
import { bewaffnet } from './botBeute.js';

const ZIEHEN = 350, KOERPER = 0.3, NAH = 1.25; // ms, bis das Messer oben ist; halbe Breite des Gegners; so dicht geht er heran
const WEIT = { leer: 12, laden: 4.5, ruecken: 6 }; // so nah muss der Gegner je Anlass sein
const LISTE = MESSER_IDS.filter(id => !Object.hasOwn(NUR_FUER, id)), _a = new Vector3(), _d = new Vector3();
const messerVon = (bot) => 'messer:' + LISTE[bot.id * 7 % LISTE.length];
const schusswaffe = (o) => !!o.state.w && !String(o.state.w).startsWith('messer');
const imRuecken = (bot, o) => { const p = bot.state.p, q = o.state.p; return vonHinten(p[0], p[2], q[0], q[2], o.state.y || 0); };

/** Will er jetzt mit dem Messer ran? z = { other, real }, leer = hat keine Schusswaffe, laedt = kann gerade nicht schießen. */
export function willMessern(bot, z, now, leer, laedt) {
  const { ai } = bot, t = ai.typ, o = z.other, L = flach(o.state.p, bot.state.p), m = ai.messer;
  if (o.sitz || bot.sitz || Math.abs(o.state.p[1] - bot.state.p[1]) > 1.3) return false;
  if (o.zombie && (L > 2.2 || !laedt && !m)) return false; // Zombies nicht entgegenlaufen, nur abwehren
  if (m?.id === o.id && now < m.ende && L < WEIT[m.anlass] + 2 && !(m.anlass === 'ruecken' && L > 2.5 && !imRuecken(bot, o))) { m.bis = now + 700; return true; } // angefangen: dranbleiben, außer der Gegner dreht sich um
  const anlass = leer ? 'leer' : laedt ? 'laden' : imRuecken(bot, o) ? 'ruecken' : null; if (!anlass || L > WEIT[anlass]) return false;
  // Einmal je Gegner und Anlass entscheiden, sonst würde er früher oder später immer ziehen
  let w = ai.messerWahl; if (w?.id !== o.id || w.anlass !== anlass || now - w.t > 5000) w = ai.messerWahl = { id: o.id, anlass, t: now, wurf: Math.random() };
  const lust = anlass === 'leer' ? (schusswaffe(o) ? 0.1 + t.mut * 0.5 : 0.5 + t.mut * 0.5) : anlass === 'laden' ? 0.2 + t.druck * 0.6 : 0.1 + t.druck * 0.5;
  if (w.wurf > lust + (L < 2.2 ? 0.35 : 0)) return false;
  if (!m) ai.messer = { ab: now + ZIEHEN, pause: 0, hieb: null }; Object.assign(ai.messer, { id: o.id, anlass, ende: now + 5000, bis: now + 700 }); return true;
}

/** Ausholen und zustechen. visier = schaut den Gegner an. Vorher willMessern(), das Laufen macht der Aufrufer. */
export function zustechen(game, bot, z, now, visier) {
  const { ai, state: s } = bot, m = ai.messer, o = z.other; m.bis = now + 700; s.w = messerVon(bot); s.rl = 0;
  if (m.hieb && now >= m.hieb.t) { const h = m.hieb; m.hieb = null; if (now - h.t < 300 && h.id === o.id) treffen(game, bot, o, HIEBE[h.art], visier); }
  const L = flach(o.state.p, s.p); if (m.hieb || !visier || now < m.ab || now < m.pause || !o.alive || L > HIEBE.stich.weit) return;
  const art = imRuecken(bot, o) || Math.random() < 0.25 ? 'stich' : 'hieb', h = HIEBE[art], a = [s.p[0], s.p[1] + 1.5, s.p[2]];
  m.hieb = { art, id: o.id, t: now + h.treff * 1000 }; m.pause = now + h.takt * 1000 * (1.15 + Math.random() * 0.6) / Math.min(1, ai.typ.koennen); // etwas langsamer als ein Mensch, der die Taste hält
  game.handle({ player: bot }, { t: 'shot', w: 'messer', ...(art === 'stich' && { h: 1 }), a: a.map(v => +v.toFixed(2)), b: [a[0] - Math.sin(s.y), a[1], a[2] - Math.cos(s.y)].map(v => +v.toFixed(2)) });
}
function treffen(game, bot, o, h, visier) {
  const p = bot.state.p, q = o.state?.p; if (!q || !visier || !o.alive || flach(p, q) > h.weit + KOERPER || Math.abs(p[1] - q[1]) > 1.3) return; // rechtzeitig weggesprungen
  _a.set(p[0], p[1] + 1.4, p[2]); _d.set(q[0], q[1] + (/^(crouch|slide|sitz)/.test(o.state.po) ? 0.8 : /^(prone|down)/.test(o.state.po) ? 0.4 : 1.2), q[2]).sub(_a); const l = _d.length();
  if (l > 0.01 && game.collision.raycast(_a, _d.divideScalar(l), l) || Math.random() > 0.8 * bot.ai.typ.koennen) return;
  const hinten = imRuecken(bot, o); game.handle({ player: bot }, { t: 'hit', target: o.id, w: 'messer', dmg: hinten ? h.ruecken : h.dmg, head: hinten });
}
/** Jeden Takt: Messer wegstecken, wenn der Nahkampf vorbei ist. Danach braucht er einen Moment, bis er wieder schießt. */
export function wegstecken(bot, now, sofort = false) {
  const { ai, state: s } = bot, m = ai.messer; if (!m || !sofort && now < m.bis) return false; ai.messer = null; s.w = ai.w; ai.nextShot = Math.max(ai.nextShot || 0, now + 450); return true;
}

// ---------- Battle Royale ----------
/** Kann er gerade nicht schießen, weil alle Magazine leer sind oder er nachlädt? */
const laedt = (bot, now) => bot.ai.laden > now + 400 || !bot.state.inv.some(it => it?.m > 0);
export const messerZiel = (bot, z, now) => willMessern(bot, z, now, !bewaffnet(bot), laedt(bot, now));
/** Ein Takt Nahkampf: hinlaufen, drehen, zustechen. */
export function messern(game, bot, z, now, dt) {
  const { ai, state: s } = bot, q = z.other.state.p, L = flach(q, s.p), blick = s.y, hin = Math.atan2(s.p[0] - q[0], s.p[2] - q[2]); ai.laden = 0; ai.salve = 0; let po = 'idle';
  if (L > NAH && !(treib(game, bot, hin, Math.min(TEMPO.sprinten, (L - NAH * 0.8) / Math.max(dt, 0.02)), dt) && (po = 'run'))) { if (gehen(game, bot, q, now, dt, { tempo: TEMPO.sprinten, nah: NAH }) === 'nein') ai.messer.ende = 0; po = s.po; }
  s.po = po; s.pi = Math.atan2(q[1] - s.p[1], Math.max(1, L)); zustechen(game, bot, z, now, richte(bot, blick, hin, dt));
}

// ---------- Kleine Karten ----------
export function messerZielArena(bot, z, now) { return willMessern(bot, { other: z.o }, now, false, bot.ai.laden > now + 400); }
/** Weg auf dem Netz zum Gegner. */
export function messerWeg(bot, netz, o, now) {
  const { ai } = bot, q = o.state.p; if (flach(q, bot.state.p) < NAH) { ai.weg = []; return; } if (now < (ai.messerWegT || 0) && ai.weg.length) return; ai.messerWegT = now + 300;
  if (ai.knoten < 0) ai.knoten = netz.naechster(bot.state.p, 6); // gerade erst eingestiegen
  const k = netz.naechster(q, 2); if (k < 0 || ai.knoten < 0) return; ai.weg = netz.gerade(ai.knoten, k) ? [k] : netz.weg(ai.knoten, k) || []; if (ai.weg.length > 14) { ai.weg = []; ai.messer.ende = 0; } // nur um die Ecke, nicht ums Haus
}
/** Beim Ziehen bricht das Nachladen ab wie beim Menschen, nach dem Wegstecken beginnt es von vorn. */
export function messerPause(bot, now, sofort) {
  const { ai } = bot; if (ai.messer) { if (ai.laden > now) { ai.laden = 0; ai.messer.nachher = true; } } const m = ai.messer;
  if (wegstecken(bot, now, sofort)) { ai.schussT = Math.max(ai.schussT, now + 450); if (m.nachher) ai.laden = now + fullReloadTime(waffeMit(ai.w, ai.auf || bot.state.inv?.[ai.slot]?.x)) * 1000; }
}
