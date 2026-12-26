// Aufträge im Battle Royale, je Team höchstens einer. Angenommen am Auftragsbrett (geschehen.js), Werte in geschehenWerte.js.
//   kopfgeld:  eine Zielperson ausschalten, die Karte zeigt ungefähr, wo sie ist. Sie wird gewarnt.
//   lieferung: ein Paket holen und zum Ziel tragen. Alle sehen ab und zu, wo der Bote ist.
//   tresor:    einen Tresor aufbohren. Das hört und sieht jeder.
import { AUFTRAG } from './geschehenWerte.js';
import { able } from './revive.js';
import { heightAt } from '../world/terrain.js';

const flach = (a, b) => Math.hypot(a[0] - b[0], a[2] - b[2]), LUFT = new Set(['bus', 'fall', 'glide']);
const menge = (G, team) => [...G.game.players.values()].filter(p => p.team === team && p.alive && p.inMatch);

/** Stand an das eigene Team; ende: 'geschafft' | 'vorbei' | 'verloren' | 'andere' */
function melde(G, a, ende = null) {
  const { art, bis, by, ziel, p, r, st, orte } = a; for (const m of G.game.players.values()) if (!m.bot && m.team === a.team && m.inMatch) G.game.sendTo(m, { t: 'auftrag', a: ende ? null : { art, bis, by, ziel, p, r, st, orte }, ende, art, lohn: ende ? a.gezahlt || 0 : undefined });
}
function schluss(G, a, ende, anteil = 0) {
  if (G.auftraege.get(a.team) !== a) return; G.auftraege.delete(a.team); a.gezahlt = Math.round(AUFTRAG.lohn[a.art] * anteil);
  if (a.gezahlt) for (const p of menge(G, a.team)) G.zahle(p, a.gezahlt, 'auftrag');
  for (const k of ['paket', 'zielOrt']) if (a[k]) G.entferne(a[k]); if (a.tresor && !a.tresor.offen) G.entferne(a.tresor);
  for (const p of G.game.players.values()) if (p.paket === a) p.paket = null;
  melde(G, a, ende);
}
/** Platz in passender Entfernung, möglichst im nächsten sicheren Kreis. */
function platz(G, von, [min, max]) {
  const z = G.game.zone; for (let i = 0; i < 12; i++) {
    const a = Math.random() * 6.283, d = min + Math.random() * (max - min) * (1 - i / 16), x = von[0] + Math.cos(a) * d, zz = von[2] + Math.sin(a) * d;
    if (Math.hypot(x - z.ncx, zz - z.ncz) > z.nr * 0.9 && i < 9) continue; const p = G.platz(x, zz, 14, 10); if (p) return p;
  }
  return G.platz(z.ncx, z.ncz, z.nr * 0.8, 10);
}

/** Auftrag vom Brett o annehmen. */
export function nimmAuftrag(G, p, o) {
  const g = G.game, now = g.now(), a = { art: o.auftrag, team: p.team, by: p.id, bis: now + AUFTRAG.frist[o.auftrag] }; if (G.auftraege.has(p.team)) return false;
  if (a.art === 'kopfgeld') {
    const l = [...g.players.values()].filter(v => v.team !== p.team && able(v) && v.state?.p && !LUFT.has(v.state.po) && ![...G.auftraege.values()].some(b => b.ziel === v.id)).map(v => [v, flach(v.state.p, p.state.p)]).sort((x, y) => (x[1] < 60) - (y[1] < 60) || x[1] - y[1]);
    if (!l.length) { if (!p.bot) g.sendTo(p, { t: 'toast', text: 'Gerade ist niemand da, auf den ein Kopfgeld passt' }); return false; }
    const v = l[Math.floor(Math.random() * Math.min(3, l.length))][0]; a.ziel = v.id; a.r = AUFTRAG.unschaerfe * 1.6; a.peil = 0; G.ansage('gejagt', { id: v.id }, v.team);
  } else if (a.art === 'lieferung') {
    const q = platz(G, o.p, AUFTRAG.paketWeit), z = q && platz(G, q, AUFTRAG.zielWeit); if (!z) return false;
    a.paket = G.setze('paket', q, { nur: p.team, team: p.team }); a.zielOrt = G.setze('ziel', z, { nur: p.team, team: p.team }); a.st = 'holen'; a.orte = [a.paket.id, a.zielOrt.id];
  } else {
    const q = platz(G, o.p, AUFTRAG.tresorWeit); if (!q) return false; a.tresor = G.setze('tresor', q, { nur: p.team, team: p.team, intern: { schon: 0 } }); a.orte = [a.tresor.id];
  }
  G.auftraege.set(p.team, a); if (a.art === 'kopfgeld') peile(G, a, now); melde(G, a); return true;
}
function peile(G, a, now) {
  const v = G.game.players.get(a.ziel); a.peil = now + AUFTRAG.peilung; if (!v?.state?.p) return; const w = Math.random() * 6.283, d = Math.sqrt(Math.random()) * AUFTRAG.unschaerfe; a.p = [Math.round(v.state.p[0] + Math.cos(w) * d), Math.round(v.state.p[1]), Math.round(v.state.p[2] + Math.sin(w) * d)];
}

export function tickAuftraege(G, now) {
  for (const a of [...G.auftraege.values()]) {
    if (!menge(G, a.team).length) { schluss(G, a, 'verloren'); continue; }
    if (a.art === 'kopfgeld') {
      const v = G.game.players.get(a.ziel); if (!v?.alive) { schluss(G, a, 'andere', AUFTRAG.trost); continue; }
      if (now >= a.bis) { schluss(G, a, 'vorbei'); G.zahle(v, AUFTRAG.ueberlebt, 'ueberlebt'); G.ansage('entkommen', { id: v.id }, v.team); continue; }
      if (now >= a.peil) { peile(G, a, now); melde(G, a); }
    } else {
      const bohrt = a.tresor && [...G.game.players.values()].some(p => p.tat?.o === a.tresor.id); if (now >= a.bis && !bohrt) { schluss(G, a, 'vorbei'); continue; } // wer gerade bohrt, darf fertig werden
      const b = a.traeger && G.game.players.get(a.traeger); if (b?.state?.p && now >= (a.bote || 0)) { a.bote = now + AUFTRAG.bote; a.paket.p = b.state.p.map(n => +n.toFixed(1)); G.melde(a.paket); }
    }
  }
}
export function paketGenommen(G, p, o) {
  const a = G.auftraege.get(o.team); if (!a || a.team !== p.team) return; p.paket = a; a.traeger = p.id; a.st = 'tragen'; a.bote = 0; o.getragen = p.id; o.nur = 0; G.melde(o); G.ansage('bote', { by: p.id, team: p.team }); melde(G, a);
}
export function paketDa(G, p, o) { const a = p.paket; if (a && a.zielOrt === o) schluss(G, a, 'geschafft', 1); }
export function tresorAuf(G, p) { const a = G.auftraege.get(p.team); if (a?.art === 'tresor') schluss(G, a, 'geschafft', 1); }
/** Bote fällt aus (tot, niedergeschlagen, weg): Das Paket liegt wieder da, nur sein Team kann es nehmen. */
export function auftragWeg(G, p) { // nur: 0, sonst sähen Gegner es noch, wo der Bote zuletzt war
  const a = p.paket; if (!a) return; p.paket = null; a.traeger = 0; a.st = 'holen'; const q = p.state?.p; Object.assign(a.paket, { getragen: 0, nur: 0 }); if (q) { a.paket.p = [q[0], Math.max(0, heightAt(q[0], q[2]), G.game.collision.floorBelow(q[0], q[1] + 0.6, q[2], 60) ?? -99), q[2]].map(n => +n.toFixed(2)); } G.melde(a.paket); melde(G, a);
}
export function auftragTod(G, v, by) {
  if (v.paket && by && by.team !== v.team) G.zahle(by, AUFTRAG.abgefangen, 'abgefangen'); auftragWeg(G, v);
  for (const a of [...G.auftraege.values()]) if (a.ziel === v.id) by && by.team === a.team ? schluss(G, a, 'geschafft', 1) : schluss(G, a, 'andere', AUFTRAG.trost);
}
