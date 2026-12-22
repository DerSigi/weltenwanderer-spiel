// Spielart „Surf“ auf dem Server: endloser Parcours, jeder surft für sich, niemand nimmt Schaden. Die Strecke entsteht aus `seed` bei jedem Client
// gleich (src/game/surfStrecke.js), bewegt wird wie sonst auch im Client. Der Server verteilt Startplätze und führt die Tabelle.
// Es gibt kein Zeitlimit: Die Runde endet, wenn alle Menschen sie verlassen haben.
import { Modus } from './modi.js';
import { Strecke, startplatz } from '../game/surfStrecke.js';

const VORLAUF = 3000, TEMPO_MAX = 80, TAKT_STAND = 700; // m/s über Grund, die eine Meldung höchstens bedeuten darf; ms zwischen zwei Tabellen

export class Surfmodus extends Modus {
  constructor(game) {
    super(game, 'surf', {}); this.t0 = game.now() + VORLAUF; this.bis = this.t0 + this.def.minuten * 60000;
    this.seed = game.surfSeed || 1 + Math.floor(Math.random() * 0x7ffffffe); // surfSeed: der Anführer hat seine Rekordstrecke gewählt
    this.strecke = new Strecke(this.seed); this.platzNr = 0;
  }
  info() { return { ...super.info(), seed: this.seed }; }
  /** Je Spieler [id, weiteste Meter, längste Strecke ohne Sturz, Stürze, Etappe, Team] */
  stand() { return { p: {}, l: this.spieler().map(p => [p.id, p.punkte || 0, p.surf?.serie || 0, p.tode || 0, p.stufe || 0, p.team]) }; }
  start() {
    const g = this.game; for (const p of [...g.players.values()]) this.aufnehmen(p);
    g.broadcast({ t: 'phase', phase: 'arena', modus: this.info() }); for (const p of this.spieler()) this.einsteigen(p); g.broadcast(g.lobbyInfo());
  }
  waffen() { return []; } // nur das Messer
  einsteigen(p) {
    const q = [0, 1.6, -1.6, 3.2, -3.2][this.platzNr++ % 5], s = startplatz(this.strecke, 0, q).map(v => +v.toFixed(3)), g = this.game;
    Object.assign(p, { alive: true, hp: 100, shield: 0, wieder: Infinity, schutz: Infinity, surf: { seit: Math.max(this.t0, g.now()), serie: 0 } }); p.punkte = p.tode = p.stufe = 0;
    p.state = { p: s.slice(0, 3), y: s[3], pi: 0, po: 'idle', w: null };
    g.broadcast({ t: 'respawn', id: p.id, p: p.state.p, y: s[3], waffen: [], q }); this.neu = true;
  }
  geschuetzt() { return true; }
  spezial() { return false; }
  /** Nur wer die Runde verlässt, scheidet aus. */
  tod(v, by, w) { if (w === 'aufgabe') { super.tod(v, by, w); v.tode--; } }
  /** Zwischenstand eines Spielers: w = weiteste Meter, s = längste Strecke ohne Sturz, n = Stürze, e = Etappe */
  nachricht(p, msg) {
    if (msg.t !== 'surf' || !p.alive || !p.surf) return; const zahl = (v) => Number.isFinite(+v) ? Math.max(0, Math.floor(+v)) : 0;
    const hoechst = 300 + Math.max(0, this.game.now() - p.surf.seit) / 1000 * TEMPO_MAX, w = Math.min(zahl(msg.w), Math.floor(hoechst));
    p.punkte = Math.max(p.punkte, w); p.surf.serie = Math.max(p.surf.serie, Math.min(zahl(msg.s), p.punkte)); p.tode = Math.min(99999, Math.max(p.tode, zahl(msg.n))); p.stufe = Math.min(9999, Math.max(p.stufe, zahl(msg.e))); this.neu = true;
  }
  tick(now, teil = 0) {
    if (teil) return; for (const p of this.spieler()) if (!p.alive && !p.aus && now >= p.wieder) this.einsteigen(p);
    if (this.neu && now >= (this.standAb || 0)) { this.neu = false; this.standAb = now + TAKT_STAND; this.game.broadcast({ t: 'stand', ...this.stand() }); }
  }
  pruefen() {}
}
