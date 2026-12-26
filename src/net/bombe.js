// Bombenmodus „Sprengsatz“: 5 gegen 5, ein Leben je Runde. Die Angreifer legen einen Sprengsatz an Platz A oder B, die Verteidiger
// verhindern oder entschärfen das. Vor jeder Runde kauft man im Shop ein (shop.js). Server-Logik, baut auf Modus (modi.js) auf.
// Orte im Kartenmodul: arena.bombe = { plaetze: [{ name, p: [x, y, z, Radius] }], angreifer: [[x, y, z, Blick]…], verteidiger: […] }.
// Verhalten der Bots: botsBombe.js.
import { heightAt } from '../world/terrain.js';
import { Geldraub } from './geldraub.js';
import { Modus } from './modi.js';
import { Surfmodus } from './surf.js';
import { neuerBot, updateArenaBots } from './botsArena.js';
import { planen, einkaufen, ziel, handeln } from './botsBombe.js';
import { ZombieModus } from './zombies.js';
import { Highlight, gesamtDauer } from './highlight.js';
import { WAREN, SOLD, START_SOLD, MAX_SOLD, neuerBesitz, hindernis, einpacken } from './shop.js';

export const JE_TEAM = 5, HALBZEIT = 6; // Seitenwechsel nach sechs Runden, bei 6:6 folgt eine Entscheidungsrunde
export const KAUF_MS = 20000, KAUF_LANG_MS = 30000, KAMPF_MS = 100000, ZUENDER_MS = 40000, NACH_MS = 6000;
export const LEGEN_MS = 3500, ENTSCHAERFEN_MS = 7000, ZANGE_MS = 4000, GRIFF = 1.9, SPRENG_R = 17;
const rund = (p) => p.map(v => +v.toFixed(2)), nah = (p, z, r, hoehe = 2) => Math.hypot(p[0] - z[0], p[2] - z[2]) <= r && Math.abs(p[1] - z[1]) <= hoehe;
const mischen = (l) => { l = l.slice(); for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; };

/** Orte der Karte. Karten ohne eigenes Feld `bombe` behelfen sich mit den Punkten A und C der Herrschaft. */
export function bombenOrte(arena) {
  if (arena.bombe) return arena.bombe;
  const bei = (team) => arena.spawns[team].slice().sort((a, b) => Math.hypot(a[0] - arena.flaggen[team][0], a[2] - arena.flaggen[team][2]) - Math.hypot(b[0] - arena.flaggen[team][0], b[2] - arena.flaggen[team][2])).slice(0, 5);
  return { plaetze: [{ name: 'A', p: arena.punkte[0] }, { name: 'B', p: arena.punkte.at(-1) }], angreifer: bei(1), verteidiger: bei(2) };
}
/** Kreis um die Startplätze: In der Kaufphase darf man ihn nicht verlassen. [x, z, Radius] */
export function startKreis(plaetze) {
  const n = plaetze.length, x = plaetze.reduce((s, p) => s + p[0], 0) / n, z = plaetze.reduce((s, p) => s + p[2], 0) / n;
  return [x, z, Math.max(...plaetze.map(p => Math.hypot(p[0] - x, p[2] - z))) + 4].map(v => +v.toFixed(2));
}
export const neuerModus = (game, id, arena) => id === 'bombe' ? new Bombenmodus(game, arena) : id === 'zombies' ? new ZombieModus(game, arena) : id === 'surf' ? new Surfmodus(game) : id === 'geldraub' ? new Geldraub(game, arena) : new Modus(game, id, arena);

export class Bombenmodus extends Modus {
  constructor(game, arena) {
    super(game, 'bombe', arena); this.orteB = bombenOrte(arena); this.plaetze = this.orteB.plaetze;
    this.kreise = { angreifer: startKreis(this.orteB.angreifer), verteidiger: startKreis(this.orteB.verteidiger) };
    Object.assign(this, { nr: 0, angriff: 2, phase: 'kauf', serie: { 1: 0, 2: 0 }, botNr: 0, letzte: null, sichtPunkte: new Map(), vorfuehrung: null, rundenStart: 0 });
    this.highlight = new Highlight(this);
  }
  seite(team) { return team === this.angriff ? 'angreifer' : 'verteidiger'; }
  info() { return { ...super.info(), plaetze: this.plaetze, kreise: this.kreise, runde: this.rundeInfo(), bombe: this.bombeInfo() }; }
  rundeInfo() { return { nr: this.nr, phase: this.phase, t0: this.t0, bis: this.bis, angriff: this.angriff, letzte: this.letzte, punkte: { ...this.punkte } }; }
  bombeInfo() { const b = this.bombe; return { st: b.st, by: b.by, p: b.p && rund(b.p), platz: b.platz, bis: b.bis }; }
  lebende(team) { return this.spieler().filter(p => p.team === team && p.alive); }
  /** Flaggen gibt es hier nicht. */
  traegt() { return null; }

  // ---------- Teams ----------
  menschen(team) { return this.spieler().filter(p => !p.bot && !p.aus && (!team || p.team === team)); }
  /** Menschen spielen zusammen, solange sie in ein Team passen und in der Lobby nichts anderes gewählt haben. Bots füllen auf. */
  aufnehmen(p) {
    const wunsch = p.team, alle = [...this.game.players.values()].filter(o => !o.bot).length;
    super.aufnehmen(p);
    if (!p.bot) { p.inMatch = false; const a = this.menschen(1).length, b = this.menschen(2).length;
      p.team = [1, 2].includes(wunsch) && (wunsch === 1 ? a : b) < JE_TEAM ? wunsch : alle <= JE_TEAM ? (b > a ? 2 : 1) : a <= b ? 1 : 2; p.inMatch = true; }
    Object.assign(p, { wieder: Infinity, schutz: 0, geld: START_SOLD, besitz: neuerBesitz(), aktion: null, shield: 0 });
  }
  /** Jedes Team auf fünf bringen: überzählige Bots gehen, fehlende kommen dazu. */
  auffuellen() {
    const g = this.game;
    for (const team of [1, 2]) {
      const bots = this.spieler().filter(p => p.bot && p.team === team); let soll = Math.max(0, JE_TEAM - this.menschen(team).length);
      while (bots.length > soll) { const b = bots.pop(); if (this.bombe?.by === b.id) this.bombeFallen(b); g.players.delete(b.id); g.broadcast({ t: 'leave', id: b.id, name: b.name, bot: true }); }
      for (; bots.length < soll; soll--) neuerBot(g, this, this.botNr++, team);
    }
  }

  // ---------- Rundenablauf ----------
  start() {
    const g = this.game; for (const p of g.players.values()) this.aufnehmen(p);
    this.neueRunde(); g.broadcast({ t: 'phase', phase: 'arena', modus: this.info() });
    for (const p of this.spieler()) if (!p.aus) this.einsteigen(p);
    this.geldMelden(); g.broadcast(g.lobbyInfo());
  }
  neueRunde() {
    this.highlight.auswerten();
    const now = this.game.now(), wechsel = this.nr === 0 || this.nr === HALBZEIT || this.nr === HALBZEIT * 2;
    this.nr++; this.phase = 'kauf'; this.verteilt = new Map();
    if (wechsel) { // Seiten tauschen, alle beginnen wieder mit der Pistole
      this.angriff = 3 - this.angriff; this.serie = { 1: 0, 2: 0 };
      for (const p of this.spieler()) { p.geld = this.nr > HALBZEIT * 2 ? SOLD.entscheidung : START_SOLD; p.besitz = neuerBesitz(); p.alive = false; }
    }
    this.auffuellen();
    this.t0 = now + (wechsel ? KAUF_LANG_MS : KAUF_MS); this.bis = this.t0 + KAMPF_MS; this.neu = true;
    for (const p of this.spieler()) { // Überlebende behalten Weste und angebrochenes Gadget
      p.aktion = null; if (p.alive) { p.besitz.schutz = p.shield || 0; if (!p.bot && p.besitz.gadget) { const s = p.state?.gr?.find(s => s.g === p.besitz.gadget.g); p.besitz.gadget = s && s.n > 0 ? { ...p.besitz.gadget, n: Math.min(p.besitz.gadget.n, s.n) } : null; } }
      p.vorher = { geld: p.geld, besitz: structuredClone(p.besitz) };
    }
    for (const s of ['angreifer', 'verteidiger']) this.verteilt.set(s, mischen(this.orteB[s]));
    const traeger = mischen(this.spieler().filter(p => p.team === this.angriff && !p.aus))[0];
    this.bombe = { st: 'getragen', by: traeger?.id || 0, p: null, platz: null, bis: 0, ab: 0, abT: 0 };
    this.highlight.neueRunde(this.bombeInfo()); this.rundenStart = this.t0; planen(this, now);
  }
  /** Zum Rundenbeginn stellt sich jeder an einen eigenen Platz seiner Seite. */
  einsteigen(p) {
    const l = this.verteilt.get(this.seite(p.team)), s = l.shift() || this.orteB[this.seite(p.team)][0]; l.push(s);
    Object.assign(p, { alive: true, hp: 100, shield: p.besitz.schutz, wieder: Infinity, schutz: 0, treffT: 0, aktion: null });
    p.state = { p: [s[0], s[1], s[2]], y: s[3] || 0, pi: 0, po: 'idle', w: p.besitz.haupt || p.besitz.neben };
    if (p.bot) p.ai.neu(p.state.w);
    this.game.broadcast({ t: 'respawn', id: p.id, p: p.state.p, y: p.state.y, waffen: [p.besitz.haupt, p.besitz.neben], sh: p.shield, gadget: p.besitz.gadget, runde: this.nr });
  }
  nachruecken() {} // ein Leben je Runde: Bots kommen erst zur nächsten Runde (auffuellen)
  beitreten(p) {
    this.aufnehmen(p); p.vorher = { geld: p.geld, besitz: structuredClone(p.besitz) };
    if (this.phase === 'kauf') { this.auffuellen(); this.einsteigen(p); }
    this.neu = true; this.geldMelden();
  }
  weg(p) { p.alive = false; p.inMatch = false; this.abbrechen(p); this.bombeFallen(p); this.neu = true; this.pruefen(); this.stimmenZaehlen(); }

  bezahlen(p, n) { p.geld = Math.max(0, Math.min(MAX_SOLD, p.geld + n)); }
  geldMelden(nur) {
    for (const p of nur ? [nur] : this.menschen()) if (!p.bot) this.game.sendTo(p, { t: 'besitz', geld: p.geld, besitz: p.besitz, geaendert: p.geld !== p.vorher?.geld, team: this.spieler().filter(o => o.team === p.team).map(o => [o.id, o.geld]) });
  }
  rundeEnde(team, grund) {
    if (this.phase !== 'kampf') return; const now = this.game.now(), verlierer = 3 - team;
    this.phase = 'nach'; this.punkte[team]++; this.letzte = { team, grund };
    this.serie[team] = 0; const trost = SOLD.niederlage[Math.min(this.serie[verlierer]++, 2)];
    for (const p of this.spieler()) { this.abbrechen(p); this.bezahlen(p, p.team === team ? SOLD.sieg : trost); }
    this.bis = now + (this.punkte[team] >= this.ziel ? 4000 : NACH_MS); this.neu = true;
    this.game.broadcast({ t: 'runde', r: { ...this.rundeInfo(), sold: { [team]: SOLD.sieg, [verlierer]: trost } } }); this.geldMelden();
  }
  pruefen(now = this.game.now()) {
    if (this.game.phase !== 'match' || this.phase !== 'kampf') return;
    const a = this.lebende(this.angriff).length, v = this.lebende(3 - this.angriff).length, liegt = this.bombe.st === 'gelegt';
    if (!v) this.rundeEnde(this.angriff, 'ausgeschaltet');
    else if (!a && !liegt) this.rundeEnde(3 - this.angriff, 'ausgeschaltet');
    else if (liegt && now >= this.bombe.bis) this.explodieren();
    else if (!liegt && now >= this.bis) this.rundeEnde(3 - this.angriff, 'zeit');
  }

  // ---------- Spielende: erst das „Play of the Game“, dann der Endbildschirm ----------
  /** Der Server schickt `end` erst nach der Wiederholung. Überspringen alle Menschen, geht es sofort weiter. */
  ende(team) {
    const g = this.game, h = this.highlight.ergebnis(); if (!h) { super.ende(team); return; }
    g.phase = 'end'; const dauer = Math.round(gesamtDauer(h)); this.vorfuehrung = { team, weiter: new Set() };
    h.menschen = this.menschen().length; g.broadcast({ t: 'highlight', h }); g.timers.push({ at: g.now() + dauer + 400, fn: () => this.abspann() }); // etwas Luft für langsame Rechner
  }
  abspann() { const v = this.vorfuehrung; if (!v) return; this.vorfuehrung = null; super.ende(v.team); }
  stimmenZaehlen() {
    const v = this.vorfuehrung; if (!v) return; const da = this.menschen(), n = da.filter(p => v.weiter.has(p.id)).length;
    if (da.length && n === da.length) this.abspann(); else this.game.broadcast({ t: 'weiter', n, von: da.length });
  }
  /** Hört die Nachrichten der Runde mit (gamelogic.js → broadcast). */
  mitschneiden(m) { if (!this.vorfuehrung) this.highlight.hoeren(m); }

  // ---------- Tod ----------
  tod(v, by, w) {
    const g = this.game; if (!v.alive) return; const fremd = by && by !== v && by.team !== v.team;
    v.alive = false; v.tode = (v.tode || 0) + 1; v.wieder = Infinity; v.shield = 0; this.abbrechen(v); v.besitz = neuerBesitz();
    if (fremd) { by.kills++; by.punkte += 2; this.bezahlen(by, SOLD.abschuss); this.geldMelden(by); }
    g.broadcast({ t: 'kill', killer: fremd ? by.id : 0, victim: v.id, w: w || null, ...(v.kopf && fremd && { kopf: 1 }), kills: by ? by.kills : 0, place: 0 });
    this.bombeFallen(v); this.neu = true; this.pruefen();
  }

  // ---------- Sprengsatz ----------
  bombeMelden(was, p) { this.game.broadcast({ t: 'bombe', b: this.bombeInfo(), was, id: p ? p.id : 0 }); }
  bombeFallen(p) {
    const b = this.bombe; if (!b || b.st !== 'getragen' || b.by !== p.id) return; const q = (p.state?.p || this.orteB.angreifer[0]).slice(0, 3);
    q[1] = Math.max(heightAt(q[0], q[2]), this.game.collision?.floorBelow(q[0], q[1] + 0.5, q[2], 20) ?? -Infinity);
    Object.assign(b, { st: 'liegt', by: 0, p: q, ab: p.id, abT: this.game.now() + 1500 }); this.bombeMelden('verloren', p);
  }
  platzBei(p) { return this.plaetze.find(z => nah(p, z.p, z.p[3])) || null; }
  /** Legen oder Entschärfen beginnen (an) oder loslassen. */
  handanlegen(p, an) {
    if (!an) { this.abbrechen(p); return false; }
    if (p.aktion || !p.alive || !p.state?.p || this.phase !== 'kampf' || p.state.lu) return false;
    const b = this.bombe, now = this.game.now(), q = p.state.p; let art, dauer;
    if (b.st === 'getragen' && b.by === p.id && this.platzBei(q)) { art = 'legen'; dauer = LEGEN_MS; }
    else if (b.st === 'gelegt' && p.team !== this.angriff && nah(q, b.p, GRIFF) && !this.spieler().some(o => o.aktion)) { art = 'entschaerfen'; dauer = p.besitz.zange ? ZANGE_MS : ENTSCHAERFEN_MS; }
    else return false;
    p.aktion = { art, bis: now + dauer, p: q.slice(0, 3) };
    this.game.broadcast({ t: 'aktion', id: p.id, art, start: now, bis: now + dauer }); return true;
  }
  abbrechen(p) { if (!p.aktion) return; p.aktion = null; this.game.broadcast({ t: 'aktion', id: p.id, art: null }); }
  tickAktionen(now) {
    for (const p of this.spieler()) {
      const a = p.aktion; if (!a) continue;
      if (!p.alive || !nah(p.state.p, a.p, 0.8, 0.8)) { this.abbrechen(p); continue; }
      if (now < a.bis) continue;
      this.abbrechen(p); const b = this.bombe;
      if (a.art === 'legen') {
        const q = a.p.slice(); q[1] = this.game.collision?.floorBelow(q[0], q[1] + 0.5, q[2], 3) ?? q[1];
        Object.assign(b, { st: 'gelegt', by: 0, p: q, platz: this.platzBei(a.p)?.name || this.plaetze[0].name, bis: now + ZUENDER_MS }); this.bis = b.bis;
        p.punkte += 2; this.bezahlen(p, SOLD.legen); this.geldMelden(p); this.neu = true; this.bombeMelden('gelegt', p); this.pruefen(now);
      } else {
        b.st = 'entschaerft'; p.punkte += 3; this.bezahlen(p, SOLD.entschaerfen); this.bombeMelden('entschaerft', p); this.rundeEnde(p.team, 'entschaerft');
      }
    }
  }
  explodieren() {
    const b = this.bombe; b.st = 'explodiert'; this.bombeMelden('explodiert', null); this.rundeEnde(this.angriff, 'explodiert');
    for (const p of this.spieler()) {
      if (!p.alive || !p.state?.p) continue; const d = Math.hypot(p.state.p[0] - b.p[0], p.state.p[1] - b.p[1], p.state.p[2] - b.p[2]);
      if (d < SPRENG_R) this.game.damage(p, Math.round(260 * (1 - d / SPRENG_R)) + 1, null, 'bombe', false, b.p);
    }
  }
  tickAufheben(now) {
    const b = this.bombe; if (b.st !== 'liegt') return;
    for (const p of this.lebende(this.angriff)) if (p.state?.p && nah(p.state.p, b.p, 1.4) && !(p.id === b.ab && now < b.abT)) { Object.assign(b, { st: 'getragen', by: p.id, p: null }); this.bombeMelden('genommen', p); return; }
  }

  // ---------- Shop ----------
  kaufen(p, id) {
    const w = WAREN[id]; if (!w || this.phase !== 'kauf' || !p.alive || hindernis(p.besitz, p.geld, w, p.team !== this.angriff)) return false;
    p.geld -= w.preis; einpacken(p.besitz, w); this.anlegen(p); return true;
  }
  /** Alles zurückgeben, was man in dieser Kaufphase geholt hat. */
  zurueckgeben(p) { if (this.phase !== 'kauf' || !p.alive || !p.vorher) return; p.geld = p.vorher.geld; p.besitz = structuredClone(p.vorher.besitz); this.anlegen(p); }
  anlegen(p) {
    p.shield = p.besitz.schutz; const w = p.besitz.haupt || p.besitz.neben;
    if (p.bot) { p.ai.waffe(w); p.state.w = w; } else this.geldMelden();
    this.game.broadcast({ t: 'hp', id: p.id, hp: p.hp, sh: p.shield, by: 0, dmg: 0, heal: true });
  }
  /** Darf p dieses Spezialitem einsetzen? Zählt die Ladung mit. */
  spezial(p, s) {
    const g = p.besitz?.gadget; if (this.phase === 'kauf' || !g || g.n <= 0 || { rauch: 'rauchtopf', quelle: 'heilquelle', spaeher: 'spaeher' }[s] !== g.g) return false;
    g.n--; return true;
  }
  nachricht(p, m) {
    if (m.t === 'kauf') { if (m.k === 'zurueck') this.zurueckgeben(p); else this.kaufen(p, String(m.k)); }
    else if (m.t === 'aktion') this.handanlegen(p, !!m.an);
    else if (m.t === 'weiter') { if (this.vorfuehrung && !this.vorfuehrung.weiter.has(p.id)) { this.vorfuehrung.weiter.add(p.id); this.stimmenZaehlen(); } }
    else if (m.t === 'ablegen' && this.phase === 'kampf' && p.alive && !p.aktion) this.bombeFallen(p);
  }

  // ---------- Takt ----------
  botZiel(bot, weit) { return ziel(this, bot, weit); }
  /** Blick eines wartenden Bots: dorthin, wo der Weg vom gegnerischen Start ankommt. */
  wachtRichtung(bot, netz, von) {
    const w = netz.weg(von, netz.naechster(this.orteB[this.seite(3 - bot.team)][0])), k = w?.[Math.min(12, w.length - 1)];
    return k == null ? null : Math.atan2(netz.x[von] - netz.x[k], netz.z[von] - netz.z[k]);
  }
  tick(now) {
    const g = this.game;
    if (this.phase === 'kauf') {
      for (const p of this.spieler()) if (p.bot && p.alive && now >= p.ai.kaufT) { p.ai.kaufT = Infinity; einkaufen(this, p); }
      if (now >= this.t0) { this.phase = 'kampf'; g.broadcast({ t: 'runde', r: this.rundeInfo() }); this.pruefen(now); }
    } else if (this.phase === 'nach' && now >= this.bis) {
      const sieger = [1, 2].find(t => this.punkte[t] >= this.ziel); if (sieger) { this.ende(sieger); return; }
      this.neueRunde(); g.broadcast({ t: 'runde', r: this.rundeInfo() }); this.bombeMelden('neu', null);
      for (const p of this.spieler()) if (!p.aus) this.einsteigen(p);
      this.geldMelden(); g.broadcast(g.lobbyInfo());
    }
    updateArenaBots(g, this, now); if (g.phase !== 'match') return;
    if (this.phase === 'kampf') { handeln(this, now); this.tickAktionen(now); if (this.phase === 'kampf') this.tickAufheben(now); }
    this.pruefen(now);
    if (this.neu) { this.neu = false; g.broadcast({ t: 'stand', ...this.stand() }); }
  }
}
