// Verhalten der Zombies (zombies.js). Statt für jeden einen eigenen Weg zu suchen, rechnet ein gemeinsames Feld von den Überlebenden aus
// die Laufstrecke zu jedem Punkt des Wegenetzes (rasternetz.js). Jeder Zombie geht einfach bergab. So bleiben auch große Wellen billig.
import { Vector3 } from 'three';
import { botTuer } from './interaktiv.js';
import { melde } from './bots.js';
import { able } from './revive.js';
import { ARTEN } from './zombieArten.js';

const WEIT = 0x7fffffff, FAECHER = 32, ABSTAND = 0.62; // Fächer > teuerste Kante (0,1 m genau)
const REICHE = 1.55, HOCH = 2.1, SPUCK_MIN = 4.5, SPUCK_MAX = 20, SPUCK_TAKT = 4200, SAEURE_R = 1.5;
const _a = new Vector3(), _d = new Vector3();

/** Laufstrecke (in Dezimetern) von jedem Netzpunkt zum nächsten Ziel, in Scheiben gerechnet. `d` ist immer das letzte fertige Feld. */
export class Feld {
  constructor(netz) { this.netz = netz; this.d = new Int32Array(netz.anzahl).fill(WEIT); this.neu = null; this.leer = new Int32Array(netz.anzahl); this.fertigT = -1; }
  start(ziele) {
    this.neu = this.leer.fill(WEIT); this.leer = null; this.f = Array.from({ length: FAECHER }, () => []); this.w = 0; this.n = 0;
    for (const z of ziele) if (z >= 0 && this.neu[z]) { this.neu[z] = 0; this.f[0].push(z); this.n++; }
  }
  /** Rechnet höchstens ms Millisekunden weiter. true, sobald das Feld fertig ist. */
  rechnen(ms) {
    if (!this.neu) return true; const { netz: { x, y, z, kanten }, neu: D, f } = this, ende = performance.now() + ms; let k = 0;
    while (this.n > 0) {
      const l = f[this.w % FAECHER]; if (!l.length) { this.w++; continue; }
      const a = l.pop(); this.n--; if (D[a] !== this.w) continue; // inzwischen kürzer erreicht
      for (const b of kanten[a]) { const s = D[a] + Math.min(FAECHER - 1, Math.max(1, Math.round(Math.hypot(x[b] - x[a], y[b] - y[a], z[b] - z[a]) * 10))); if (s < D[b]) { D[b] = s; f[s % FAECHER].push(b); this.n++; } }
      if (++k % 256 === 0 && performance.now() > ende) return false;
    }
    this.leer = this.d; this.d = D; this.neu = null; return true;
  }
}

const frei = (game, von, nach) => { const d = _d.copy(nach).sub(von), l = d.length(); return l < 0.05 || !game.collision.raycast(von, d.divideScalar(l), l - 0.05); };
/** Sieht ein Punkt am Boden a den Punkt b (jeweils in Brusthöhe)? */
export const sichtbar = (game, a, b) => frei(game, _a.set(a[0], a[1] + 1.3, a[2]), new Vector3(b[0], b[1] + 1.2, b[2]));

/** Platz für einen neuen Zombie: außer Sicht, nicht direkt neben jemandem, aber in Laufnähe. */
export function auftritt(game, modus, feld, leute) {
  const { netz } = modus, D = feld.d; let best = -1, wert = -Infinity;
  for (let i = 0; i < 26; i++) {
    const k = Math.floor(Math.random() * netz.anzahl), weg = D[k] / 10; if (D[k] === WEIT || weg < 14) continue;
    const p = netz.punkt(k); let nah = 99; for (const o of leute) nah = Math.min(nah, Math.hypot(p[0] - o.state.p[0], p[2] - o.state.p[2]) + Math.abs(p[1] - o.state.p[1])); if (nah < 9) continue;
    let w = -Math.abs(weg - 32) + Math.random() * 14; if (modus.zombies.some(z => z.alive && Math.hypot(z.state.p[0] - p[0], z.state.p[2] - p[2]) < 1)) w -= 40;
    if (w > wert && !leute.some(o => sichtbar(game, p, o.state.p))) { wert = w; best = k; }
  }
  if (best < 0) for (let i = 0; i < 200; i++) { const k = Math.floor(Math.random() * netz.anzahl), p = netz.punkt(k); if (D[k] !== WEIT && D[k] > 180 && leute.every(o => Math.hypot(p[0] - o.state.p[0], p[2] - o.state.p[2]) > 12)) return k; } // offene Karte: wenigstens weit weg
  return best;
}

/** Nächster Punkt bergab. Belegte Punkte werden gemieden, damit die Menge sich verteilt statt ineinander zu laufen. */
function weiter(netz, D, von, besetzt) {
  let best = -1, wert = D[von];
  for (const n of netz.kanten[von]) { const w = D[n] + (besetzt(n) ? 12 : 0); if (w < wert) { wert = w; best = n; } }
  return best;
}
function laufen(z, netz, D, strecke, andere) {
  const { ai, state: { p } } = z, besetzt = (n) => andere.some(o => o !== z && Math.abs(o.state.p[1] - netz.y[n]) < 1 && Math.hypot(o.state.p[0] - netz.x[n], o.state.p[2] - netz.z[n]) < ABSTAND && D[o.ai.knoten] <= D[ai.knoten]);
  let bewegt = 0;
  for (let i = 0; i < 6 && strecke > 1e-3; i++) {
    if (ai.ziel < 0) { // so weit vorausgehen, wie es geradeaus frei ist: das glättet den Zickzack des Rasters
      let k = weiter(netz, D, ai.knoten, besetzt); if (k < 0) break; ai.ziel = k;
      for (let j = 0; j < 4; j++) { k = weiter(netz, D, k, besetzt); if (k < 0 || !netz.gerade(ai.knoten, k)) break; ai.ziel = k; }
    }
    const n = ai.ziel, dx = netz.x[n] - p[0], dy = netz.y[n] - p[1], dz = netz.z[n] - p[2], d = Math.hypot(dx, dz);
    if (d > 1e-3) ai.dreh = Math.atan2(-dx, -dz);
    // Vordermann im Weg: warten und gleich neu entscheiden
    const s = Math.min(d, strecke), nx = p[0] + (d > 1e-3 ? dx / d * s : 0), nz = p[2] + (d > 1e-3 ? dz / d * s : 0);
    if (andere.some(o => o !== z && Math.abs(o.state.p[1] - p[1]) < 1 && D[o.ai.knoten] < D[ai.knoten] && Math.hypot(o.state.p[0] - nx, o.state.p[2] - nz) < ABSTAND * 0.8 && Math.hypot(o.state.p[0] - nx, o.state.p[2] - nz) < Math.hypot(o.state.p[0] - p[0], o.state.p[2] - p[2]))) { ai.stau = (ai.stau || 0) + 1; if (ai.stau > 3 && d < 0.01) ai.ziel = -1; else if (ai.stau > 5) { ai.stau = 0; ai.knoten = nah(netz, ai, p, n); ai.ziel = -1; } break; }
    ai.stau = 0;
    if (d <= strecke) { p[0] = netz.x[n]; p[1] = netz.y[n]; p[2] = netz.z[n]; ai.knoten = n; ai.ziel = -1; strecke -= Math.max(d, 1e-3); bewegt += d; }
    else { const f = strecke / d; p[0] = nx; p[1] += dy * f; p[2] = nz; bewegt += strecke; strecke = 0; const m = netz.naechster(p, 1); if (m >= 0 && Math.abs(netz.y[m] - p[1]) < 0.3 && netz.gerade(m, n)) ai.knoten = m; }
  }
  return bewegt;
}
const nah = (netz, ai, p, n) => { const m = netz.naechster(p, 1); return m >= 0 && netz.gerade(m, n) ? m : ai.knoten; };

const fern = (p, q) => Math.hypot(q[0] - p[0], q[2] - p[2]);
/** Kommt der Schlag an? Etwas mehr Höhe nach oben, damit Kisten und Tische nicht schützen. */
const erreicht = (p, q, r) => fern(p, q) <= r && q[1] - p[1] < HOCH && p[1] - q[1] < 1.6;

export function updateZombies(game, modus, now, dt) {
  const { netz, feld, zombies } = modus, D = feld.d, da = zombies.filter(z => z.alive), list = []; if (!da.length) return;
  const beute = modus.spieler().filter(p => able(p) && p.state?.p);
  for (const z of da) {
    if (game.phase !== 'match') break; const { ai, state: s } = z, A = ARTEN[z.zombie], p = s.p;
    if (ai.knoten < 0) ai.knoten = netz.naechster(p, 6);
    let o = null, d = Infinity; for (const b of beute) { const e = fern(p, b.state.p) + Math.abs(b.state.p[1] - p[1]) * 1.5; if (e < d) { d = e; o = b; } }
    const steht = !o || !!ai.schlag; let strecke = 0;
    if (ai.schlag && now >= ai.schlag.t) { // ausgeholt: trifft, wer noch da ist
      const v = game.players.get(ai.schlag.id); ai.schlag = null;
      if (able(v) && v.state?.p && now >= (v.schutz || 0) && erreicht(p, v.state.p, REICHE * A.groesse + 0.45) && sichtbar(game, p, v.state.p)) { ai.ohneT = now; game.damage(v, Math.round(A.schaden * modus.faktor.schaden), z, 'zombie', false); }
    } else if (!steht && now >= ai.schlagAb && erreicht(p, o.state.p, REICHE * A.groesse) && sichtbar(game, p, o.state.p)) {
      ai.schlag = { id: o.id, t: now + A.ausholen }; ai.schlagAb = now + A.takt * (0.9 + Math.random() * 0.3); ai.ohneT = now; game.broadcast({ t: 'zombie', id: z.id, was: 'hieb', ms: A.ausholen });
    } else if (!steht && now >= ai.spuckAb && d < SPUCK_MAX && (A.spuckt ? d > SPUCK_MIN : ai.warteT && now - ai.warteT > 3500) && sichtbar(game, p, o.state.p)) {
      spucken(game, modus, z, o, now, A); ai.spuckAb = now + SPUCK_TAKT * (0.8 + Math.random() * 0.5); ai.ohneT = now;
    }
    if (!steht && !ai.schlag && now >= (ai.haltT || 0)) {
      if (ai.dreh != null) botTuer(game, z, ai.dreh);
      if (fern(p, o.state.p) > 0.95 * A.groesse || Math.abs(o.state.p[1] - p[1]) > 1) strecke = laufen(z, netz, D, dt * ai.tempo * modus.faktor.tempo, da);
    }
    // Am Ziel, kommt aber nicht heran (jemand steht auf einem Dach): nach ein paar Sekunden wirft er
    if (o && strecke < 0.01 && !ai.schlag && D[ai.knoten] < 25 && !erreicht(p, o.state.p, REICHE)) ai.warteT ||= now; else ai.warteT = 0;
    // Lange weder näher gekommen noch zugeschlagen: anderswo neu auftreten
    if (D[ai.knoten] < ai.nahster - 10 || D[ai.knoten] < 40) { ai.nahster = D[ai.knoten]; ai.ohneT = now; } else if (D[ai.knoten] > ai.nahster + 60) ai.nahster = D[ai.knoten] + 60;
    if (o && now - ai.ohneT > 12000) { const k = auftritt(game, modus, feld, beute); if (k >= 0) { s.p = netz.punkt(k); ai.neu(k, now); } }
    s.y = o && (steht || ai.schlag || d < 2.5) ? Math.atan2(p[0] - o.state.p[0], p[2] - o.state.p[2]) : ai.dreh ?? s.y;
    s.po = strecke > 0.01 ? (ai.tempo > 4 ? 'run' : 'walk') : 'idle'; melde(list, z, s);
  }
  if (list.length) game.broadcast({ t: 'states', l: list });
}

function spucken(game, modus, z, o, now, A) {
  const p = z.state.p, von = [p[0], p[1] + 1.5 * A.groesse, p[2]], nach = o.state.p.slice(0, 3), ms = Math.round(350 + fern(p, nach) * 45);
  z.ai.haltT = now + 700; game.broadcast({ t: 'zombie', id: z.id, was: 'spuck', von: von.map(v => +v.toFixed(2)), nach: nach.map(v => +v.toFixed(2)), ms });
  modus.wuerfe.push({ t: now + ms, p: nach, z, dmg: (A.spuckt ? A.schaden : 9) * modus.faktor.schaden });
}
export function tickWuerfe(game, modus, now) {
  for (let i = modus.wuerfe.length - 1; i >= 0; i--) {
    const w = modus.wuerfe[i]; if (now < w.t) continue; modus.wuerfe.splice(i, 1);
    for (const v of modus.spieler()) if (able(v) && v.state?.p && now >= (v.schutz || 0) && fern(w.p, v.state.p) < SAEURE_R && Math.abs(v.state.p[1] - w.p[1]) < 1.8) { game.damage(v, Math.round(w.dmg), w.z, 'saeure', false, w.p); if (game.phase !== 'match') return; }
  }
}
