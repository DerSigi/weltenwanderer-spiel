// Sichtbare Strecke im Surf-Parcours: baut die nächsten Stücke vor dem Spieler und wirft die hinter ihm weg.
// Rampen aus Sichtbeton mit Stahlkanten, Leuchtband am First und Leuchtstrichen auf den Schrägen, an denen man das Tempo sieht.
import * as THREE from 'three';
import { toon } from '../world/materials.js';
import { punkt, SPERRE } from './surfStrecke.js';

const VOR = 9, ZURUECK = 2, ETAPPEN = [0xf0903c, 0x4fb4d8, 0xe0c14a, 0xa88be0], LEICHT = ETAPPEN.length, SCHWER = LEICHT + 1;
const FARBEN = [...ETAPPEN, 0x3fd06a, 0xf0382c]; // hinten: Grün und Rot nur für die beiden Wege einer Gabelung
/** Sammelt Vierecke, Punkte relativ zum Anfang des Stücks. */
class Netz {
  constructor() { this.p = []; this.n = []; }
  viereck(a, b, c, d) { // gegen den Uhrzeigersinn von außen
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2]; let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    for (const q of [a, b, c, a, c, d]) { this.p.push(q[0], q[1], q[2]); this.n.push(nx, ny, nz); }
  }
  mesh(mat, schatten) {
    if (!this.p.length) return null; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(this.p.length / 3 * 2), 2));
    const m = new THREE.Mesh(g, mat); m.castShadow = schatten; m.receiveShadow = schatten; return m;
  }
}
export function createSurfWelt(scene, strecke) {
  const gruppe = new THREE.Group(); gruppe.name = 'Surf'; scene.add(gruppe); const da = new Map();
  const beton = toon(0x8e8f8d, { surf: 'beton', kachel: 0.3, roughness: 0.7 }), dunkel = toon(0x3c4046, { surf: 'beton', kachel: 0.3, roughness: 0.6 }), stahl = toon(0x5d646a, { metalness: 0.85, roughness: 0.38 });
  const glut = FARBEN.map(f => new THREE.MeshStandardMaterial({ color: 0x111111, emissive: f, emissiveIntensity: 2.6, roughness: 0.6 })), zeit = { value: 0 };
  const feld = FARBEN.map(f => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { f: { value: new THREE.Color(f) }, t: zeit },
    vertexShader: 'varying vec2 q; void main(){ q=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }', fragmentShader: 'uniform vec3 f; uniform float t; varying vec2 q; void main(){ float r=max(abs(q.x-.5),abs(q.y-.5))*2.0, w=.5+.5*sin(r*26.0-t*7.0); gl_FragColor=vec4(f*(.05+.16*w*r*r+.5*smoothstep(.93,1.0,r)),1.0); }' }));
  const p = {};
  function bauen(e) {
    const g = new THREE.Group(), koerper = new Netz(), boden = new Netz(), kante = new Netz(), licht = new Netz(), farbe = e.schwer == null ? e.etappe % ETAPPEN.length : e.schwer ? SCHWER : LEICHT; g.position.set(e.x, e.y, e.z);
    /** Punkt bei s, u quer und v über dem Bogen, relativ zum Stück */
    const P = (s, u, v) => { punkt(e, s, p); return [p.x - e.x + Math.cos(p.yaw) * u, p.y - e.y + v, p.z - e.z - Math.sin(p.yaw) * u]; };
    // Band zwischen zwei Querschnittspunkten von s0 bis s1. Von links nach rechts angegeben zeigt es nach oben.
    const band = (n, s0, s1, u0, v0, u1, v1) => { const k = Math.max(1, Math.ceil((s1 - s0) / 2.5)); for (let i = 0; i < k; i++) { const a = s0 + (s1 - s0) * i / k, b = s0 + (s1 - s0) * (i + 1) / k; n.viereck(P(a, u0, v0), P(a, u1, v1), P(b, u1, v1), P(b, u0, v0)); } };
    const deckel = (n, s, l, vorn) => { for (let i = 1; i < l.length - 1; i++) { const q = [l[0], l[i], l[i + 1]].map(([u, v]) => P(s, u, v)); n.viereck(...(vorn ? [q[0], q[1], q[2], q[2]] : [q[0], q[2], q[1], q[1]])); } }; // Stirnflächen
    /** Sperre quer über die Rampe: oben eine Blende um den First, unten ein Riegel auf der unteren Hälfte. Rot leuchtet die Kante, an der man vorbeimuss. */
    const sperre = (e, voll, sei) => {
      const { h, w, steil } = e, s0 = e.sperre.s - SPERRE.dick, s1 = e.sperre.s + SPERRE.dick, oben = e.sperre.art === 'oben', f = oben ? SPERRE.oben : SPERRE.unten, v = -h * f, u = w * f, warn = new Netz(), rand = new Netz();
      for (const o of [-1, 1]) {
        if (!voll && o !== sei) continue;
        const ecken = (oben ? [[0, 0], [u, v], [w + 0.6, v], [w + 0.6, 3.5], [0, 3.5]] : [[u, v], [w + 1.2, v], [w + 1.2, -h], [w, -h]]).map(([a, b]) => [o * a, b]); if (o < 0) ecken.reverse();
        deckel(warn, s0, ecken, true); deckel(warn, s1, ecken, false);
        const a = Math.min(o * u, o * (w + (oben ? 0.6 : 1.2))), b = Math.max(o * u, o * (w + (oben ? 0.6 : 1.2))), d = oben ? -0.04 : 0.04;
        band(rand, s0 - 0.02, s1 + 0.02, a, v + d, b, v + d); for (const [s, vorn] of [[s0 - 0.03, true], [s1 + 0.03, false]]) deckel(rand, s, [[a, v - 0.18], [b, v - 0.18], [b, v + 0.18], [a, v + 0.18]], vorn);
      }
      for (const m of [warn.mesh(dunkel, true), rand.mesh(glut[SCHWER], false)]) if (m) g.add(m);
    };
    if (e.art === 'rampe') {
      const { L, h, w, steil } = e, voll = !e.halb, sei = e.seite, x = 0.14, d = 0.012;
      const schraege = (o) => { // o = +1 rechte, -1 linke Seite
        const B = (n, s0, s1, u0, u1, auf = 0) => o > 0 ? band(n, s0, s1, u0, -u0 * steil + auf, u1, -u1 * steil + auf) : band(n, s0, s1, -u1, -u1 * steil + auf, -u0, -u0 * steil + auf);
        B(koerper, 0, L, x, w); B(kante, 0, L, w - 0.28, w, 0.03);
        for (let s = 5; s < L - 1; s += 10) { B(licht, s, s + 0.22, w * 0.18, w * 0.86, d * 3); B(kante, s + 4.9, s + 5.05, x, w - 0.28, d); } // Leuchtstrich, dazwischen Fuge
        B(licht, 0, L, x + 0.02, x + 0.12, d * 2);
      };
      if (voll || sei > 0) schraege(1); if (voll || sei < 0) schraege(-1);
      if (e.sperre) sperre(e, voll, sei);
      const li = voll || sei < 0 ? -w : -0.3, re = voll || sei > 0 ? w : 0.3; band(kante, 0, L, -x, -x * steil + 0.02, x, -x * steil + 0.02);
      band(boden, 0, L, re, -h, li, -h); if (!voll) { if (sei > 0) band(boden, 0, L, li, -h, -x, -x * steil); else band(boden, 0, L, x, -x * steil, re, -h); }
      const stirn = [[li, -h], [re, -h], [x, -x * steil], [-x, -x * steil]]; deckel(boden, 0, stirn, true); deckel(boden, L, stirn, false);
      band(kante, 0, L, 0.5, -h - 1.1, -0.5, -h - 1.1); band(kante, 0, L, -0.5, -h - 1.1, -0.5, -h); band(kante, 0, L, 0.5, -h, 0.5, -h - 1.1); // Tragbalken
    } else {
      for (const [a, b, w] of e.teile) {
        band(koerper, a, b, -w, 0, w, 0); band(boden, a, b, w, -0.9, -w, -0.9); for (const o of [-1, 1]) { if (o > 0) band(kante, a, b, w, 0, w, -0.9); else band(kante, a, b, -w, -0.9, -w, 0); band(licht, a, b, o > 0 ? w - 0.2 : -w + 0.08, 0.012, o > 0 ? w - 0.08 : -w + 0.2, 0.012); }
        const q = [[-w, -0.9], [w, -0.9], [w, 0], [-w, 0]]; deckel(kante, a, q, true); deckel(kante, b, q, false); band(licht, a + 0.08, a + 0.22, -w, 0.013, w, 0.013); band(licht, b - 0.4, b - 0.15, -w, 0.013, w, 0.013);
        for (let s = a + 4; s < b - 3; s += 4) { const v = 0.014, n = 0.8; licht.viereck(P(s, -n, v), P(s + 0.8, 0, v), P(s + 1.05, 0, v), P(s + 0.25, -n, v)); licht.viereck(P(s + 0.8, 0, v), P(s, n, v), P(s + 0.25, n, v), P(s + 1.05, 0, v)); } // Pfeile in Laufrichtung
      }
      // Schubtor
      const L = e.L, b = e.teile.at(-1)[2], H = 6, r = 0.35; for (const o of [-1, 1]) { const u0 = o > 0 ? b : -b - r * 2, u1 = u0 + r * 2; for (const [s, vorn] of [[L - 0.9, true], [L - 0.2, false]]) deckel(kante, s, [[u0, -0.9], [u1, -0.9], [u1, H], [u0, H]], vorn); for (const [u, a, c] of [[u0, -0.9, H], [u1, H, -0.9]]) kante.viereck(P(L - 0.9, u, a), P(L - 0.9, u, c), P(L - 0.2, u, c), P(L - 0.2, u, a)); const m = o > 0 ? u0 : u1; licht.viereck(P(L - 0.92, m - 0.06, 0), P(L - 0.92, m + 0.06, 0), P(L - 0.92, m + 0.06, H), P(L - 0.92, m - 0.06, H)); }
      const q = [[-b - r * 2, H], [b + r * 2, H], [b + r * 2, H + 0.8], [-b - r * 2, H + 0.8]]; deckel(kante, L - 0.9, q, true); deckel(kante, L - 0.2, q, false); band(kante, L - 0.9, L - 0.2, q[1][0], H, q[0][0], H); band(kante, L - 0.9, L - 0.2, q[0][0], H + 0.8, q[1][0], H + 0.8); licht.viereck(P(L - 0.92, -b, H + 0.3), P(L - 0.92, b, H + 0.3), P(L - 0.92, b, H + 0.5), P(L - 0.92, -b, H + 0.5));
      // Torfeld, an einer Gabelung zwei halbe in den Farben der Wege
      const torfeld = (u, breit, nr) => { const f = new THREE.Mesh(new THREE.PlaneGeometry(breit, H), feld[nr]); f.position.set(...P(L - 0.5, u, H / 2)); f.rotation.y = e.yaw + e.k * L; f.renderOrder = 4; f.userData.optik = true; g.add(f); };
      if (e.tore) { for (const o of [-1, 1]) { const nr = (o > 0) === e.schwerRechts ? SCHWER : LEICHT, n = new Netz(), q = [[o * b / 2 - b / 2 + 0.3, H + 0.9], [o * b / 2 + b / 2 - 0.3, H + 0.9], [o * b / 2 + b / 2 - 0.3, H + 2.1], [o * b / 2 - b / 2 + 0.3, H + 2.1]]; torfeld(o * b / 2, b - 0.3, nr); deckel(n, L - 0.95, q, true); deckel(n, L - 0.15, q, false); g.add(n.mesh(glut[nr], false)); } /* darüber je ein Leuchtschild in der Wegfarbe */ const s = L - 0.9, m = [[-0.15, -0.9], [0.15, -0.9], [0.15, H], [-0.15, H]]; deckel(kante, s, m, true); deckel(kante, L - 0.2, m, false); }
      else torfeld(0, b * 2, e.schwer == null ? e.naechste % ETAPPEN.length : farbe);
    }
    for (const m of [koerper.mesh(beton, true), boden.mesh(dunkel, true), kante.mesh(stahl, true), licht.mesh(glut[farbe], false)]) if (m) g.add(m);
    return g;
  }
  const weg = (g) => { g.removeFromParent(); g.traverse(o => o.geometry?.dispose()); };
  return {
    gruppe,
    /** i = Stück, auf dem man gerade ist. Je Aufruf entsteht höchstens ein neues, damit nichts ruckelt; alle = sofort alle. */
    update(i, t, alle = false) {
      zeit.value = t; for (const [n, g] of da) if (n < i - ZURUECK || n > i + VOR + 1) { weg(g); da.delete(n); }
      for (let n = Math.max(0, i - ZURUECK); n <= i + VOR; n++) if (!da.has(n)) { const e = strecke.stueck(n), g = new THREE.Group(); g.add(bauen(e)); if (e.anders) g.add(bauen(e.anders)); gruppe.add(g); da.set(n, g); if (!alle) break; }
    },
    leeren() { for (const g of da.values()) weg(g); da.clear(); gruppe.removeFromParent(); for (const m of [...glut, ...feld]) m.dispose(); },
  };
}
