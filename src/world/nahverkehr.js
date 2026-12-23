// Fahrende Körper einer Stadtkarte: Hochbahn, Hafenfähre, Aufzüge. Gleich im Browser und auf dem Server, ohne Zeichnen (das macht game/nahverkehrClient.js).
// Die Lage folgt allein aus der Serverzeit: Bahn und Fähre pendeln nach festem Fahrplan, ein Aufzug kennt nur { von, nach, ab }.
// Körper drehen sich nie, sie verschieben sich nur. So bleibt die Kollision ein fertiger Suchbaum mit verschobenem Ursprung.
// plan.verkehr: [{ art: 'bahn'|'faehre', x, y, rot, halte: [z …], namen, phase } | { art: 'aufzug', x, y, z, rot, hub }]
import * as THREE from 'three';
import { kollision, kapselAn, strahlAn, strahlFertig, COS, SIN } from './instanzen.js';
import { VERKEHR } from '../buildings/nahverkehr.js';

/** Tempo m/s, Beschleunigung m/s², Aufenthalt s, davon Türen: öffnen nach auf, schließen zu Sekunden vor der Abfahrt, Dauer der Türbewegung. */
export const FAHRT = { bahn: { v: 17, a: 1.7, halt: 15, auf: 0.4, zu: 2.2, tuer: 1.1 }, faehre: { v: 9, a: 0.9, halt: 20, auf: 0.3, zu: 3, tuer: 1.6 }, aufzug: { v: 8, a: 2.4, tuer: 0.9 } };
const klemme = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), sanft = (k) => k * k * (3 - 2 * k);

/** Dauer einer Fahrt über s Meter. */
export const dauer = (s, { v, a }) => s < v * v / a ? 2 * Math.sqrt(s / a) : s / v + v / a;
/** Weg und Tempo nach t Sekunden einer Fahrt über s Meter: anfahren, rollen, bremsen. */
export function strecke(s, t, { v, a }, aus) {
  const T = dauer(s, { v, a }), ta = Math.min(v / a, T / 2); t = klemme(t, 0, T);
  if (t < ta) { aus.s = a * t * t / 2; aus.v = a * t; } else if (t > T - ta) { const r = T - t; aus.s = s - a * r * r / 2; aus.v = a * r; } else { aus.v = a * ta; aus.s = a * ta * ta / 2 + aus.v * (t - ta); }
  return aus;
}
/** Fahrplan eines Pendlers: Abschnitte { ab, bis, i, j }, i = Halt der Abfahrt, j = Ziel; davor steht er F.halt Sekunden am Halt i. */
function fahrplan(halte, F) {
  const n = halte.length, folge = [...halte.keys(), ...[...halte.keys()].slice(1, -1).reverse()], l = []; let t = 0;
  folge.forEach((i, k) => { const j = folge[(k + 1) % folge.length], ab = t + F.halt, bis = ab + dauer(Math.abs(halte[j] - halte[i]), F); l.push({ an: t, ab, bis, i, j }); t = bis; });
  return n > 1 ? { l, zeit: t } : null;
}

const formen = new Map(); // Modell → Kollision, bleibt über Kartenwechsel
function form(name, bau) { let k = formen.get(name); if (!k) formen.set(name, k = bau()); return k; }
const _B = new THREE.Box3(), _p = new THREE.Vector3(), _w = { s: 0, v: 0 };

export class Nahverkehr {
  /** ctxFor wie in world.js. */
  constructor(liste, ctxFor) {
    this.uhr = () => Date.now(); this.t = -1; this.koerper = [];
    for (const d of liste) {
      const M = VERKEHR[d.art], rot = d.rot || 0, c = COS[rot], s = SIN[rot], o = { x: d.x, y: d.y, z: d.halte ? d.halte[0] : d.z }, F = FAHRT[d.art];
      const daten = form(d.art, () => { const g = M.rumpf({ ...ctxFor(7), nurKollision: true }); return { k: kollision(g), ...g.userData }; });
      const K = { id: this.koerper.length, art: d.art, daten, plan: d, F, o, vor: { x: o.x, y: o.y, z: o.z }, basis: { ...o }, rot, c, s, v: 0, dy: 0, dz: 0, tuer: { a: 0, b: 0 }, teile: [], halt: 0, ziel: 0, fahrplan: d.halte ? fahrplan(d.halte, F) : null, von: 0, nach: 0, ab: -1e12 };
      const teil = (k, ort, an) => K.teile.push({ o: ort, k, c, s, box: new THREE.Box3(), an });
      teil(daten.k, o, null);
      // Türen: je Seite ein gemeinsamer Riegel aus allen geschlossenen Blättern
      for (const seite of ['a', 'b']) { const l = daten.tueren.filter(t => t.seite === seite); if (l.length) teil(form(d.art + seite, () => riegel(l)), o, () => K.tuer[seite] < 0.55); }
      // Schachttüren stehen fest an den beiden Halten und sind nur offen, wenn die Kabine da ist
      if (d.art === 'aufzug') for (const [seite, h] of [['a', 0], ['b', d.hub]]) teil(form('schacht' + seite, () => riegel(daten.schacht.filter(t => t.seite === seite))), { x: o.x, y: d.y + h, z: o.z }, () => K.tuer[seite] < 0.55);
      this.koerper.push(K); for (const e of K.teile) this.kasten(e);
    }
    this.setze(Date.now()); for (const K of this.koerper) Object.assign(K.vor, K.o);
  }
  kasten(e) {
    const b = e.k.box, { o, c, s } = e, x0 = b.min.x * c + b.min.z * s, x1 = b.max.x * c + b.max.z * s, z0 = -b.min.x * s + b.min.z * c, z1 = -b.max.x * s + b.max.z * c;
    e.box.min.set(o.x + Math.min(x0, x1), o.y + b.min.y, o.z + Math.min(z0, z1)); e.box.max.set(o.x + Math.max(x0, x1), o.y + b.max.y, o.z + Math.max(z0, z1));
  }
  /** Auf dem Server bei jeder Abfrage, höchstens alle 15 ms neu gerechnet; der Browser setzt uhr auf die Zeit des Bildes. */
  aktuell() { const t = this.uhr(); if (Math.abs(t - this.t) > 15) this.setze(t); }
  /** Alle Körper an ihren Ort zur Serverzeit ms stellen. */
  setze(ms) {
    if (ms === this.t) return; this.t = ms;
    for (const K of this.koerper) {
      if (K.fahrplan) this.pendle(K, ms / 1000); else this.hebe(K, ms);
      K.teile.forEach((e, i) => { if (e.o === K.o || i === 0) this.kasten(e); });
    }
  }
  pendle(K, t) {
    const { l, zeit } = K.fahrplan, F = K.F, u = (((t + (K.plan.phase || 0) * zeit) % zeit) + zeit) % zeit, q = l.find(e => u < e.bis) || l[l.length - 1], H = K.plan.halte;
    K.halt = q.i; K.ziel = q.j;
    if (u < q.ab) { K.o.z = H[q.i]; K.v = 0; K.rest = q.ab - u; const w = Math.min((u - q.an - F.auf) / F.tuer, (q.ab - F.zu + F.tuer - u) / F.tuer); K.tuer.a = sanft(klemme(w)); }
    else { const d = H[q.j] - H[q.i]; strecke(Math.abs(d), u - q.ab, F, _w); K.o.z = H[q.i] + Math.sign(d) * _w.s; K.v = Math.sign(d) * _w.v; K.rest = q.bis - u; K.tuer.a = 0; }
    K.faehrt = u >= q.ab;
  }
  hebe(K, ms) {
    const F = K.F, t = (ms - K.ab) / 1000, hub = K.plan.hub, T = dauer(hub, F), S = ['a', 'b'], h = [0, hub]; K.faehrt = K.von !== K.nach && t < F.tuer * 2 + T;
    if (!K.faehrt) { K.o.y = K.basis.y + h[K.nach]; K.v = 0; K.halt = K.nach; K.tuer[S[K.nach]] = 1; K.tuer[S[1 - K.nach]] = 0; return; }
    strecke(hub, t - F.tuer, F, _w); const r = K.nach ? 1 : -1; K.o.y = K.basis.y + h[K.von] + r * _w.s; K.v = t > F.tuer && t < F.tuer + T ? r * _w.v : 0; K.halt = -1;
    K.tuer[S[K.von]] = 1 - sanft(klemme(t / F.tuer)); K.tuer[S[K.nach]] = sanft(klemme((t - F.tuer - T) / F.tuer));
  }

  // ---------- Kollision ----------
  /** Kapselachse aus den Körpern schieben (siehe Collision.capsule). */
  kapsel(seg, r) {
    this.aktuell(); let bewegt = false; const B = _B.makeEmpty().expandByPoint(seg.start).expandByPoint(seg.end).expandByScalar(r);
    for (const K of this.koerper) for (const e of K.teile) if (e.box.intersectsBox(B) && (!e.an || e.an()) && kapselAn(e, seg, r)) bewegt = true;
    return bewegt;
  }
  strahl(ray, weit) {
    this.aktuell(); let best = null;
    for (const K of this.koerper) for (const e of K.teile) {
      if (e.an && !e.an()) continue; const p = ray.intersectBox(e.box, _p); if (!p || p.distanceTo(ray.origin) > weit && !e.box.containsPoint(ray.origin)) continue;
      const h = strahlAn(e, ray, weit); if (h) { weit = h.distance; best = h; best.e = e; best.koerper = K; }
    }
    return best && strahlFertig(best);
  }
  /** Körper, der einen Punkt (Füße) mitnimmt: im Innenraum, auf dem Deck oder auf dem Dach. */
  traegt(x, y, z) {
    for (const K of this.koerper) if (this.inKoerper(K, x, y, z)) return K;
    return null;
  }
  inKoerper(K, x, y, z, hoch = 2.2) { const [hx, hz] = K.daten.halb, D = K.daten; return Math.abs(x - K.o.x) < hx && Math.abs(z - K.o.z) < hz && y > K.o.y + D.boden - 0.3 && y < K.o.y + D.dach + hoch; }

  // ---------- Aufzüge ----------
  /** Knopfdruck: wohin fährt der Aufzug, wenn jemand bei (x, y, z) drückt? -1 = zu weit weg oder unterwegs. */
  wohin(K, x, y, z) {
    if (!K || K.art !== 'aufzug' || K.faehrt || Math.hypot(x - K.o.x, z - K.o.z) > 3.6) return -1;
    if (this.inKoerper(K, x, y, z, 0)) return 1 - K.nach;
    for (const i of [0, 1]) if (Math.abs(y - K.basis.y - (i ? K.plan.hub : 0)) < 1.6) return i === K.nach ? 1 - i : i;
    return -1;
  }
  schalte(id, nach, ab) { const K = this.koerper[id]; if (!K || K.art !== 'aufzug') return; K.von = 1 - nach; K.nach = nach; K.ab = ab; this.t = -1; }
  /** Aufzüge, die nicht in Ruhe unten stehen, für neue Spieler. */
  stand() { return this.koerper.filter(K => K.art === 'aufzug' && K.nach + K.von).map(K => [K.id, K.nach, K.ab]); }
  zuruecksetzen() { for (const K of this.koerper) if (K.art === 'aufzug') { K.von = K.nach = 0; K.ab = -1e12; } this.t = -1; }
}
/** Kollision aus Quadern { kasten: [x0, x1, y0, y1, z0, z1] }. */
function riegel(l) {
  const g = new THREE.Group(); for (const { kasten: [x0, x1, y0, y1, z0, z1] } of l) { const m = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2)); m.userData.oberflaeche = 'metall'; g.add(m); }
  return kollision(g);
}
