// „Play of the Game“: Der Server schneidet jede Runde des Bombenmodus mit, bewertet die Szenen aller Spieler (auch der Bots) und hebt die
// beste des Spiels auf. Nach dem Spielende geht sie als Nachricht `highlight` an alle, abgespielt wird sie in src/game/wiederholung.js.
// Eine Szene besteht aus Abschnitten: Liegen die Taten eines Spielers weit auseinander, wird dazwischen geschnitten.
// Abschnitt = { dauer, lupe, stand, log }, Zeiten in ms ab Abschnittsbeginn. log = [[t, [id, x, y, z, Blick, Neigung, Pose, Waffe, Merker]] | [t, Nachricht]].

export const VORSPANN_MS = 3000, ABSPANN_MS = 700; // Titel mit der Figur des Spielers, Ausblenden
const VOR = 3200, NACH = 1900, SCHNITT_AB = 5000, SCHNITT_VOR = 2400, SCHNITT_NACH = 1100, HOECHSTENS = 19000;
const LUPE_VOR = 300, LUPE_NACH = 600; export const LUPE_TEMPO = 0.35, LUPE_ZEIT = LUPE_VOR + LUPE_NACH; // Zeitlupe um die letzte Tat
const FOLGE = 4000; // so schnell hintereinander zählt als Serie
const MITSCHNITT = new Set(['shot', 'hp', 'kill', 'bombe', 'aktion', 'smoke', 'tuer', 'respawn', 'leave']);

// ---------- Zeitlupe: gemeinsam für Server (Gesamtdauer) und Client (Abspielen) ----------
const lupe = (a) => a.lupe == null ? null : [Math.max(0, a.lupe - LUPE_VOR), Math.min(a.dauer, a.lupe + LUPE_NACH)];
/** Wie lange ein Abschnitt auf dem Bildschirm dauert. */
export function spielDauer(a) { const l = lupe(a); return a.dauer + (l ? (l[1] - l[0]) * (1 / LUPE_TEMPO - 1) : 0); }
/** Zeit auf dem Bildschirm → Zeit in der Aufnahme. */
export function aufnahmeZeit(a, ms) {
  const l = lupe(a); if (!l || ms <= l[0]) return Math.min(ms, a.dauer);
  const breit = (l[1] - l[0]) / LUPE_TEMPO; return Math.min(a.dauer, ms < l[0] + breit ? l[0] + (ms - l[0]) * LUPE_TEMPO : l[1] + ms - l[0] - breit);
}
export const gesamtDauer = (h) => VORSPANN_MS + h.abschnitte.reduce((s, a) => s + spielDauer(a), 0) + ABSPANN_MS;

// ---------- Mitschnitt ----------
/** Zustand aller Spieler zu einem Zeitpunkt, fortgeschrieben aus dem Mitschnitt. */
class Lage {
  constructor(tueren = new Map()) { this.p = new Map(); this.tueren = new Map(tueren); this.rauch = []; this.bombe = null; }
  spieler(id) { let p = this.p.get(id); if (!p) this.p.set(id, p = { z: null, lebt: false, hp: 100, sh: 0 }); return p; }
  weiter(e) {
    if (Array.isArray(e)) { this.spieler(e[0]).z = e; return; }
    switch (e.t) {
      case 'respawn': Object.assign(this.spieler(e.id), { z: [e.id, ...e.p, e.y, 0, 'idle', e.waffen.find(Boolean) || null, 0], lebt: true, hp: 100, sh: e.sh || 0 }); break;
      case 'hp': Object.assign(this.spieler(e.id), { hp: e.hp, sh: e.sh || 0 }); break;
      case 'kill': this.spieler(e.victim).lebt = false; break;
      case 'leave': this.p.delete(e.id); break;
      case 'bombe': this.bombe = e.b; break;
      case 'tuer': this.tueren.set(e.id, e.z); break;
      case 'smoke': this.rauch.push(e); break;
    }
  }
}
const zustand = (id, s) => [id, s.p[0], s.p[1], s.p[2], +(s.y || 0).toFixed(3), +(s.pi || 0).toFixed(3), s.po, s.w || null, (s.rl ? 1 : 0) + (s.lu ? 2 : 0), ...(s.wx?.length ? [s.wx] : [])];
/** Zeitangaben einer Nachricht auf den Abschnittsbeginn beziehen, damit der Client sie auf seine Uhr umrechnen kann. */
function relativ(m, ab) {
  const { now, ...k } = m; if (k.b) k.b = { ...k.b, bis: k.b.bis ? k.b.bis - ab : 0 };
  for (const f of ['until', 'start', 'bis']) if (k[f]) k[f] -= ab; return k;
}

export class Highlight {
  constructor(modus) { this.modus = modus; this.beste = null; this.tueren = new Map(); this.dabei = new Map(); this.log = []; this.taten = []; }
  /** Neue Runde: von vorn mitschneiden. Vorher auswerten() aufrufen, solange die alte Runde noch steht. */
  neueRunde(bombe) {
    this.log = []; this.taten = []; this.dabei = new Map(); this.kopf = new Set(); this.sieger = 0; this.startBombe = bombe; this.startTueren = new Map(this.tueren);
  }
  /** Hört alles mit, was der Server an die Runde schickt. */
  hoeren(m) {
    const now = this.modus.game.now();
    if (m.t === 'state') { if (m.s?.p) this.log.push([now, zustand(m.id, m.s)]); return; }
    if (m.t === 'states') { for (const [id, s] of m.l) this.log.push([now, zustand(id, s)]); return; }
    if (m.t === 'runde') { if (m.r.phase === 'nach') this.sieger = m.r.letzte.team; return; }
    if (!MITSCHNITT.has(m.t) || m.t === 'hp' && m.heal) return;
    this.log.push([now, m]);
    if (m.t === 'respawn') { const p = this.modus.game.players.get(m.id); if (p) this.dabei.set(p.id, { id: p.id, name: p.name, color: p.color, skin: p.skin, glider: p.glider, ausweis: p.ausweis, haut: p.haut, team: p.team }); }
    if (m.t === 'tuer') this.tueren.set(m.id, m.z);
    if (m.t === 'hp') { if (m.head) this.kopf.add(m.id); else this.kopf.delete(m.id); }
    if (m.t === 'kill' && m.killer) this.tat(now, m.killer, 'abschuss', { kopf: this.kopf.has(m.victim), opfer: m.victim });
    if (m.t === 'bombe' && m.was === 'gelegt') this.tat(now, m.id, 'gelegt');
    if (m.t === 'bombe' && m.was === 'entschaerft') this.tat(now, m.id, 'entschaerft', { rest: m.b.bis - now });
  }
  tat(t, id, art, mehr) {
    const M = this.modus, p = M.game.players.get(id); if (!p) return;
    this.taten.push({ t, id, art, team: p.team, freunde: M.lebende(p.team).length, gegner: M.lebende(3 - p.team).length, ...mehr });
  }

  // ---------- Bewertung ----------
  wert(l) {
    let w = 0, kills = 0, vor = -Infinity;
    for (const x of l) {
      if (x.art === 'abschuss') { w += 10 + kills * 5 + (x.kopf ? 2 : 0) + (kills && x.t - vor < FOLGE ? 4 : 0); kills++; vor = x.t; }
      else if (x.art === 'gelegt') w += 4;
      else w += 14 + (x.rest < 5000 ? 6 : 0) + x.gegner * 4;
    }
    if (this.allein(l)) w += 6 * this.allein(l);
    const letzte = l.at(-1), schluss = this.taten.at(-1) === letzte && letzte.team === this.sieger; if (schluss) w += 4;          // entscheidet die Runde
    return w + (this.modus.game.players.get(l[0].id)?.bot ? 0 : 0.5);                                                             // bei Gleichstand lieber ein Mensch
  }
  /** Als Letzter seines Teams gegen mehrere gewonnen: Zahl der Gegner davor, sonst 0. */
  allein(l) {
    const a = l[0], n = a.gegner + (a.art === 'abschuss' ? 1 : 0); // der erste Gegner ist beim Zählen schon gefallen
    return a.freunde === 1 && n > 1 && a.team === this.sieger ? n : 0;
  }
  /** Ausschnitte der Aufnahme für diese Taten: [von, bis] */
  schnitte(l) {
    const s = [[l[0].t - VOR, 0]]; for (let i = 1; i < l.length; i++) if (l[i].t - l[i - 1].t > SCHNITT_AB) { s.at(-1)[1] = l[i - 1].t + SCHNITT_NACH; s.push([l[i].t - SCHNITT_VOR, 0]); }
    s.at(-1)[1] = Math.min(l.at(-1).t + NACH, Math.max(l.at(-1).t + 300, this.log.at(-1)[0])); s[0][0] = Math.min(l[0].t, Math.max(s[0][0], this.modus.rundenStart ?? -Infinity)); return s;
  }
  auswerten() {
    let best = null;
    for (const id of new Set(this.taten.map(x => x.id))) {
      const l = this.taten.filter(x => x.id === id);
      for (let i = 0; i < l.length; i++) for (let j = i; j < l.length; j++) {
        const teil = l.slice(i, j + 1), s = this.schnitte(teil), lang = s.reduce((n, [a, b]) => n + b - a, 0); if (lang > HOECHSTENS) break;
        const w = this.wert(teil); if (w > (best?.w ?? this.beste?.w ?? 0)) best = { w, l: teil, s };
      }
    }
    if (best) this.beste = { w: best.w, h: this.bauen(best) };
  }
  bauen({ l, s }) {
    const M = this.modus, kills = l.filter(x => x.art === 'abschuss').length, da = new Set();
    const lage = new Lage(this.startTueren); lage.bombe = this.startBombe; let i = 0;
    const abschnitte = s.map(([von, bis], n) => {
      while (i < this.log.length && this.log[i][0] < von) lage.weiter(this.log[i++][1]);
      const stand = { p: [...lage.p].filter(([, p]) => p.z).map(([, p]) => [p.z, p.lebt ? 1 : 0, p.hp, p.sh]), bombe: lage.bombe && relativ({ b: lage.bombe }, von).b, tueren: [...lage.tueren].filter(([, z]) => z), rauch: lage.rauch.filter(m => m.until > von).map(m => relativ(m, von)) };
      for (const p of stand.p) da.add(p[0][0]);
      const log = [], zuletzt = new Map();
      for (; i < this.log.length && this.log[i][0] <= bis; i++) {
        const [t, e] = this.log[i]; lage.weiter(e);
        if (!Array.isArray(e)) { log.push([t - von, relativ(e, von)]); continue; }
        const a = zuletzt.get(e[0]); if (e[0] !== l[0].id && a && t - a[0] < 95 && a[1] === e[6] && a[2] === e[7] && a[3] === e[8]) continue; // Nebenfiguren genügen zehn Zustände je Sekunde
        zuletzt.set(e[0], [t, e[6], e[7], e[8]]); log.push([t - von, e]);
      }
      return { dauer: bis - von, lupe: n === s.length - 1 ? l.at(-1).t - von : null, stand, log };
    });
    return { id: l[0].id, runde: M.nr, angriff: M.angriff, kills, allein: this.allein(l), gelegt: l.some(x => x.art === 'gelegt'), entschaerft: l.some(x => x.art === 'entschaerft'), spieler: [...this.dabei.values()].filter(p => da.has(p.id)), abschnitte };
  }
  /** Die beste Szene des Spiels oder null, wenn nichts passiert ist. */
  ergebnis() { this.auswerten(); this.taten = []; return this.beste?.h || null; }
}

const MEHRFACH = ['', 'Ein Abschuss', 'Doppelabschuss', 'Dreifachabschuss', 'Vierfachabschuss', 'Das ganze Team ausgeschaltet'], ZAHL = ['', '', 'zwei', 'drei', 'vier', 'fünf'];
/** Warum diese Szene? Ein kurzer Satzteil für Titel und Leiste. */
export function grund(h) {
  const k = MEHRFACH[Math.min(5, h.kills)], l = [];
  if (h.allein) l.push(`Allein gegen ${ZAHL[Math.min(5, h.allein)]}`); if (k && !(h.allein && h.kills < 2)) l.push(k);
  if (h.entschaerft) l.push('Sprengsatz entschärft'); else if (h.gelegt && l.length < 2) l.push('Sprengsatz gelegt');
  return l.join(', ');
}
