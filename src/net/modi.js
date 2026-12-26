// Spielarten auf der kleinen Häuserkampf-Karte: Deathmatch, Team-Deathmatch, Gungame, Capture the Flag,
// King of the Hill, Herrschaft und Marken sammeln. Server-Logik ohne Bildschirm, läuft im Node-Server und im Browser.
// Battle Royale bleibt in gamelogic.js; dort hängt hier nur `game.modus` (null = Battle Royale).
// Anders als im Battle Royale: feste Ausrüstung, Wiedereinstieg nach dem Tod, Selbstheilung, keine Blutungen,
// kein Niederschlagen, keine Zone. Startplätze, Flaggen und Zonen stehen im Kartenmodul unter `arena`.
import { Vector3 } from 'three';
import { WEAPONS } from '../game/weapons.js';
import { heightAt } from '../world/terrain.js';
import { spawnArenaBots, updateArenaBots, neuerBot, botWeg } from './botsArena.js';
import { siegerehrung, beenden } from './siegerehrung.js';

/** teams: 0 = jeder gegen jeden, 2 = Blau gegen Rot. ziel = Punkte zum Sieg. plaetze = feste Zahl der Teilnehmer, Bots füllen auf (Battle Royale 100, sonst 5 gegen 5).
 *  koop = alle Menschen in einem Team gegen den Server, Bots füllen es bis zu dieser Zahl auf.
 *  gross = läuft auf den großen Karten, ohneBots = nur Menschen. */
export const MODI = [
  { id: 'royale', name: 'Battle Royale', plaetze: 100, kurz: 'Absprung, Beute, schrumpfende Zone. Wer übrig bleibt, gewinnt.' },
  { id: 'dm', name: 'Deathmatch', arena: true, teams: 0, plaetze: 10, ziel: 25, minuten: 10, kurz: 'Jeder gegen jeden. Wer zuerst 25 Gegner erledigt, gewinnt.' },
  { id: 'tdm', name: 'Team-Deathmatch', arena: true, teams: 2, plaetze: 10, ziel: 60, minuten: 10, kurz: 'Zwei Teams. Das erste mit 60 Abschüssen gewinnt.' },
  { id: 'gungame', name: 'Gungame', arena: true, teams: 0, plaetze: 10, ziel: 10, minuten: 12, kurz: 'Alle zwei Abschüsse die nächste Waffe. Wer alle zehn schafft, gewinnt.' },
  { id: 'ctf', name: 'Capture the Flag', arena: true, teams: 2, plaetze: 10, ziel: 3, minuten: 12, respawn: 7000, kurz: 'Hol die gegnerische Flagge zu deiner eigenen. Drei Eroberungen gewinnen.' },
  { id: 'koth', name: 'King of the Hill', arena: true, teams: 2, plaetze: 10, ziel: 150, minuten: 10, kurz: 'Haltet den Hügel allein. Er wandert jede Minute, 150 Sekunden gewinnen.' },
  { id: 'herrschaft', name: 'Herrschaft', arena: true, teams: 2, plaetze: 10, ziel: 200, minuten: 12, kurz: 'Erobert die Punkte A, B und C. Jeder gehaltene Punkt zählt für euch.' },
  { id: 'marken', name: 'Marken sammeln', arena: true, teams: 2, plaetze: 10, ziel: 40, minuten: 10, kurz: 'Ein Abschuss zählt erst, wenn dein Team die Marke des Gegners aufhebt.' },
  { id: 'geldraub', name: 'Geldraub', arena: true, karte: 'bank', teams: 2, plaetze: 10, ziel: 2, minuten: 6, kurz: 'Team 1 hält den Tresor fünf Sekunden und bringt zwei Geldsäcke zum Fluchtwagen. Team 2 verteidigt bis zum Zeitablauf.' },
  { id: 'bombe', name: 'Sprengsatz', arena: true, teams: 2, ziel: 7, minuten: 60, plaetze: 10, kurz: 'Fünf gegen fünf, ein Leben je Runde. Legt den Sprengsatz oder entschärft ihn, dazwischen kauft ihr ein. Sieben Runden gewinnen.' },
  { id: 'zombies', name: 'Zombies', arena: true, teams: 2, ziel: 10, minuten: 0, koop: 4, kurz: 'Haltet gemeinsam immer stärkere Wellen auf. Zwischen den Wellen kauft ihr ein, ab zehn überstandenen zählt es als Sieg.' },
  { id: 'surf', name: 'Surf', arena: true, gross: true, ohneBots: true, teams: 0, ziel: Infinity, minuten: 1440, kurz: 'Endloser Surf-Parcours hoch über der Karte, jede Runde neu. Nur mit Messer, ohne Zeitlimit.' }, // surf.js
];
export const modusById = (id) => MODI.find(m => m.id === id) || MODI[0];
/** Spielt man auf den kleinen Karten? */
export const kleineKarte = (art) => !!art.arena && !art.gross;
/** Feste Zahl der Teilnehmer, Menschen und Bots zusammen. 0 = nur Menschen (Surf). Einstellen kann man sie nirgends. */
export const teilnehmer = (art) => art.ohneBots ? 0 : art.plaetze || art.koop || 0;
/** So viele Bots füllen auf, wenn so viele Menschen mitspielen. */
export const botsFuer = (art, menschen) => Math.max(0, teilnehmer(art) - menschen);
/** Plätze je Team im Modus mit zwei Teams: fünf, bei mehr als zehn Menschen die Hälfte von ihnen, damit niemand draußen bleibt. */
export const jeTeam = (art, menschen) => Math.max(teilnehmer(art) / 2, Math.ceil(menschen / 2));
/** Kurztext fürs Menü */
export const teilnehmerText = (art) => art.ohneBots ? 'Allein oder mit Freunden' : art.koop ? `Bis ${art.koop} gemeinsam gegen die Wellen, Bots füllen auf` : !art.arena ? `${art.plaetze} Spieler, Bots füllen auf` : art.teams ? '5 gegen 5, Bots füllen auf' : `${art.plaetze} Spieler, jeder für sich, Bots füllen auf`;

/** Ausrüstungen zur Wahl (Tasten 1–5 im Todesbildschirm, gilt ab dem nächsten Einstieg). */
export const KLASSEN = [
  { id: 'sturm', name: 'Sturm', waffen: ['grenzer', 'stechling'] },
  { id: 'stoss', name: 'Stoßtrupp', waffen: ['wespe', 'donnerhahn'] },
  { id: 'flinte', name: 'Türöffner', waffen: ['flintbuechse', 'wespe'] },
  { id: 'schuetze', name: 'Schütze', waffen: ['dreischlag', 'stechling'] },
  { id: 'schwer', name: 'Feuerschutz', waffen: ['hornisse', 'stechling'] },
];
/** Waffenfolge im Gungame, zwei Abschüsse je Stufe. */
export const LEITER = ['grenzer', 'wespe', 'hornisse', 'dreischlag', 'sternbrecher', 'doppelzorn', 'flintbuechse', 'falkenauge', 'donnerhahn', 'stechling'];
export const PRO_STUFE = 2;

export const RESPAWN_MS = 4000, SCHUTZ_MS = 2500, VORLAUF_MS = 5000;
const HEIL_PAUSE = 5000, HEIL_PRO_S = 20;           // Selbstheilung nach 5 s ohne Treffer
const FLAGGE_LIEGT = 20000, FLAGGE_R = 1.7;
const HUEGEL_MS = 60000, EROBERN_S = 5, HERRSCHAFT_TAKT = 2000;
const MARKE_MS = 25000, MARKE_R = 1.5;
const rund = (p) => p.map(v => +v.toFixed(2));
const frisch = (p) => p && p.alive && p.inMatch && p.state && p.state.p;
const sicht = (col, a, b) => { const von = new Vector3(a[0], a[1] + 1.5, a[2]), d = new Vector3(b[0], b[1] + 1.3, b[2]).sub(von), l = d.length(); return l < 0.1 || !col.raycast(von, d.divideScalar(l), l - 0.1); };
const nah = (p, z, r, hoehe = 2.4) => Math.hypot(p[0] - z[0], p[2] - z[2]) <= r && Math.abs(p[1] - z[1]) <= hoehe;

export class Modus {
  /** arena = { spawns: { frei, 1, 2 }, flaggen: { 1, 2 }, huegel, punkte } aus dem Kartenmodul; Orte als [x, y, z, …]. */
  constructor(game, id, arena) {
    const def = modusById(id);
    Object.assign(this, { game, id: def.id, def, arena, teams: def.teams, ziel: def.ziel, punkte: { 1: 0, 2: 0 } });
    this.t0 = game.now() + VORLAUF_MS; this.bis = this.t0 + def.minuten * 60000;
    this.neu = true; this.spawnT = new Map();
    if (id === 'ctf') this.flaggen = [1, 2].map(team => ({ team, heim: arena.flaggen[team], p: arena.flaggen[team], st: 'heim', by: 0, bis: 0 }));
    if (id === 'koth') { this.huegel = { i: Math.floor(Math.random() * arena.huegel.length), bis: this.t0 + HUEGEL_MS, team: 0, streit: false }; this.huegelT = this.t0; }
    if (id === 'herrschaft') { this.orte = arena.punkte.map((p, i) => ({ name: 'ABC'[i], p, team: 0, von: 0, k: 0 })); this.taktT = this.t0 + HERRSCHAFT_TAKT; }
    if (id === 'marken') { this.marken = new Map(); this.markeId = 1; }
  }

  /** Alles, was ein Client zum Anzeigen braucht (Start und Spätbeitritt). */
  info() {
    return { id: this.id, t0: this.t0, bis: this.bis, ziel: this.ziel, teams: this.teams, stand: this.stand(),
      flaggen: this.flaggen?.map(this.flagInfo), huegel: this.huegelInfo(), orte: this.orteInfo(),
      marken: this.marken && [...this.marken.values()].map(m => ({ id: m.id, team: m.team, p: m.p })) };
  }
  stand() { return { p: { ...this.punkte }, l: this.spieler().map(p => [p.id, p.punkte || 0, p.kills, p.tode || 0, p.stufe || 0, p.team]) }; }
  flagInfo(f) { return { team: f.team, st: f.st, by: f.by, p: rund(f.p) }; }
  huegelInfo() { const h = this.huegel; return h && { p: this.arena.huegel[h.i], bis: h.bis, team: h.team, streit: h.streit }; }
  orteInfo() { return this.orte?.map(o => ({ name: o.name, p: o.p, team: o.team, von: o.von, k: +o.k.toFixed(2) })); }
  spieler() { return [...this.game.players.values()].filter(p => p.inMatch); }

  // ---------- Beginn, Beitritt, Einstieg ----------
  start() {
    const g = this.game, list = [...g.players.values()];
    for (const p of list) this.aufnehmen(p);
    spawnArenaBots(g, this);
    g.broadcast({ t: 'phase', phase: 'arena', modus: this.info() });
    for (const p of this.spieler()) this.einsteigen(p, true);
    g.broadcast(g.lobbyInfo());
  }
  zahl(team) { return this.spieler().filter(p => p.team === team).length; }
  /**
   * Seite für einen Menschen: die eigene Wahl aus der Lobby, solange dort ein Platz frei ist, sonst dort, wo die meisten Menschen sind.
   * Mehr als jeTeam() Menschen nimmt keine Seite auf, Bots füllen beide auf.
   */
  seite(p) {
    const fest = { 1: 0, 2: 0 }, n = { 1: 0, 2: 0 }, w = p.teamWunsch, menschen = this.game.menschen(), je = jeTeam(this.def, menschen.length);
    for (const o of menschen) if (o !== p) { if (o.inMatch) { fest[o.team]++; n[o.team]++; } else if (n[o.teamWunsch] != null) n[o.teamWunsch]++; }
    if (fest[w] < je) return w;
    if (!this.game.botCount) return n[1] <= n[2] ? 1 : 2; // ohne Bots gäbe es sonst keine Gegner
    const t = n[2] > n[1] ? 2 : 1; return n[t] < je ? t : 3 - t;
  }
  /** Team zuteilen und Zähler nullen. */
  aufnehmen(p) {
    p.inMatch = false;
    if (!this.teams) p.team = p.id;
    else p.team = p.bot ? (this.zahl(1) <= this.zahl(2) ? 1 : 2) : this.seite(p);
    Object.assign(p, { inMatch: true, alive: false, kills: 0, tode: 0, punkte: 0, stufe: 0, amStufe: 0, state: null, ping: null, down: null, helping: 0, aus: false, wieder: Infinity, bleed: { light: false, heavy: false } });
  }
  /** Spätbeitritt während der Runde: sofort mitspielen. */
  beitreten(p) { this.aufnehmen(p); this.nachruecken(); this.einsteigen(p); this.neu = true; }
  /**
   * Hält die feste Zahl mitten in der Runde: Kommt ein Mensch dazu, macht der schwächste Bot seiner Seite Platz, geht einer
   * (auch nur in den Lobby-Bildschirm, `aus`), rückt ein Bot nach. Der Sprengsatz füllt stattdessen zu jeder Runde auf (bombe.js).
   */
  nachruecken() {
    const g = this.game; if (!this.def.plaetze || !g.collision || g.testBots != null) return;
    for (const team of this.teams ? [1, 2] : [0]) {
      const l = this.spieler().filter(p => !team || p.team === team), bots = l.filter(p => p.bot).sort((a, b) => a.alive - b.alive || a.punkte - b.punkte || a.kills - b.kills);
      let fehlt = (team ? this.def.plaetze / 2 : this.def.plaetze) - l.filter(p => !p.bot && !p.aus).length - bots.length;
      for (; fehlt < 0 && bots.length; fehlt++) botWeg(g, bots.shift());
      for (; fehlt > 0; fehlt--) this.einsteigen(neuerBot(g, this, this.botNr = (this.botNr || this.def.plaetze) + 1, team));
    }
    this.neu = true;
  }

  waffen(p) { return this.id === 'gungame' ? [LEITER[p.stufe]] : (KLASSEN.find(k => k.id === p.klasse) || KLASSEN[0]).waffen; }
  /** Freier Startplatz: weit weg von Gegnern, außer Sicht, nahe am eigenen Team. */
  platz(p, anfang) {
    const S = this.arena.spawns, seite = this.teams && (anfang || this.id === 'ctf') ? S[p.team] : S.frei, now = this.game.now();
    const alle = this.spieler().filter(o => o !== p && frisch(o)), col = this.game.collision;
    let best = seite[0], wert = -Infinity;
    for (const s of seite) {
      let w = Math.random() * 6, gegner = 60, freund = 60;
      for (const o of alle) {
        const q = o.state.p, d = Math.hypot(q[0] - s[0], q[2] - s[2]) + Math.abs(q[1] - s[1]);
        if (o.team === p.team) { freund = Math.min(freund, d); if (d < 1.2) w -= 60; } else gegner = Math.min(gegner, d);
      }
      w += Math.min(gegner, 45) * 1.2 - (this.teams ? freund * 0.25 : 0);
      if (gegner < 45 && col && alle.some(o => o.team !== p.team && sicht(col, s, o.state.p))) w -= 35;
      if (now - (this.spawnT.get(s) || -1e9) < 2500) w -= 50;
      if (w > wert) { wert = w; best = s; }
    }
    this.spawnT.set(best, now); return best;
  }
  einsteigen(p, anfang) {
    const s = this.platz(p, anfang), g = this.game, waffen = this.waffen(p);
    Object.assign(p, { alive: true, hp: 100, shield: 0, wieder: Infinity, treffT: 0, schutz: Math.max(this.t0, g.now()) + SCHUTZ_MS });
    p.state = { p: [s[0], s[1], s[2]], y: s[3] || 0, pi: 0, po: 'idle', w: waffen[0] };
    if (p.bot) p.ai.neu(waffen[0]);
    g.broadcast({ t: 'respawn', id: p.id, p: p.state.p, y: p.state.y, waffen, schutz: p.schutz });
  }

  // ---------- Treffer und Tod ----------
  geschuetzt(v, by) { const n = this.game.now(); return n < this.t0 || n < (v.schutz || 0) || !!by && !by.alive; }
  tod(v, by, w) {
    const g = this.game, now = g.now(); if (!v.alive) return;
    const fremd = by && by !== v;
    v.alive = false; v.tode = (v.tode || 0) + 1; v.wieder = now + (this.def.respawn || RESPAWN_MS);
    if (fremd) { by.kills++; if (this.id === 'dm' || this.id === 'tdm') by.punkte++; }
    g.broadcast({ t: 'kill', killer: fremd ? by.id : 0, victim: v.id, w: w || null, ...(v.kopf && fremd && { kopf: 1 }), kills: by ? by.kills : 0, place: 0, wieder: v.wieder });
    this.flaggeFallen(v);
    if (fremd) {
      if (this.id === 'tdm') this.punkte[by.team]++;
      if (this.id === 'gungame' && ++by.amStufe >= PRO_STUFE) {
        by.amStufe = 0; by.stufe++; by.punkte = by.stufe;
        if (by.stufe < LEITER.length) { g.broadcast({ t: 'stufe', id: by.id, stufe: by.stufe, w: LEITER[by.stufe] }); if (by.bot) by.ai.waffe(LEITER[by.stufe]); }
      }
      if (this.marken && v.state?.p) {
        const m = { id: this.markeId++, team: v.team, p: rund(v.state.p), bis: now + MARKE_MS };
        this.marken.set(m.id, m); g.broadcast({ t: 'marke', id: m.id, team: m.team, p: m.p });
      }
    }
    this.neu = true; this.pruefen();
  }
  /** Spieler verlässt die Runde. */
  weg(p) { this.flaggeFallen(p); this.neu = true; }

  // ---------- Capture the Flag ----------
  traegt(p) { return this.flaggen?.find(f => f.by === p.id && f.st === 'weg') || null; }
  flagge(f, st, was, p) { f.st = st; f.by = st === 'weg' ? p.id : 0; if (st === 'heim') f.p = f.heim; this.game.broadcast({ t: 'flagge', f: this.flagInfo(f), was, id: p ? p.id : 0 }); }
  flaggeFallen(p) {
    const f = this.traegt(p); if (!f) return;
    f.p = p.state?.p ? p.state.p.slice() : f.p; f.bis = this.game.now() + FLAGGE_LIEGT;
    f.p[1] = Math.max(heightAt(f.p[0], f.p[2]), this.game.collision?.floorBelow(f.p[0], f.p[1] + 0.5, f.p[2], 20) ?? -Infinity); // im Sprung gestorben: Flagge auf den Boden
    this.flagge(f, 'liegt', 'verloren', p);
  }
  tickFlaggen(now) {
    for (const f of this.flaggen) if (f.st === 'liegt' && now >= f.bis) this.flagge(f, 'heim', 'zurueck', null);
    for (const p of this.spieler()) {
      if (!frisch(p)) continue;
      for (const f of this.flaggen) {
        if (f.st === 'weg' || !nah(p.state.p, f.p, FLAGGE_R)) continue;
        if (f.team !== p.team) { if (!this.traegt(p)) this.flagge(f, 'weg', 'genommen', p); }
        else if (f.st === 'liegt') { p.punkte++; this.flagge(f, 'heim', 'gerettet', p); this.neu = true; }
        else { const beute = this.traegt(p); if (beute) { this.punkte[p.team]++; p.punkte += 5; this.neu = true; this.flagge(beute, 'heim', 'erobert', p); } }
      }
      const f = this.traegt(p); if (f) f.p = p.state.p.slice();
    }
  }

  // ---------- King of the Hill und Herrschaft ----------
  drin(ort) { const n = { 1: [], 2: [] }; for (const p of this.spieler()) if (frisch(p) && nah(p.state.p, ort, ort[3])) n[p.team].push(p); return n; }
  tickHuegel(now) {
    const h = this.huegel, alt = JSON.stringify([h.i, h.team, h.streit]);
    if (now >= h.bis) { h.i = (h.i + 1 + Math.floor(Math.random() * (this.arena.huegel.length - 1))) % this.arena.huegel.length; h.bis = now + HUEGEL_MS; }
    const n = this.drin(this.arena.huegel[h.i]);
    h.streit = n[1].length > 0 && n[2].length > 0; h.team = h.streit ? 0 : n[1].length ? 1 : n[2].length ? 2 : 0;
    if (now - this.huegelT >= 1000) { this.huegelT = now; if (h.team) { this.punkte[h.team]++; for (const p of n[h.team]) p.punkte++; this.neu = true; } }
    if (alt !== JSON.stringify([h.i, h.team, h.streit])) this.game.broadcast({ t: 'huegel', h: this.huegelInfo() });
  }
  tickOrte(now, dt) {
    const alt = JSON.stringify(this.orteInfo());
    for (const o of this.orte) {
      const n = this.drin(o.p), a = n[1].length, b = n[2].length, team = a && !b ? 1 : b && !a ? 2 : 0;
      if (a && b) continue;                                     // umkämpft: Fortschritt steht
      if (!team || team === o.team) { o.k = Math.max(0, o.k - dt / EROBERN_S); if (!o.k) o.von = 0; continue; }
      if (o.von !== team) { o.k -= dt / EROBERN_S * 2; if (o.k <= 0) { o.k = 0; o.von = team; } continue; }
      o.k += dt / EROBERN_S * (1 + 0.4 * Math.min(2, n[team].length - 1));
      if (o.k >= 1) { o.team = team; o.k = 0; o.von = 0; for (const p of n[team]) p.punkte += 2; this.neu = true; this.game.broadcast({ t: 'ort', name: o.name, team }); }
    }
    if (now >= this.taktT) { this.taktT = now + HERRSCHAFT_TAKT; for (const o of this.orte) if (o.team) { this.punkte[o.team]++; this.neu = true; } }
    if (alt !== JSON.stringify(this.orteInfo())) this.game.broadcast({ t: 'orte', o: this.orteInfo() });
  }
  tickMarken(now) {
    for (const m of this.marken.values()) {
      let von = 0;
      for (const p of this.spieler()) if (frisch(p) && nah(p.state.p, m.p, MARKE_R)) { von = p.id; p.punkte++; if (p.team !== m.team) this.punkte[p.team]++; this.neu = true; break; }
      if (von || now >= m.bis) { this.marken.delete(m.id); this.game.broadcast({ t: 'markeWeg', id: m.id, von }); }
    }
  }

  // ---------- Takt und Ende ----------
  tick(now, teil = 0, teile = 1) {
    if (teil) { updateArenaBots(this.game, this, now, teil, teile); return; }
    const dt = Math.min(0.5, (now - (this.letzter || now)) / 1000); this.letzter = now;
    for (const p of this.spieler()) {
      if (!p.alive && !p.aus && now >= p.wieder) this.einsteigen(p);
      if (p.alive && p.hp < 100 && now - (p.treffT || 0) > HEIL_PAUSE && now - (p.heilT || 0) >= 500) {
        p.heilT = now; p.hp = Math.min(100, p.hp + HEIL_PRO_S / 2);
        this.game.broadcast({ t: 'hp', id: p.id, hp: p.hp, sh: p.shield, by: 0, dmg: 0, heal: true });
      }
    }
    updateArenaBots(this.game, this, now, teil, teile);
    if (this.game.phase !== 'match') return;
    if (now >= this.t0) {
      if (this.flaggen) this.tickFlaggen(now);
      if (this.huegel) this.tickHuegel(now);
      if (this.orte) this.tickOrte(now, dt);
      if (this.marken) this.tickMarken(now);
      this.tickRaub?.(now);
    }
    if (this.neu && now >= (this.standAb || 0)) { this.neu = false; this.standAb = now + (this.game.players.size > 40 ? 500 : 0); // große Runden: Tabelle höchstens zweimal je Sekunde
      this.game.broadcast({ t: 'stand', ...this.stand() }); }
    this.pruefen(now);
  }
  pruefen(now = this.game.now()) {
    if (this.game.phase !== 'match') return;
    const zeit = now >= this.bis;
    if (this.teams) {
      const { 1: a, 2: b } = this.punkte;
      if (a >= this.ziel || b >= this.ziel || zeit) this.ende(a === b ? null : a > b ? 1 : 2);
    } else {
      const l = this.spieler().sort((x, y) => y.punkte - x.punkte || y.kills - x.kills || (x.tode || 0) - (y.tode || 0));
      if (l.length && (l[0].punkte >= this.ziel || zeit)) this.ende(l[1] && l[1].punkte === l[0].punkte && l[1].kills === l[0].kills ? null : l[0].team);
    }
  }
  ende(team) {
    const g = this.game, sieger = team ? this.spieler().filter(p => p.team === team) : [];
    g.broadcast({ t: 'stand', ...this.stand() });
    beenden(g, { team, modus: this.id, winners: sieger.map(p => p.name) }, this.teams && team ? siegerehrung(sieger) : null);
  }
}
/** Volle Ausrüstung für den Client: Magazin voll, sechs Magazine Vorrat je Munitionsart. */
export function ausruestung(waffen) {
  const am = {}; for (const w of waffen) if (w) { const d = WEAPONS[w]; am[d.ammo] = Math.max(am[d.ammo] || 0, d.mag * (d.mag < 10 ? 8 : 6)); }
  return { inv: [0, 1].map(i => waffen[i] ? { w: waffen[i], ammo: WEAPONS[waffen[i]].mag } : null), am };
}
