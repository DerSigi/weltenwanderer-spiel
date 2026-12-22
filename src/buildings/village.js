import { bevel } from '../modelDetails.js';
import { sammler, requisiten, verwandt, PUTZ, LADEN, ROST, ETERNIT, LEINEN, TARN } from './baukasten.js';
import { courses, shell } from './craft.js';
// Bergdorf: Wohnhaus, Gasthaus, Marktstand, Brunnen.
// Fachwerk/Holz auf Steinsockel, steile Dächer, eigenes Design.

const GLASS = 0x46627a;
const LAMP = 0xffc45e;
const PUMPKIN = 0xe0892f;
const APPLE = 0xc8423a;
const PINK = 0xe58fb0;

// ---------------------------------------------------------------------------
// Baukasten: sammelt Teile pro Farbe und fasst sie zu wenigen Meshes zusammen.
// ---------------------------------------------------------------------------
function builder(ctx) {
  const { THREE, toon, mesh, palette: P } = ctx, S = sammler(ctx), leucht = [];
  const stack = [new THREE.Matrix4()];
  const e = new THREE.Euler(0, 0, 0, 'YXZ');
  const q = new THREE.Quaternion();
  const mat = (p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1]) => {
    e.set(r[0] || 0, r[1] || 0, r[2] || 0, 'YXZ');
    q.setFromEuler(e);
    return new THREE.Matrix4().compose(new THREE.Vector3(p[0], p[1], p[2]), q.clone(), new THREE.Vector3(s[0], s[1], s[2]));
  };
  const top = () => stack[stack.length - 1];
  const B = {
    THREE, P, S,
    shade: (hex, f) => verwandt(new THREE.Color(hex).multiplyScalar(f).getHex(), hex),
    put(geo, color, p, r, s, opts) {
      geo.applyMatrix4(top().clone().multiply(mat(p, r, s)));
      if (opts) leucht.push([color, opts, geo.toNonIndexed()]); else S.add(color, geo);
    },
    at(p, r, fn) { stack.push(top().clone().multiply(mat(p, r))); fn(); stack.pop(); },
    box(w, h, d, c, p, r, opts) { B.put(new THREE.BoxGeometry(w, h, d), c, p, r, undefined, opts); },
    cyl(rt, rb, h, c, p, r, seg = 8, opts) { B.put(new THREE.CylinderGeometry(rt, rb, h, seg), c, p, r, undefined, opts); },
    sph(rad, c, p, s, seg = 6, opts) { B.put(new THREE.SphereGeometry(rad, seg + 2, seg), c, p, undefined, s, opts); },
    // Balken in der lokalen XY-Ebene von (x1,y1) nach (x2,y2)
    beam(x1, y1, x2, y2, th, dep, c, z = 0) {
      const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy);
      B.box(len + th * 0.6, th, dep, c, [(x1 + x2) / 2, (y1 + y2) / 2, z], [0, 0, Math.atan2(dy, dx)]);
    },
    finish(group) {
      if (leucht.length) {
        const [color, opts] = leucht[0], geos = leucht.map(l => l[2]);
        let n = 0; for (const g of geos) n += g.attributes.position.count;
        const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3);
        let o = 0;
        for (const g of geos) {
          pos.set(g.attributes.position.array, o * 3);
          nor.set(g.attributes.normal.array, o * 3);
          o += g.attributes.position.count;
        }
        const bg = new THREE.BufferGeometry();
        bg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
        bg.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
        bg.computeBoundingSphere();
        group.add(mesh(bg, toon(color, opts)));
      }
      return S.fertig(group);
    },
  };
  return B;
}

// ---------------------------------------------------------------------------
// Bauteile
// ---------------------------------------------------------------------------

// Satteldach, First entlang lokaler X-Achse.
function gableRoof(B, { W, D, H, pitch, ohS = 0.6, ohG = 0.45, t = 0.22, color, gables = true, gableColor, timber = true, rows = true }) {
  const { THREE, P } = B;
  const rise = (D / 2) * Math.tan(pitch);
  const L = (D / 2 + ohS) / Math.cos(pitch);
  const Wr = W + 2 * ohG;
  const dark = B.shade(color, 0.72);
  for (const side of [0, Math.PI]) {
    B.at([0, H + rise, 0], [pitch, side, 0], () => {
      B.box(Wr, t, L + 0.12, color, [0, t / 2, L / 2 - 0.06]);
      B.S.als('fein', () => courses(THREE, Wr, L, rows ? .36 : .23, rows ? .38 : .55, color, (x,z,w,h,c) => {
        B.box(w,.052,h+.02,c,[x,t+.023,z],[-.074,0,0]);
      }));
      for (const sx of [-1, 1]) B.box(0.12, t + 0.2, L + 0.14, P.woodDark, [sx * (Wr / 2 + 0.05), t / 2 - 0.08, L / 2 - 0.05]);
      B.box(Wr + 0.2, t + 0.12, 0.12, P.woodDark, [0, t / 2 - 0.04, L + 0.04]);
    });
  }
  // Firstkappe
  B.box(Wr + 0.24, 0.3, 0.3, dark, [0, H + rise + t / Math.cos(pitch) - 0.02, 0], [Math.PI / 4, 0, 0]);
  if (gables) {
    const sh = new THREE.Shape([new THREE.Vector2(-D / 2, 0), new THREE.Vector2(D / 2, 0), new THREE.Vector2(0, rise)]);
    for (const sx of [-1, 1]) {
      const tri = new THREE.ExtrudeGeometry(sh, { depth: 0.3, bevelEnabled: false });
      tri.translate(0, 0, -0.3);
      B.at([sx * W / 2, H, 0], [0, sx * Math.PI / 2, 0], () => {
        B.put(tri, gableColor ?? P.plaster);
        if (timber) {
          const th = 0.16, z = 0.03, c = P.woodDark;
          B.box(D, th, 0.1, c, [0, th / 2, z]);
          B.box(th, rise - 0.1, 0.1, c, [0, rise / 2 - 0.05, z]);
          const cy = rise * 0.42, cx = (D / 2) * (1 - 0.42);
          B.box(cx * 2, th, 0.1, c, [0, cy, z]);
          B.beam(-D / 2 + 0.2, 0.1, -0.15, cy, th, 0.1, c, z);
          B.beam(D / 2 - 0.2, 0.1, 0.15, cy, th, 0.1, c, z);
          // rundes Giebelfenster
          B.cyl(0.26, 0.26, 0.12, P.woodLight, [0, rise * 0.66, z], [Math.PI / 2, 0, 0], 10);
          B.cyl(0.19, 0.19, 0.14, GLASS, [0, rise * 0.66, z + 0.01], [Math.PI / 2, 0, 0], 10);
        }
      });
    }
  }
  return rise;
}

// Fensterladen-Fenster mit optionalem Blumenkasten (lokal, Wand bei z=0).
function windowUnit(B, rng, { x, y, w = 0.9, h = 1.1, shutter, flowers = false }) {
  const P = B.P, fz = 0.06;
  // ein Teil der Fenster ist mit Brettern vernagelt
  B.S.als('optik', () => { if (B.S.z() < 0.28) for (let i = 0; i < 4; i++) if (B.S.z() < 0.85) B.box(w + 0.3 + B.S.z() * 0.15, h * 0.17, 0.026, i % 2 ? P.woodLight : P.wood, [x + (B.S.z() - 0.5) * 0.08, y - h * 0.36 + i * h * 0.24, 0.15 + i * 0.004], [0, 0, (B.S.z() - 0.5) * 0.2]); });
  B.box(w, h, 0.08, GLASS, [x, y, 0.02]);
  B.box(w + 0.2, 0.12, 0.14, P.woodLight, [x, y + h / 2 + 0.03, fz]);
  B.box(w + 0.3, 0.1, 0.22, P.woodLight, [x, y - h / 2 - 0.03, 0.09]);
  B.box(0.1, h, 0.12, P.woodLight, [x - w / 2 - 0.03, y, fz]);
  B.box(0.1, h, 0.12, P.woodLight, [x + w / 2 + 0.03, y, fz]);
  B.box(0.06, h, 0.1, P.woodLight, [x, y, fz]);
  B.box(w, 0.06, 0.1, P.woodLight, [x, y + h * 0.1, fz]);
  for(const s of [-1,1]) {
    B.box(.025,h,.052,P.woodLight,[x+s*w*.25,y,.077]);
    B.box(w+.13,.029,.045,P.woodDark,[x,y+s*h*.49,.125]);
  }
  if (shutter != null) {
    const sw = w / 2 + 0.04, sd = B.shade(shutter, 0.75);
    for (const sx of [-1, 1]) {
      const cx = x + sx * (w / 2 + 0.1 + sw / 2);
      B.box(sw, h + 0.06, 0.07, shutter, [cx, y, 0.04]);
      B.box(sw + 0.02, 0.09, 0.1, sd, [cx, y + h * 0.3, 0.06]);
      B.box(sw + 0.02, 0.09, 0.1, sd, [cx, y - h * 0.3, 0.06]);
    }
  }
  if (flowers) {
    const by = y - h / 2 - 0.28;
    B.box(w + 0.3, 0.28, 0.3, P.woodDark, [x, by, 0.2]);
    B.box(0.08, 0.25, 0.08, P.woodDark, [x - w / 2 + 0.05, by - 0.25, 0.1], [0.6, 0, 0]);
    B.box(0.08, 0.25, 0.08, P.woodDark, [x + w / 2 - 0.05, by - 0.25, 0.1], [0.6, 0, 0]);
    // verdorrte Kästen: die alten Blüten bleiben nur als Kollision
    B.S.als('nur', () => {
    const n = Math.round((w + 0.2) / 0.2);
    const cols = [P.cloth, P.gold, PINK, P.plaster, P.cloth];
    for (let i = 0; i < n; i++) {
      const fx = x - (w + 0.1) / 2 + (i + 0.5) * ((w + 0.1) / n);
      B.sph(0.13, i % 2 ? P.leafDark : P.leaf, [fx, by + 0.17, 0.2 + (i % 2) * 0.05], [1, 0.8, 1], 4);
      if (i % 2 === 0 || rng() < 0.5) B.sph(0.075, cols[Math.floor(rng() * cols.length)], [fx + 0.03, by + 0.3, 0.27], undefined, 4);
    }
    });
    B.S.als('optik', () => { B.box(w + 0.22, 0.02, 0.24, P.dirt, [x, by + 0.145, 0.2]); for (let i = 0; i < 4; i++) B.at([x + (i - 1.5) * w * 0.25, by + 0.15, 0.2], [0, 0, 0], () => { for (let k = 0; k < 4; k++) B.put(new B.THREE.ConeGeometry(0.009, 0.2 + B.S.z() * 0.22, 3).translate(0, 0.12, 0), 0x59503a, [(B.S.z() - 0.5) * 0.1, 0, 0], [(B.S.z() - 0.5) * 1.3, 0, (B.S.z() - 0.5) * 1.3]); }); });
  }
}

// Holztür mit Rahmen, Beschlägen und Knauf.
function doorUnit(B, { x, y = 0, w = 1.1, h = 2.2, color, arch = false, open = false }) {
  const P = B.P, c = color ?? P.wood;
  // open: nur der Rahmen, das bewegliche Blatt steht in userData.tueren (world/tueren.js)
  if (!open) B.at([x-w/2,y,0],[0,0,0],()=>{
    const x=w/2, y=0;
    B.box(w,h-y,.1,c,[x,(y+h)/2,.02]);
    const n = 4;
    for (let i = 1; i < n; i++) B.box(0.025, h - 2*y - 0.05, 0.12, B.shade(c, 0.7), [x - w / 2 + (i * w) / n, y + h / 2, 0.03]);
    for (const hy of [0.3, h - 0.35]) B.box(w * 0.55, 0.07, 0.13, P.metal, [x - w * 0.2, y + hy, 0.05]);
    B.sph(0.06, P.gold, [x + w * 0.32, y + h * 0.48, 0.12], undefined, 4);
  });
  if (arch) {
    B.put(new B.THREE.CylinderGeometry(w / 2, w / 2, 0.1, 10, 1, false, -Math.PI / 2, Math.PI), c, [x, y + h, 0.02], [-Math.PI / 2, 0, 0]);
    B.put(new B.THREE.TorusGeometry(w / 2 + 0.08, 0.1, 4, 10, Math.PI), P.woodDark, [x, y + h, 0.06]);
  } else {
    B.box(w + 0.3, 0.18, 0.18, P.woodDark, [x, y + h + 0.09, 0.07]);
  }
  B.box(0.14, h + (arch ? 0 : 0.05), 0.16, P.woodDark, [x - w / 2 - 0.07, y + h / 2, 0.06]);
  B.box(0.14, h + (arch ? 0 : 0.05), 0.16, P.woodDark, [x + w / 2 + 0.07, y + h / 2, 0.06]);

}

// Fachwerkfassade (lokal: Wand in XY-Ebene, Außenseite +Z, Wand bei z=0).
function timberFacade(B, { len, y0, y1, openings = [], c, cross = true }) {
  const th = 0.17, z = 0.045, d = 0.15;
  const door = openings.find(o=>o.bottom === undefined);
  if (!door) B.box(len+.05, th, d, c, [0,y0+th/2,z]);
  else for(const s of [-1,1]) {
    const span=len/2-door.w/2-s*door.x;
    B.box(span,th,d,c,[s*(len-span)/2,y0+th/2,z]);
  }
  B.box(len + 0.05, th, d, c, [0, y1 - th / 2, z]);
  const posts = [-len / 2 + th / 2, len / 2 - th / 2];
  for (const o of openings) { posts.push(o.x - o.w / 2 - 0.18); posts.push(o.x + o.w / 2 + 0.18); }
  posts.sort((a, b) => a - b);
  const clean = [];
  for (const p of posts) if (!clean.length || p - clean[clean.length - 1] > 0.3) clean.push(p);
  for (const p of clean) {
    B.put(bevel(B.THREE,th,y1-y0,d,.012),c,[p,(y0+y1)/2,z],[0,0,.009*Math.sin(4*p)]);
    for(const y of [y0+.14,y1-.14]) B.cyl(.024,.024,.036,B.P.woodLight,[p,y,z+d/2],[Math.PI/2,0,0]);
  }
  for (let i = 0; i < clean.length - 1; i++) {
    const a = clean[i], b = clean[i + 1];
    const inside = openings.some((o) => o.x > a && o.x < b);
    if (inside) {
      for (const o of openings) if (o.x > a && o.x < b) {
        if (o.top !== undefined && o.top < y1 - 0.4) B.box(b - a, th, d, c, [(a + b) / 2, o.top + 0.12, z]);
        if (o.bottom !== undefined && o.bottom > y0 + 0.4) B.box(b - a, th, d, c, [(a + b) / 2, o.bottom - 0.12, z]);
      }
      continue;
    }
    if (b - a < 0.5) continue;
    const m = (y0 + y1) / 2;
    B.box(b - a, th * 0.9, d, c, [(a + b) / 2, m, z]);
    if (cross && b - a > 1.0) {
      B.beam(a + 0.05, y0 + 0.1, b - 0.05, m - 0.05, th * 0.85, d, c, z);
      B.beam(a + 0.05, m - 0.05, b - 0.05, y0 + 0.1, th * 0.85, d, c, z);
      B.beam(a + 0.05, m + 0.05, b - 0.05, y1 - 0.1, th * 0.85, d, c, z);
      B.beam(a + 0.05, y1 - 0.1, b - 0.05, m + 0.05, th * 0.85, d, c, z);
    } else {
      B.beam(a + 0.05, y0 + 0.1, b - 0.05, y1 - 0.1, th * 0.85, d, c, z);
    }
  }
}

// Steinsockel mit vorstehenden Bruchsteinen.
function stonePlinth(B, rng, { W, D, h, y = -1 }) {
  const P = B.P;
  B.box(W, h - y, D, P.stone, [0, (h + y) / 2, 0]);
  B.box(W + 0.08, 0.1, D + 0.08, P.stoneDark, [0, h - 0.02, 0]);
  for (const [len, face] of [[W, 'z'], [D, 'x']]) {
    for (const s of [-1, 1]) {
      B.S.als('fein', () => courses(B.THREE,len,h+.08,.54,.24,0x948679,(x,dy,w,bh,c)=>{
        const shift=(rng()-.5)*.02;
        const at=face==='z' ? [x,dy-.08,s*(D/2+.014)] : [s*(W/2+.014),dy-.08,x];
        B.put(bevel(B.THREE,w,bh,.08,.019),c,at,[0,face==='z'?0:Math.PI/2,shift]);
      }));
    }
  }
}

function barrel(B, p, s = 1) {
  const P = B.P;
  const prof = [];
  for (let i = 0; i <= 6; i++) { const t = i / 6; prof.push(new B.THREE.Vector2(0.3 * s * (0.86 + 0.14 * Math.sin(Math.PI * t)), 0.85 * s * t)); }
  prof.unshift(new B.THREE.Vector2(0, 0)); prof.push(new B.THREE.Vector2(0, 0.85 * s));
  B.put(new B.THREE.LatheGeometry(prof, 10), P.wood, p);
  for (const t of [0.15, 0.85]) B.cyl(0.29 * s, 0.29 * s, 0.06, P.metal, [p[0], p[1] + 0.85 * s * t, p[2]], undefined, 10);
  B.cyl(0.24 * s, 0.24 * s, 0.02, P.woodDark, [p[0], p[1] + 0.85 * s, p[2]], undefined, 10);
}

function crate(B, p, w = 0.6, h = 0.45, d = 0.45, ry = 0) {
  const P = B.P;
  B.at(p, [0, ry, 0], () => {
    B.box(w, h, d, P.woodLight, [0, h / 2, 0]);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) B.box(0.06, h + 0.02, 0.06, P.wood, [sx * (w / 2 - 0.02), h / 2, sz * (d / 2 - 0.02)]);
    B.box(w + 0.02, 0.06, d + 0.02, P.wood, [0, h - 0.04, 0]);
    B.box(w + 0.02, 0.05, d + 0.02, P.wood, [0, h * 0.4, 0]);
  });
}

function lantern(B, p) {
  const P = B.P;
  B.box(0.06, 0.06, 0.45, P.metal, [p[0], p[1] + 0.35, p[2] - 0.2]);
  B.box(0.24, 0.05, 0.24, P.metal, [p[0], p[1] - 0.2, p[2]]);
  B.box(0.18, 0.3, 0.18, LAMP, [p[0], p[1], p[2]], undefined, { emissive: LAMP, emissiveIntensity: 0.8 });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) B.box(0.03, 0.32, 0.03, P.metal, [p[0] + sx * 0.1, p[1], p[2] + sz * 0.1]);
  B.put(new B.THREE.ConeGeometry(0.2, 0.2, 4), P.metal, [p[0], p[1] + 0.25, p[2]], [0, Math.PI / 4, 0]);
  B.sph(0.04, P.metal, [p[0], p[1] + 0.37, p[2]], undefined, 4);
}

function bench(B, p, ry = 0, len = 1.6) {
  const P = B.P;
  B.at(p, [0, ry, 0], () => {
    B.box(len, 0.08, 0.4, P.woodLight, [0, 0.45, 0]);
    B.box(len, 0.3, 0.06, P.woodLight, [0, 0.8, -0.18], [-0.15, 0, 0]);
    for (const sx of [-1, 1]) {
      B.box(0.08, 0.45, 0.36, P.wood, [sx * (len / 2 - 0.12), 0.22, 0]);
      B.box(0.07, 0.5, 0.07, P.wood, [sx * (len / 2 - 0.12), 0.68, -0.19]);
    }
  });
}

function woodpile(B, p, ry, w = 1.6, rows = 4) {
  const P = B.P;
  B.at(p, [0, ry, 0], () => {
    for (let r = 0; r < rows; r++) {
      const n = Math.floor(w / 0.24) - (r % 2);
      for (let i = 0; i < n; i++) {
        const x = -w / 2 + 0.12 + i * 0.24 + (r % 2) * 0.12;
        B.cyl(0.11, 0.11, 0.5, i % 3 === 0 ? P.woodLight : P.wood, [x, 0.11 + r * 0.2, 0], [Math.PI / 2, 0, 0], 6);
      }
    }
  });
}

// ---------------------------------------------------------------------------
// Wohnhaus
// ---------------------------------------------------------------------------
export function buildCottage(ctx) {
  const { THREE, palette: P, rng } = ctx;
  const g = new THREE.Group();
  const B = builder(ctx);
  const roofCols = [P.roofRed, P.roofBlue, P.roofGreen, P.thatch];
  const roofColor = roofCols[Math.floor(rng() * roofCols.length)];
  const isThatch = roofColor === P.thatch;
  const shutterCols = LADEN;
  const shutter = shutterCols[Math.floor(rng() * shutterCols.length)];
  const side = rng() < 0.5 ? 1 : -1; // Spiegelung
  const annex = rng() < 0.6;

  const W = 6, D = 5, S = 0.75, H = 4.0;
  B.S.innen = [W / 2 - 0.2, D / 2 - 0.2, S, H]; B.S.tausch.set(P.plaster, PUTZ[Math.floor(B.S.z() * PUTZ.length)]);
  stonePlinth(B, rng, { W: W + 0.3, D: D + 0.3, h: S });


  const doorX = side * 0.7;
  shell(B.box,W,D,S,H,doorX,1.1,2.2,P.plaster);
  const winA = -side * 1.75, winB = side * 2.15;
  // Vorderseite
  B.at([0, 0, D / 2], [0, 0, 0], () => {
    timberFacade(B, {
      len: W, y0: S, y1: H, c: P.woodDark,
      openings: [
        { x: doorX, w: 1.1, top: S + 2.2 },
        { x: winA, w: 0.9, top: 2.95, bottom: 1.85 },
        { x: winB, w: 0.7, top: 2.95, bottom: 1.85 },
      ],
    });
    doorUnit(B, { x: doorX, y: S, w: 1.1, h: 2.2, open: true });
    windowUnit(B, rng, { x: winA, y: 2.4, w: 0.9, h: 1.0, shutter, flowers: true });
    windowUnit(B, rng, { x: winB, y: 2.4, w: 0.7, h: 1.0, shutter, flowers: true });
    // Stufen
    B.box(1.6, 0.5, 0.45, P.stoneDark, [doorX, 0.25, 0.37]);
    B.box(1.4, 0.25, 0.45, P.stone, [doorX, 0.125, 0.8]);
    bench(B, [winA, 0, 0.5], 0, 1.3);
    lantern(B, [doorX + side * -0.95, S + 2.1, 0.35]);
  });
  // Rückseite
  B.at([0, 0, -D / 2], [0, Math.PI, 0], () => {
    timberFacade(B, { len: W, y0: S, y1: H, c: P.woodDark, openings: [{ x: 0, w: 0.9, top: 2.95, bottom: 1.85 }] });
    windowUnit(B, rng, { x: 0, y: 2.4, w: 0.9, h: 1.0, shutter });
  });
  // Giebelseiten
  for (const sx of [-1, 1]) {
    B.at([sx * W / 2, 0, 0], [0, sx * Math.PI / 2, 0], () => {
      const ops = sx === side ? [] : [{ x: 0.4, w: 0.8, top: 2.95, bottom: 1.85 }];
      timberFacade(B, { len: D, y0: S, y1: H, c: P.woodDark, openings: ops });
      for (const o of ops) windowUnit(B, rng, { x: o.x, y: 2.4, w: 0.8, h: 1.0, shutter, flowers: true });
    });
  }

  const pitch = 0.95;
  const rise = gableRoof(B, { W, D, H, pitch: isThatch ? 0.9 : pitch, ohS: 0.5, ohG: 0.5, t: isThatch ? 0.42 : 0.22, color: roofColor, rows: !isThatch });

  // Schornstein auf der hinteren Dachfläche
  const chX = side * 1.9, chZ = -1.0;
  const roofY = H + rise - Math.abs(chZ) * Math.tan(pitch);
  const chTop = H + rise + 0.9;
  B.box(0.75, chTop - roofY + 0.6, 0.75, P.stone, [chX, (chTop + roofY - 0.6) / 2, chZ]);
  B.box(0.95, 0.14, 0.95, P.stoneDark, [chX, chTop, chZ]);
  B.box(0.8, 0.1, 0.8, P.stoneDark, [chX, chTop - 0.6, chZ]);
  B.box(0.25, 0.3, 0.6, P.rockDark, [chX, chTop + 0.2, chZ]);
  B.box(0.6, 0.12, 0.25, P.stoneDark, [chX, chTop + 0.4, chZ]);

  // Anbau / Schuppen oder Holzstapel
  if (annex) {
    const aw = 2.0, ad = 3.2, ax = side * (W / 2 + aw / 2), ah = 2.5;
    B.at([ax, 0, -0.4], [0, 0, 0], () => {
      B.box(aw, 0.4 + 1, ad, P.stoneDark, [0, -0.3, 0]);
      B.box(aw - 0.1, ah - 0.4, ad - 0.1, P.woodLight, [0, 0.4 + (ah - 0.4) / 2, 0]);
      for (let i = 0; i < 9; i++) B.box(0.04, ah - 0.4, 0.04, P.wood, [-aw / 2 + 0.15 + i * 0.22, 0.4 + (ah - 0.4) / 2, ad / 2 - 0.03]);
      for (const sz of [-1, 1]) B.box(0.14, ah - 0.4, 0.14, P.wood, [side * (aw / 2 - 0.05), 0.4 + (ah - 0.4) / 2, sz * (ad / 2 - 0.05)]);
      // Pultdach fällt nach außen
      const sl = 0.42;
      B.at([-side * aw / 2, ah + 0.55, 0], [0, side > 0 ? 0 : Math.PI, -sl], () => {
        B.box(aw + 0.9, 0.16, ad + 0.6, roofColor, [(aw + 0.9) / 2 - 0.1, 0, 0]);
        for (let i = 0; i < 4; i++) B.box(0.1, 0.06, ad + 0.62, B.shade(roofColor, 0.72), [0.4 + i * 0.6, 0.1, 0]);
      });
      // kleine Tür
      B.at([0, 0, ad / 2], [0, 0, 0], () => doorUnit(B, { x: 0, y: 0.4, w: 0.9, h: 1.8, color: P.wood }));
    });
    woodpile(B, [ax + side * 1.6, 0, -0.6], Math.PI / 2, 2.2, 4);
  } else {
    woodpile(B, [side * (W / 2 + 0.55), 0, -0.2], Math.PI / 2, 2.6, 5);
    B.box(1.3, 0.1, 3.0, roofColor, [side * (W / 2 + 0.6), 1.75, -0.2], [0, 0, -side * 0.4]);
    for (const z of [-1.55, 1.15]) B.box(0.1, 1.45, 0.1, P.wood, [side * (W / 2 + 1.05), 0.72, z]);
  }

  // Blumenbeet / Zaun vor dem Haus
  const fz = D / 2 + 1.5;
  for (let i = 0; i < 7; i++) {
    const x = -side * (0.1 + i * 0.45);
    B.box(0.09, 0.8, 0.09, P.woodLight, [x, 0.4, fz]);
    B.put(new THREE.ConeGeometry(0.07, 0.14, 4), P.woodLight, [x, 0.87, fz], [0, Math.PI / 4, 0]);
  }
  for (const y of [0.3, 0.62]) B.box(2.85, 0.07, 0.05, P.wood, [-side * (0.1 + 1.35), y, fz]);
  for (let i = 0; i < 6; i++) {
    const x = -side * (0.5 + i * 0.4 + rng() * 0.1), z = D / 2 + 1.05 + rng() * 0.2;
    B.S.als('nur', () => {
    B.sph(0.22, P.leaf, [x, 0.15, z], [1, 0.8, 1], 4);
    B.sph(0.08, [P.cloth, P.gold, PINK][i % 3], [x, 0.36, z + 0.05], undefined, 4);
    });
  }
  B.S.als('optik', () => {
    const R = requisiten(ctx, B.S), z = B.S.z, k = z(), B0 = S + 0.043; // Dielenboden
    for (let i = 0; i < 7; i++) R.duerr(-side * (0.4 + i * 0.4), 0, D / 2 + 1.15, 6, 0.45, 0.2);
    // innen: Dielen, Deckenbalken, zurückgelassener Hausrat (nur an den Wänden, Mitte bleibt frei)
    B.box(W - 0.46, 0.012, D - 0.46, P.wood, [0, S + 0.037, 0]);
    for (let i = 0; i < 5; i++) B.box(0.14, 0.16, D - 0.46, P.woodDark, [-2.3 + i * 1.15, H - 0.2, 0]);
    R.regal(-side * 2.55, B0, -1.2, side * Math.PI / 2, 1.3); R.matratze(side * 2.2, B0, -1.2, 0.06); R.tisch(-side * 1.2, B0, -1.85, 0.08, k < 0.5); R.stuhl(-side * 0.3, B0, -1.8, 2.2, k < 0.7); R.unrat(0, B0, 0, W - 1, D - 1, 18);
    if (k > 0.45) R.kiste(-side * 2.3, 1.5, 0.3, B0);
    // außen: Notdach-Bleche, Schutt, Sandsäcke
    const dach = (u, v) => { const zz = Math.abs(v); R.blech(u, H + rise - zz * Math.tan(isThatch ? 0.9 : pitch) + (isThatch ? 0.78 : 0.56), v, [v > 0 ? -Math.PI / 2 + (isThatch ? 0.9 : pitch) : Math.PI / 2 - (isThatch ? 0.9 : pitch) + Math.PI, 0, (z() - 0.5) * 0.12], 1.0, 1.7, z() < 0.5 ? ROST : 0x7c8285); };
    if (k < 0.6) { dach(-side * 1.6, 1.5); if (k < 0.3) dach(-side * 0.7, 1.7); }
    R.schutt(-side * (W / 2 + 0.75), -D / 2 + 0.4, 0.8);
    if (k > 0.35) R.sandsaecke(-side * 2.35, D / 2 + 0.42, 0, 1.2, 4);
    k < 0.5 ? R.fass(-side * (W / 2 + 0.5), 1.2) : (R.palette(-side * (W / 2 + 0.7), 1.0, 1.5, 3), R.kanister(-side * (W / 2 + 0.45), 0.2, 1.4));
  });

  B.finish(g);
  g.userData = { name: 'Wohnhaus', footprint: annex ? 6.5 : 5.5, rauch: [chX, chTop + 0.5, chZ], tueren: [{ x: doorX, y: S, z: D / 2 + 0.02, b: 1.1, h: 2.2 }] };
  return g;
}

// ---------------------------------------------------------------------------
// Gasthaus
// ---------------------------------------------------------------------------
export function buildInn(ctx) {
  const { THREE, palette: P, rng } = ctx;
  const g = new THREE.Group();
  const B = builder(ctx);
  const W = 10, D = 8, G = 3.4, J = 0.35, H = 6.5;
  const roofColor = rng() < 0.5 ? P.roofRed : P.roofBlue;
  const shutter = LADEN[0];

  // Erdgeschoss aus Stein
  B.box(W + 0.3, 1.3, D + 0.3, P.stoneDark, [0, -0.35, 0]);
  B.S.innen = [W / 2 - 0.2, D / 2 - 0.2, 0.3, G]; B.S.tausch.set(P.plaster, PUTZ[Math.floor(B.S.z() * PUTZ.length)]);
  shell(B.box,W,D,.3,G,0,1.5,2.2,P.stone);
  for (const side of [-1,1]) B.S.als('fein', () => courses(THREE,W-.9,2.88,.62,.32,0xc0b29e,(x,y,w,h,c)=>{
    if (side===1 && Math.abs(x)<.87+w/2) return;
    if (y<2 && y>.55 && (side>0 ? Math.abs(Math.abs(x)-3.1)<1.45 : [-3,0,3].some(a=>Math.abs(a-x)<.8))) return;
    B.put(bevel(THREE,w,h,.073),c,[x,.3+y,side*(D/2+.009)]);
  }));
  // Ecksteine (Quader)
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) for (let i = 0; i < 6; i++) {
    const big = i % 2 === 0;
    B.box(big ? 0.7 : 0.4, 0.45, big ? 0.4 : 0.7, P.stoneDark, [sx * (W / 2 - (big ? 0.3 : 0.15) + 0.04), 0.5 + i * 0.48, sz * (D / 2 - (big ? 0.15 : 0.3) + 0.04)]);
  }
  // Bruchsteine
  for (const s of [-1, 1]) for (let i = 0; i < 18; i++) {
    const x = -W / 2 + 1 + rng() * (W - 2), y = 0.5 + rng() * 2.6;
    if (s > 0 && Math.abs(x - 0) < 1.2) continue;
    B.box(0.3 + rng() * 0.4, 0.2, 0.06, rng() < 0.5 ? P.rock : P.stoneDark, [x, y, s * (D / 2 + 0.02)]);
  }
  // Holzgesims zwischen den Stockwerken + Balkenköpfe
  B.box(W + 0.3, 0.3, D + 2 * J + 0.1, P.woodDark, [0, G + 0.05, 0]);
  for (const s of [-1, 1]) for (let i = 0; i < 11; i++) B.box(0.22, 0.22, 0.3, P.wood, [-W / 2 + 0.4 + i * 0.92, G - 0.2, s * (D / 2 + J - 0.05)]);
  // Obergeschoss vorgekragt
  B.box(W, H - G - 0.2, D + 2 * J, P.plaster, [0, (H + G + 0.2) / 2, 0]);

  // Front: Erdgeschoss
  B.at([0, 0, D / 2], [0, 0, 0], () => {
    doorUnit(B, { x: 0, y: 0.3, w: 1.5, h: 2.2, open: true, arch: true, color: P.wood });
    B.box(2.4, 0.2, 0.9, P.stoneDark, [0, 0.1, 0.45]);
    B.box(2.0, 0.12, 0.5, P.stone, [0, 0.26, 0.3]);
    for (const x of [-3.2, 3.0]) {
      windowUnit(B, rng, { x: x - 0.6, y: 1.7, w: 0.9, h: 1.1, shutter, flowers: true });
      windowUnit(B, rng, { x: x + 0.6, y: 1.7, w: 0.9, h: 1.1, shutter, flowers: true });
      B.box(2.6, 0.22, 0.2, P.stoneDark, [x, 2.42, 0.06]);
    }
    lantern(B, [-1.25, 2.7, 0.38]);
    lantern(B, [1.25, 2.7, 0.38]);
    // Wirtshausschild am Ausleger
    const sx = -4.2;
    B.box(0.08, 0.08, 1.9, P.metal, [sx, 3.0, 0.95]);
    B.at([sx, 0, 0], [0, -Math.PI / 2, 0], () => B.beam(0.05, 2.35, 1.3, 2.98, 0.07, 0.07, P.metal, 0));
    B.box(0.12, 0.12, 0.12, P.metal, [sx, 3.0, 1.9]);
    for (const cz of [0.95, 1.75]) B.box(0.03, 0.25, 0.03, P.metal, [sx, 2.83, cz]);
    B.at([sx, 2.2, 1.35], [0, 0, 0], () => {
      B.box(0.09, 0.95, 1.15, P.woodDark, [0, 0, 0]);
      B.box(0.11, 0.8, 1.0, P.wood, [0, 0, 0]);
      for (const fx of [-1, 1]) {
        // Krug-Symbol
        B.box(0.06, 0.42, 0.3, P.gold, [fx * 0.07, -0.06, -0.06]);
        B.box(0.07, 0.06, 0.34, B.shade(P.gold, 0.75), [fx * 0.075, 0.08, -0.06]);
        B.box(0.07, 0.06, 0.34, B.shade(P.gold, 0.75), [fx * 0.075, -0.2, -0.06]);
        B.put(new THREE.TorusGeometry(0.12, 0.035, 4, 8, Math.PI), P.gold, [fx * 0.07, -0.06, 0.09], [0, Math.PI / 2, -Math.PI / 2]);
        for (let i = 0; i < 3; i++) B.sph(0.09, P.plaster, [fx * 0.08, 0.2 + (i % 2) * 0.03, -0.17 + i * 0.11], [0.5, 1, 1], 4);
        B.sph(0.05, P.cloth, [fx * 0.07, -0.27, 0.32], [0.5, 1, 1], 4);
      }
    });
    // Fässer und Bank
    barrel(B, [-1.6, 0, 0.6]);
    barrel(B, [-2.15, 0, 0.75], 0.9);
    barrel(B, [-1.85, 0.85, 0.65], 0.75);
    bench(B, [3.0, 0, 0.9], 0, 2.0);
  });
  // Rückseite & Seiten Erdgeschoss: Fenster
  B.at([0, 0, -D / 2], [0, Math.PI, 0], () => {
    for (const x of [-3, 0, 3]) windowUnit(B, rng, { x, y: 1.7, w: 0.9, h: 1.1, shutter });
  });
  for (const sx of [-1, 1]) B.at([sx * W / 2, 0, 0], [0, sx * Math.PI / 2, 0], () => {
    for (const x of [-1.8, 1.8]) windowUnit(B, rng, { x, y: 1.7, w: 0.9, h: 1.1, shutter });
    if (sx > 0) doorUnit(B, { x: 0, y: 0.2, w: 1.0, h: 2.1, color: P.woodDark });
  });

  // Obergeschoss Fachwerk
  const y0 = G + 0.2, y1 = H;
  const upWins = [-3.8, -1.6, 1.6, 3.8];
  B.at([0, 0, D / 2 + J], [0, 0, 0], () => {
    const ops = [{ x: 0, w: 1.0, top: y0 + 2.2 }, ...upWins.map((x) => ({ x, w: 0.85, top: y0 + 2.0, bottom: y0 + 0.9 }))];
    timberFacade(B, { len: W, y0, y1, c: P.woodDark, openings: ops });
    doorUnit(B, { x: 0, y: y0, w: 1.0, h: 2.1, color: P.woodLight });
    for (const x of upWins) windowUnit(B, rng, { x, y: y0 + 1.45, w: 0.85, h: 1.0, shutter, flowers: Math.abs(x) > 3 });
    // Balkon
    const bw = 4.6, bd = 1.2, by = y0 + 0.02;
    B.box(bw, 0.16, bd, P.wood, [0, by, bd / 2]);
    for (let i = 0; i < 6; i++) B.box(0.16, 0.2, bd + 0.1, P.woodDark, [-bw / 2 + 0.1 + i * ((bw - 0.2) / 5), by - 0.15, bd / 2]);
    for (const x of [-bw / 2 + 0.3, 0, bw / 2 - 0.3]) B.at([x, 0, 0], [0, -Math.PI / 2, 0], () => B.beam(0.05, by - 1.1, bd - 0.15, by - 0.1, 0.13, 0.13, P.woodDark, 0));
    // Geländer mit ausgesägten Brettern
    B.box(bw, 0.1, 0.14, P.woodDark, [0, by + 1.0, bd - 0.05]);
    B.box(bw, 0.08, 0.1, P.woodDark, [0, by + 0.18, bd - 0.05]);
    for (const sx of [-1, 1]) {
      B.box(0.12, 0.1, bd, P.woodDark, [sx * (bw / 2 - 0.05), by + 1.0, bd / 2]);
      B.box(0.12, 1.0, 0.12, P.woodDark, [sx * (bw / 2 - 0.05), by + 0.5, bd - 0.05]);
      for (let i = 0; i < 3; i++) B.box(0.14, 0.8, 0.05, P.woodLight, [sx * (bw / 2 - 0.05), by + 0.6, 0.25 + i * 0.3], [0, Math.PI / 2, 0]);
    }
    const n = 15;
    for (let i = 0; i < n; i++) {
      const x = -bw / 2 + 0.2 + i * ((bw - 0.4) / (n - 1));
      B.box(0.16, 0.78, 0.05, P.woodLight, [x, by + 0.6, bd - 0.05]);
    }
    // Blumenkästen am Geländer
    for (const x of [-1.4, 1.4]) {
      B.box(1.1, 0.22, 0.26, P.woodDark, [x, by + 0.95, bd + 0.12]);
      for (let i = 0; i < 5; i++) B.S.als('nur', () => {
        B.sph(0.12, P.leaf, [x - 0.44 + i * 0.22, by + 1.1, bd + 0.15], [1, 0.8, 1], 4);
        B.sph(0.065, [P.cloth, PINK, P.gold][i % 3], [x - 0.44 + i * 0.22, by + 1.2, bd + 0.22], undefined, 4);
      });
    }
  });
  B.at([0, 0, -D / 2 - J], [0, Math.PI, 0], () => {
    const ops = upWins.map((x) => ({ x, w: 0.85, top: y0 + 2.0, bottom: y0 + 0.9 }));
    timberFacade(B, { len: W, y0, y1, c: P.woodDark, openings: ops });
    for (const x of upWins) windowUnit(B, rng, { x, y: y0 + 1.45, w: 0.85, h: 1.0, shutter });
  });
  for (const sx of [-1, 1]) B.at([sx * W / 2, 0, 0], [0, sx * Math.PI / 2, 0], () => {
    const ops = [-2, 2].map((x) => ({ x, w: 0.85, top: y0 + 2.0, bottom: y0 + 0.9 }));
    timberFacade(B, { len: D + 2 * J, y0, y1, c: P.woodDark, openings: ops });
    for (const o of ops) windowUnit(B, rng, { x: o.x, y: y0 + 1.45, w: 0.85, h: 1.0, shutter, flowers: true });
  });

  // Dach
  const pitch = 0.86, Dr = D + 2 * J;
  const rise = gableRoof(B, { W, D: Dr, H, pitch, ohS: 0.6, ohG: 0.55, t: 0.26, color: roofColor });
  // Gaube vorne
  const dz = 2.3, dx = -2.6;
  const yR = H + rise - dz * Math.tan(pitch);
  B.box(1.8, 2.0, 2.2, P.plaster, [dx, yR + 0.35, dz - 1.0]);
  B.at([dx, 0, dz + 0.1], [0, 0, 0], () => {
    timberFacade(B, { len: 1.8, y0: yR - 0.6, y1: yR + 1.35, c: P.woodDark, openings: [{ x: 0, w: 0.8, top: yR + 1.1, bottom: yR }] });
    windowUnit(B, rng, { x: 0, y: yR + 0.55, w: 0.75, h: 0.85, shutter });
  });
  B.at([dx, 0, dz - 1.0], [0, Math.PI / 2, 0], () => {
    gableRoof(B, { W: 2.2, D: 1.8, H: yR + 1.35, pitch: 0.8, ohS: 0.25, ohG: 0.3, t: 0.18, color: roofColor, timber: false });
  });
  // Schornsteine
  for (const [cx, cz] of [[-3.6, -1.4], [3.4, -1.4]]) {
    const ry = H + rise - Math.abs(cz) * Math.tan(pitch), top = H + rise + 1.0;
    B.box(0.8, top - ry + 0.6, 0.8, P.stone, [cx, (top + ry - 0.6) / 2, cz]);
    B.box(1.0, 0.15, 1.0, P.stoneDark, [cx, top, cz]);
    B.box(0.85, 0.1, 0.85, P.stoneDark, [cx, top - 0.55, cz]);
    B.box(0.5, 0.25, 0.5, P.rockDark, [cx, top + 0.18, cz]);
  }

  B.S.als('optik', () => {
    const R = requisiten(ctx, B.S), f = 0.3;
    B.box(W - 0.46, 0.012, D - 0.46, P.wood, [0, f + 0.006, 0]);
    for (let i = 0; i < 8; i++) B.box(0.18, 0.2, D - 0.46, P.woodDark, [-4.2 + i * 1.2, G - 0.22, 0]);
    B.box(3.4, 1.05, 0.5, P.wood, [-2.6, f + 0.53, -2.9]); B.box(3.6, 0.06, 0.66, P.woodLight, [-2.6, f + 1.08, -2.9]); R.regal(-3.4, f, -3.58, 0, 1.6); R.regal(-1.7, f, -3.58, 0, 1.4);
    R.tisch(3.4, f, 2.2, 0.2); R.stuhl(4.2, f, 2.3, 4.4); R.stuhl(2.5, f, 2.6, 1.2, true); R.tisch(3.5, f, -2.6, 1.2, true); R.stuhl(2.4, f, -3.0, 0.7, true); R.matratze(-4.2, f, 1.6, 0.1); R.kiste(-4.3, 3.2, 1.5, f); R.unrat(0, f + 0.012, 0, 8.5, 6.5, 34); R.schutt(4.1, -0.4, 0.6);
    for (const s of [-1, 1]) R.sandsaecke(s * 3.1, D / 2 + 0.36, 0, 3, 3);
    R.sperre(-W / 2 - 0.9, 2.4, Math.PI / 2 + 0.08); R.sperre(-W / 2 - 0.85, -0.2, Math.PI / 2); R.fass(W / 2 + 0.55, -2.4); R.fass(W / 2 + 0.6, -3.05, 0x4e5342); R.palette(W / 2 + 0.9, 2.6, 1.5, 4); R.schutt(-4.2, -D / 2 - 0.8, 1.1); R.reifen(W / 2 + 0.6, -1.3, 3);
    R.kabel([-W / 2, H - 0.3, D / 2 + J + 0.06], [W / 2, H - 0.5, D / 2 + J + 0.06], 0.18);
  });

  B.finish(g);
  g.userData = { name: 'Gasthaus „Zum Goldenen Krug“', footprint: 8, rauch: [-3.6, H + rise + 1.4, -1.4], tueren: [{ x: 0, y: 0.3, z: D / 2 + 0.02, b: 1.5, h: 2.2, fluegel: 2 }] };
  return g;
}

// ---------------------------------------------------------------------------
// Marktstand
// ---------------------------------------------------------------------------
export function buildMarketStall(ctx) {
  const { THREE, palette: P, rng } = ctx;
  const g = new THREE.Group();
  const B = builder(ctx);
  const cloth = rng() < 0.5 ? P.cloth : P.clothBlue;
  const W = 3.2, D = 2.0, hf = 2.3, hb = 3.0;
  B.S.tausch.set(P.plaster, LEINEN); B.S.tausch.set(cloth, cloth === P.cloth ? TARN : 0x73694f); // verblichene Planen statt Marktstreifen

  // Pfosten
  for (const sx of [-1, 1]) {
    B.box(0.14, hf - 0.05, 0.14, P.wood, [sx * W / 2, (hf - 0.05) / 2, D / 2]);
    B.box(0.14, hb - 0.1, 0.14, P.wood, [sx * W / 2, (hb - 0.1) / 2, -D / 2]);
    B.box(0.1, 0.1, D, P.wood, [sx * W / 2, 1.9, 0]);
    B.cyl(0.07, 0.09, 0.06, P.rockDark, [sx * W / 2, 0.03, D / 2], undefined, 6);
  }
  // Theke
  B.box(W - 0.1, 0.9, 0.7, P.woodLight, [0, 0.45, D / 2 - 0.35]);
  B.box(W + 0.1, 0.08, 0.85, P.wood, [0, 0.94, D / 2 - 0.32]);
  for (let i = 0; i < 8; i++) B.box(0.04, 0.85, 0.04, P.wood, [-W / 2 + 0.2 + i * ((W - 0.4) / 7), 0.45, D / 2 + 0.01]);
  B.box(W - 0.1, 0.12, 0.05, P.wood, [0, 0.2, D / 2 + 0.02]);
  // Stoffbahn vorne an der Theke
  B.box(W - 0.4, 0.35, 0.04, cloth, [0, 0.72, D / 2 + 0.04]);
  B.box(W - 0.4, 0.05, 0.05, P.plaster, [0, 0.58, D / 2 + 0.05]);
  B.box(W - 0.4, 0.05, 0.05, P.plaster, [0, 0.86, D / 2 + 0.05]);
  // hinteres Regal
  B.box(W - 0.2, 0.06, 0.5, P.wood, [0, 1.0, -D / 2 + 0.3]);
  B.box(W - 0.2, 0.06, 0.4, P.wood, [0, 1.55, -D / 2 + 0.25]);
  B.box(W - 0.2, 1.7, 0.05, P.woodLight, [0, 0.85, -D / 2 - 0.03]);

  // Stoffdach, gestreift, schräg nach vorn
  const slope = Math.atan2(hb - hf, D);
  const L = Math.hypot(hb - hf, D) + 0.8;
  const n = 7, sw = (W + 0.5) / n;
  B.at([0, (hb + hf) / 2 + 0.08, 0], [slope, 0, 0], () => {
    for (let i = 0; i < n; i++) {
      const x = -(W + 0.5) / 2 + sw * (i + 0.5);
      B.box(sw, 0.05, L, i % 2 ? P.plaster : cloth, [x, 0.02 - (i % 2) * 0.0, 0.1]);
      // Volant
      B.at([x, 0, L / 2 + 0.12], [-slope, 0, 0], () => {
        B.box(sw, 0.14, 0.04, i % 2 ? P.plaster : cloth, [0, -0.07, 0]);
        B.put(new THREE.CylinderGeometry(sw / 2, sw / 2, 0.04, 8, 1, false, -Math.PI / 2, Math.PI), i % 2 ? P.plaster : cloth, [0, -0.14, 0], [Math.PI / 2, 0, 0], [1, 1, 0.45]);
      });
    }
    B.box(0.08, 0.08, L, P.wood, [0, -0.06, 0.1]);
  });
  // Seitenbahnen
  for (const sx of [-1, 1]) B.box(0.04, 0.3, D + 0.5, cloth, [sx * (W / 2 + 0.26), (hb + hf) / 2 - 0.05, 0.1], [slope, 0, 0]);

  B.S.als('nur', () => { // alte Auslage nur noch als Kollision
  // Waren: Apfelkiste und Kürbisse auf der Theke
  crate(B, [-0.85, 0.98, D / 2 - 0.35], 0.8, 0.25, 0.55, 0.05);
  for (let i = 0; i < 12; i++) B.sph(0.1, i % 4 === 0 ? P.leaf : APPLE, [-1.15 + (i % 4) * 0.2, 1.25 + Math.floor(i / 4) * 0.04, D / 2 - 0.5 + Math.floor(i / 4) * 0.15], undefined, 5);
  crate(B, [0.25, 0.98, D / 2 - 0.35], 0.7, 0.2, 0.5, -0.08);
  for (let i = 0; i < 8; i++) B.sph(0.1, P.gold, [0.0 + (i % 4) * 0.17, 1.22, D / 2 - 0.47 + Math.floor(i / 4) * 0.2], [1, 1.2, 1], 5);
  const pumpkin = (p, s) => {
    B.sph(0.26 * s, PUMPKIN, p, [1, 0.72, 1], 7);
    B.cyl(0.03 * s, 0.04 * s, 0.14 * s, P.leafDark, [p[0], p[1] + 0.2 * s, p[2]], [0.3, 0, 0.2], 5);
  };
  pumpkin([1.1, 1.13, D / 2 - 0.35], 0.75);
  // Regalwaren: Gläser und Brote
  for (let i = 0; i < 7; i++) B.cyl(0.07, 0.07, 0.18, i % 2 ? P.gold : APPLE, [-1.2 + i * 0.4, 1.67, -D / 2 + 0.25], undefined, 6);
  for (let i = 0; i < 5; i++) B.sph(0.15, P.woodLight, [-1.1 + i * 0.55, 1.1, -D / 2 + 0.32], [1.3, 0.6, 0.8], 5);
  // Hängende Bündel (Kräuter/Zwiebeln)
  for (let i = 0; i < 4; i++) {
    const x = -1.1 + i * 0.7;
    B.box(0.02, 0.3, 0.02, P.woodDark, [x, 2.1, -0.4]);
    B.sph(0.09, i % 2 ? P.leafDark : P.sand, [x, 1.92, -0.4], [1, 1.4, 1], 4);
  }
  // Boden: Kürbisse, Kisten, Fässer, Sack
  pumpkin([1.95, 0.18, 1.3], 1.0);
  pumpkin([2.35, 0.15, 0.75], 0.85);
  pumpkin([1.75, 0.13, 0.65], 0.7);
  crate(B, [-2.1, 0, 0.9], 0.6, 0.45, 0.45, 0.3);
  crate(B, [-2.05, 0.45, 0.85], 0.5, 0.35, 0.4, 0.1);
  for (let i = 0; i < 4; i++) B.sph(0.1, APPLE, [-2.18 + (i % 2) * 0.2, 0.86, 0.78 + Math.floor(i / 2) * 0.16], undefined, 5);
  barrel(B, [-2.2, 0, -0.4]);
  barrel(B, [2.25, 0, -0.5], 0.9);
  B.cyl(0.2, 0.2, 0.05, P.woodDark, [2.25, 0.79, -0.5], undefined, 8);
  B.sph(0.35, P.sand, [-2.0, 0.3, 0.15], [0.9, 1.1, 0.8], 6);
  B.cyl(0.07, 0.12, 0.1, P.sand, [-2.0, 0.7, 0.15], undefined, 6);
  });
  B.S.als('optik', () => {
    const R = requisiten(ctx, B.S), t = 0.98;
    crate(B, [-0.85, t, D / 2 - 0.35], 0.8, 0.25, 0.55, 0.05); R.kiste(0.3, D / 2 - 0.37, -0.08, t); R.kanister(1.1, D / 2 - 0.35, 0.3, t); R.kiste(-0.7, -D / 2 + 0.3, 0.05, 1.03);
    for (let i = 0; i < 6; i++) B.cyl(0.05, 0.05, 0.2, 0x4a4a3c, [-1.2 + i * 0.36, 1.68, -D / 2 + 0.25], [0, 0, i === 3 ? 1.57 : 0], 9);
    crate(B, [-2.1, 0, 0.9], 0.6, 0.45, 0.45, 0.3); crate(B, [-2.05, 0.45, 0.85], 0.5, 0.35, 0.4, 0.1); R.fass(-2.2, -0.4); R.fass(2.25, -0.5, 0x4e5342); R.sandsaecke(-2.0, 0.17, 0.2, 0.9, 3);
    R.reifen(1.95, 1.25, 2); R.kanister(2.4, 0.78, 0.8); R.kanister(1.85, 0.62, 0.2); R.sandsaecke(0, D / 2 + 0.3, 0, 2.6, 2);
  });
  // Preistafel
  B.box(0.5, 0.35, 0.04, P.rockDark, [0.9, 0.62, D / 2 + 0.06], [0, 0, 0.06]);
  B.box(0.42, 0.27, 0.05, 0x3a3a38, [0.9, 0.62, D / 2 + 0.06], [0, 0, 0.06]);

  B.finish(g);
  g.userData = { name: 'Marktstand', footprint: 3 };
  return g;
}

// ---------------------------------------------------------------------------
// Dorfbrunnen
// ---------------------------------------------------------------------------
export function buildWell(ctx) {
  const { THREE, palette: P, rng } = ctx;
  const g = new THREE.Group();
  const B = builder(ctx);
  const Ro = 1.1, Ri = 0.78, h = 0.95;

  // Pflaster
  B.cyl(1.75, 1.85, 0.6, P.stoneDark, [0, -0.25, 0], undefined, 10);
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 + 0.3;
    B.box(0.5, 0.06, 0.32, rng() < 0.5 ? P.stone : P.rock, [Math.cos(a) * 1.48, 0.06, Math.sin(a) * 1.48], [0, -a, 0]);
  }
  // Brunnenring
  const prof = [new THREE.Vector2(Ri, -0.3), new THREE.Vector2(Ro, -0.3), new THREE.Vector2(Ro, h), new THREE.Vector2(Ri, h), new THREE.Vector2(Ri, -0.3)];
  B.put(new THREE.LatheGeometry(prof, 14), P.stone);
  // Mauersteine
  for (let r = 0; r < 3; r++) for (let i = 0; i < 10; i++) {
    if (rng() < 0.25) continue;
    const a = ((i + (r % 2) * 0.5) / 10) * Math.PI * 2;
    B.box(0.5, 0.24, 0.08, r % 2 ? P.stoneDark : P.rock, [Math.cos(a) * (Ro + 0.02), 0.18 + r * 0.28, Math.sin(a) * (Ro + 0.02)], [0, Math.PI / 2 - a, 0]);
  }
  // Abdeckring
  const cap = [new THREE.Vector2(Ri - 0.05, h), new THREE.Vector2(Ro + 0.1, h), new THREE.Vector2(Ro + 0.1, h + 0.16), new THREE.Vector2(Ri - 0.05, h + 0.16), new THREE.Vector2(Ri - 0.05, h)];
  B.put(new THREE.LatheGeometry(cap, 14), P.stoneDark);
  // Wasser
  B.cyl(Ri, Ri, 0.05, P.water, [0, 0.35, 0], undefined, 14);

  // Holzgestell
  const ph = 2.55;
  for (const sx of [-1, 1]) {
    B.box(0.18, ph - h, 0.18, P.wood, [sx * Ro * 0.95, h + (ph - h) / 2, 0]);
  }
  // Streben
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) B.at([sx * Ro * 0.95, 0, 0], [0, Math.PI / 2, 0], () => B.beam(0, ph - 0.25, -sz * 0.55, ph - 0.7, 0.09, 0.09, P.woodDark, 0));
  // Welle mit Seil
  B.cyl(0.08, 0.08, 2 * Ro + 0.6, P.woodLight, [0.1, 1.85, 0], [0, 0, Math.PI / 2], 8);
  B.cyl(0.14, 0.14, 0.6, P.sand, [0, 1.85, 0], [0, 0, Math.PI / 2], 8);
  B.S.als('optik', () => { for (let i = 0; i < 15; i++) B.put(new THREE.TorusGeometry(0.141, 0.021, 5, 14), P.sand, [-0.29 + i * 0.041, 1.85, 0], [0, Math.PI / 2, 0]); });
  // Kurbel
  B.box(0.06, 0.5, 0.08, P.metal, [Ro + 0.42, 1.65, 0]);
  B.cyl(0.035, 0.035, 0.3, P.metal, [Ro + 0.55, 1.42, 0], [0, 0, Math.PI / 2], 6);
  B.cyl(0.05, 0.05, 0.22, P.woodDark, [Ro + 0.72, 1.42, 0], [0, 0, Math.PI / 2], 6);
  // Seil + Eimer
  B.cyl(0.02, 0.02, 0.55, P.sand, [0.05, 1.5, 0.14], undefined, 4);
  const bucket = (p, tilt = 0) => B.at(p, [0, 0, tilt], () => {
    B.cyl(0.2, 0.15, 0.3, P.wood, [0, 0, 0], undefined, 8);
    B.cyl(0.205, 0.205, 0.04, P.metal, [0, 0.1, 0], undefined, 8);
    B.cyl(0.165, 0.165, 0.04, P.metal, [0, -0.09, 0], undefined, 8);
    B.cyl(0.17, 0.17, 0.02, P.water, [0, 0.12, 0], undefined, 8);
    B.put(new THREE.TorusGeometry(0.2, 0.015, 3, 8, Math.PI), P.metal, [0, 0.13, 0]);
  });
  bucket([0.05, 1.07, 0.14]);
  bucket([1.45, 0.2, 0.9], 0);

  // Dach
  gableRoof(B, { W: 2 * Ro + 0.1, D: 1.2, H: ph, pitch: 0.7, ohS: 0.45, ohG: 0.3, t: 0.14, color: P.roofRed, gables: false });
  B.box(2 * Ro + 0.3, 0.12, 0.12, P.woodDark, [0, ph, 0]);
  B.box(0.12, 0.5, 0.12, P.woodDark, [0, ph + 0.25, 0]);
  B.at([0, ph, 0], [0, 0, 0], () => {
    B.beam(-Ro, 0.05, 0, 0.45, 0.1, 0.1, P.woodDark, 0);
    B.beam(Ro, 0.05, 0, 0.45, 0.1, 0.1, P.woodDark, 0);
  });
  // Blumentopf am Rand
  B.cyl(0.16, 0.12, 0.25, P.roofRed, [-0.75, h + 0.28, 0.6], undefined, 7);
  B.S.als('nur', () => {
  B.sph(0.18, P.leaf, [-0.75, h + 0.48, 0.6], [1, 0.8, 1], 4);
  B.sph(0.07, PINK, [-0.7, h + 0.58, 0.66], undefined, 4);
  });
  B.S.als('optik', () => { const R = requisiten(ctx, B.S); R.duerr(-0.75, h + 0.36, 0.6, 7, 0.3, 0.08); R.kanister(-1.45, 0.9, 0.5, 0.05); R.kanister(-1.62, 0.5, 0.9, 0.05); });

  B.finish(g);
  g.userData = { name: 'Dorfbrunnen', footprint: 2.2 };
  return g;
}
