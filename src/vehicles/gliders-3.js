// Gleiter-Serien: bedruckte Flächenschirme und Schwingen. Konventionen wie in gliders.js:
// Ursprung = Gurtpunkt über den Schultern, Flugrichtung -Z, +Y oben, Schirm etwa 2,5 m darüber.
import * as T from 'three';
import { bausatz, vieleck } from '../items/bausatz.js';
import { bild, gewebe, gebraucht, schirmNaehte, fluegel, leinen, tragegurte, GURTE } from './schirm.js';

const PI = Math.PI;
const zufall = (s) => () => (s = (s * 9301 + 49297) % 233280) / 233280;
const hex = (n) => '#' + n.toString(16).padStart(6, '0');

// ---------- Druckbilder: malen(c, w, h, farben, zufall). u quer (0 links), oben im Bild = Hinterkante ----------
const fuell = (c, f, x, y, w, h) => { c.fillStyle = f; c.fillRect(x, y, w, h); };
const punkt = (c, f, x, y, r) => { c.fillStyle = f; c.beginPath(); c.arc(x, y, r, 0, PI * 2); c.fill(); };
const zug = (c, f, pts) => { c.fillStyle = f; c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.fill(); };
const sternBild = (c, f, x, y, r) => zug(c, f, Array.from({ length: 10 }, (_, i) => { const a = i / 10 * PI * 2, q = i % 2 ? r * 0.42 : r; return [x + Math.sin(a) * q, y - Math.cos(a) * q]; }));
export const MUSTER = {
  streifen(c, w, h, f) { const n = f.length * 3; for (let i = 0; i < n; i++) fuell(c, f[i % f.length], w * i / n, 0, w / n + 1, h); },
  baender(c, w, h, f) { for (let i = 0; i < f.length; i++) fuell(c, f[i], 0, h * i / f.length, w, h / f.length + 1); },
  karo(c, w, h, f) { for (let x = 0; x < 16; x++) for (let y = 0; y < 8; y++) fuell(c, f[(x + y) % 2], x * w / 16, y * h / 8, w / 16 + 1, h / 8 + 1); },
  punkte(c, w, h, f) { fuell(c, f[0], 0, 0, w, h); for (let x = 0; x < 11; x++) for (let y = 0; y < 5; y++) punkt(c, f[1], (x + 0.5 + (y % 2) * 0.5) * w / 11, (y + 0.5) * h / 5, h / 13); },
  zickzack(c, w, h, f) { fuell(c, f[0], 0, 0, w, h); for (let k = 0; k < 5; k++) { const y = k * h / 4 - h / 10, pts = []; for (let i = 0; i <= 16; i++) pts.push([i * w / 16, y + (i % 2) * h / 9]); for (let i = 16; i >= 0; i--) pts.push([i * w / 16, y + (i % 2) * h / 9 + h / 9]); zug(c, f[1 + k % (f.length - 1)], pts); } },
  flammen(c, w, h, f) { fuell(c, f[0], 0, 0, w, h); for (let k = 1; k < f.length; k++) { const pts = [[0, h]]; for (let i = 0; i <= 12; i++) pts.push([i * w / 12, h * (0.12 + k * 0.2 + (i % 2) * 0.28)]); pts.push([w, h]); zug(c, f[k], pts); } },
  sterne(c, w, h, f, r) { fuell(c, f[0], 0, 0, w, h); for (let i = 0; i < 70; i++) sternBild(c, f[1 + i % (f.length - 1)], r() * w, r() * h, 4 + r() * r() * 30); },
  tarn(c, w, h, f, r) { fuell(c, f[0], 0, 0, w, h); for (let i = 0; i < 150; i++) { const x = r() * w, y = r() * h, q = 14 + r() * 42; zug(c, f[1 + i % (f.length - 1)], Array.from({ length: 9 }, (_, k) => { const a = k / 9 * PI * 2, s = q * (0.5 + r()); return [x + Math.cos(a) * s * 1.3, y + Math.sin(a) * s * 0.7]; })); } },
  flecken(c, w, h, f, r) { fuell(c, f[0], 0, 0, w, h); for (let i = 0; i < 90; i++) { const x = r() * w, y = r() * h, q = 9 + r() * 16; c.strokeStyle = f[1]; c.lineWidth = q * 0.45; c.beginPath(); c.ellipse(x, y, q * 1.3, q, r() * PI, r() * 2, r() * 2 + 4.6); c.stroke(); if (f[2]) punkt(c, f[2], x, y, q * 0.55); } },
  kuh(c, w, h, f, r) { fuell(c, f[0], 0, 0, w, h); for (let i = 0; i < 24; i++) { const x = r() * w, y = r() * h, q = 30 + r() * 50; zug(c, f[1], Array.from({ length: 11 }, (_, k) => { const a = k / 11 * PI * 2, s = q * (0.55 + 0.7 * r()); return [x + Math.cos(a) * s * 1.2, y + Math.sin(a) * s * 0.8]; })); } },
  strahlen(c, w, h, f) { fuell(c, f[0], 0, 0, w, h); for (let i = 0; i < 18; i++) if (i % 2) zug(c, f[1], [[w / 2, h], [w / 2 + Math.cos(PI + i / 18 * PI) * w, h + Math.sin(PI + i / 18 * PI) * w], [w / 2 + Math.cos(PI + (i + 1) / 18 * PI) * w, h + Math.sin(PI + (i + 1) / 18 * PI) * w]]); punkt(c, f[2] || f[1], w / 2, h, h * 0.3); },
  herzen(c, w, h, f, r) { fuell(c, f[0], 0, 0, w, h); for (let i = 0; i < 30; i++) { const x = (i % 10 + 0.3 + r() * 0.4) * w / 10, y = ((i / 10 | 0) + 0.25 + r() * 0.4) * h / 3, q = 14 + r() * 18; c.fillStyle = f[1 + i % (f.length - 1)]; c.beginPath(); c.moveTo(x, y + q); c.bezierCurveTo(x - q * 1.6, y - q * 0.2, x - q * 0.5, y - q * 1.2, x, y - q * 0.35); c.bezierCurveTo(x + q * 0.5, y - q * 1.2, x + q * 1.6, y - q * 0.2, x, y + q); c.fill(); } },
  wellen(c, w, h, f) { fuell(c, f[0], 0, 0, w, h); for (let k = 1; k < 9; k++) { c.fillStyle = f[k % f.length]; c.beginPath(); c.moveTo(0, h); for (let i = 0; i <= 64; i++) c.lineTo(i * w / 64, k * h / 9 + Math.sin(i / 64 * PI * 8 + k) * h / 22); c.lineTo(w, h); c.fill(); } },
  gesicht(c, w, h, f) { fuell(c, f[0], 0, 0, w, h); for (const s of [-1, 1]) { punkt(c, '#fbf8ee', w / 2 + s * w * 0.12, h * 0.42, h * 0.17); punkt(c, f[1], w / 2 + s * w * 0.11, h * 0.45, h * 0.08); punkt(c, f[2] || '#e8788a', w / 2 + s * w * 0.25, h * 0.66, h * 0.07); } c.strokeStyle = f[1]; c.lineWidth = h / 18; c.lineCap = 'round'; c.beginPath(); c.arc(w / 2, h * 0.52, h * 0.3, 0.55, PI - 0.55); c.stroke(); },
  blitz(c, w, h, f) { fuell(c, f[0], 0, 0, w, h); for (const s of [0.2, 0.5, 0.8]) zug(c, f[1], [[w * s + 30, 0], [w * s - 45, h * 0.55], [w * s - 2, h * 0.55], [w * s - 30, h], [w * s + 50, h * 0.4], [w * s + 6, h * 0.4]]); fuell(c, f[2] || f[1], 0, 0, w, h * 0.08); },
  pizza(c, w, h, f, r) { fuell(c, f[0], 0, 0, w, h); fuell(c, '#a8701e', 0, 0, w, h * 0.14); for (let i = 0; i < 46; i++) { const x = r() * w, y = h * 0.2 + r() * h * 0.75; punkt(c, f[1], x, y, 14 + r() * 8); punkt(c, '#00000033', x + 3, y + 2, 4); } for (let i = 0; i < 90; i++) punkt(c, f[2], r() * w, r() * h, 3 + r() * 4); },
  netz(c, w, h, f) { fuell(c, f[0], 0, 0, w, h); c.strokeStyle = f[1]; c.lineWidth = 3; for (let i = 0; i <= 16; i++) { c.beginPath(); c.moveTo(w / 2, 0); c.lineTo(i * w / 16, h); c.stroke(); } for (let k = 1; k <= 7; k++) { c.beginPath(); for (let i = 0; i <= 16; i++) { const x = w / 2 + (i * w / 16 - w / 2) * k / 7, y = h * k / 7 - (i % 2) * 8; i ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); } },
  klee(c, w, h, f, r) { fuell(c, f[0], 0, 0, w, h); for (let i = 0; i < 44; i++) { const x = r() * w, y = r() * h, q = 9 + r() * 13; for (let k = 0; k < 4; k++) punkt(c, f[1], x + Math.cos(k * PI / 2) * q, y + Math.sin(k * PI / 2) * q, q * 0.85); punkt(c, f[2] || f[1], x, y, q * 0.4); } },
};

const ZELLEN = 12;
function schirm(id, muster, farben, { gurt = 0x26282c, leine = farben[1] ?? farben[0] } = {}) {
  return function baue(ctx) {
    const g = new T.Group(), k = bausatz(ctx), f = farben.map(hex);
    const druck = (ob) => bild(`serie-${id}${ob}`, 768, 384, (c, w, h) => { MUSTER[muster](c, w, h, f, zufall(31)); gebraucht(c, w, h, 45); schirmNaehte(c, w, h, ZELLEN); });
    const fl = fluegel(ctx, { zellen: ZELLEN, oben: gewebe(`serie-${id}o`, { map: druck('o'), durch: 0.4 }), unten: gewebe(`serie-${id}u`, { map: druck('u'), durch: 0.9 }) });
    fl.netze.forEach((m) => g.add(m));
    leinen(k, fl, ZELLEN, [leine, 0x8d8a7c, 0x33404c]); tragegurte(ctx, k, gurt, leine); k.into(g);
    return g;
  };
}

// ---------- Schwingen: flache Bespannung mit Rippen, links und rechts schlagen sie langsam ----------
const UMRISS = {
  fledermaus: [[0.08, 0.3], [0.7, 0.62], [1.5, 0.66], [2.15, 0.34], [1.72, 0.3], [1.66, -0.16], [1.28, 0.1], [1.06, -0.34], [0.74, -0.02], [0.44, -0.4], [0.08, -0.2]],
  drache: [[0.08, 0.32], [0.5, 0.95], [0.86, 0.62], [1.65, 1.1], [1.82, 0.56], [2.3, 0.34], [1.7, 0.08], [1.78, -0.36], [1.16, -0.1], [0.96, -0.52], [0.52, -0.18], [0.08, -0.4]],
  falter: [[0.08, 0.16], [0.5, 0.86], [1.3, 1.08], [1.92, 0.86], [1.86, 0.36], [1.24, 0.06], [1.7, -0.2], [1.58, -0.72], [1.04, -0.9], [0.44, -0.62], [0.08, -0.14]],
  adler: [[0.08, 0.26], [0.7, 0.5], [1.55, 0.58], [2.35, 0.82], [2.18, 0.54], [2.36, 0.46], [2.08, 0.3], [2.22, 0.18], [1.9, 0.08], [1.96, -0.06], [1.5, -0.08], [1.0, -0.22], [0.5, -0.26], [0.08, -0.3]],
  stern: [[0.08, 0.2], [0.72, 0.36], [0.98, 0.98], [1.28, 0.36], [2.05, 0.3], [1.46, -0.04], [1.7, -0.7], [1.05, -0.3], [0.5, -0.72], [0.46, -0.16], [0.08, -0.2]],
  libelle: [[0.08, 0.12], [1.0, 0.5], [2.1, 0.62], [2.3, 0.42], [1.9, 0.2], [0.6, 0.02], [1.8, -0.14], [2.0, -0.36], [1.6, -0.52], [0.8, -0.34], [0.08, -0.1]],
};
function schwingen(id, form, farbe, rippe, { rand = rippe, augen = null, schlag = 0.09 } = {}) {
  return function baue(ctx) {
    const g = new T.Group(), H = 2.2, pts = UMRISS[form], haelften = [];
    for (const s of [-1, 1]) {
      const h = new T.Group(), k = bausatz(ctx); h.position.set(0, H, 0);
      // Umriss liegt in XY, gekippt in die Waagerechte: Vorderkante zeigt nach -Z
      const P = pts.map(([x, y]) => [s * x, y]);
      k.platte('stoff', farbe, vieleck(P), 0.022, 0, 0, 0, -PI / 2, 0, 0, 0.004);
      const Q = P.map(([x, y]) => [x, 0.022, -y]);
      for (let i = 0; i < Q.length; i++) k.stab('poly', rand, Q[i], Q[(i + 1) % Q.length], 0.016, 6);
      for (let i = 2; i < Q.length - 1; i += 2) k.stab('poly', rippe, [s * 0.1, 0.03, -0.05], Q[i], 0.013, 6);
      if (augen != null) for (const [x, y, r] of [[1.25, 0.62, 0.17], [1.2, -0.48, 0.11]]) { k.cyl('stoff', rippe, r, r, 0.03, s * x, 0.004, -y, 22); k.cyl('stoff', augen, r * 0.62, r * 0.62, 0.036, s * x, 0.004, -y, 22); }
      k.into(h); g.add(h); haelften.push(h);
    }
    const k = bausatz(ctx);
    k.stab('poly', rippe, [0, H, -0.34], [0, H, 0.5], 0.035, 10);
    for (const G of GURTE) { const e = Math.sign(G[0]); for (const [x, z] of [[0.1, -0.2], [0.75, -0.3], [0.6, 0.18]]) k.stab('stoff', 0x2c2d2b, G, [e * x, H - 0.02, z], 0.0045, 4); }
    tragegurte(ctx, k, 0x26282c, rippe); k.into(g);
    g.userData = { update(t) { for (let i = 0; i < 2; i++) haelften[i].rotation.z = (i ? 1 : -1) * (0.05 + schlag * Math.sin(t * 2.6)); } };
    g.userData.update(0);
    return g;
  };
}

const S = (id, name, rarity, desc, muster, farben, o) => ({ id, name, rarity, desc, build: schirm(id, muster, farben, o) });
const W = (id, name, rarity, desc, form, farbe, rippe, o) => ({ id, name, rarity, desc, build: schwingen(id, form, farbe, rippe, o) });
export const GLIDERS = [
  S('regenbogen', 'Regenbogen', 'rare', 'Alle Farben auf einmal. Tarnung: keine.', 'baender', [0xd8222a, 0xf2821a, 0xf2d21a, 0x3aa83a, 0x2a6ad8, 0x7a3ab0]),
  S('zielflagge', 'Zielflagge', 'uncommon', 'Wer zuerst landet, hat gewonnen. Angeblich.', 'karo', [0xf2f0e8, 0x17181c]),
  S('fliegenpilz', 'Fliegenpilz', 'uncommon', 'Rot mit weißen Punkten, nicht zum Verzehr.', 'punkte', [0xc21a1a, 0xf4f0e6]),
  S('feuerstuhl', 'Feuerstuhl', 'rare', 'Flammen machen schneller. Gefühlt.', 'flammen', [0x17100e, 0xb3141c, 0xf2721a, 0xf8d22a]),
  S('sternennacht', 'Sternennacht', 'rare', 'Ein Stück Himmel zum Mitnehmen.', 'sterne', [0x14204a, 0xf8e27a, 0xf4f6ff]),
  S('waldtarnschirm', 'Waldschleicher', 'uncommon', 'Sieht im Wald niemand. In der Luft jeder.', 'tarn', [0x4a5a30, 0x2a3620, 0x7a6a44, 0x17180f]),
  S('wuestenschirm', 'Dünenfuchs', 'common', 'Sandfarben, falls es irgendwo Sand gibt.', 'tarn', [0xc8a868, 0xa8854a, 0xe0c890]),
  S('leopardenschirm', 'Leopardenlook', 'epic', 'Mutig. Sehr mutig.', 'flecken', [0xe0a83a, 0x1a120a, 0xb87a2a]),
  S('milchkuh', 'Milchkuh', 'rare', 'Muht nicht, gleitet aber.', 'kuh', [0xf4f2ec, 0x17171a]),
  S('sonnenaufgang', 'Frühaufsteher', 'uncommon', 'Für alle, die auch um fünf noch spielen.', 'strahlen', [0xf2b83a, 0xe8641a, 0xf8e890]),
  S('herzflieger', 'Herzflieger', 'rare', 'Kommt mit den besten Absichten.', 'herzen', [0xf2d0da, 0xd8224a, 0xe86a9a]),
  S('ozeanwelle', 'Brandung', 'uncommon', 'Surfen ohne nass zu werden.', 'wellen', [0x0c3a6a, 0x1a6aa8, 0x3aa8c8, 0xd8f0f4]),
  S('grinsekeks', 'Gute-Laune-Schirm', 'rare', 'Lacht auch, wenn du abgeschossen wirst.', 'gesicht', [0xf8cc1a, 0x2a1c0a, 0xf2821a]),
  S('gewitterfront', 'Gewitterfront', 'epic', 'Kündigt sich an.', 'blitz', [0x2a3040, 0xf8e22a, 0x5ab8f2]),
  S('salamipizza', 'Salami extra', 'rare', 'Ein ganzes Blech über dem Kopf.', 'pizza', [0xf2c24a, 0xb8281a, 0x3a7a2a]),
  S('spinnweb', 'Spinnennetz', 'epic', 'Hält hoffentlich dicht.', 'netz', [0x1a1420, 0xc8c8d4]),
  S('glueckskleeblatt', 'Viertes Blatt', 'uncommon', 'Glück kann man nie genug haben.', 'klee', [0xd8ecc8, 0x2a8a34, 0x1a5a22]),
  S('zuckerstange', 'Zuckerstange', 'uncommon', 'Rot, weiß und viel zu süß.', 'streifen', [0xc8161e, 0xf4f2ec]),
  S('neonraver', 'Neonraver', 'epic', 'Leuchtet bis ans andere Ende der Insel.', 'zickzack', [0x14101e, 0x39ff9a, 0xff3ac8, 0x39d0ff]),
  S('bienenschwarm', 'Wespennest', 'common', 'Gelb-schwarz: Abstand halten.', 'baender', [0x17150e, 0xf2c21a, 0x17150e, 0xf2c21a, 0x17150e, 0xf2c21a]),
  W('fledermausschwingen', 'Fledermausschwingen', 'epic', 'Nachtaktiv und leicht beleidigt.', 'fledermaus', 0x2a1a34, 0x14101a),
  W('drachenschwingen', 'Drachenschwingen', 'legendary', 'Geliehen vom Drachen. Frag nicht.', 'drache', 0x8a2018, 0x3a0e0a, { rand: 0xc89a3a }),
  W('smaragddrache', 'Smaragddrache', 'legendary', 'Grün schillernd und sehr eitel.', 'drache', 0x1f7a4a, 0x0c3a24, { rand: 0xd8b84a }),
  W('monarchfalter', 'Monarchfalter', 'legendary', 'Flattert majestätisch Richtung Zone.', 'falter', 0xe8781a, 0x17120c, { augen: 0xf8f2e0 }),
  W('blaufalter', 'Blauer Morpho', 'epic', 'So blau, dass der Himmel neidisch wird.', 'falter', 0x1a7ae0, 0x0c1a34, { augen: 0x8ae8ff }),
  W('adlerschwingen', 'Adlerschwingen', 'epic', 'Majestätisch bis zur Bruchlandung.', 'adler', 0x6a4424, 0x2a1a0e, { rand: 0xd8c098 }),
  W('engelsschwingen', 'Weiße Schwingen', 'legendary', 'Für alle, die nie campen.', 'adler', 0xf0ece2, 0xb8a880, { schlag: 0.14 }),
  W('sternschnuppe', 'Sternschnuppe', 'epic', 'Du darfst dir was wünschen.', 'stern', 0xf2c41a, 0x8a5a0a),
  W('libellenfluegel', 'Libellenflügel', 'rare', 'Surrt leise. Zumindest im Kopf.', 'libelle', 0x7ad0c8, 0x1a5a66, { schlag: 0.05 }),
];
