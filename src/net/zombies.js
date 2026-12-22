// Zombie-Modus: Alle Menschen spielen zusammen (Team 1), dazu auf Wunsch Bots als Mitspieler, und halten immer stärkere Wellen auf (Team 2).
// Wer zu Boden geht, kann aufgeholfen werden; wer ausscheidet, ist ab der nächsten Welle wieder dabei. Zwischen den Wellen wird eingekauft.
// Ende, wenn niemand mehr steht. Ab SIEG_WELLE überstandenen Wellen zählt die Runde als Sieg.
// Server-Logik, baut auf Modus (modi.js) auf. Verhalten der Zombies: zombieHirn.js, Arten und Wellen: zombieArten.js, Waren: zombieShop.js.
import { WEAPONS, AMMO } from '../game/weapons.js';
import { heightAt } from '../world/terrain.js';
import { Modus, KLASSEN, VORLAUF_MS } from './modi.js';
import { arenaNetz, spawnArenaBots, updateArenaBots } from './botsArena.js';
import { able, tryKnock, teamWipe, tickDowned, startRevive, clearDown } from './revive.js';
import { siegerehrung, beenden } from './siegerehrung.js';
import { neuerBesitz, hindernis, einpacken, START_SOLD, MAX_SOLD } from './shop.js';
import { ZOMBIE_WAREN } from './zombieShop.js';
import { ARTEN, SIEG_WELLE, welle, gleichzeitig, lebenFaktor, schadenFaktor, tempoFaktor } from './zombieArten.js';
import { Feld, auftritt, updateZombies, tickWuerfe } from './zombieHirn.js';

export const ERSTE_PAUSE_MS = 12000, PAUSE_MS = 28000, BEREIT_MS = 3000;
const HEIL_PAUSE = 5000, HEIL_PRO_S = 12, FELD_MS = 400, BEUTE = 0.14, BEUTE_MAX = 14, BOT_KRAFT = 0.55, LEICHE_MS = 6000;
const nah = (p, q, r) => Math.hypot(p[0] - q[0], p[2] - q[2]) <= r && Math.abs(p[1] - q[1]) <= 1.8;

/** Gedächtnis eines Zombies. Er liegt nach dem Tod bereit und tritt später als neuer wieder auf, damit der Browser keine Figuren nachbauen muss. */
class Hirn {
  constructor(tempo) { this.grund = tempo; this.gemeldet = null; }
  neu(knoten, now) { Object.assign(this, { knoten, ziel: -1, dreh: null, schlag: null, schlagAb: 0, spuckAb: now + 1500 + Math.random() * 2500, haltT: 0, warteT: 0, ohneT: now, nahster: 1e9, stau: 0, gemeldet: null, tempo: this.grund * (0.85 + Math.random() * 0.3) }); }
}

export class ZombieModus extends Modus {
  constructor(game, arena) {
    super(game, 'zombies', arena); this.netz = arenaNetz(game, arena); this.feld = null; this.feldT = 0;
    Object.assign(this, { nr: 0, phase: 'pause', ab: this.t0 + ERSTE_PAUSE_MS - VORLAUF_MS, warten: [], gesamt: 0, zombies: [], wuerfe: [], beute: [], naechster: 0, bereit: new Set(), faktor: { leben: 1, schaden: 1, tempo: 1 }, bis: Infinity });
  }
  /** Zombies zählen nirgends als Mitspieler. */
  spieler() { return super.spieler().filter(p => !p.zombie); }
  menschen() { return this.spieler().filter(p => !p.bot && !p.aus); }
  lebende() { return this.spieler().filter(p => p.alive); }
  uebrig() { return this.warten.length + this.zombies.filter(z => z.alive).length; }
  geschafft() { return this.phase === 'pause' ? this.nr : this.nr - 1; }
  info() { return { ...super.info(), bis: 0, welle: this.welleInfo() }; }
  welleInfo() { return { nr: this.nr, phase: this.phase, ab: this.ab, rest: this.uebrig(), gesamt: this.gesamt, bereit: this.bereit.size, von: this.menschen().length }; }
  melden() { this.game.broadcast({ t: 'welle', w: this.welleInfo() }); }

  // ---------- Beginn, Beitritt, Einstieg ----------
  start() {
    const g = this.game; for (const p of g.players.values()) this.aufnehmen(p);
    spawnArenaBots(g, this); g.broadcast({ t: 'phase', phase: 'arena', modus: this.info() });
    for (const p of this.spieler()) this.einsteigen(p, true);
    this.geldMelden(); g.broadcast(g.lobbyInfo());
  }
  aufnehmen(p) { super.aufnehmen(p); Object.assign(p, { team: 1, wieder: Infinity, geld: START_SOLD, besitz: neuerBesitz(), vorher: null, anteil: 0 }); if (p.bot) p.ai.angriff = false; }
  /** Wer mitten in einer Welle dazukommt, wartet auf die nächste. */
  beitreten(p) { this.aufnehmen(p); if (this.phase === 'pause') this.einsteigen(p); this.neu = true; this.geldMelden(p); this.melden(); }
  weg(p) { p.alive = p.inMatch = false; this.bereit.delete(p.id); this.neu = true; teamWipe(this.game, 1); this.pruefen(); if (this.phase === 'pause') this.stimmen(); }
  /** Bots kämpfen anfangs mit kleinen Waffen und rüsten mit den Wellen auf. */
  waffen(p) { return !p.bot ? [p.besitz.haupt, p.besitz.neben] : this.nr < 3 ? ['stechling'] : (KLASSEN.find(k => k.id === p.klasse) || KLASSEN[0]).waffen; }
  /** Beim ersten Mal beginnen alle beisammen, später in der Nähe der anderen. */
  platz(p, anfang) {
    const S = this.arena.spawns, freund = !anfang && this.lebende().find(o => o !== p && o.state?.p); if (!anfang && freund) { const q = freund.state.p; return [...S.frei, ...S[1]].slice().sort((a, b) => Math.hypot(a[0] - q[0], a[2] - q[2]) + Math.abs(a[1] - q[1]) * 3 - Math.hypot(b[0] - q[0], b[2] - q[2]) - Math.abs(b[1] - q[1]) * 3)[Math.floor(Math.random() * 3)]; }
    const m = S[1][Math.floor(S[1].length / 2)], l = S[1].slice().sort((a, b) => Math.hypot(a[0] - m[0], a[2] - m[2]) - Math.hypot(b[0] - m[0], b[2] - m[2])); this.reihe = (this.reihe ?? -1) + 1; return l[this.reihe % l.length];
  }
  einsteigen(p, anfang) {
    const s = this.platz(p, anfang), g = this.game, waffen = this.waffen(p);
    Object.assign(p, { alive: true, hp: 100, shield: p.besitz.schutz, down: null, helping: 0, wieder: Infinity, treffT: 0, aktion: null, schutz: g.now() + 2500 });
    p.state = { p: [s[0], s[1], s[2]], y: s[3] || 0, pi: 0, po: 'idle', w: waffen.find(Boolean) }; if (p.bot) p.ai.neu(p.state.w);
    g.broadcast({ t: 'respawn', id: p.id, p: p.state.p, y: p.state.y, waffen, sh: p.shield, gadget: p.besitz.gadget, schutz: p.schutz });
  }

  // ---------- Wellen ----------
  leute() { return Math.max(1, this.spieler().filter(p => !p.aus).length); }
  neueWelle(now) {
    this.nr++; this.phase = 'kampf'; const n = this.leute(); this.warten = welle(this.nr, n); this.gesamt = this.warten.length; this.gleich = gleichzeitig(this.nr, n);
    this.faktor = { leben: lebenFaktor(this.nr), schaden: schadenFaktor(this.nr), tempo: tempoFaktor(this.nr) }; this.kolossLeben = 0.6 + 0.4 * n; this.naechster = now; this.bereit.clear();
    for (const p of this.spieler()) { p.vorher = null; if (p.bot && p.alive) { const w = this.waffen(p)[0]; if (p.ai.w !== w) p.ai.waffe(w); } }
    this.geldMelden(); this.melden();
  }
  welleVorbei(now) {
    const g = this.game; this.phase = 'pause'; this.ab = now + PAUSE_MS; this.wuerfe.length = 0; this.bereit.clear(); const lohn = 350 + 60 * this.nr;
    this.melden();
    for (const p of this.spieler()) {
      if (p.aus) continue; this.bezahlen(p, lohn); p.punkte += 5;
      if (p.alive && p.down) { clearDown(g, p); p.hp = 50; p.shield = 0; if (p.bot) p.state.po = 'idle'; g.broadcast({ t: 'revived', id: p.id, by: 0, hp: p.hp }); this.leben(p); }
      else if (!p.alive) { this.einsteigen(p); continue; }
      p.besitz.schutz = p.shield; if (!p.bot && p.besitz.gadget) { const s = p.state?.gr?.find(s => s.g === p.besitz.gadget.g); p.besitz.gadget = s && s.n > 0 ? { ...p.besitz.gadget, n: Math.min(p.besitz.gadget.n, s.n) } : null; }
    }
    for (const p of this.spieler()) p.vorher = { geld: p.geld, besitz: structuredClone(p.besitz) };
    this.geldMelden(null, { voll: 1, lohn }); this.neu = true;
  }
  /** Sind alle Menschen bereit, geht es gleich weiter. */
  stimmen() { const l = this.menschen(); if (this.phase === 'pause' && this.nr && l.length && l.every(p => this.bereit.has(p.id))) this.ab = Math.min(this.ab, this.game.now() + BEREIT_MS); this.melden(); }
  auftreten(now) {
    const g = this.game, leute = this.spieler().filter(p => able(p) && p.state?.p); if (!leute.length || this.zombies.filter(z => z.alive).length >= this.gleich) return;
    const k = auftritt(g, this, this.feld, leute); if (k < 0) return; const art = this.warten.shift(), A = ARTEN[art];
    let z = this.zombies.find(o => !o.alive && o.zombie === art && now - o.totT > LEICHE_MS);
    if (!z) {
      z = { id: g.nextId++, bot: true, zombie: art, name: A.name, color: 0x5b6250, skin: 'zombie-' + art, glider: 'standard', siegpose: 'stolz', team: 2, kills: 0, shield: 0, conn: { send() {} }, bleed: { light: false, heavy: false }, ai: new Hirn(A.tempo) };
      this.zombies.push(z); g.players.set(z.id, z); g.broadcast({ t: 'join', id: z.id, name: z.name, bot: true, zombie: art, color: z.color, skin: z.skin, glider: z.glider, siegpose: z.siegpose, team: 2, alive: true, state: null });
    }
    const p = this.netz.punkt(k), n = leute[0].state.p; z.ai.neu(k, now); Object.assign(z, { alive: true, inMatch: true, hp: 100, treffT: 0, vonId: 0, schaden: new Map(), state: { p, y: Math.atan2(p[0] - n[0], p[2] - n[2]), pi: 0, po: 'idle', w: null } });
    g.broadcast({ t: 'respawn', id: z.id, p: p.map(v => +v.toFixed(2)), y: z.state.y, waffen: [], schutz: 0 }); this.naechster = now + Math.max(180, 900 - this.nr * 60) * (0.6 + Math.random() * 0.8);
  }

  // ---------- Treffer und Tod ----------
  geschuetzt(v) { return !v.zombie && this.game.now() < (v.schutz || 0); }
  /** Zombies haben in der Anzeige immer 100 Punkte; ihr wahres Leben steckt im Verhältnis. */
  rechne(v, dmg, by) {
    if (!v.zombie) return dmg; const voll = ARTEN[v.zombie].leben * this.faktor.leben * (v.zombie === 'koloss' ? this.kolossLeben : 1), d = dmg * (by?.bot ? BOT_KRAFT : 1) * 100 / voll;
    if (by) v.schaden.set(by.id, (v.schaden.get(by.id) || 0) + Math.min(d, v.hp)); return d;
  }
  tod(v, by, w) {
    const g = this.game; if (!v.alive) return;
    if (v.zombie) { this.zombieTot(v, by, w); return; }
    if (w === 'aufgabe') clearDown(g, v); else if (!v.raus && tryKnock(g, v, by, w)) return;
    clearDown(g, v); v.alive = false; v.tode = (v.tode || 0) + 1; v.wieder = Infinity; v.shield = 0; v.aktion = null; v.besitz.schutz = 0; v.besitz.gadget = null; // Waffen bleiben, Schutz und Gadget sind weg
    g.broadcast({ t: 'kill', killer: by && by !== v ? by.id : 0, victim: v.id, w: w || null, kills: by?.kills || 0, place: 0 });
    this.neu = true; teamWipe(g, 1); this.pruefen();
  }
  zombieTot(z, by, w) {
    const g = this.game, now = g.now(), A = ARTEN[z.zombie]; z.alive = false; z.totT = now; if (by?.zombie) by = null;
    if (by) { by.kills++; by.punkte += Math.max(1, Math.round(A.sold / 90)); this.bezahlen(by, A.sold * 0.6); }
    for (const [id, d] of z.schaden) { const p = g.players.get(id); if (p?.besitz) { this.bezahlen(p, A.sold * 0.4 * d / 100); this.geldMelden(p); } }
    g.broadcast({ t: 'kill', killer: by ? by.id : 0, victim: z.id, w: w || null, kills: by ? by.kills : 0, place: 0 });
    if (Math.random() < (z.zombie === 'koloss' ? 1 : BEUTE)) this.beuteLegen(z.state.p); this.neu = true; this.restNeu = true;
  }
  /** Munition für eine Waffe, die gerade jemand trägt. */
  beuteLegen(p) {
    const g = this.game, l = this.menschen().filter(o => o.alive).flatMap(o => [o.besitz.haupt, o.besitz.neben]).filter(Boolean); if (!l.length) return; const a = WEAPONS[l[Math.floor(Math.random() * l.length)]].ammo;
    const it = g.addItem({ k: 'a', a, n: AMMO[a].stack, x: p[0], z: p[2], y: Math.max(heightAt(p[0], p[2]), p[1]) }); g.broadcast({ t: 'items', items: [it] }); this.beute.push(it.id);
    if (this.beute.length > BEUTE_MAX) { const id = this.beute.shift(); if (g.items.delete(id)) g.broadcast({ t: 'itemDel', id }); }
  }
  leben(p) { this.game.broadcast({ t: 'hp', id: p.id, hp: p.hp, sh: p.shield, by: 0, dmg: 0, heal: true }); }

  // ---------- Geld und Einkauf ----------
  bezahlen(p, n) { p.geld = Math.max(0, Math.min(MAX_SOLD, Math.round(p.geld + n))); }
  /** mehr: { voll } = Munition auffüllen, { lohn } = Belohnung der Welle. */
  geldMelden(nur, mehr) { for (const p of nur ? [nur] : this.spieler()) if (!p.bot) this.game.sendTo(p, { t: 'besitz', geld: p.geld, besitz: p.besitz, geaendert: !!p.vorher && p.geld !== p.vorher.geld, team: this.spieler().filter(o => !o.bot).map(o => [o.id, o.geld]), ...mehr }); }
  anlegen(p) { p.shield = p.besitz.schutz; this.geldMelden(p); this.leben(p); }
  nachricht(p, m) {
    if (m.t === 'weiter') { if (this.phase === 'pause' && this.nr && !this.bereit.has(p.id)) { this.bereit.add(p.id); this.stimmen(); } return; }
    if (m.t !== 'kauf' || this.phase !== 'pause' || !p.alive || p.down) return;
    if (m.k === 'zurueck') { if (p.vorher) { p.geld = p.vorher.geld; p.besitz = structuredClone(p.vorher.besitz); this.anlegen(p); } return; }
    const w = Object.hasOwn(ZOMBIE_WAREN, m.k) && ZOMBIE_WAREN[m.k]; if (!w || hindernis(p.besitz, p.geld, w, false)) return;
    p.vorher ||= { geld: p.geld, besitz: structuredClone(p.besitz) }; p.geld -= w.preis; einpacken(p.besitz, w); this.anlegen(p);
  }
  /** Darf p dieses Spezialitem einsetzen? Zählt die Ladung mit. */
  spezial(p, s) { const g = p.besitz?.gadget; if (!g || g.n <= 0 || { rauch: 'rauchtopf', quelle: 'heilquelle', spaeher: 'spaeher' }[s] !== g.g) return false; g.n--; return true; }

  // ---------- Mitspieler-Bots ----------
  /** Zu Verletzten laufen, sonst beim nächsten Menschen bleiben. */
  botZiel(bot, weit) {
    const l = this.spieler().filter(p => p !== bot && p.alive && p.state?.p), liegt = l.filter(p => p.down && !p.down.helper).sort((a, b) => !!a.bot - !!b.bot || weit(a.state.p) - weit(b.state.p))[0]; bot.ai.hilft = liegt?.id || 0;
    if (liegt) return [...liegt.state.p.slice(0, 3), 0.8]; const m = l.filter(p => !p.bot && !p.down).sort((a, b) => weit(a.state.p) - weit(b.state.p))[0] || l.find(p => !p.down);
    return m ? [...m.state.p.slice(0, 3), 6] : [...this.arena.spawns[1][0].slice(0, 3), 6];
  }
  tickHelfer() {
    for (const b of this.spieler()) {
      if (!b.bot || !able(b)) continue; if (b.helping) { b.aktion = { art: 'helfen' }; continue; } b.aktion = null;
      const v = this.game.players.get(b.ai.hilft); if (v?.down && v.alive && nah(b.state.p, v.state.p, 1.9)) startRevive(this.game, b, v.id);
    }
  }

  // ---------- Takt und Ende ----------
  tick(now, teil = 0, teile = 1) {
    const g = this.game; if (teil) { updateArenaBots(g, this, now, teil, teile); return; }
    const dt = Math.min(0.25, (now - (this.letzter || now)) / 1000); this.letzter = now;
    if (!this.netz.bauen(40)) { this.ab = Math.max(this.ab, now + 2000); return; } this.feld ||= new Feld(this.netz);
    if (!this.feld.neu && now >= this.feldT) { const z = this.spieler().filter(p => able(p) && p.state?.p).map(p => this.netz.naechster(p.state.p, 6)); if (z.length) { this.feldT = now + FELD_MS; this.feld.start(z); } }
    const vorher = this.feld.neu; this.feld.rechnen(6); if (vorher && !this.feld.neu) for (const z of this.zombies) z.ai.ziel = -1; // neues Feld: neu entscheiden
    for (const p of this.spieler()) if (p.alive && !p.down && p.hp < 100 && now - (p.treffT || 0) > HEIL_PAUSE && now - (p.heilT || 0) >= 500) { p.heilT = now; p.hp = Math.min(100, p.hp + HEIL_PRO_S / 2); this.leben(p); }
    if (this.phase === 'pause' && now >= this.ab) this.neueWelle(now);
    if (this.phase === 'kampf' && this.warten.length && now >= this.naechster) this.auftreten(now);
    updateArenaBots(g, this, now, teil, teile); this.tickHelfer();
    updateZombies(g, this, now, dt); if (g.phase !== 'match') return; tickWuerfe(g, this, now); if (g.phase !== 'match') return;
    tickDowned(g, now); if (g.phase !== 'match') return;
    if (this.phase === 'kampf' && !this.uebrig()) this.welleVorbei(now);
    if (this.restNeu) { this.restNeu = false; this.melden(); }
    if (this.neu) { this.neu = false; g.broadcast({ t: 'stand', ...this.stand() }); }
    this.pruefen();
  }
  pruefen() { if (this.game.phase === 'match' && !this.lebende().length) this.ende(); }
  ende() {
    const g = this.game, n = this.geschafft(), sieg = n >= SIEG_WELLE, l = this.spieler(); g.broadcast({ t: 'stand', ...this.stand() });
    beenden(g, { team: sieg ? 1 : null, modus: this.id, wellen: n, winners: sieg ? l.map(p => p.name) : [] }, sieg ? siegerehrung(l) : null);
  }
}
