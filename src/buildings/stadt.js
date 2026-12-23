// Häuser der Stadtkarten: begehbare Stockwerke mit Räumen, Treppenhaus, Dachausstieg und Feuerleitern.
// Jede Funktion baut wie alle Modelle eine Group (Tür zur +Z-Seite, Ursprung = Mitte der Grundfläche auf Gehweghöhe).
// ctx.stufe: 0 = nah (mit Einrichtung), 1 = mittel (Wände, Öffnungen, Decken), 2 = fern (geschlossene Hülle mit dunklen Fenstern).
// Der Grundriss ist in allen Stufen und im Server gleich, weil er aus einem eigenen Zufallszähler (Z.plan) kommt.
// userData: name, footprint, hoehe, masse [breite, tiefe]
//   navi    { p: [[x,y,z], …], k: [[a,b], …], aussen: [Punkte vor den Türen], fenster: [[Punkt, Blickrichtung], …] }
//   tueren  [{ x, y, z, ry, b, h, art }] Mitte der Öffnung auf Bodenhöhe, ry = Richtung der Wand
//   beute   [{ x, y, z, rot }] freie Plätze für Kisten, von unten nach oben
//   raeume  [{ x0, x1, z0, z1, y, art }] Räume mit ihrer Nutzung (Arten und Einrichtung: stadtraeume.js)
import { sammler, requisiten, alsStoff, GLAS, PUTZ, BETON, ROST, LEINEN, BLECH } from './baukasten.js';
import { ladenschild, fahnenschild } from './schilder.js';
import { einrichter, RAUM, WEG } from './stadtraeume.js';
import { FARBEN as F0 } from './orte/dinge.js';

export const KLINKER = alsStoff(0x7b4636, 'klinker'), FASSADE = alsStoff(0x9b9282, 'fassade'), KALK = alsStoff(0x9d9483, 'kalk'), FLIESE = alsStoff(0x8b8b84, 'fliese');
export const STAHL = alsStoff(0x2e3431, 'stahl'), RAHMEN = alsStoff(0x3a3a36, 'glatt'), WEISS = alsStoff(0xa9a598, 'glatt'), DIELE = alsStoff(0x5b4433, 'holz'), DACHPAPPE = alsStoff(0x3b3a38, 'erde');
const POLSTER = [0x5a4a3c, 0x3f4a4c, 0x6a5a48, 0x4c3f3f].map(c => alsStoff(c, 'stoff')), WAND = [PUTZ[0], PUTZ[2], PUTZ[4], PUTZ[5]], MOEBEL = alsStoff(0x6b5038, 'holz'), KARTON = alsStoff(0x8a6d4a, 'glatt'), BUNT = [0x7a3430, 0x35546a, 0x7f6a34, 0x3f5b41].map(c => alsStoff(c, 'lack'));

const LEISTE = alsStoff(0xcfcabd, 'wandrein');
const W = 0.3, DECKE = 0.25, INNEN = 0.14; // Außenwand, Geschossdecke, Innenwand
const DACHERDE = alsStoff(0x3d2f22, 'erde'), DACHGRUEN = [0x4a6e34, 0x5d7f3a, 0x3c5c38].map(c => alsStoff(c, 'glatt')), BLUETEN = [0xc23b55, 0xd9a52c, 0xb06ac2].map(c => alsStoff(c, 'glatt')), TUECHER = [0xd8d4c8, 0xc9d2da, 0x9a4a44, 0x55708f, 0xc9a860, 0x6f8f6a].map(c => alsStoff(c, 'tuch')), TOPF = alsStoff(0x9a5a3c, 'glatt');
const zaehler = (s) => { s = (s * 7919 + 101) % 2147483647; const z = () => (s = (s * 48271) % 2147483647) / 2147483647; z(); z(); z(); return z; };

/** Abstand Punkt–Strecke in der Ebene. */
const abstand = (x, z, a, b) => { const dx = b[0] - a[0], dz = b[2] - a[2], l = dx * dx + dz * dz || 1e-9, t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[2]) * dz) / l)); return Math.hypot(a[0] + dx * t - x, a[2] + dz * t - z); };
/** Kommt eine Strecke dem Rechteck (Mitte x,z, halbe Maße) näher als luft? */
function schneidet(x, z, hx, hz, a, b, luft) {
  const n = Math.max(2, Math.ceil(Math.hypot(b[0] - a[0], b[2] - a[2]) / 0.2));
  for (let i = 0; i <= n; i++) { const px = a[0] + (b[0] - a[0]) * i / n - x, pz = a[2] + (b[2] - a[2]) * i / n - z; if (Math.hypot(Math.max(0, Math.abs(px) - hx), Math.max(0, Math.abs(pz) - hz)) < luft) return true; }
  return false;
}

/**
 * Allgemeiner Hausbauer. o:
 *  name, b (Breite x), t (Tiefe z), n (begehbare Stockwerke), h (Geschosshöhe 3,4), sockel (Höhe des Erdgeschosses, 0,12)
 *  stil 'klinker'|'kalk'|'beton', nutzung 'wohnen'|'buero'|'laden'|'lager' (Obergeschosse), erd (Nutzung unten)
 *  seiten [links, rechts] Fenster in den Seitenwänden, seite -1|1: Treppenhaus links/rechts hinten
 *  leiter 'hinten'|'vorn'|null Feuerleiter, raum = angestrebte Raumfläche, skelett = Rohbau ohne Außenwände
 *  geschaeft Art des Ladens im Erdgeschoss (LAEDEN in stadtraeume.js)
 *  turm [[b, t, Stockwerke, z], …] nicht begehbarer Aufbau, plan = Startwert des Grundrisses, schaden 0..1 (Mauerdurchbrüche)
 */
export function haus(ctx, o) {
  const { THREE, palette: P } = ctx, T = THREE, stufe = ctx.stufe || 0, nah = stufe === 0, fern = stufe === 2 && !ctx.nurKollision;
  const g = new T.Group(), S = sammler(ctx), R = requisiten(ctx, S), z = zaehler(o.plan ?? 1);
  const { b, t, n, h = 3.4, sockel = 0.12, stil = 'klinker', seiten = [false, false], seite = 1, raum = 26, skelett = false, schaden = 0.15, turm = [], leiter = null } = o;
  const nutzung = o.nutzung || 'wohnen', erd = o.erd || nutzung, FARBE = stil === 'klinker' ? KLINKER : stil === 'kalk' ? KALK : BETON, ZIER = stil === 'beton' ? BETON : KALK;
  const xi = b / 2 - W, zi = t / 2 - W, Y = (k) => sockel + k * h, dachY = Y(n), X = b / 2, ZT = t / 2;
  S.innen = [X - 0.22, ZT - 0.22, 0, dachY - 0.1]; S.licht = true; S.mauer = false;
  const navi = { p: [], k: [], aussen: [], fenster: [] }, tueren = [], beute = [], zimmer = [], scheiben = [], geraete = [];
  const EIN = einrichter(ctx, g, { innen: S.innen, geschaeft: o.geschaeft, geraete });
  const kn = (x, y, zz) => navi.p.push([+x.toFixed(2), +y.toFixed(2), +zz.toFixed(2)]) - 1, kante = (a, c) => navi.k.push([a, c]);
  const kasten = (x0, x1, y0, y1, z0, z1, f, mod = S.modus) => { if (x1 - x0 < 0.005 || y1 - y0 < 0.005 || z1 - z0 < 0.005) return; S.add(f, new T.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), mod); };
  const steigen = [];
  const optik = (fn) => S.als('optik', fn), nur = (fn) => S.als('nur', fn);

  // ---------- Fensterachsen ----------
  const achsen = (laenge, weite) => { const m = Math.max(1, Math.floor((laenge - 1) / weite)); return Array.from({ length: m }, (_, i) => (i - (m - 1) / 2) * weite); };
  const RX = 2.45, ax = achsen(b, RX), az = achsen(t, 2.8);
  const pfeiler = (A, w, rand) => { const p = []; for (let i = 0; i <= A.length; i++) p.push((i - A.length / 2) * w); return p.filter(v => Math.abs(v) < rand - 0.6); };
  const pX = pfeiler(ax, RX, xi), pZ = pfeiler(az, 2.8, zi);
  const INNENTUER = nutzung === 'lager' ? 'stahl' : (o.plan ?? 0) % 2 ? 'edeldunkel' : 'edel', HAUSTUER = nutzung === 'lager' ? 'stahl' : (o.plan ?? 0) % 3 ? 'edeldunkel' : 'stahl', TREPPENSOCKEL = [F0.gruen, F0.petrol, F0.rot][(o.plan ?? 0) % 3];
  // Treppenhaus hinten an der Seite „seite“
  const st = Math.round(h / 2 / 0.19), lauf = st * 0.28, SPUR = 1.25, tiefTr = 1.3 + lauf + 1.4;
  const trBreit = Math.min(...pX.map(p => xi - seite * p).filter(d => d >= 2.75), Infinity), trB = trBreit < 4.2 ? trBreit : 2.75;
  const trX = seite * (xi - trB), trZ = -zi + (seiten[seite < 0 ? 0 : 1] ? Math.min(...pZ.map(p => p + zi).filter(d => d >= tiefTr - 0.05), tiefTr + 1.2) : tiefTr);
  const inTreppe = (x) => seite > 0 ? x > trX - 0.4 : x < trX + 0.4;

  // ---------- Wand entlang x oder z mit Öffnungen ----------
  // achse 'x': Wand läuft entlang x bei z = c. aus = Außenrichtung (+1/-1) oder 0 für Innenwände. oeff: [{ u, b, y0, y1, art }]
  // seiten: Räume an der Wand [{ r, s }], s = Seite des Raums (+1/-1): jeder Raum bekommt seine eigene Wandfarbe, Fliesen und Sockelleiste
  function wand(achse, c, u0, u1, y, hoch, aus, oeff, farbe = FARBE, innenF = WAND[0], raeume = []) {
    const legen = (a0, a1, y0, y1, q0, q1, f, mod) => { const [w0, w1] = [Math.min(q0, q1), Math.max(q0, q1)]; achse === 'x' ? kasten(a0, a1, y0, y1, w0, w1, f, mod) : kasten(w0, w1, y0, y1, a0, a1, f, mod); };
    const [p0, p1] = achse === 'x' ? ['x0', 'x1'] : ['z0', 'z1'], detail = nah && !ctx.nurKollision;
    const flaeche = (a0, a1, y0, y1, q0, q1, { r, s }) => { // Wandschicht zwischen q0 und q1, sichtbare Seite bei q1
      const o = r.stil; if (!o) return legen(a0, a1, y0, y1, q0, q1, innenF, 'optik');
      const g = o.sockel == null ? y : y + o.sh; legen(a0, a1, Math.max(y0, g), y1, q0, q1, o.w, 'optik'); if (g > y0) { const e = Math.min(y1, g); legen(a0, a1, y0, e, q0, q1 + s * 0.012, o.sockel, 'optik'); if (e === g) legen(a0, a1, g - 0.03, g + 0.02, q1, q1 + s * 0.025, LEISTE, 'optik'); }
      if (y0 < y + 0.01 && !o.roh && y1 > y + 0.1) legen(a0, a1, y0, y + 0.1, q1, q1 + s * 0.022, LEISTE, 'optik');
    };
    const voll = (a0, a1, y0, y1) => {
      if (a1 - a0 < 0.01 || y1 - y0 < 0.01) return;
      if (!aus) {
        if (!detail || !raeume.length) return legen(a0, a1, y0, y1, c - INNEN / 2, c + INNEN / 2, stufe && raeume[0]?.r.stil ? raeume[0].r.stil.w : innenF);
        nur(() => legen(a0, a1, y0, y1, c - INNEN / 2, c + INNEN / 2, innenF, 'nur')); for (const q of raeume) flaeche(a0, a1, y0, y1, c, c + q.s * INNEN / 2, q); return;
      }
      if (!detail) return legen(a0, a1, y0, y1, c, c - aus * W, farbe);
      nur(() => legen(a0, a1, y0, y1, c, c - aus * W, farbe, 'nur')); legen(a0, a1, y0, y1, c, c - aus * 0.2, farbe, 'optik'); let l = a0;
      for (const q of raeume) { const e0 = Math.max(l, q.r[p0]), e1 = Math.min(a1, q.r[p1]); if (e1 - e0 < 0.005) continue; if (e0 - l > 0.005) legen(l, e0, y0, y1, c - aus * 0.2, c - aus * W, innenF, 'optik'); flaeche(e0, e1, y0, y1, c - aus * 0.2, c - aus * W, q); l = e1; }
      if (a1 - l > 0.005) legen(l, a1, y0, y1, c - aus * 0.2, c - aus * W, innenF, 'optik');
    };
    let a = u0;
    for (const f of oeff.slice().sort((p, q) => p.u - q.u)) {
      const l = f.u - f.b / 2, r = f.u + f.b / 2;
      voll(a, l, y, y + hoch); voll(l, r, y, y + f.y0); voll(l, r, y + f.y1, y + hoch); a = r;
      oeffnung(achse, c, y, aus, f, legen);
    }
    voll(a, u1, y, y + hoch);
  }
  /** Ganze Fensterscheibe merken: Mitte, halbe Breite, halbe Höhe; quer = steht entlang z (geht im Browser zu Bruch, game/zerstoerung.js). */
  const scheibe = (achse, c, l, r, y0, y1) => { const [x, zz] = punkt(achse, c, (l + r) / 2); scheiben.push([x, (y0 + y1) / 2, zz, (r - l) / 2, (y1 - y0) / 2, achse === 'z' ? 1 : 0]); };
  const punkt = (achse, c, u) => achse === 'x' ? [u, c] : [c, u];
  function oeffnung(achse, c, y, aus, f, legen) {
    const l = f.u - f.b / 2, r = f.u + f.b / 2, y0 = y + f.y0, y1 = y + f.y1, D = aus ? W : INNEN, m = aus ? c - aus * W / 2 : c, hd = D / 2 + 0.03;
    if (f.art === 'tuer') { const [x, zz] = punkt(achse, m, f.u); tueren.push({ x, y, z: zz, ry: (achse === 'x' ? 0 : Math.PI / 2) + (f.wenden ? Math.PI : 0), b: +(f.b - 0.14).toFixed(2), h: +(f.y1 - 0.07).toFixed(2), art: aus ? 'haustuer' : 'haus', ...(skelett ? { blatt: 'stahl' } : { blatt: f.blatt ?? (aus ? HAUSTUER : INNENTUER) }) }); }
    if (f.brett) legen(l, r, y0, y1 - 0.12, m - 0.03, m + 0.03, P.wood); // vernagelt: hält Kugeln und Leute auf
    if (!nah || skelett && f.art !== 'tuer') return;
    optik(() => {
      const F = aus && f.art !== 'tuer' ? (stil === 'klinker' ? WEISS : RAHMEN) : aus ? STAHL : INNENTUER === 'edel' ? LEISTE : MOEBEL, k = f.art === 'loch' || f.art === 'offen' ? 0 : 0.07;
      if (f.art === 'tuer' && !aus && !skelett || f.art === 'offen') for (const s of [-1, 1]) { const q0 = m + s * D / 2, q1 = q0 + s * 0.022, G = f.art === 'offen' ? LEISTE : F; legen(l - 0.09, l, y0, y1 + 0.09, q0, q1, G); legen(r, r + 0.09, y0, y1 + 0.09, q0, q1, G); legen(l, r, y1, y1 + 0.09, q0, q1, G); } // Zarge
      if (f.art === 'offen') { legen(l, l + 0.012, y0, y1, m - D / 2, m + D / 2, LEISTE); legen(r - 0.012, r, y0, y1, m - D / 2, m + D / 2, LEISTE); legen(l, r, y1 - 0.012, y1, m - D / 2, m + D / 2, LEISTE); }
      if (k) { legen(l, l + k, y0, y1, m - hd, m + hd, F); legen(r - k, r, y0, y1, m - hd, m + hd, F); legen(l, r, y1 - k, y1, m - hd, m + hd, F); }
      if (f.art === 'fenster') {
        const mitte = y0 + (y1 - y0) * 0.5, off = S.z(); legen(l + k, r - k, y0, y0 + 0.05, m - 0.05, m + 0.05, F);
        if (!f.brett) { // Schiebefenster: obere Hälfte mit Scheibe, untere hochgeschoben oder zerschlagen
          legen(l + k, r - k, mitte - 0.025, mitte + 0.025, m - 0.04, m + 0.04, F);
          if (off < 0.62) scheibe(achse, m, l + k, r - k, mitte, y1 - k);
          if (off < 0.62) legen(l + k, r - k, mitte, y1 - k, m - 0.006, m + 0.006, GLAS); else for (const s of [l + k, r - k]) { const q = 0.12 + S.z() * 0.2; legen(s === l + k ? s : s - q, s === l + k ? s + q : s, mitte + S.z() * 0.3, y1 - k, m - 0.005, m + 0.005, GLAS); }
        } else R.bretter(...(achse === 'x' ? [f.u, (y0 + y1) / 2, c + aus * 0.02] : [c + aus * 0.02, (y0 + y1) / 2, f.u]), achse === 'x' ? 0 : Math.PI / 2, f.b, y1 - y0, 5);
      }
      if (f.art === 'schau') { scheibe(achse, m, l, r, y1 - 0.56, y1 - k); for (const q of [-1, 1]) legen(f.u + q * f.b / 6 - 0.025, f.u + q * f.b / 6 + 0.025, y0, y1, m - 0.03, m + 0.03, F); legen(l, r, y1 - 0.62, y1 - 0.56, m - 0.03, m + 0.03, F); legen(l, r, y1 - 0.56, y1 - k, m - 0.005, m + 0.005, GLAS); }
      if (f.art === 'loch') { const [x, zz] = punkt(achse, c, f.u); for (let i = 0; i < 9; i++) { const s = i % 2 ? 1 : -1, yy = y + S.z() * f.y1, q = 0.1 + S.z() * 0.16; legen(s > 0 ? r - q : l, s > 0 ? r : l + q, yy, yy + 0.09 + S.z() * 0.1, m - D / 2, m + D / 2, i % 3 ? KLINKER : PUTZ[2]); } R.schutt(...(achse === 'x' ? [x + 0.7, zz + (aus || 1) * 0.35] : [x + (aus || 1) * 0.35, zz + 0.7]), 0.5); }
    });
    if (aus && f.art !== 'tuer' && !skelett) optik(() => { legen(l - 0.1, r + 0.1, y0 - 0.12, y0, c + aus * 0.07, c - aus * 0.1, ZIER); legen(l - 0.12, r + 0.12, y1, y1 + 0.2, c + aus * 0.035, c - aus * 0.05, ZIER); });
  }

  // ---------- Ferne Hülle ----------
  const FEN = { b: 1.2, y0: 0.7, y1: 2.6 }, SCHAU = { b: 2.05, y0: 0.42, y1: 2.75, art: 'schau' };
  const tuerVorn = o.tuer ?? Math.floor(ax.length / 2), kommerz = (k) => k === 0 && erd === 'laden';
  const oeffVorn = (k) => ax.map((u, i) => k === 0 && i === tuerVorn ? { u, b: 1.3, y0: 0, y1: 2.35, art: 'tuer' } : kommerz(k) ? { u, ...SCHAU } : { u, ...FEN, art: 'fenster', brett: !skelett && z() < (k ? 0.06 : 0.2) });
  const freiHinten = ax.filter(u => !inTreppe(u)), tuerHinten = seite > 0 ? freiHinten[freiHinten.length - 1] : freiHinten[0];
  const oeffHinten = (k) => freiHinten.map(u => k === 0 && u === tuerHinten ? { u, b: 1.3, y0: 0, y1: 2.35, art: 'tuer' } : { u, ...FEN, art: 'fenster', brett: z() < (k ? 0.06 : 0.25) });
  const oeffSeite = (s, k) => !seiten[s] ? [] : az.filter(u => (s === 0 ? -1 : 1) !== seite || u > trZ + 0.4).map(u => ({ u, ...FEN, art: 'fenster', brett: z() < 0.1 }));

  if (fern) {
    if (skelett) for (let k = 1; k <= n; k++) kasten(-X, X, Y(k) - DECKE, Y(k), -ZT, ZT, BETON); else kasten(-X, X, 0, dachY + 0.9, -ZT, ZT, FARBE);
    if (!skelett) for (let k = 0; k < n; k++) {
      const s = (u, f, dir) => { const w = f.b - 0.1, y = Y(k) + (f.y0 + f.y1) / 2, q = new T.PlaneGeometry(w, f.y1 - f.y0); if (dir === 0) q.translate(u, y, ZT + 0.03); if (dir === 1) q.rotateY(Math.PI).translate(u, y, -ZT - 0.03); if (dir === 2) q.rotateY(-Math.PI / 2).translate(-X - 0.03, y, u); if (dir === 3) q.rotateY(Math.PI / 2).translate(X + 0.03, y, u); S.add(GLAS, q); };
      for (const f of oeffVorn(k)) s(f.u, f, 0); for (const f of oeffHinten(k)) s(f.u, f, 1); for (const f of oeffSeite(0, k)) s(f.u, f, 2); for (const f of oeffSeite(1, k)) s(f.u, f, 3);
    } else for (const x of [-X + 0.4, 0, X - 0.4]) for (const q of [-ZT + 0.4, 0, ZT - 0.4]) kasten(x - 0.2, x + 0.2, 0, dachY, q - 0.2, q + 0.2, BETON);
    gesims(); aufbau();
    S.fertig(g); return fertig();
  }

  // ---------- Stockwerke ----------
  const treppenPunkt = [], xL = seite * (xi - SPUR / 2), xR = seite * (xi - SPUR * 1.5 - 0.1), zVorn = -zi + 1.3 + lauf, lochX = seite * (xi - 2 * SPUR - 0.1);
  kasten(-X + 0.02, X - 0.02, -0.6, sockel, -ZT + 0.02, ZT - 0.02, sockel > 0.3 ? ZIER : BETON);
  for (let k = 0; k <= n; k++) { // Decken, ab dem 1. Stock mit Treppenloch; k = n ist das Dach
    if (k) {
      const f = BETON, y0 = Y(k) - DECKE, y1 = Y(k);
      kasten(-xi, xi, y0, y1, zVorn, zi, f); seite > 0 ? kasten(-xi, lochX, y0, y1, -zi, zVorn, f) : kasten(lochX, xi, y0, y1, -zi, zVorn, f);
    }
    if (k < n && nah && !skelett) optik(() => { // Bodenbelag im Treppenhaus, die Räume bekommen ihren eigenen
      const y = Y(k), [a, e] = [Math.min(trX, seite * xi), Math.max(trX, seite * xi)]; kasten(a, e, y, y + 0.012, zVorn + 0.02, trZ, F0.fliese); if (Math.abs(lochX - trX) > 0.18) kasten(Math.min(trX, lochX), Math.max(trX, lochX), y, y + 0.012, -zi, zVorn, F0.fliese);
    });
  }
  for (let k = 0; k < n; k++) {
    const y = Y(k), art = k ? nutzung : erd, wf = WAND[Math.floor(z() * WAND.length)];
    const raeume = skelett ? rohbauRaeume() : grundriss(k, art);
    for (const r of raeume) { r.x = (r.x0 + r.x1) / 2; r.z = (r.z0 + r.z1) / 2; r.linien = []; r.tuer = []; r.k = kn(r.x, y, r.z); r.stil = ausstattung(r.art); zimmer.push({ x0: r.x0, x1: r.x1, z0: r.z0, z1: r.z1, y, art: r.art }); }
    const TR = { x0: Math.min(trX, seite * xi), x1: Math.max(trX, seite * xi), z0: -zi, z1: trZ, x: seite * (xi - trB / 2), z: zVorn + 0.72, linien: [], tuer: [], treppe: true, art: 'flur', stil: skelett ? null : { w: F0.creme, sockel: TREPPENSOCKEL, sh: 1.2 } };
    TR.k = kn(TR.x, y, TR.z); treppenPunkt.push(TR.k);
    // gemeinsame Wände, Türen als Spannbaum plus Rundwege
    const alle = [...raeume, TR], paare = [];
    alle.forEach((A, i) => alle.forEach((B, j) => {
      if (j <= i) return; const e = 1e-3;
      for (const [q, p] of [['x', 'z'], ['z', 'x']]) for (const [a, c] of [[A, B], [B, A]]) if (Math.abs(a[q + '1'] - c[q + '0']) < e) {
        const u0 = Math.max(a[p + '0'], c[p + '0']), u1 = Math.min(a[p + '1'], c[p + '1']); if (u1 - u0 < 0.05) continue;
        const seitlich = (A.treppe || B.treppe) && q === 'x'; // Seitenwand des Treppenhauses bleibt zu
        paare.push({ A, B, achse: p, c: a[q + '1'], u0, u1, mag: !seitlich && u1 - u0 > 1.38, naehe: naehe(A, B), wert: z() * 0.15 + naehe(A, B) });
      }
    }));
    paare.sort((p, q) => p.wert - q.wert); const gruppe = new Map(alle.map((r, i) => [r, i]));
    for (const p of paare) {
      const a = gruppe.get(p.A), c = gruppe.get(p.B), rund = z(), lage = z(), kaputt = z(), oe = [], lang = p.u1 - p.u0, fremd = p.naehe > 1.5;
      const loch = !p.A.treppe && !p.B.treppe && lang > 2.3 && kaputt < schaden && !nass(p.A) && !nass(p.B), offen = !loch && lang > 3 && (p.A.offen && p.A.offen === p.B.offen);
      if (p.mag && (a !== c || (fremd ? loch && rund < 0.6 : rund < (p.naehe < 0.5 ? 0.9 : p.naehe < 0.7 ? 0.45 : 0)))) { // Spannbaum, dazu Rundwege; zwischen fremden Wohnungen nur Mauerdurchbrüche
        for (const r of alle) if (gruppe.get(r) === c) gruppe.set(r, a);
        const breit = loch ? 1.7 : offen ? Math.min(2.6, lang - 0.6) : 1.15, luft = Math.min(0.42, (lang - breit) / 2 - 0.02), sp = lang - breit - 2 * luft;
        let u = p.u0 + luft + breit / 2 + sp * (offen || lang > 7 ? 0.3 + lage * 0.4 : lage < 0.5 ? lage * 0.2 : 1 - (1 - lage) * 0.2); if (p.A.treppe || p.B.treppe) u = Math.max(p.u0 + breit / 2 + 0.1, Math.min(p.u1 - breit / 2 - 0.1, TR.x));
        oe.push({ u, b: breit, y0: 0, y1: loch ? 2.4 : offen ? 2.5 : 2.22, art: loch ? 'loch' : offen ? 'offen' : 'tuer', ...(p.A.treppe || p.B.treppe || /halle|lager|server|grosskueche/.test(p.A.art + p.B.art) ? { blatt: 'stahl' } : {}), wenden: (u - p.u0 < p.u1 - u) === (p.achse === 'z') }); // Scharnier zur nahen Ecke: das offene Blatt liegt dann an der Wand
        const [tx, tz] = p.achse === 'x' ? [u, p.c] : [p.c, u], q = kn(tx, y, tz);
        for (const r of [p.A, p.B]) {
          const [quer, laengs] = p.achse === 'x' ? [r.z - tz, Math.abs(r.x - tx)] : [r.x - tx, Math.abs(r.z - tz)]; let v = r.k;
          if (laengs > Math.abs(quer) * 1.5) { const e = Math.sign(quer) * Math.min(0.85, Math.abs(quer)); v = p.achse === 'x' ? kn(tx, y, tz + e) : kn(tx + e, y, tz); kante(r.k, v); r.linien.push([navi.p[r.k], navi.p[v]]); } // flacher Winkel: erst gerade vor die Tür, sonst streift der Weg die Zarge
          kante(v, q); r.linien.push([navi.p[v], navi.p[q]]); r.tuer.push([tx, tz, breit, p.achse]);
        }
      }
      if (!skelett || p.A.treppe || p.B.treppe) wand(p.achse, p.c, p.u0 - (p.achse === 'x' ? 0 : INNEN / 2), p.u1 + (p.achse === 'x' ? 0 : INNEN / 2), y, h - DECKE, 0, oe, FARBE, skelett ? BETON : wf, skelett ? [] : [{ r: p.A, s: seiteVon(p.A, p) }, { r: p.B, s: seiteVon(p.B, p) }]);
    }
    // Außenwände
    const vorn = oeffVorn(k), hinten = oeffHinten(k), links = oeffSeite(0, k), rechts = oeffSeite(1, k);
    if (!skelett) {
      const an = (test, s, p) => alle.filter(test).sort((q, r) => q[p] - r[p]).map(r => ({ r, s })), e = 0.01;
      wand('x', ZT, -X, X, y, h, 1, vorn, FARBE, wf, an(r => r.z1 > zi - e, -1, 'x0')); wand('x', -ZT, -X, X, y, h, -1, hinten, FARBE, wf, an(r => r.z0 < -zi + e, 1, 'x0'));
      wand('z', -X, -ZT + W, ZT - W, y, h, -1, links, FARBE, wf, an(r => r.x0 < -xi + e, 1, 'z0')); wand('z', X, -ZT + W, ZT - W, y, h, 1, rechts, FARBE, wf, an(r => r.x1 > xi - e, -1, 'z0'));
      if (nah) optik(() => { for (const r of raeume) { kasten(r.x0, r.x1, y, y + 0.012, r.z0, r.z1, r.stil.boden); if (!r.stil.roh) kasten(r.x0, r.x1, y + h - DECKE - 0.012, y + h - DECKE, r.z0, r.z1, F0.decke); } }); // Böden und Decken je Raum
      if (k === 0) kasten(-X, X, 0, sockel, ZT - 0.02, ZT + 0.03, ZIER, 'optik');
    } else {
      for (const sx of pX.filter((_, i) => i % 2 === 0)) for (const q of [-zi + 0.2, 0, zi - 0.2]) if (!(inTreppe(sx) && q < trZ)) kasten(sx - 0.22, sx + 0.22, y, y + h - DECKE, q - 0.22, q + 0.22, BETON);
      if (k) for (const [x0, x1, z0, z1] of [[-X, X, ZT - 0.2, ZT], [-X, X, -ZT, -ZT + 0.2], [-X, -X + 0.2, -ZT, ZT], [X - 0.2, X, -ZT, ZT]]) kasten(x0, x1, y, y + (o.bruestung ?? 0.95), z0, z1, BETON);
    }
    for (const [liste, achse, c, aus] of [[vorn, 'x', ZT, 1], [hinten, 'x', -ZT, -1], [links, 'z', -X, -1], [rechts, 'z', X, 1]]) for (const f of liste) {
      const [fx, fz] = achse === 'x' ? [f.u, c - aus * 0.95] : [c - aus * 0.95, f.u], r = raeume.find(q => fx > q.x0 && fx < q.x1 && fz > q.z0 && fz < q.z1); if (!r) continue; if (f.art !== 'tuer') (r.fenster ??= []).push({ wand: achse === 'x' ? (aus > 0 ? 1 : 0) : aus > 0 ? 3 : 2, u: f.u, b: f.b, y0: f.y0, y1: f.y1 });
      if (f.art === 'tuer') { // Haustür: Punkt innen und außen
        const i = kn(fx, y, fz), a = kn(...(achse === 'x' ? [f.u, 0, c + aus * (sockel > 0.5 ? 0.6 + sockel / 0.18 * 0.3 : 1.1)] : [c + aus * 1.1, 0, f.u])), m = kn(...(achse === 'x' ? [f.u, y, c + aus * 0.12] : [c + aus * 0.12, y, f.u]));
        kante(r.k, i); kante(i, m); kante(m, a); r.linien.push([navi.p[r.k], navi.p[i]]); r.tuer.push([achse === 'x' ? f.u : c, achse === 'x' ? c : f.u]); navi.aussen.push({ k: a, vorn: aus > 0 });
        if (sockel > 0.3) stufen(f.u, c, aus);
        if (!skelett && achse === 'x') haustuer(f.u, c, aus, y);
      } else if (!f.brett) (r.fen ??= []).push([fx, fz, Math.atan2(achse === 'x' ? 0 : -aus, achse === 'x' ? -aus : 0)]);
    }
    treppe(k, k === n - 1);
    raeume.forEach((r, i) => einrichten(r, y, k, i));
  }
  // ---------- Dach ----------
  {
    const y = dachY, TB = Math.min(...[seite * xi, trX]), TE = Math.max(...[seite * xi, trX]), hd = kn((TB + TE) / 2, y, zVorn + 0.72); treppenPunkt.push(hd);
    const belegt = (x0, x1, z0, z1) => turm.some(([tb, tt, , tz = 0, tx = 0]) => x1 > tx - tb / 2 && x0 < tx + tb / 2 && z1 > tz - tt / 2 && z0 < tz + tt / 2);
    // Dachausstieg
    const hz = Math.max(trZ, zVorn + 1.35), HT = [(TB + TE) / 2, hz], hh = 2.6, F = stil === 'klinker' ? KLINKER : BETON;
    wand('x', hz, TB - 0.15, TE + 0.15, y, hh, 0, [{ u: HT[0], b: 1.2, y0: 0, y1: 2.2, art: 'tuer' }], F, F);
    kasten(TB - 0.15, TE + 0.15, y, y + hh, -ZT, -ZT + 0.2, F); for (const x of [TB - 0.15, TE]) kasten(x, x + 0.15, y, y + hh, -ZT + 0.2, hz - INNEN / 2, F);
    kasten(TB - 0.15, TE + 0.15, y + hh, y + hh + 0.15, -ZT - 0.05, hz + 0.25, DACHPAPPE);
    const d1 = kn(HT[0], y, hz), d2 = kn(HT[0], y, hz + 1.1), dm = kn(-seite * xi * 0.35, y, Math.min(zi - 1.6, hz + 1.6)); kante(hd, d1); kante(d1, d2); if (!belegt(HT[0] - 1, HT[0] + 1, hz, hz + 2)) kante(d2, dm);
    if (nah) optik(() => { kasten(-xi, xi, y, y + 0.015, zVorn, zi, DACHPAPPE); seite > 0 ? kasten(-xi, lochX, y, y + 0.015, -zi, zVorn, DACHPAPPE) : kasten(lochX, xi, y, y + 0.015, -zi, zVorn, DACHPAPPE); });
    // Brüstung, Geräte
    const br = skelett ? 0.95 : 0.9; for (const [x0, x1, z0, z1] of [[-X, X, ZT - 0.25, ZT], [-X, X, -ZT, -ZT + 0.25], [-X, -X + 0.25, -ZT + 0.25, ZT - 0.25], [X - 0.25, X, -ZT + 0.25, ZT - 0.25]]) kasten(x0, x1, y, y + br, z0, z1, FARBE);
    optik(() => { for (const [x0, x1, z0, z1] of [[-X, X, ZT - 0.29, ZT + 0.04], [-X, X, -ZT - 0.04, -ZT + 0.29]]) kasten(x0, x1, y + br, y + br + 0.07, z0, z1, ZIER); for (const x of [-X - 0.04, X - 0.29]) kasten(x, x + 0.33, y + br, y + br + 0.07, -ZT + 0.29, ZT - 0.29, ZIER); });
    const auf = []; for (let i = 0; i < 12 && auf.length < (b > 14 ? 4 : 2); i++) {
      const w = 0.7 + z() * 0.7, d = 0.6 + z() * 0.5, x = (z() - 0.5) * (2 * xi - 3), q = (z() - 0.5) * (2 * zi - 3), hoch = 0.9 + z() * 0.5;
      if (belegt(x - w - 1, x + w + 1, q - d - 1, q + d + 1) || (q < hz + 1.6 && inTreppe(x + (seite > 0 ? w : -w))) || auf.some(e => Math.abs(e[0] - x) < 2.6 && Math.abs(e[1] - q) < 2.4) || schneidet(x, q, w, d, navi.p[d2], navi.p[dm], 0.6)) continue;
      auf.push([x, q]); kasten(x - w, x + w, y + 0.12, y + hoch, q - d, q + d, BLECH);
      if (nah) optik(() => { kasten(x - w * 0.8, x + w * 0.8, y, y + 0.12, q - d * 0.8, q + d * 0.8, STAHL); S.add(RAHMEN, new T.CylinderGeometry(Math.min(w, d) * 0.75, Math.min(w, d) * 0.75, 0.06, 14).translate(x, y + hoch + 0.03, q)); for (let l = 0; l < 6; l++) kasten(x - w - 0.012, x + w + 0.012, y + 0.25 + l * 0.1, y + 0.29 + l * 0.1, q - d - 0.012, q + d + 0.012, STAHL); });
    }
    if (!belegt(-1, 1, -1, 1) && b > 11 && o.wasserturm) wasserturm(-seite * (xi - 2.6), y, -zi + 2.6);
    beute.push({ x: -seite * (xi - 1.2), y, z: zi - 1.3, rot: Math.PI, dach: true });
    if (!skelett) dachleben(y, [...auf.map(([x, q]) => [x, q, 1.5, 1.2]), [-seite * (xi - 1.2), zi - 1.3, 1.1, 1.1], ...(b > 11 && o.wasserturm ? [[-seite * (xi - 2.6), -zi + 2.6, 1.5, 1.5]] : []), ...(o.nutzung === 'buero' ? [[-seite * (X - 2.6), -zi + 1.5, 2.2, 2.6]] : [])], (x0, x1, z0, z1) => belegt(x0, x1, z0, z1) || z0 < hz + 1.7 && x1 > TB - 0.7 && x0 < TE + 0.7, [navi.p[d2], navi.p[dm]], TB, TE, hz, hh);
  }
  for (const [p, k] of navi.steigen) kante(p, treppenPunkt[k]);
  delete navi.steigen; delete navi.offen;
  EIN.fertig(); gesims(); if (nah && !skelett) fassade(); aufbau(); if (leiter) feuerleiter(leiter);
  if (o.schild) optik(() => { const w = Math.min(b - 1, 1.5 + o.schild.length * 0.62) / 2 + 0.04; kasten(-w, w, Y(1) + 0.04, Y(1) + 0.62, ZT, ZT + 0.15, RAHMEN); });
  if (o.fahne) optik(() => { const l = o.fahne.length * 0.72 + 0.4, x = seite * (X - 0.9), y = Y(1) + 0.7; kasten(x - 0.075, x + 0.075, y - 0.03, y + l + 0.03, ZT + 0.3, ZT + 1.2, RAHMEN); for (const q of [0.4, l - 0.4]) kasten(x - 0.03, x + 0.03, y + q, y + q + 0.06, ZT, ZT + 0.32, STAHL); });
  S.fertig(g);
  if (ctx.stufe !== 2) { const m = []; if (o.schild) m.push(ladenschild(ctx, o.schild, Math.min(b - 1, 1.5 + o.schild.length * 0.62), 0.5, [0, Y(1) + 0.33, ZT + 0.155], { grund: SCHILDFARBE[(o.plan ?? 0) % SCHILDFARBE.length] }));
    if (o.fahne) { const l = o.fahne.length * 0.72 + 0.4, x = seite * (X - 0.9), y = Y(1) + 0.7 + l / 2; m.push(...fahnenschild(ctx, o.fahne, 0.85, l, [x, y, ZT + 0.75], { grund: SCHILDFARBE[((o.plan ?? 0) + 2) % SCHILDFARBE.length] })); }
    for (const q of m) if (q) g.add(q); }
  return fertig();

  function fertig() {
    for (const i of o.scharnier || []) if (tueren[i]) tueren[i].ry += Math.PI; // Tür schlägt an der anderen Seite an, sonst steht das offene Blatt im Weg (prüft tools/test-interaktiv.mjs)
    const hoehe = turm.reduce((m, q) => Math.max(m, dachY + q[2] * h), dachY + 2.8);
    g.userData = { name: o.name, footprint: Math.hypot(X, ZT), hoehe, masse: [b, t], navi, steigen, tueren, beute, raeume: zimmer, stockwerke: n, scheiben, geraete }; return g;
  }
  /** Einfassung mit Sturz, Vordach (nicht unter Markisen) und Lampe an der Haustür. */
  function haustuer(u, c, aus, y) {
    const q = (a, e) => [Math.min(c + aus * a, c + aus * e), Math.max(c + aus * a, c + aus * e)], markise = aus > 0 && erd === 'laden';
    if (!markise && !fern && (stil === 'klinker' || stil === 'kalk')) kasten(u - 1, u + 1, y + 2.6, y + 2.67, ...q(0, 0.62), STAHL); // Vordach ist fest
    if (nah) optik(() => {
      for (const s of [-1, 1]) kasten(u + s * 0.76 - 0.09, u + s * 0.76 + 0.09, y, y + 2.4, ...q(0, 0.07), ZIER); kasten(u - 0.92, u + 0.92, y + 2.38, y + 2.58, ...q(0, 0.1), ZIER);
      if (markise) return;
      kasten(u + 1.0, u + 1.12, y + 1.98, y + 2.02, ...q(0, 0.18), STAHL); kasten(u + 0.99, u + 1.13, y + 1.78, y + 1.98, ...q(0.05, 0.19), F0.leuchte);
    });
  }
  /** Fallrohr an der Ecke und Klimageräte unter einzelnen Fenstern; ohne Kollision, eigener Zufallszähler. */
  function fassade() {
    if (stil !== 'klinker' && stil !== 'kalk') return; const r = zaehler((o.plan ?? 1) * 77 + n), x = -seite * (X - 0.13);
    optik(() => {
      for (const s of [-1, 1]) { const c = s * (ZT + 0.09); S.add(STAHL, new T.CylinderGeometry(0.05, 0.05, dachY - 0.1, 7).translate(x, dachY / 2 + 0.05, c)); for (let k = 0; k < n; k++) kasten(x - 0.075, x + 0.075, Y(k) + 1.7, Y(k) + 1.75, c - 0.08, c + 0.07, STAHL); }
      for (let k = 1; k < n; k++) for (const s of [-1, 1]) for (const u of s > 0 ? ax : freiHinten) { if (r() > 0.14 || k === 1 && s > 0 && (o.schild || erd === 'laden') || leiter === (s > 0 ? 'vorn' : 'hinten')) continue; const c = s * ZT, y = Y(k) + FEN.y0 - 0.62, q = (a, e) => [Math.min(c + s * a, c + s * e), Math.max(c + s * a, c + s * e)];
        kasten(u - 0.38, u + 0.38, y, y + 0.46, ...q(0.04, 0.4), WEISS); for (let i = 0; i < 5; i++) kasten(u - 0.32, u + 0.32, y + 0.07 + i * 0.075, y + 0.1 + i * 0.075, ...q(0.4, 0.412), STAHL); for (const v of [-0.3, 0.3]) kasten(u + v - 0.02, u + v + 0.02, y - 0.05, y, ...q(0, 0.4), STAHL); }
    });
  }
  /** Freitreppe vor der Haustür (Sockel über 0,3 m). */
  function stufen(u, c, aus) {
    const m = Math.round(sockel / 0.18), dy = sockel / m; kasten(u - 0.95, u + 0.95, 0, sockel, Math.min(c, c + aus * 0.62), Math.max(c, c + aus * 0.62), ZIER);
    for (let i = 1; i < m; i++) { const q0 = c + aus * (0.62 + (i - 1) * 0.3), q1 = q0 + aus * 0.3; kasten(u - 0.95, u + 0.95, 0, sockel - i * dy, Math.min(q0, q1), Math.max(q0, q1), ZIER); }
    if (nah) optik(() => { for (const s of [-0.9, 0.9]) { for (let i = 0; i < m; i++) kasten(u + s - 0.015, u + s + 0.015, sockel - i * dy, sockel - i * dy + 0.9, c + aus * (0.3 + i * 0.3) - 0.015, c + aus * (0.3 + i * 0.3) + 0.015, STAHL); const L = (m - 1) * 0.3, H = (m - 1) * dy; S.setz(STAHL, new T.BoxGeometry(0.05, 0.05, Math.hypot(L, H)), [u + s, sockel - H / 2 + 0.92, c + aus * (0.3 + L / 2)], [aus * Math.atan2(H, L), 0, 0]); } });
  }
  /** Schräge Holme neben einem Treppenlauf ab Höhe y; s = 1 steigt nach hinten, -1 nach vorn. */
  function holm(x, y, s, hoehen = [0.95, 0.5]) { for (const v of hoehen) S.setz(STAHL, new T.BoxGeometry(0.05, 0.05, Math.hypot(lauf, h / 2)), [x, y + h / 4 + v, zVorn - lauf / 2], [s * Math.atan2(h / 2, lauf), 0, 0]); }
  /** Zwei Läufe mit Zwischenpodest vom Stockwerk k nach k+1 (letzter Lauf endet im Dachausstieg). */
  function treppe(k) {
    const y = Y(k), dy = h / 2 / st, breit = (x) => [x - SPUR / 2, x + SPUR / 2], F = BETON;
    const [a0, a1] = breit(xL), [c0, c1] = breit(xR), zP = -zi + 1.3;
    for (let i = 0; i < st; i++) {
      const yo = y + (i + 1) * dy, zo = zVorn - i * 0.28; kasten(a0, a1, yo - 0.24, yo, zo - 0.29, zo, F);
      const yu = y + h / 2 + (i + 1) * dy, zu = zP + i * 0.28; kasten(c0, c1, yu - 0.24, yu, zu, zu + 0.29, F);
    }
    kasten(Math.min(a0, c0), Math.max(a1, c1), y + h / 2 - 0.2, y + h / 2, -zi, zP, F);
    // Geländer an der offenen Kante neben dem Loch, oben vor dem fehlenden Lauf
    const lx = lochX - seite * 0.03; if (Math.abs(lochX - trX) > 0.18) kasten(Math.min(lx, lx - seite * 0.05), Math.max(lx, lx - seite * 0.05), y + h, y + h + 1, -zi, zVorn, STAHL);
    if (k === n - 1) kasten(a0, a1, y + h, y + h + 1, zVorn, zVorn + 0.05, STAHL);
    // Geländer hält auf (Kollision, zwei dünne Holme): in der Mitte und an der offenen Außenseite, damit man nicht seitlich von der Treppe rutscht
    { const xm = (xL + xR) / 2, aussen = xR - seite * (SPUR / 2 + 0.03), offen = Math.abs(lochX - trX) > 0.18;
      nur(() => { holm(xm + seite * 0.03, y, 1); holm(xm - seite * 0.03, y + h / 2, -1); if (offen) holm(aussen, y + h / 2, -1); });
      if (skelett) for (const v of [0.95, 0.5]) { // offene Fassade: Geländer auch außen und ums Podest
        const xa = seite * (xi - 0.04), [p0, p1] = [Math.min(seite * xi, lochX), Math.max(seite * xi, lochX)], yy = y + h / 2 + v; holm(xa, y, 1, [v]);
        kasten(p0, p1, yy - 0.025, yy + 0.025, -zi + 0.02, -zi + 0.07, STAHL); kasten(xa - 0.025, xa + 0.025, yy - 0.025, yy + 0.025, -zi, zP, STAHL); }
      if (offen && nah) optik(() => { holm(aussen, y + h / 2, -1, [0.95]); for (let i = 0; i < 5; i++) { const f = (i + 0.5) / 5, q = zP + f * lauf, v = y + h / 2 + h / 2 * f; kasten(aussen - 0.012, aussen + 0.012, v, v + 0.95, q - 0.012, q + 0.012, STAHL); } }); }
    if (nah) optik(() => { const L = lauf, H = h / 2, a = Math.atan2(H, L), xm = (xL + xR) / 2; for (const [yy, s] of [[y, 1], [y + h / 2, -1]]) { S.setz(STAHL, new T.BoxGeometry(0.05, 0.05, Math.hypot(L, H)), [xm + s * seite * 0.03, yy + H / 2 + 0.95, (zVorn + zP) / 2], [s * a, 0, 0]); for (let i = 0; i < 5; i++) { const f = (i + 0.5) / 5; kasten(xm + s * seite * 0.03 - 0.012, xm + s * seite * 0.03 + 0.012, yy + H * f, yy + H * f + 0.95, zVorn - (s > 0 ? f * L : L - f * L) - 0.012, zVorn - (s > 0 ? f * L : L - f * L) + 0.012, STAHL); } } });
    const p = [kn(xL, y, zVorn + 0.3), kn(xL, y + h / 2, zP - 0.55), kn(xR, y + h / 2, zP - 0.55), kn(xR, y + h, zVorn + 0.3)];
    kante(treppenPunkt[k], p[0]); kante(p[0], p[1]); kante(p[1], p[2]); kante(p[2], p[3]); navi.offen = p[3];
    (navi.steigen ??= []).push([p[3], k + 1]);
  }
  function gesims() {
    if (skelett) return; const y = dachY;
    if (stil === 'klinker' || stil === 'kalk') optik(() => { // Kranzgesims mit Konsolen, Band über dem Erdgeschoss
      const F = stil === 'klinker' && (o.plan ?? 0) % 2 ? alsStoff(0x3e4a42, 'glatt') : ZIER; S.als('', () => { kasten(-X, X, y + 0.25, y + 0.75, ZT, ZT + 0.22, F); kasten(-X, X, y + 0.75, y + 0.97, ZT - 0.05, ZT + 0.5, F); }); // fest: man steht darauf
      if (!fern) for (let x = -X + 0.3; x < X; x += 0.9) kasten(x - 0.07, x + 0.07, y + 0.05, y + 0.75, ZT, ZT + 0.4, F);
      kasten(-X, X, Y(1) - 0.32, Y(1) - 0.05, ZT, ZT + (erd === 'laden' ? 0.16 : 0.07), F);
    });
    if (erd === 'laden') optik(() => { const L = BUNT[(o.plan ?? 0) % BUNT.length]; kasten(-X + 0.15, X - 0.15, Y(1) - 0.42, Y(1) + 0.22, ZT, ZT + 0.12, L); // Ladenschild und Markise
      if (!fern) { const q = new T.PlaneGeometry(b - 0.8, 1.35); S.als('', () => { for (const r of [0, Math.PI]) S.setz(L === BUNT[0] ? 0x73694f : POLSTER[1], q.clone().rotateY(r), [0, Y(1) - 0.62, ZT + 0.62], [-1.12, 0, 0]); }); } });
  }
  function aufbau() {
    let y = dachY; for (const [tb, tt, ts, tz = 0, tx = 0] of turm) { const hoch = ts * 3.4; const y1 = Math.round((y + hoch) / 3.4) * 3.4; kasten(tx - tb / 2, tx + tb / 2, y, y1, tz - tt / 2, tz + tt / 2, FASSADE); optik(() => { for (const s of [-1, 1]) kasten(tx - tb / 2 - 0.12, tx + tb / 2 + 0.12, y1 - 0.5, y1 + 0.9, tz + s * (tt / 2) - 0.2, tz + s * (tt / 2) + 0.2, KALK); for (const s of [-1, 1]) kasten(tx + s * (tb / 2) - 0.2, tx + s * (tb / 2) + 0.2, y1 - 0.5, y1 + 0.9, tz - tt / 2, tz + tt / 2, KALK); }); y = y1; }
    if (turm.length) { const [tb, tt, , tz = 0, tx = 0] = turm[turm.length - 1]; kasten(tx - tb * 0.22, tx + tb * 0.22, y, y + 3.6, tz - tt * 0.22, tz + tt * 0.22, BLECH); if (o.spitze) { S.add(KALK, new T.CylinderGeometry(tb * 0.16, tb * 0.34, 9, 8).translate(tx, y + 8, tz)); S.add(STAHL, new T.CylinderGeometry(0.15, tb * 0.13, o.spitze, 8).translate(tx, y + 12.5 + o.spitze / 2, tz)); } }
  }
  /** Was auf Dächern steht: Hochbeete, Liegen, Pergola mit Lichterkette, Taubenschlag, Oberlicht, Antennen, Schüsseln, Schornsteine, Wäsche. Eigener Zufall, meidet voll [[x, z, hx, hz]], Ausstieg und Laufweg. */
  function dachleben(y, voll, tabu, weg, TB, TE, hz, hh) {
    const r = zaehler((o.plan ?? 1) * 53 + 9), wohnt = nutzung === 'wohnen', nimm = (l) => l[Math.floor(r() * l.length)], rund = (f, a, c, l, x, v, q, n = 8, d = [0, 0, 0]) => S.setz(f, new T.CylinderGeometry(a, c, l, n), [x, v, q], d);
    const platz = (hx, hz, rand = 0.75) => { for (let v = 0; v < 40; v++) { const x = (r() - 0.5) * 2 * (xi - hx - rand), q = (r() - 0.5) * 2 * (zi - hz - rand); if (xi < hx + rand || tabu(x - hx - 0.5, x + hx + 0.5, q - hz - 0.5, q + hz + 0.5) || voll.some(e => Math.abs(e[0] - x) < e[2] + hx + 0.45 && Math.abs(e[1] - q) < e[3] + hz + 0.45) || schneidet(x, q, hx, hz, ...weg, 0.6)) continue; voll.push([x, q, hx, hz]); return [x, q]; } return null; };
    const r2 = zaehler((o.plan ?? 1) * 59 + 3); // Kleinkram: je Detailstufe verschieden viel, darf die Plätze nicht verschieben
    const busch = (x, v, q, g0, f) => { if (nah) for (let i = 0; i < 5; i++) S.setz(f, new T.IcosahedronGeometry(g0 * (0.6 + r2() * 0.4), 0), [x + (r2() - 0.5) * g0 * 1.6, v + r2() * g0, q + (r2() - 0.5) * g0 * 1.6], [r2() * 3, r2() * 3, 0]); else S.setz(f, new T.IcosahedronGeometry(g0 * 1.25, 0), [x, v + g0 * 0.5, q]); };
    const DING = {
      beet(p = platz(1.1, 0.45)) { if (!p) return; const [x, q] = p; kasten(x - 1.1, x + 1.1, y, y + 0.55, q - 0.42, q + 0.42, DIELE); optik(() => { if (fern) return; kasten(x - 1.02, x + 1.02, y + 0.55, y + 0.57, q - 0.35, q + 0.35, DACHERDE); for (let i = 0; i < 5; i++) { const u = x - 0.85 + i * 0.42; busch(u, y + 0.62, q, 0.17, DACHGRUEN[(i + (o.plan ?? 0)) % 3]); if (nah && i % 2) for (let j = 0; j < 4; j++) S.setz(BLUETEN[(i + (o.plan ?? 0)) % 3], new T.IcosahedronGeometry(0.045, 0), [u + (r2() - 0.5) * 0.35, y + 0.86 + r2() * 0.08, q + (r2() - 0.5) * 0.35]); } }); },
      liege(p = platz(0.9, 1.0)) { if (!p) return; const [x, q] = p; optik(() => { if (fern) return; for (const s of [-1, 1]) { const u = x + s * 0.45, f = POLSTER[s > 0 ? 1 : 0]; S.setz(f, new T.BoxGeometry(0.58, 0.05, 1.15), [u, y + 0.34, q + 0.22]); S.setz(f, new T.BoxGeometry(0.58, 0.05, 0.75), [u, y + 0.56, q - 0.6], [0.75, 0, 0]); if (nah) for (const c of [-0.26, 0.26]) for (const e of [-0.3, 0.7]) kasten(u + c - 0.02, u + c + 0.02, y, y + 0.33, q + e - 0.02, q + e + 0.02, DIELE); } }); },
      pergola(p = platz(1.6, 1.3)) { if (!p) return; const [x, q] = p; for (const u of [-1.5, 1.5]) for (const c of [-1.2, 1.2]) kasten(x + u - 0.06, x + u + 0.06, y, y + 2.35, q + c - 0.06, q + c + 0.06, DIELE); nur(() => kasten(x - 0.8, x + 0.8, y, y + 0.75, q - 0.35, q + 0.35, DIELE)); optik(() => { for (const c of [-1.2, 1.2]) kasten(x - 1.75, x + 1.75, y + 2.35, y + 2.47, q + c - 0.05, q + c + 0.05, DIELE); if (fern) return; for (let i = 0; i < 9; i++) kasten(x - 1.6 + i * 0.4 - 0.03, x - 1.6 + i * 0.4 + 0.03, y + 2.47, y + 2.55, q - 1.45, q + 1.45, DIELE); for (const l of [-0.75, 0.75]) kasten(x - 1.1, x + 1.1, y + 0.4, y + 0.46, q + l - 0.2, q + l + 0.2, DIELE); if (!nah) return; for (const l of [-0.75, 0.75]) for (const u of [-0.95, 0.95]) kasten(x + u - 0.03, x + u + 0.03, y, y + 0.4, q + l - 0.17, q + l + 0.17, DIELE); kasten(x - 0.8, x + 0.8, y + 0.7, y + 0.75, q - 0.35, q + 0.35, DIELE); for (const u of [-0.6, 0.6]) kasten(x + u - 0.04, x + u + 0.04, y, y + 0.7, q - 0.25, q + 0.25, DIELE);
        for (const c of [-1.2, 1.2]) for (let i = 0; i < 9; i++) S.setz(F0.leuchte, new T.IcosahedronGeometry(0.045, 0), [x - 1.4 + i * 0.35, y + 2.24 - Math.sin((i % 4) / 4 * Math.PI) * 0.1, q + c]); }); },
      tauben(p = platz(1.1, 0.8)) { if (!p) return; const [x, q] = p; kasten(x - 1, x + 1, y + 0.35, y + 1.75, q - 0.7, q + 0.7, DIELE); optik(() => { S.setz(DACHPAPPE, new T.BoxGeometry(2.3, 0.07, 1.8), [x, y + 1.86, q], [0.14, 0, 0]); if (fern) return; for (const u of [-0.9, 0.9]) for (const c of [-0.6, 0.6]) kasten(x + u - 0.05, x + u + 0.05, y, y + 0.35, q + c - 0.05, q + c + 0.05, DIELE); if (nah) { for (let i = 0; i < 5; i++) for (let k = 0; k < 2; k++) kasten(x - 0.8 + i * 0.36, x - 0.62 + i * 0.36, y + 0.65 + k * 0.5, y + 0.88 + k * 0.5, q + 0.7, q + 0.71, RAHMEN); kasten(x - 0.95, x + 0.95, y + 0.58, y + 0.61, q + 0.7, q + 0.92, DIELE); } }); },
      oberlicht(p = platz(1.2, 0.8)) { if (!p) return; const [x, q] = p; kasten(x - 1.2, x + 1.2, y, y + 0.5, q - 0.8, q + 0.8, BLECH); nur(() => { for (const s of [-1, 1]) S.setz(BLECH, new T.BoxGeometry(2.3, 0.05, 0.95), [x, y + 0.72, q + s * 0.4], [s * 0.52, 0, 0]); }); optik(() => { if (fern) return; for (const s of [-1, 1]) S.setz(F0.leuchte, new T.BoxGeometry(2.3, 0.03, 0.95), [x, y + 0.72, q + s * 0.4], [s * 0.52, 0, 0]); if (nah) for (let i = 0; i < 6; i++) for (const s of [-1, 1]) S.setz(STAHL, new T.BoxGeometry(0.05, 0.05, 0.98), [x - 1.15 + i * 0.46, y + 0.735, q + s * 0.4], [s * 0.52, 0, 0]); }); },
      waesche(p = platz(2.2, 0.7)) { if (!p) return; const [x, q] = p; optik(() => { if (fern) return; for (const s of [-1, 1]) { rund(STAHL, 0.035, 0.04, 2.1, x + s * 2.1, y + 1.05, q, 6); kasten(x + s * 2.1 - 0.03, x + s * 2.1 + 0.03, y + 2.02, y + 2.08, q - 0.55, q + 0.55, STAHL); } for (const c of [-0.5, 0, 0.5]) { kasten(x - 2.1, x + 2.1, y + 2.04, y + 2.05, q + c - 0.005, q + c + 0.005, RAHMEN); for (let u = -1.85; u < 1.6;) { const w = 0.35 + r2() * 0.75, l = w > 0.8 ? 1.15 : 0.45 + r2() * 0.45; if (r2() < 0.82 && u + w < 2) S.setz(TUECHER[Math.floor(r2() * 6)], new T.BoxGeometry(w, l, 0.015), [x + u + w / 2, y + 2.04 - l / 2, q + c], [(r2() - 0.5) * 0.14, 0, 0]); u += w + 0.08; } } }); },
      antenne(p = platz(0.3, 0.3)) { if (!p) return; const [x, q] = p, h1 = 3.2 + r() * 1.8; optik(() => { rund(STAHL, 0.03, 0.045, h1, x, y + h1 / 2, q, 5); if (fern) return; for (let k = 0; k < 2; k++) { const v = y + h1 - 0.15 - k * 0.95, a = r2() * 3; S.setz(STAHL, new T.BoxGeometry(1.5, 0.03, 0.03), [x, v, q], [0, a, 0]); for (let i = 0; i < 6; i++) { const u = -0.68 + i * 0.27; S.setz(STAHL, new T.BoxGeometry(0.018, 0.018, 0.75 - i * 0.07), [x + Math.cos(a) * u, v, q - Math.sin(a) * u], [0, a, 0]); } } if (nah) for (let i = 0; i < 3; i++) { const a = i * 2.09; S.setz(STAHL, new T.CylinderGeometry(0.006, 0.006, Math.hypot(h1 * 0.7, 1.1), 3), [x + Math.cos(a) * 0.55, y + h1 * 0.35, q + Math.sin(a) * 0.55], [Math.sin(a) * -Math.atan2(1.1, h1 * 0.7), 0, Math.cos(a) * Math.atan2(1.1, h1 * 0.7)]); } }); },
      schuessel(p = platz(0.45, 0.45)) { if (!p) return; const [x, q] = p; nur(() => rund(WEISS, 0.42, 0.12, 0.13, x, y + 0.95, q + 0.1, 8, [1.0, 0.5, 0])); optik(() => { if (fern) return; rund(STAHL, 0.03, 0.03, 0.8, x, y + 0.4, q, 6); rund(WEISS, 0.42, 0.12, 0.13, x, y + 0.95, q + 0.1, nah ? 16 : 8, [1.0, 0.5, 0]); if (nah) S.setz(STAHL, new T.BoxGeometry(0.02, 0.02, 0.5), [x + 0.12, y + 1.15, q + 0.34], [-0.5, 0.5, 0]); }); },
      schlot(p = platz(0.55, 0.4)) { if (!p) return; const [x, q] = p; kasten(x - 0.5, x + 0.5, y, y + 1.5, q - 0.32, q + 0.32, stil === 'klinker' ? KLINKER : BETON); optik(() => { kasten(x - 0.56, x + 0.56, y + 1.5, y + 1.6, q - 0.38, q + 0.38, ZIER); if (!fern) for (const u of [-0.25, 0.25]) rund(TOPF, 0.12, 0.15, 0.4, x + u, y + 1.8, q, nah ? 12 : 6); }); },
    };
    const plan = wohnt ? ['schlot', nimm(['pergola', 'tauben', 'waesche']), 'beet', 'waesche', 'liege', 'antenne', 'schuessel', 'beet', 'schlot', 'schuessel'] : nutzung === 'lager' ? ['oberlicht', 'oberlicht', 'oberlicht', 'antenne', 'schuessel', 'schlot'] : ['oberlicht', 'antenne', 'schuessel', 'pergola', 'beet', 'beet', 'antenne', 'schuessel'];
    for (const d of plan.slice(0, b < 10 ? 6 : 10)) DING[d]();
    if (nah && !ctx.nurKollision && typeof document !== 'undefined') S.setz(F0.leuchte, new T.BoxGeometry(0.3, 0.12, 0.1), [(TB + TE) / 2, y + 2.42, hz + 0.16]); // Lampe über der Dachtür
  }
  function wasserturm(x, y, q) {
    for (const a of [-1, 1]) for (const c of [-1, 1]) kasten(x + a * 0.95 - 0.07, x + a * 0.95 + 0.07, y, y + 3, q + c * 0.95 - 0.07, q + c * 0.95 + 0.07, STAHL);
    kasten(x - 1.2, x + 1.2, y + 3, y + 3.16, q - 1.2, q + 1.2, STAHL); S.add(DIELE, new T.CylinderGeometry(1.25, 1.3, 2.6, 14).translate(x, y + 4.46, q)); S.add(DACHPAPPE, new T.ConeGeometry(1.45, 0.9, 14).translate(x, y + 6.2, q));
    if (nah) optik(() => { for (let i = 0; i < 4; i++) S.add(STAHL, new T.TorusGeometry(1.3, 0.025, 4, 18).rotateX(Math.PI / 2).translate(x, y + 3.5 + i * 0.6, q)); for (const a of [-1, 1]) { S.setz(STAHL, new T.BoxGeometry(0.05, 3.5, 0.05), [x, y + 1.5, q + a * 0.95], [0, 0, 0.56]); S.setz(STAHL, new T.BoxGeometry(0.05, 3.5, 0.05), [x + a * 0.95, y + 1.5, q], [0.56, 0, 0]); } });
  }
  /** Feuerleiter: Podeste vor den Fenstern, außen steile Treppen, bis aufs Dach. Hinten beginnt sie am Boden, vorn erst im 1. Stock. */
  function feuerleiter(wo) { // steigen: Anfang und Ende jedes Laufs (für tools/test-treppen.mjs)
    const s = wo === 'vorn' ? 1 : -1, c = s * ZT, L = Math.min(5.8, b - 1), xm = wo === 'vorn' ? 0 : -seite * Math.max(0, X - L / 2 - 0.7), z1 = (q) => c + s * q, q = (a, e) => [Math.min(z1(a), z1(e)), Math.max(z1(a), z1(e))], m = Math.round(h / 0.2), auf = L - 2.1;
    const lauf = (y0, hoch) => { const mm = Math.round(hoch / 0.2), [i0, i1] = q(0.92, 1.8); steigen.push([[xm - L / 2 + 0.6, y0, z1(1.36)], [xm + L / 2 - 0.5, y0 + hoch, z1(1.36)]]);
      nur(() => { for (const zz of [z1(0.94), z1(1.78)]) for (const v of [0.95, 0.5]) S.setz(STAHL, new T.BoxGeometry(Math.hypot(auf, hoch), 0.05, 0.04), [xm, y0 + hoch / 2 + v, zz], [0, 0, Math.atan2(hoch, auf)]); }); // Geländer hält auf
      for (let i = 0; i < mm; i++) { const x = xm - L / 2 + 1.05 + i * auf / mm, yo = y0 + (i + 1) * hoch / mm; kasten(x, x + auf / mm + 0.02, yo - 0.05, yo, i0, i1, STAHL); } if (nah) optik(() => { for (const zz of [i0, i1]) S.setz(STAHL, new T.BoxGeometry(Math.hypot(auf, hoch), 0.2, 0.05), [xm, y0 + hoch / 2, zz], [0, 0, Math.atan2(hoch, auf)]); }); };
    for (let k = 1; k <= n; k++) {
      const y = Y(k), dach = k === n, [i0, i1] = q(0, 0.92), [o0, o1] = q(0.92, 1.8), unten = k === 1 && wo === 'vorn';
      if (dach) { const [d0, d1] = q(0.92, 1.8), [e0, e1] = q(0, 1.8); kasten(xm + L / 2 - 1.05, xm + L / 2, y + 0.84, y + 0.9, e0, e1, STAHL); lauf(Y(k - 1), h + 0.9); kasten(xm + L / 2 - 0.05, xm + L / 2, y + 0.9, y + 1.8, d0, d1, STAHL); break; } // Podest auf Höhe der Brüstung
      kasten(xm - L / 2, xm + L / 2, y - 0.06, y, i0, i1, STAHL); for (const [x0, x1] of unten ? [[xm - L / 2, xm + L / 2]] : [[xm - L / 2, xm - L / 2 + 1.05], [xm + L / 2 - 1.05, xm + L / 2]]) kasten(x0, x1, y - 0.06, y, o0, o1, STAHL);
      const [g0, g1] = q(1.77, 1.8); kasten(xm - L / 2, xm + L / 2, y + 0.9, y + 0.95, g0, g1, STAHL); for (const x of [xm - L / 2, xm + L / 2 - 0.04]) kasten(x, x + 0.04, y + 0.9, y + 0.95, ...q(0, 1.8), STAHL);
      nur(() => { kasten(xm - L / 2, xm + L / 2, y + 0.45, y + 0.5, g0, g1, STAHL, 'nur'); for (const x of [xm - L / 2, xm + L / 2 - 0.04]) kasten(x, x + 0.04, y + 0.45, y + 0.5, ...q(0, 1.8), STAHL, 'nur'); });
      if (nah) optik(() => { for (let i = 0; i <= 22; i++) { const x = xm - L / 2 + i * L / 22; kasten(x - 0.012, x + 0.012, y, y + 0.92, g0, g1, STAHL); } for (const x of [xm - L / 2 + 0.3, xm + L / 2 - 0.3]) S.setz(STAHL, new T.BoxGeometry(0.06, 0.06, 2.3), [x, y - 0.75, z1(0.85)], [s * -0.78, 0, 0]); });
      if (!(k === 1 && wo === 'vorn')) lauf(k === 1 ? 0 : Y(k - 1), k === 1 ? Y(1) : h);
    }
    if (wo === 'vorn' && nah) optik(() => { for (const x of [-0.22, 0.22]) kasten(xm + L / 2 - 0.6 + x - 0.02, xm + L / 2 - 0.6 + x + 0.02, Y(1) - 1.9, Y(1) + 0.6, ...q(1.5, 1.55), STAHL); for (let i = 0; i < 8; i++) kasten(xm + L / 2 - 0.82, xm + L / 2 - 0.38, Y(1) - 1.8 + i * 0.3, Y(1) - 1.77 + i * 0.3, ...q(1.5, 1.55), STAHL); });
  }

  // ---------- Einrichtung ----------
  function einrichten(r, y, k, i) {
    const c = [r.x, y, r.z];
    // Fensterplätze für Bots, davor bleibt es frei
    for (const f of (r.fen || []).filter((_, i) => i % 2 === 0).slice(0, 2)) { const p = [f[0], y, f[1]], i = kn(...p); kante(r.k, i); navi.fenster.push([i, +f[2].toFixed(2)]); r.linien.push([c, p]); }
    if (!nah) return; // eigener Zufallszähler je Raum: Möbel können den Grundriss nie verschieben
    EIN.raum(r, y, h - DECKE, zaehler((o.plan ?? 1) * 1000 + k * 40 + i), (x, q, rot) => beute.push({ x, y, z: q, rot, raum: r.art }));
    if (RAUM[r.art]?.licht) schalter(r, y);
  }
  /** Lichtschalter neben der ersten Tür mit freiem Platz daneben. */
  function schalter(r, y) {
    for (const [tx, tz, breit, achse] of r.tuer) {
      if (!achse) continue; const x = achse === 'x', [m, l0, l1] = x ? [tx, r.x0, r.x1] : [tz, r.z0, r.z1], s = Math.sign(x ? r.z - tz : r.x - tx), c = (x ? tz : tx) + s * INNEN / 2;
      for (const d of [1, -1]) {
        const u = m + d * (breit / 2 + 0.2); if (u < l0 + 0.2 || u > l1 - 0.2 || r.tuer.some(t => t[0] !== tx && t[3] === achse && Math.abs((x ? t[1] - tz : t[0] - tx)) < 0.1 && Math.abs((x ? t[0] : t[1]) - u) < t[2] / 2 + 0.15)) continue;
        const i = (a, b) => Math.abs(a) > b - 0.02 ? a + Math.sign(a) * 0.02 : null, p = [x ? u : c, y + 1.15, x ? c : u];
        geraete.push({ art: 'licht', x: p[0], y: p[1], z: p[2], box: [i(r.x0, xi) ?? r.x0 + 0.012, y - 0.01, i(r.z0, zi) ?? r.z0 + 0.012, i(r.x1, xi) ?? r.x1 - 0.012, y + h - DECKE + 0.005, i(r.z1, zi) ?? r.z1 - 0.012] });
        EIN.schalter(...p, x, s); return;
      }
    }
  }

  // ---------- Grundriss ----------
  function ausstattung(art) { const a = RAUM[art]; if (skelett || !a.w) return null; const w = (l) => l == null ? null : Array.isArray(l) ? l[Math.floor(z() * l.length)] : l; return { w: w(a.w), sockel: w(a.sockel), sh: a.sh, boden: w(a.boden), roh: a.roh }; }
  function nass(r) { return r.art === 'bad' || r.art === 'wc'; }
  function seiteVon(r, p) { return (p.achse === 'x' ? r.z0 : r.x0) > p.c - 0.01 ? 1 : -1; }
  /** Wie gern liegt zwischen zwei Räumen eine Tür? Klein = zuerst. Über 1,5: fremde Einheiten, nur wenn es anders nicht geht. */
  function naehe(A, B) {
    if (A.treppe || B.treppe) return WEG.has(A.art) && WEG.has(B.art) ? -1 : 0.6;
    const wa = WEG.has(A.art), wb = WEG.has(B.art); if (wa && wb) return 0; if (A.offen && A.offen === B.offen) return 0.1;
    if (A.e && B.e && A.e !== B.e) return 2; if (A.e === B.e) return wa || wb ? 0.3 : nass(A) || nass(B) ? 0.9 : 0.55;
    const X = A.e ? A : B; return X.diele ? 1 : 0.4; // vom Hausflur in eine Wohnung: durch die Diele, wenn es eine gibt
  }
  /** Rohbau und Parkhaus: wenige große Flächen. */
  function rohbauRaeume() { const a = o.parkdeck ? 'parkdeck' : 'rohbau'; return [seite > 0 ? { x0: -xi, x1: trX, z0: -zi, z1: trZ, art: a } : { x0: trX, x1: xi, z0: -zi, z1: trZ, art: a }, ...(() => { const v = pX.filter(q => q > -xi + 2.6 && q < xi - 2.6), m = v[Math.floor((0.3 + z() * 0.4) * v.length)]; return [{ x0: -xi, x1: m, z0: trZ, z1: zi, art: a }, { x0: m, x1: xi, z0: trZ, z1: zi, art: a }]; })()]; }
  /**
   * Räume eines Stockwerks. Hinten liegt neben dem Treppenhaus eine Reihe kleiner Räume, davor läuft quer der Hausflur, zur Straße
   * liegen die Einheiten: Wohnung (Diele, Bad, Küche innen, Zimmer am Fenster), Laden mit Nebenräumen oder Büros.
   * Trennwände stehen nur auf Pfeilerachsen (pX) bzw. zwischen den Seitenfenstern. e = Einheit, offen = Räume mit breitem Durchgang.
   */
  function grundriss(k, art) {
    const l = [], neu = (x0, x1, z0, z1, a, mehr) => { if (x1 - x0 > 0.9 && z1 - z0 > 0.9) l.push({ x0, x1, z0, z1, art: a, ...mehr }); }, wahl = (q) => q[Math.floor(z() * q.length)];
    const zWand = (v, min = v - 0.35) => { let best = v, bd = 1e9; if (!seiten[0] && !seiten[1]) return v; for (let i = 0; i < 28; i++) for (const s of [1, -1]) { const q = v + s * i * 0.1, d = Math.min(...az.map(a => Math.abs(a - q))); if (d >= 0.78 && q >= min && i < bd) { bd = i; best = q; } } return best; };
    const familie = b < 10, tuerX = ax[tuerVorn], [hx0, hx1] = seite > 0 ? [-xi, trX] : [trX, xi], pf = (a, b, m = 2.2) => pX.filter(v => v > a + m && v < b - m), naechst = (l, v) => l.reduce((m, q) => Math.abs(q - v) < Math.abs(m - v) ? q : m, l[0]);
    /** Teilt [a, b] an Pfeilern in Stücke mit den Anteilen aus muster [[Breite in Achsen, Art], …] (wiederholt sich). */
    const reihe = (a, b, muster) => { const r = []; let x = a, i = 0; while (b - x > 0.5) { const [m, t] = muster[i++ % muster.length], v = pf(x, b, 2.2).filter(q => q > x + 2.2), q = v.length ? naechst(v, x + m * RX + (x === a ? 0.5 : 0)) : null, e = q == null || b - q < 2.2 || b - x < m * RX + 1.4 ? b : q; r.push([x, e, t]); x = e; } return r; };
    const hinten = (muster) => { for (const [a, b, t] of reihe(hx0, hx1, seite > 0 ? muster : muster.slice().reverse())) neu(a, b, -zi, trZ, k === 0 && tuerHinten > a && tuerHinten < b ? HINTERTUER[art] ?? t : t, { e: 'h' + (/studio|hotel/.test(t) ? a.toFixed(1) : '') }); };
    const HINTERTUER = { laden: n === 1 ? 'grosskueche' : 'lager', buero: 'abstell', wohnen: familie ? 'kueche' : 'wasch', lager: 'lager' };
    if (art === 'lager') { hinten([[2, 'buero'], [2, 'umkleide'], [3, 'lager']]); const v = k ? pf(-xi, xi, 7) : []; if (v.length && z() < 0.6) { const m = wahl(v); neu(-xi, m, trZ, zi, 'halle', { offen: 'h' }); neu(m, xi, trZ, zi, 'halle', { offen: 'h' }); } else neu(-xi, xi, trZ, zi, 'halle'); return l; }
    if (n === 1) { hinten([[3, 'grosskueche'], [1, 'wc']]); neu(-xi, xi, trZ, zi, 'laden'); return l; } // Imbiss
    const zk = zWand(trZ + 1.75), T0 = zi - zk; neu(-xi, xi, trZ, zk, 'flur');
    const einheit = (a, b, plan = 'wohnung') => { // Wohnung zwischen Flur und Straße
      const e = 'w' + a.toFixed(1), br = b - a, za = zWand(zk + 2.6), zm = T0 > 9.6 ? zWand(za + 3.1) : za, v = br > 6.6 ? naechst(pf(a, b, 2.4), a + br * (z() < 0.5 ? 0.35 : 0.65)) : null, eng = br < 4.2, D2 = 2.3, m = v ?? (a + b) / 2;
      const zimmer = plan === 'hotel' ? ['hotel', 'schlaf', 'schlaf'] : plan === 'schlafen' ? ['schlaf', 'kind', 'kind'] : ['wohn', 'schlaf', 'kind'];
      if (T0 < 6.2) { neu(a, b, zk, zi, zimmer[0], { e }); return; }
      if (eng) { neu(a, b, zk, za, wahl(['bad', 'abstell', 'diele']), { e }); if (zm > za) neu(a, b, za, zm, 'kueche', { e }); neu(a, b, zm, zi, wahl(['arbeit', 'wohn', 'schlaf']), { e }); return; }
      // innen: Bad | Diele | Abstellraum; die Diele liegt so, dass beide Zimmer von ihr abgehen
      let d0 = m - D2 / 2 - (v ? 0.4 : 0), d1 = m + D2 / 2 + (v ? 0.4 : 0); if (br < 6.6) { if (z() < 0.5) { d0 = a; d1 = a + D2; } else { d0 = b - D2; d1 = b; } } if (d0 - a < 1.75) d0 = a; if (b - d1 < 1.75) d1 = b;
      neu(d0, d1, zk, za, 'diele', { e, diele: 1 }); const R = [[a, d0], [d1, b]].filter(q => q[1] - q[0] > 1); R.sort((p, q) => (q[1] - q[0]) - (p[1] - p[0])); R.forEach(([p, q], i) => { if (i === 0 && q - p > 4.3) { neu(p, p + 2.2, zk, za, 'abstell', { e, diele: 1 }); neu(p + 2.2, q, zk, za, 'bad', { e, diele: 1 }); } else neu(p, q, zk, za, i ? 'abstell' : 'bad', { e, diele: 1 }); });
      if (zm > za) { const t = (a + b) / 2 + (z() - 0.5) * 0.6; const o1 = z() < 0.5; neu(a, t, za, zm, o1 ? 'kueche' : plan === 'hotel' ? 'arbeit' : 'schlaf', { e, diele: 1 }); neu(t, b, za, zm, o1 ? (plan === 'hotel' ? 'arbeit' : 'schlaf') : 'kueche', { e, diele: 1 }); }
      if (v == null) neu(a, b, zm, zi, zimmer[0], { e, diele: 1 }); else { const gross = v - a > b - v; neu(a, v, zm, zi, gross ? zimmer[0] : wahl(zimmer.slice(1)), { e, diele: 1 }); neu(v, b, zm, zi, gross ? wahl(zimmer.slice(1)) : zimmer[0], { e, diele: 1 }); }
    };
    const einheiten = (a, b, plan) => { const br = b - a; if (br < 9.5) { einheit(a, b, plan); return; } const v = pf(a, b, 4.6); if (!v.length) { einheit(a, b, plan); return; } const m = br > 15.5 ? naechst(v, a + br / 3) : naechst(v, a + br * (0.42 + z() * 0.16)); einheit(a, m, plan); einheiten(m, b, plan); };
    if (art === 'laden') { // Laden zur Straße, dahinter Lager, Durchgang und Büro
      const za = T0 > 8 ? zWand(zk + 2.9) : zk, feld = reihe(-xi, xi, b > 25 ? [[4, 'laden']] : [[99, 'laden']]); for (const [p, q, t] of feld) neu(p, q, za, zi, t, { offen: 'laden', e: 'laden' });
      if (za > zk) { const v = pf(-xi, xi, 2.2), d0 = v.length ? naechst(v, (z() - 0.5) * xi) : -1, r = Math.min(xi, d0 + 2.3); neu(-xi, d0, zk, za, o.geschaeft === 'baeckerei' ? 'grosskueche' : 'lager', { e: 'laden' }); neu(d0, r, zk, za, 'diele'); if (xi - r > 5) { neu(r, r + (xi - r) / 2, zk, za, 'buero', { e: 'laden' }); neu(r + (xi - r) / 2, xi, zk, za, 'lager', { e: 'laden' }); } else neu(r, xi, zk, za, 'lager', { e: 'laden' }); }
      hinten([[2, 'lager'], [1, 'wc'], [2, 'umkleide'], [2, 'buero']]); return l;
    }
    if (art === 'buero') {
      const halb = (a, b2, m) => { for (const [p, q, t] of reihe(a, b2, m)) { const e = 'b' + p.toFixed(1); if (/konferenz|chef|buero/.test(t) && T0 > 8.5) { const zm = zWand(zk + 3.6); neu(p, q, zk, zm, wahl(['archiv', 'server', 'archiv', 'teekueche']), { e }); neu(p, q, zm, zi, t, { e }); } else neu(p, q, zk, zi, t, { e }); } };
      const M = [[[5, 'grossraum'], [2, 'konferenz'], [2, 'chef']], [[2, 'chef'], [4, 'grossraum'], [3, 'konferenz']], [[2, 'konferenz'], [5, 'grossraum'], [2, 'buero']]];
      if (k === 0) { const v0 = naechst(pf(-xi, xi, 4), tuerX - 2.4 * RX), v1 = naechst(pf(-xi, xi, 4), tuerX + 2.4 * RX); halb(-xi, v0, [[4, 'grossraum'], [2, 'konferenz']]); neu(v0, v1, zk, zi, 'lobby'); halb(v1, xi, [[3, 'speise'], [3, 'buero']]); } else halb(-xi, xi, M[(k + (o.plan ?? 0)) % 3]);
      hinten([[2, 'teekueche'], [1, 'wc'], [2, 'buero'], [1, 'server'], [2, 'chef'], [2, 'archiv']]); return l;
    }
    // Wohnen (auch Hotel)
    const plan = o.hotel ? 'hotel' : familie && k % 2 ? 'schlafen' : 'wohnung';
    if (k === 0) { // Eingangsflur von der Haustür bis zum Hausflur
      let e0 = -xi, e1 = xi; for (const v of pX) { if (v < tuerX) e0 = Math.max(e0, v); if (v > tuerX) e1 = Math.min(e1, v); } if (e0 + xi < 2.2) e0 = -xi; if (xi - e1 < 2.2) e1 = xi;
      if (o.hotel) { if (e0 > -xi) neu(-xi, e0, zk, zi, 'speise', { e: 'gast' }); neu(e0, xi, zk, zi, 'lobby'); hinten([[2, 'grosskueche'], [1, 'wc'], [2, 'wasch']]); return l; }
      neu(e0, e1, zk, zi, 'eingang'); if (e0 > -xi) einheit(-xi, e0); if (e1 < xi) einheit(e1, xi); hinten(familie ? [[3, 'kueche']] : [[2, 'wasch'], [1, 'abstell'], [2, 'studio']]); return l;
    }
    einheiten(-xi, xi, plan); hinten(familie ? [[3, k % 2 ? 'schlaf' : 'kueche']] : o.hotel ? [[2, 'hotel'], [1, 'bad'], [2, 'hotel']] : [[2, 'studio'], [1, 'bad'], [2, 'studio'], [1, 'wasch']]);
    return l;
  }
}

// ---------- Haustypen ----------
const L = [true, false], RE = [false, true], B2 = [true, true];
/** Alle Haustypen: Kürzel → Bauplan. Breiten sind Vielfache von 3 m, damit Häuserzeilen aufgehen. */
export const HAUSTYPEN = {
  reihe1: { name: 'Reihenhaus', b: 9, t: 16, n: 4, sockel: 0.9, tuer: 0, plan: 3, leiter: null, raum: 20 },
  reihe2: { name: 'Reihenhaus', b: 9, t: 17, n: 3, sockel: 0.9, tuer: 2, seite: -1, plan: 8, scharnier: [9], raum: 24 },
  reihe3: { name: 'Reihenhaus', b: 9, t: 16, n: 5, stil: 'kalk', tuer: 1, plan: 21, scharnier: [36], raum: 22 },
  miet1: { name: 'Mietshaus', fahne: 'HOTEL', hotel: true, b: 12, t: 19, n: 5, leiter: 'vorn', plan: 5, wasserturm: true, raum: 22 },
  miet2: { name: 'Mietshaus mit Laden', schild: 'BÄCKEREI HARTWIG', geschaeft: 'baeckerei', b: 15, t: 19, n: 5, erd: 'laden', leiter: 'hinten', seite: -1, plan: 12, scharnier: [35], wasserturm: true, raum: 24 },
  miet3: { name: 'Mietshaus mit Laden', schild: 'WASCHSALON', geschaeft: 'waschsalon', b: 12, t: 18, n: 4, erd: 'laden', leiter: 'vorn', plan: 17, raum: 20, schaden: 0.4 },
  eckL: { name: 'Eckhaus mit Laden', schild: 'FEINKOST AM ECK', geschaeft: 'feinkost', b: 18, t: 19, n: 4, erd: 'laden', seiten: L, seite: 1, leiter: 'hinten', plan: 31, wasserturm: true },
  eckR: { name: 'Eckhaus mit Laden', schild: 'EISENWAREN BRANDT', geschaeft: 'eisenwaren', b: 18, t: 19, n: 4, erd: 'laden', seiten: RE, seite: -1, leiter: 'hinten', plan: 34, scharnier: [6], wasserturm: true },
  eckHL: { name: 'Eckhaus', b: 15, t: 19, n: 6, seiten: L, seite: 1, plan: 45, stil: 'kalk', raum: 22 },
  eckHR: { name: 'Eckhaus', b: 15, t: 19, n: 6, seiten: RE, seite: -1, plan: 46, scharnier: [46], stil: 'kalk', raum: 22 },
  buero1: { name: 'Bürohaus', b: 21, t: 19, n: 5, stil: 'beton', nutzung: 'buero', seiten: B2, plan: 52, raum: 60 },
  buero2: { name: 'Bürohaus', schild: 'BUCHHANDLUNG', geschaeft: 'buecher', fahne: 'KONTOR', b: 18, t: 20, n: 7, stil: 'kalk', nutzung: 'buero', erd: 'laden', seite: -1, plan: 57, raum: 45 },
  hoch1: { name: 'Hochhaus', b: 24, t: 20, n: 4, stil: 'kalk', nutzung: 'buero', seiten: B2, plan: 61, raum: 60, turm: [[22, 12, 14, 3.5], [16, 9, 7, 3.5]] },
  hoch2: { name: 'Hochhaus', schild: 'KAUFHAUS LINDEN', geschaeft: 'kaufhaus', fahne: 'LINDEN', b: 30, t: 20, n: 4, stil: 'beton', nutzung: 'buero', erd: 'laden', seiten: B2, seite: -1, plan: 66, raum: 70, turm: [[26, 10, 26, 4.75]] },
  hoch3: { name: 'Hochhaus', b: 24, t: 20, n: 3, stil: 'beton', nutzung: 'buero', seiten: B2, plan: 69, raum: 60, turm: [[21, 12, 19, 3.6]] },
  nadel: { name: 'Eisenhafener Turm', b: 36, t: 24, n: 5, stil: 'kalk', nutzung: 'buero', seiten: B2, plan: 73, raum: 70, turm: [[32, 16, 12, 3.5], [24, 13, 12, 3.5], [16, 11, 8, 3.5], [10, 8, 4, 3.5]], spitze: 26 },
  lager1: { name: 'Lagerhaus', b: 24, t: 20, n: 2, h: 4.4, nutzung: 'lager', seiten: B2, plan: 81, scharnier: [7], leiter: 'hinten', schaden: 0.6 },
  lager2: { name: 'Lagerhaus', b: 30, t: 20, n: 3, h: 4.4, nutzung: 'lager', seite: -1, seiten: B2, plan: 84, leiter: 'hinten', schaden: 0.6 },
  diner: { name: 'Imbiss', schild: 'IMBISS ZUR FÄHRE', geschaeft: 'imbiss', fahne: 'IMBISS', b: 15, t: 12, n: 1, stil: 'beton', nutzung: 'laden', erd: 'laden', seiten: B2, plan: 91 },
  laden1: { name: 'Ladenzeile', schild: 'PFANDLEIHE', geschaeft: 'pfand', fahne: 'PFAND', b: 12, t: 16, n: 2, erd: 'laden', leiter: 'hinten', plan: 95, raum: 30 },
  rohbau: { name: 'Rohbau', b: 24, t: 20, n: 6, stil: 'beton', nutzung: 'lager', skelett: true, plan: 101 },
  parkhaus: { name: 'Parkhaus', b: 30, t: 20, n: 4, stil: 'beton', nutzung: 'lager', skelett: true, seite: -1, bruestung: 1.05, parkdeck: true, plan: 105 },
};
const SCHILDFARBE = [0x2b3a35, 0x5a1614, 0x1f2f45, 0x3a2c1c, 0x1b1b1d];
const bauer = (id) => (ctx) => haus(ctx, HAUSTYPEN[id]);
/** Kürzel → Baufunktion fn(ctx). */
export const HAEUSER = Object.fromEntries(Object.keys(HAUSTYPEN).map(id => [id, bauer(id)]));
export const buildReihenhaus = HAEUSER.reihe1, buildMietshaus = HAEUSER.miet1, buildLadenhaus = HAEUSER.miet2, buildEckhaus = HAEUSER.eckL, buildBuerohaus = HAEUSER.buero1, buildHochhaus = HAEUSER.hoch1, buildLagerhaus = HAEUSER.lager1, buildImbiss = HAEUSER.diner, buildRohbau = HAEUSER.rohbau, buildParkhaus = HAEUSER.parkhaus;
