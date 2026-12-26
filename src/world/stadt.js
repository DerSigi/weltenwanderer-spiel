// Baut eine Stadtkarte aus ihrem Plan (Format: extra-maps/stadt.mjs): Straßen, Gehwege, Markierungen, Häuser und
// Straßenobjekte als Instanzen, dazu Türen, Kistenplätze und das Wegenetz für Bots.
import * as THREE from 'three';
import { toon } from './materials.js';
import { Instanzen, inWelt } from './instanzen.js';
import { STADTTEILE } from '../buildings/stadtteile.js';
import { GEHWEG } from './extra-maps/stadt.mjs';
import { makeRng } from './noise.js';
import { baueAhrweiler } from '../buildings/ahrweiler.js';

/** Sammelt waagerechte und senkrechte Rechtecke zu einem Netz. */
function flaechen() {
  const P = [], N = [];
  return { P,
    oben(x0, x1, z0, z1, y) { P.push(x0, y, z0, x0, y, z1, x1, y, z1, x0, y, z0, x1, y, z1, x1, y, z0); for (let i = 0; i < 6; i++) N.push(0, 1, 0); },
    wandX(x, z0, z1, y0, y1, s) { const a = [x, y0, z0], b = [x, y0, z1], c = [x, y1, z1], d = [x, y1, z0]; P.push(...(s > 0 ? [...b, ...a, ...d, ...b, ...d, ...c] : [...a, ...b, ...c, ...a, ...c, ...d])); for (let i = 0; i < 6; i++) N.push(s, 0, 0); },
    wandZ(z, x0, x1, y0, y1, s) { const a = [x0, y0, z], b = [x1, y0, z], c = [x1, y1, z], d = [x0, y1, z]; P.push(...(s > 0 ? [...a, ...b, ...c, ...a, ...c, ...d] : [...b, ...a, ...d, ...b, ...d, ...c])); for (let i = 0; i < 6; i++) N.push(0, 0, s); },
    netz(farbe) {
      const g = new THREE.BufferGeometry(), n = P.length / 3, uv = new Float32Array(n * 2), col = new Float32Array(n * 3), zus = new Float32Array(n * 4), c = new THREE.Color(farbe);
      for (let i = 0; i < n; i++) { uv[i * 2] = (P[i * 3] + (N[i * 3] ? P[i * 3 + 1] : 0)) * 1000; uv[i * 2 + 1] = (P[i * 3 + 2] + (N[i * 3 + 2] ? P[i * 3 + 1] : 0)) * 1000; col.set([c.r, c.g, c.b], i * 3); }
      g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('zusatz', new THREE.BufferAttribute(zus, 4)); return g;
    } };
}
const mische = (a) => { let s = (a * 2654435761) >>> 0; s ^= s >>> 15; return (s % 10007) / 10007; };

export function baueStadt(szene, plan, { ctxFor, collisionOnly = false } = {}) {
  const E = plan.ebene, G = E + GEHWEG, colliders = [], placed = [];
  // ---------- Boden ----------
  const asphalt = flaechen(), gehweg = flaechen(), linien = flaechen(), park = flaechen(), kai = flaechen();
  if (!plan.altstadt && !plan.relief) for (const c of plan.zellen) asphalt.oben(c.x - c.w / 2, c.x + c.w / 2, c.z - c.d / 2, c.z + c.d / 2, E);
  for (const b of plan.bloecke) {
    const x0 = b.x - b.w / 2, x1 = b.x + b.w / 2, z0 = b.z - b.d / 2, z1 = b.z + b.d / 2;
    if (b.art === 'park') { const r = 3.4; gehweg.oben(x0, x1, z0, z0 + r, G); gehweg.oben(x0, x1, z1 - r, z1, G); gehweg.oben(x0, x0 + r, z0 + r, z1 - r, G); gehweg.oben(x1 - r, x1, z0 + r, z1 - r, G); if (collisionOnly) continue; } else gehweg.oben(x0, x1, z0, z1, G);
    gehweg.wandX(x0, z0, z1, E - 0.1, G, -1); gehweg.wandX(x1, z0, z1, E - 0.1, G, 1); gehweg.wandZ(z0, x0, x1, E - 0.1, G, -1); gehweg.wandZ(z1, x0, x1, E - 0.1, G, 1);
  }
  for (const w of plan.wege || []) park.oben(w.x - w.w / 2, w.x + w.w / 2, w.z - w.d / 2, w.z + w.d / 2, G + 0.015);
  for (const k of plan.kais || []) { const x0 = k.x - k.w / 2, x1 = k.x + k.w / 2, z0 = k.z - k.d / 2, z1 = k.z + k.d / 2; kai.oben(x0, x1, z0, z1, E); kai.wandX(x0, z0, z1, -11, E, -1); kai.wandX(x1, z0, z1, -11, E, 1); kai.wandZ(z0, x0, x1, -11, E, -1); kai.wandZ(z1, x0, x1, -11, E, 1); }
  const boden = (f, farbe, opts, ober) => { if (!f.P.length) return; if (plan.boden?.trocken) opts = { ...opts, wetter: plan.boden.art, spiegel: false, roughness: 0.95 }; // Wüste: keine Pfützen
    const g = f.netz(farbe); g.userData.oberflaeche = 'beton'; colliders.push(g); if (collisionOnly) return; const m = new THREE.Mesh(g, toon(0xffffff, { vertexColors: true, ...opts })); m.receiveShadow = true; m.name = ober; m.layers.enable(1); szene.add(m); };
  boden(asphalt, plan.boden?.asphalt ?? 0x4b4a48, { surf: 'erde', kachel: 0.9, staerke: 0.35, farbe: 0.35, roughness: 0.86, spiegel: true, wetter: 'asphalt' }, 'Straße');
  boden(gehweg, plan.boden?.gehweg ?? 0x8f8b82, { surf: 'beton', kachel: 0.6, staerke: 0.5, farbe: 0.5, roughness: 0.88, spiegel: true, wetter: 'gehweg' }, 'Gehweg');
  boden(kai, 0x7f7c75, { surf: 'beton', kachel: 0.35, staerke: 0.55, farbe: 0.45, roughness: 0.86, spiegel: true, wetter: 'asphalt' }, 'Kai');
  boden(park, 0x7d7668, { surf: 'erde', kachel: 0.6, staerke: 0.6, farbe: 0.4, roughness: 0.93, wetter: 'gehweg' }, 'Parkwege');
  if (!collisionOnly) { markierungen(plan, linien); if (linien.P.length) { const m = new THREE.Mesh(linien.netz(0xffffff), toon(0xb9b5a8, { surf: 'putz', kachel: 0.8, staerke: 0.2, farbe: 0.9, roughness: 0.8, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 })); m.receiveShadow = true; m.name = 'Markierungen'; szene.add(m); } }

  // ---------- Häuser und Objekte ----------
  const inst = new Instanzen(STADTTEILE, ctxFor, { nurKollision: collisionOnly });
  const tueren = [], beute = [], grundrisse = [], winden = [], geraete = [], rolltreppen = [];
  for (const o of plan.objekte) {
    const h = plan.relief ? plan.relief.hoehe(o.x, o.z) : plan.block(o.x, o.z) ? G : E, i = inst.add(o.typ, o.x, o.y ?? h, o.z, o.rot), d = i.typ.daten;
    if (d.flaechen) for (const [x, z, b, t] of d.flaechen) { const [X, , Z] = inWelt(i, x, 0, z); grundrisse.push(o.rot % 2 ? [X, Z, t, b] : [X, Z, b, t]); }
    else if (d.masse) grundrisse.push(o.rot % 2 ? [o.x, o.z, d.masse[1], d.masse[0]] : [o.x, o.z, ...d.masse]);
    for (const t of d.tueren || []) { const [x, y, z] = inWelt(i, t.x, t.y, t.z); tueren.push({ ...t, x: +x.toFixed(3), y: +y.toFixed(3), z: +z.toFixed(3), ry: t.ry + o.rot * Math.PI / 2 }); /* volle Drehung: das Scharnier dreht mit dem Haus */ }
    for (const w of d.winden || []) { const L = Math.hypot(...w.seil), [ox, oy, oz] = inWelt(i, w.seil[0], w.oben, w.seil[1]); winden.push({ oben: [ox, oy, oz], fuss: i.y, dx: (ox - i.x) / L, dz: (oz - i.z) / L, wand: L - (w.wand || 0), aus: inWelt(i, ...w.aus) }); }
    for (const r of d.rolltreppen || []) rolltreppen.push({ ...r, a: i.x + r.a, b: i.x + r.b, y0: i.y + r.y0, y1: i.y + r.y1, z0: i.z + r.z0, z1: i.z + r.z1 }); // Hallen stehen immer mit rot 0
    for (const e of d.geraete || []) { const [x, y, z] = inWelt(i, e.x, e.y, e.z), g = { art: e.art, x, y, z, rot: ((e.rot || 0) + o.rot) % 4, inst: i }; if (e.box) g.box = e.box; /* im Maß des Hauses */ geraete.push(g); }
    if (d.beute?.length) beute.push({ i, plaetze: d.beute, haus: !!d.masse });
  }
  inst.zeichnen(szene);
  // Ahrweiler: Häuser in beliebigen Winkeln, eigener Aufbau samt Boden (src/buildings/ahrweiler.js)
  const eigen = plan.altstadt ? baueAhrweiler(szene, plan, { ctxFor, collisionOnly }) : null;
  if (eigen) colliders.push(...eigen.colliders);
  // Grundrisse für die Karte (Minikarte fragt punktweise)
  { const R = 40, r = new Map(); for (const g of grundrisse) for (let i = Math.floor((g[0] - g[2] / 2) / R); i <= Math.floor((g[0] + g[2] / 2) / R); i++) for (let j = Math.floor((g[1] - g[3] / 2) / R); j <= Math.floor((g[1] + g[3] / 2) / R); j++) { const k = i * 1000 + j; if (!r.has(k)) r.set(k, []); r.get(k).push(g); }
    plan.grundrisse = grundrisse; plan.grundriss = (x, z) => (r.get(Math.floor(x / R) * 1000 + Math.floor(z / R)) || []).some(g => Math.abs(x - g[0]) < g[2] / 2 && Math.abs(z - g[1]) < g[3] / 2); }

  return { inst, tueren, beute: eigen ? eigen.beute : kistenplaetze(beute, plan, inst.liste), grundrisse, colliders, placed, winden, geraete, rolltreppen };
}

/** Kisten: auf jeder Etage mindestens eine Truhe, dazu in jedem fünften Zimmer noch etwas; draußen an Stellungen und Trümmern. */
function kistenplaetze(liste, plan, objekte) {
  const out = [], menge = plan.beuteDichte ?? 1; let n = 0; if (!menge) return out;
  for (const { i, plaetze, haus } of liste) {
    const r = makeRng(9100 + n++ * 13), nimm = new Set(), auf = (kind, k) => { if (k < 0 || nimm.has(k)) return; nimm.add(k); const p = plaetze[k], [x, y, z] = inWelt(i, p.x, p.y, p.z); out.push({ kind, cands: [{ x, y, z, rot: p.rot + i.rot * Math.PI / 2, inside: true }] }); };
    if (!haus) { for (let k = 0; k < plaetze.length; k++) auf(r() < 0.4 ? 'chest' : 'crate', k); continue; }
    const etagen = new Map(); plaetze.forEach((p, k) => { const e = Math.round(p.y * 2); if (!etagen.has(e)) etagen.set(e, []); etagen.get(e).push(k); });
    for (const l of etagen.values()) {
      if (r() < menge) auf('chest', l[Math.floor(r() * l.length)]);
      for (const k of l) { const a = r(), b = r(); if (a < 0.2 * menge) auf(b < 0.55 ? 'chest' : 'crate', k); }
    }
  }
  const r = makeRng(4711), DRAUSSEN = { stellung: 0.95, truemmer: 0.7, seecontainer: 0.8, kiosk: 1, muell: 0.4 };
  for (const o of objekte) {
    const p = DRAUSSEN[o.typ.id]; if (!p || r() > p * menge) continue; const kind = r() < 0.4 ? 'chest' : 'crate', w = r() * 6.283, weit = (o.typ.daten.footprint || 1.5) + 0.7;
    out.push({ kind, cands: [0, 1.57, 3.14, 4.71].map(a => { const x = o.x + Math.cos(w + a) * weit, z = o.z + Math.sin(w + a) * weit; return { x, y: plan.block(x, z) ? plan.ebene + GEHWEG : plan.ebene, z, rot: Math.floor(r() * 4) * Math.PI / 2, inside: false }; }) });
  }
  return out;
}

/** Mittellinien, Haltelinien und Zebrastreifen aus den Zwischenräumen benachbarter Blöcke. */
function markierungen(plan, L) {
  const y = plan.ebene + 0.012, B = plan.bloecke;
  for (const a of B) for (const b of B) {
    if (a === b) continue;
    for (const quer of [false, true]) { // Straße zwischen a (links/oben) und b (rechts/unten)
      const [p, q, w, d] = quer ? ['z', 'x', 'd', 'w'] : ['x', 'z', 'w', 'd'], luft = b[p] - b[w] / 2 - (a[p] + a[w] / 2); if (luft < 6 || luft > 20) continue;
      const u0 = Math.max(a[q] - a[d] / 2, b[q] - b[d] / 2), u1 = Math.min(a[q] + a[d] / 2, b[q] + b[d] / 2); if (u1 - u0 < 12) continue;
      const m = a[p] + a[w] / 2 + luft / 2, leg = (p0, p1, q0, q1) => quer ? L.oben(q0, q1, p0, p1, y) : L.oben(p0, p1, q0, q1, y);
      for (const s of [0, 1]) { const z0 = s ? u1 - 3.2 : u0 + 0.4; for (let t = -luft / 2 + 0.5; t < luft / 2 - 0.4; t += 1.05) if (mische(m * 7 + t * 31 + z0) > 0.08) leg(m + t, m + t + 0.5, z0, z0 + 2.8); leg(m - luft / 2 + 0.3, m + luft / 2 - 0.3, s ? z0 - 1.3 : z0 + 3.7, s ? z0 - 0.95 : z0 + 4.05); }
      for (const t of luft > 12 ? [-luft / 4, 0, luft / 4] : [0]) for (let u = u0 + 6; u < u1 - 7; u += t ? 6 : 3.1) if (mische(u * 13 + m + t) > 0.12) leg(m + t - 0.06, m + t + 0.06, u, u + (t ? 2.4 : 3));
    }
  }
}
