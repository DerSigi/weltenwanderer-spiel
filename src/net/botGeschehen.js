// Bots und das Geschehen der Runde (geschehen.js): gefallene Mitspieler zurückholen, Aufträge erledigen, beim Händler einkaufen,
// zu Lieferungen vom Himmel und Beuteportalen gehen. botHirn.js fragt hier nach, solange kein Gegner in Sicht ist.
import { HALTEN, REICHWEITE, RUECKKEHR, PREIS } from './geschehenWerte.js';
import { gehen, flach, standplatz, TEMPO } from './botWege.js';
import { bewaffnet, reiz, nimm, mangel, waffe } from './botBeute.js';
import { sag } from './botTeam.js';
import { WEAPONS } from '../game/weapons.js';

const SUCHE = 1500;
/** Ort noch lange genug außerhalb des Gases? */
function sicher(game, p, now) { const z = game.zone; return Math.hypot(p[0] - z.ncx, p[2] - z.ncz) < z.nr || now < z.waitEnd - 20000 && Math.hypot(p[0] - z.cx, p[2] - z.cz) < z.r - 12; }
/** Je Team kümmert sich um jede Sache nur ein Bot. */
function frei(T, bot, key, now) { const r = (T.geschehen ||= new Map()).get(key); return !r || r.id === bot.id || r.bis < now; }

/** Was lohnt sich gerade? { key, art, o?: Ort, p, bis } oder null. leine = Kreis { p, r } um den Anführer, dem er folgt. */
function waehle(game, bot, now, leine, mensch) {
  const G = game.geschehen, { ai, state: s } = bot, t = ai.typ, T = ai.trupp, l = []; const rein = (wert, was) => { if (!frei(T, bot, was.key, now) || ai.pech?.get(was.key) > now || !sicher(game, was.p, now) || leine && !was.wichtig && flach(was.p, leine.p) > leine.r) return; l.push([wert - flach(was.p, s.p) * 0.02, was]); };
  // Zweite Chance: Pass holen, dann zum Portal; ohne Pass beim Händler freikaufen
  if (G.idx < RUECKKEHR.ende && game.teamSize > 1) {
    if (bot.paesse?.length) for (const o of G.nach('station')) if (flach(o.p, s.p) < 420) rein(9, { key: 'st' + bot.id, art: 'ort', o, p: o.p, wichtig: true });
    for (const it of game.items.values()) if (it.k === 'p' && it.team === bot.team && flach([it.x, 0, it.z], s.p) < 160) rein(8, { key: 'p' + it.id, art: 'ding', id: it.id, p: [it.x, it.y ?? s.p[1], it.z], wichtig: true });
    if (bot.muenzen >= PREIS.rueck && G.gefallene(bot.team).length) for (const o of G.nach('haendler')) if (flach(o.p, s.p) < 300) rein(7, { key: 'rk' + bot.team, art: 'kauf', o, p: o.p, wichtig: true });
  }
  if (!bewaffnet(bot)) return l.length ? l.sort((a, b) => b[0] - a[0])[0][1] : null;
  // Auftrag des Teams
  const a = G.auftraege.get(bot.team);
  if (a) {
    if (a.art === 'tresor') rein(6, { key: 'a', art: 'ort', o: a.tresor, p: a.tresor.p });
    else if (a.art === 'lieferung') { if (bot.paket === a) rein(8, { key: 'a', art: 'ort', o: a.zielOrt, p: a.zielOrt.p, wichtig: true }); else if (!a.traeger) rein(6, { key: 'a', art: 'ort', o: a.paket, p: a.paket.p }); }
    else if (a.p && !mensch && t.mut + t.druck > 0.7) rein(4, { key: 'kg' + bot.id, art: 'jagd', p: a.p, ziel: a.ziel });
  } else if (!mensch) for (const o of G.nach('brett')) if (flach(o.p, s.p) < 45 + 60 * t.druck) rein(2 + 2 * t.druck, { key: 'b' + o.id, art: 'ort', o, p: o.p });
  // Einkaufen, wenn etwas fehlt oder viel Geld da ist
  if ((bot.muenzen || 0) >= 45 && now > (ai.kaufAb || 0) && (mangel(bot) > 0.25 || bot.muenzen > 120)) for (const o of G.nach('haendler')) if (flach(o.p, s.p) < 110) rein(3, { key: 'k' + bot.id, art: 'kauf', o, p: o.p });
  // Lieferungen und Beuteportale: Gierige und Mutige kommen von weit her
  const lust = 60 + 150 * Math.max(t.gier, t.neugier) * (0.5 + t.mut * 0.5);
  for (const o of G.nach('abwurf')) if (!o.offen && flach(o.p, s.p) < lust && now > o.landet - flach(o.p, s.p) * 170 - 4000) rein(5, { key: 'ab' + o.id, art: 'ort', o, p: o.p });
  for (const o of G.nach('beuteportal')) if (flach(o.p, s.p) < lust && now > o.ab - flach(o.p, s.p) * 170 - 3000) rein(4.5, { key: 'bp' + o.id + ':' + bot.id, art: 'portal', o, p: o.p });
  return l.length ? l.sort((x, y) => y[0] - x[0])[0][1] : null;
}
function einkaufen(game, bot, o, now) {
  const { ai, state: s } = bot, G = game.geschehen, nehmen = (ware) => { const it = G.handel(bot, { id: o.id, ware }); if (it?.k) nimm(game, bot, it, now); return !!it; }; ai.kaufAb = now + 45000;
  if (G.gefallene(bot.team).length && G.idx < RUECKKEHR.ende && nehmen('rueck')) return;
  for (let i = 0; i < 4; i++) { // erst das, was am meisten fehlt
    const w = waffe(bot), knapp = w && (s.am[WEAPONS[w.w].ammo] || 0) < WEAPONS[w.w].mag, gut = o.waren.filter(x => x.id[0] === 's' && x.uebrig && x.preis <= bot.muenzen && reiz(bot, x) > 1).sort((a, b) => reiz(bot, b) - reiz(bot, a))[0];
    if (knapp && bot.muenzen >= 20 && nehmen('muni')) continue; if (gut && nehmen(gut.id)) continue; if ((s.md.supply || 0) < 2 && bot.muenzen >= 30 && nehmen('supply')) continue; if (!s.md.medkit && bot.muenzen >= 40 && nehmen('medkit')) continue; break;
  }
}
/** Einen Takt lang einem Vorhaben nachgehen. true = beschäftigt. */
export function geschehen(game, bot, now, dt, chef, mensch, leine) {
  const G = game.geschehen, { ai, state: s } = bot; if (!G || !ai.trupp) return false; let v = ai.vorhaben; const T = ai.trupp, ende = (pech) => { if (pech && v) (ai.pech ||= new Map()).set(v.key, now + pech); ai.vorhaben = null; T.geschehen?.delete(v?.key); return false; };
  if (!v || now > (ai.vorhabenAb || 0) && !bot.tat) { ai.vorhabenAb = now + SUCHE + Math.random() * 800; const neu = waehle(game, bot, now, mensch && chef ? { p: chef.state.p, r: Math.max(30, leine) } : null, mensch); if (!neu) { ai.vorhaben = null; return false; } if (v?.key !== neu.key || v.o !== neu.o) { v = ai.vorhaben = { ...neu, bis: now + 20000 + flach(neu.p, s.p) * 500 }; ai.gang = null; } else v.p = neu.p; }
  if (now > v.bis || v.o && !G.orte.has(v.o.id) || v.art === 'ding' && !game.items.has(v.id)) return ende(now > v.bis ? 30000 : 0);
  (T.geschehen ||= new Map()).set(v.key, { id: bot.id, bis: now + 1500 }); const L = flach(v.p, s.p), hoch = Math.abs(v.p[1] - s.p[1]);
  if (v.art === 'portal' && L < 9) { if ([...game.items.values()].some(it => flach([it.x, 0, it.z], v.p) < 7 && reiz(bot, it) > 0.5 && !ai.nicht?.has(it.id))) return false; s.po = 'crouch'; s.y += Math.sin(now * 0.001 + bot.id) * 0.06; return true; } // die normale Beutesuche greift zu
  if (v.art === 'jagd' && L < 14) return ende(6000);
  const nah = v.art === 'ding' ? 1.3 : v.art === 'ort' ? REICHWEITE[v.o.art] * 0.75 : v.art === 'kauf' ? 2.6 : 4;
  if (L < nah + 0.4 && hoch < 1.6 && v.art !== 'jagd' && v.art !== 'portal') {
    s.y = Math.atan2(s.p[0] - v.p[0], s.p[2] - v.p[2]); s.po = 'crouch';
    if (v.art === 'ding') { const it = game.items.get(v.id); if (it) G.nimm(bot, it); ende(0); return true; }
    if (v.art === 'kauf') { einkaufen(game, bot, v.o, now); ende(20000); return true; }
    if (!HALTEN[v.o.art]) return ende(20000); ai.tatT = now;
    if (!bot.tat) { if (v.o.art === 'abwurf' && now < v.o.landet) return true; if (v.o.art === 'station' && !v.gesagt) { v.gesagt = true; sag(game, bot, 'Ich hole {name} zurück!', { name: game.players.get(bot.paesse?.[0])?.name || 'dich' }, true); } G.nachricht(bot, { t: 'tat', id: v.o.id }); if (!bot.tat) return ende(15000); v.bis = Math.max(v.bis, now + 15000); } return true;
  }
  const r = gehen(game, bot, v.frei?.von === v.p ? v.frei.p : (v.frei = { von: v.p, p: v.art === 'jagd' ? standplatz(game, v.p) || v.p : v.p }).p, now, dt, { tempo: L > 8 ? TEMPO.sprinten : TEMPO.laufen, nah }); if (r === 'nein') return ende(40000); return true;
}
