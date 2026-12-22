// Häuser der Stadtkarten: begehbare Stockwerke mit Räumen, Treppenhaus, Dachausstieg und Feuerleitern.
// Jede Funktion baut wie alle Modelle eine Group (Tür zur +Z-Seite, Ursprung = Mitte der Grundfläche auf Gehweghöhe).
// ctx.stufe: 0 = nah (mit Einrichtung), 1 = mittel (Wände, Öffnungen, Decken), 2 = fern (geschlossene Hülle mit dunklen Fenstern).
// Der Grundriss ist in allen Stufen und im Server gleich, weil er aus einem eigenen Zufallszähler (Z.plan) kommt.
// userData: name, footprint, hoehe, masse [breite, tiefe]
//   navi    { p: [[x,y,z], …], k: [[a,b], …], aussen: [Punkte vor den Türen], fenster: [[Punkt, Blickrichtung], …] }
//   tueren  [{ x, y, z, ry, b, h, art }] Mitte der Öffnung auf Bodenhöhe, ry = Richtung der Wand
//   beute   [{ x, y, z, rot }] freie Plätze für Kisten, von unten nach oben
import { sammler, requisiten, alsStoff, GLAS, PUTZ, BETON, ROST, LEINEN, BLECH } from './baukasten.js';
import { ladenschild, fahnenschild } from './schilder.js';

export const KLINKER = alsStoff(0x7b4636, 'klinker'), FASSADE = alsStoff(0x9b9282, 'fassade'), KALK = alsStoff(0x9d9483, 'kalk'), FLIESE = alsStoff(0x8b8b84, 'fliese');
export const STAHL = alsStoff(0x2e3431, 'stahl'), RAHMEN = alsStoff(0x3a3a36, 'glatt'), WEISS = alsStoff(0xa9a598, 'glatt'), DIELE = alsStoff(0x5b4433, 'holz'), DACHPAPPE = alsStoff(0x3b3a38, 'erde');
const POLSTER = [0x5a4a3c, 0x3f4a4c, 0x6a5a48, 0x4c3f3f].map(c => alsStoff(c, 'stoff')), WAND = [PUTZ[0], PUTZ[2], PUTZ[4], PUTZ[5]], MOEBEL = alsStoff(0x6b5038, 'holz'), KARTON = alsStoff(0x8a6d4a, 'glatt'), BUNT = [0x7a3430, 0x35546a, 0x7f6a34, 0x3f5b41].map(c => alsStoff(c, 'lack'));

const W = 0.3, DECKE = 0.25, INNEN = 0.14; // Außenwand, Geschossdecke, Innenwand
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
 *  turm [[b, t, Stockwerke, z], …] nicht begehbarer Aufbau, plan = Startwert des Grundrisses, schaden 0..1 (Mauerdurchbrüche)
 */
export function haus(ctx, o) {
  const { THREE, palette: P } = ctx, T = THREE, stufe = ctx.stufe || 0, nah = stufe === 0, fern = stufe === 2 && !ctx.nurKollision;
  const g = new T.Group(), S = sammler(ctx), R = requisiten(ctx, S), z = zaehler(o.plan ?? 1);
  const { b, t, n, h = 3.4, sockel = 0.12, stil = 'klinker', seiten = [false, false], seite = 1, raum = 26, skelett = false, schaden = 0.15, turm = [], leiter = null } = o;
  const nutzung = o.nutzung || 'wohnen', erd = o.erd || nutzung, FARBE = stil === 'klinker' ? KLINKER : stil === 'kalk' ? KALK : BETON, ZIER = stil === 'beton' ? BETON : KALK;
  const xi = b / 2 - W, zi = t / 2 - W, Y = (k) => sockel + k * h, dachY = Y(n), X = b / 2, ZT = t / 2;
  S.innen = [X - 0.22, ZT - 0.22, 0, dachY - 0.1]; S.licht = true; S.mauer = false;
  const navi = { p: [], k: [], aussen: [], fenster: [] }, tueren = [], beute = [];
  const kn = (x, y, zz) => navi.p.push([+x.toFixed(2), +y.toFixed(2), +zz.toFixed(2)]) - 1, kante = (a, c) => navi.k.push([a, c]);
  const kasten = (x0, x1, y0, y1, z0, z1, f, mod = S.modus) => { if (x1 - x0 < 0.005 || y1 - y0 < 0.005 || z1 - z0 < 0.005) return; S.add(f, new T.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), mod); };
  const steigen = [];
  const optik = (fn) => S.als('optik', fn), nur = (fn) => S.als('nur', fn);

  // ---------- Fensterachsen ----------
  const achsen = (laenge, weite) => { const m = Math.max(1, Math.floor((laenge - 1) / weite)); return Array.from({ length: m }, (_, i) => (i - (m - 1) / 2) * weite); };
  const RX = 2.45, ax = achsen(b, RX), az = achsen(t, 2.8);
  const pfeiler = (A, w, rand) => { const p = []; for (let i = 0; i <= A.length; i++) p.push((i - A.length / 2) * w); return p.filter(v => Math.abs(v) < rand - 0.6); };
  const pX = pfeiler(ax, RX, xi), pZ = pfeiler(az, 2.8, zi);
  // Treppenhaus hinten an der Seite „seite“
  const st = Math.round(h / 2 / 0.19), lauf = st * 0.28, SPUR = 1.25, tiefTr = 1.3 + lauf + 1.4;
  const trBreit = Math.min(...pX.map(p => xi - seite * p).filter(d => d >= 2.75), Infinity), trB = trBreit < 4.2 ? trBreit : 2.75;
  const trX = seite * (xi - trB), trZ = -zi + (seiten[seite < 0 ? 0 : 1] ? Math.min(...pZ.map(p => p + zi).filter(d => d >= tiefTr - 0.05), tiefTr + 1.2) : tiefTr);
  const inTreppe = (x) => seite > 0 ? x > trX - 0.4 : x < trX + 0.4;

  // ---------- Wand entlang x oder z mit Öffnungen ----------
  // achse 'x': Wand läuft entlang x bei z = c. aus = Außenrichtung (+1/-1) oder 0 für Innenwände. oeff: [{ u, b, y0, y1, art }]
  function wand(achse, c, u0, u1, y, hoch, aus, oeff, farbe = FARBE, innenF = WAND[0]) {
    const legen = (a0, a1, y0, y1, q0, q1, f, mod) => { const [w0, w1] = [Math.min(q0, q1), Math.max(q0, q1)]; achse === 'x' ? kasten(a0, a1, y0, y1, w0, w1, f, mod) : kasten(w0, w1, y0, y1, a0, a1, f, mod); };
    const voll = (a0, a1, y0, y1) => {
      if (a1 - a0 < 0.01 || y1 - y0 < 0.01) return;
      if (!aus) return legen(a0, a1, y0, y1, c - INNEN / 2, c + INNEN / 2, innenF);
      if (nah && !ctx.nurKollision) { nur(() => legen(a0, a1, y0, y1, c, c - aus * W, farbe, 'nur')); legen(a0, a1, y0, y1, c, c - aus * 0.2, farbe, 'optik'); legen(a0, a1, y0, y1, c - aus * 0.2, c - aus * W, innenF, 'optik'); } else legen(a0, a1, y0, y1, c, c - aus * W, farbe);
    };
    let a = u0;
    for (const f of oeff.slice().sort((p, q) => p.u - q.u)) {
      const l = f.u - f.b / 2, r = f.u + f.b / 2;
      voll(a, l, y, y + hoch); voll(l, r, y, y + f.y0); voll(l, r, y + f.y1, y + hoch); a = r;
      oeffnung(achse, c, y, aus, f, legen);
    }
    voll(a, u1, y, y + hoch);
  }
  const punkt = (achse, c, u) => achse === 'x' ? [u, c] : [c, u];
  function oeffnung(achse, c, y, aus, f, legen) {
    const l = f.u - f.b / 2, r = f.u + f.b / 2, y0 = y + f.y0, y1 = y + f.y1, D = aus ? W : INNEN, m = aus ? c - aus * W / 2 : c, hd = D / 2 + 0.03;
    if (f.art === 'tuer') { const [x, zz] = punkt(achse, m, f.u); tueren.push({ x, y, z: zz, ry: achse === 'x' ? 0 : Math.PI / 2, b: +(f.b - 0.14).toFixed(2), h: +(f.y1 - 0.07).toFixed(2), art: aus ? 'haustuer' : 'haus' }); }
    if (f.brett) legen(l, r, y0, y1 - 0.12, m - 0.03, m + 0.03, P.wood); // vernagelt: hält Kugeln und Leute auf
    if (!nah || skelett && f.art !== 'tuer') return;
    optik(() => {
      const F = aus && f.art !== 'tuer' ? (stil === 'klinker' ? WEISS : RAHMEN) : aus ? STAHL : MOEBEL, k = f.art === 'loch' ? 0 : 0.07;
      if (k) { legen(l, l + k, y0, y1, m - hd, m + hd, F); legen(r - k, r, y0, y1, m - hd, m + hd, F); legen(l, r, y1 - k, y1, m - hd, m + hd, F); }
      if (f.art === 'fenster') {
        const mitte = y0 + (y1 - y0) * 0.5, off = S.z(); legen(l + k, r - k, y0, y0 + 0.05, m - 0.05, m + 0.05, F);
        if (!f.brett) { // Schiebefenster: obere Hälfte mit Scheibe, untere hochgeschoben oder zerschlagen
          legen(l + k, r - k, mitte - 0.025, mitte + 0.025, m - 0.04, m + 0.04, F);
          if (off < 0.62) legen(l + k, r - k, mitte, y1 - k, m - 0.006, m + 0.006, GLAS); else for (const s of [l + k, r - k]) { const q = 0.12 + S.z() * 0.2; legen(s === l + k ? s : s - q, s === l + k ? s + q : s, mitte + S.z() * 0.3, y1 - k, m - 0.005, m + 0.005, GLAS); }
        } else R.bretter(...(achse === 'x' ? [f.u, (y0 + y1) / 2, c + aus * 0.02] : [c + aus * 0.02, (y0 + y1) / 2, f.u]), achse === 'x' ? 0 : Math.PI / 2, f.b, y1 - y0, 5);
      }
      if (f.art === 'schau') { for (const q of [-1, 1]) legen(f.u + q * f.b / 6 - 0.025, f.u + q * f.b / 6 + 0.025, y0, y1, m - 0.03, m + 0.03, F); legen(l, r, y1 - 0.62, y1 - 0.56, m - 0.03, m + 0.03, F); legen(l, r, y1 - 0.56, y1 - k, m - 0.005, m + 0.005, GLAS); }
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
    if (k < n && nah && !skelett) optik(() => { // Bodenbelag und Deckenputz
      const f = (k ? nutzung : erd) === 'wohnen' ? DIELE : (k ? nutzung : erd) === 'lager' ? BETON : FLIESE, y = Y(k);
      kasten(-xi, xi, y, y + 0.012, zVorn + 0.02, zi, f); seite > 0 ? kasten(-xi, lochX, y, y + 0.012, -zi, zVorn, f) : kasten(lochX, xi, y, y + 0.012, -zi, zVorn, f);
    });
  }
  for (let k = 0; k < n; k++) {
    const y = Y(k), art = k ? nutzung : erd, wf = WAND[Math.floor(z() * WAND.length)];
    // Räume: Fläche neben dem Treppenhaus und Fläche davor, danach an Pfeilerachsen teilen
    const ziel = o.offen ? 1e9 : art === 'laden' ? 90 : art === 'lager' ? 200 : raum * (0.8 + z() * 0.5);
    const raeume = [seite > 0 ? { x0: -xi, x1: trX, z0: -zi, z1: trZ } : { x0: trX, x1: xi, z0: -zi, z1: trZ }, { x0: -xi, x1: xi, z0: trZ, z1: zi }].filter(r => r.x1 - r.x0 > 1.2 && r.z1 - r.z0 > 1.2);
    for (let i = 0; i < raeume.length; i++) {
      const r = raeume[i], w = r.x1 - r.x0, d = r.z1 - r.z0; if (w * d < ziel || raeume.length > 14) continue;
      const kx = pX.filter(v => v > r.x0 + 2.6 && v < r.x1 - 2.6), kz = (seiten[0] || seiten[1] ? pZ : [r.z0 + d * 0.38, r.z0 + d * 0.5, r.z0 + d * 0.6]).filter(v => v > r.z0 + 2.6 && v < r.z1 - 2.6);
      const querX = kx.length && (w > d * 0.9 || !kz.length); if (!querX && !kz.length) continue;
      const wahl = querX ? kx : kz, v = wahl[Math.floor((0.2 + z() * 0.6) * wahl.length)];
      raeume.splice(i--, 1, ...(querX ? [{ ...r, x1: v }, { ...r, x0: v }] : [{ ...r, z1: v }, { ...r, z0: v }]));
    }
    for (const r of raeume) { r.x = (r.x0 + r.x1) / 2; r.z = (r.z0 + r.z1) / 2; r.linien = []; r.tuer = []; r.k = kn(r.x, y, r.z); }
    const TR = { x0: Math.min(trX, seite * xi), x1: Math.max(trX, seite * xi), z0: -zi, z1: trZ, x: seite * (xi - trB / 2), z: zVorn + 0.72, linien: [], tuer: [], treppe: true };
    TR.k = kn(TR.x, y, TR.z); treppenPunkt.push(TR.k);
    // gemeinsame Wände, Türen als Spannbaum plus Rundwege
    const alle = [...raeume, TR], paare = [];
    alle.forEach((A, i) => alle.forEach((B, j) => {
      if (j <= i) return; const e = 1e-3;
      for (const [q, p] of [['x', 'z'], ['z', 'x']]) for (const [a, c] of [[A, B], [B, A]]) if (Math.abs(a[q + '1'] - c[q + '0']) < e) {
        const u0 = Math.max(a[p + '0'], c[p + '0']), u1 = Math.min(a[p + '1'], c[p + '1']); if (u1 - u0 < 0.05) continue;
        const seitlich = (A.treppe || B.treppe) && q === 'x'; // Seitenwand des Treppenhauses bleibt zu
        paare.push({ A, B, achse: p, c: a[q + '1'], u0, u1, mag: !seitlich && u1 - u0 > 1.7, wert: z() - (A.treppe || B.treppe ? 1 : 0) });
      }
    }));
    paare.sort((p, q) => p.wert - q.wert); const gruppe = new Map(alle.map((r, i) => [r, i]));
    for (const p of paare) {
      const a = gruppe.get(p.A), c = gruppe.get(p.B), rund = z(), lage = z(), kaputt = z(), oe = [];
      if (p.mag && (a !== c || rund < 0.5)) {
        for (const r of alle) if (gruppe.get(r) === c) gruppe.set(r, a);
        const loch = !p.A.treppe && !p.B.treppe && kaputt < schaden, breit = loch ? 1.7 : art === 'wohnen' ? 1.15 : 1.3, sp = p.u1 - p.u0 - breit - 0.5;
        let u = p.u0 + breit / 2 + 0.25 + sp * (0.15 + lage * 0.7); if (p.A.treppe || p.B.treppe) u = Math.max(p.u0 + breit / 2 + 0.1, Math.min(p.u1 - breit / 2 - 0.1, TR.x));
        oe.push({ u, b: breit, y0: 0, y1: loch ? 2.4 : 2.22, art: loch ? 'loch' : 'tuer' });
        const [tx, tz] = p.achse === 'x' ? [u, p.c] : [p.c, u], q = kn(tx, y, tz);
        for (const r of [p.A, p.B]) { kante(r.k, q); r.linien.push([navi.p[r.k], navi.p[q]]); r.tuer.push([tx, tz]); }
      }
      if (!skelett || p.A.treppe || p.B.treppe) wand(p.achse, p.c, p.u0 - (p.achse === 'x' ? 0 : INNEN / 2), p.u1 + (p.achse === 'x' ? 0 : INNEN / 2), y, h - DECKE, 0, oe, FARBE, skelett ? BETON : wf);
    }
    // Außenwände
    const vorn = oeffVorn(k), hinten = oeffHinten(k), links = oeffSeite(0, k), rechts = oeffSeite(1, k);
    if (!skelett) {
      wand('x', ZT, -X, X, y, h, 1, vorn, FARBE, wf); wand('x', -ZT, -X, X, y, h, -1, hinten, FARBE, wf);
      wand('z', -X, -ZT + W, ZT - W, y, h, -1, links, FARBE, wf); wand('z', X, -ZT + W, ZT - W, y, h, 1, rechts, FARBE, wf);
      if (k === 0) kasten(-X, X, 0, sockel, ZT - 0.02, ZT + 0.03, ZIER, 'optik');
    } else {
      for (const sx of pX.filter((_, i) => i % 2 === 0)) for (const q of [-zi + 0.2, 0, zi - 0.2]) if (!(inTreppe(sx) && q < trZ)) kasten(sx - 0.22, sx + 0.22, y, y + h - DECKE, q - 0.22, q + 0.22, BETON);
      if (k) for (const [x0, x1, z0, z1] of [[-X, X, ZT - 0.2, ZT], [-X, X, -ZT, -ZT + 0.2], [-X, -X + 0.2, -ZT, ZT], [X - 0.2, X, -ZT, ZT]]) kasten(x0, x1, y, y + (o.bruestung ?? 0.95), z0, z1, BETON);
    }
    for (const [liste, achse, c, aus] of [[vorn, 'x', ZT, 1], [hinten, 'x', -ZT, -1], [links, 'z', -X, -1], [rechts, 'z', X, 1]]) for (const f of liste) {
      const [fx, fz] = achse === 'x' ? [f.u, c - aus * 0.95] : [c - aus * 0.95, f.u], r = raeume.find(q => fx > q.x0 && fx < q.x1 && fz > q.z0 && fz < q.z1); if (!r) continue;
      if (f.art === 'tuer') { // Haustür: Punkt innen und außen
        const i = kn(fx, y, fz), a = kn(...(achse === 'x' ? [f.u, 0, c + aus * (sockel > 0.5 ? 0.6 + sockel / 0.18 * 0.3 : 1.1)] : [c + aus * 1.1, 0, f.u])), m = kn(...(achse === 'x' ? [f.u, y, c + aus * 0.12] : [c + aus * 0.12, y, f.u]));
        kante(r.k, i); kante(i, m); kante(m, a); r.linien.push([navi.p[r.k], navi.p[i]]); r.tuer.push([achse === 'x' ? f.u : c, achse === 'x' ? c : f.u]); navi.aussen.push({ k: a, vorn: aus > 0 });
        if (sockel > 0.3) stufen(f.u, c, aus);
      } else if (!f.brett) (r.fen ??= []).push([fx, fz, Math.atan2(achse === 'x' ? 0 : -aus, achse === 'x' ? -aus : 0)]);
    }
    treppe(k, k === n - 1);
    for (const r of raeume) einrichten(r, art, y, k);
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
  }
  for (const [p, k] of navi.steigen) kante(p, treppenPunkt[k]);
  delete navi.steigen; delete navi.offen;
  gesims(); aufbau(); if (leiter) feuerleiter(leiter);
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
    g.userData = { name: o.name, footprint: Math.hypot(X, ZT), hoehe, masse: [b, t], navi, steigen, tueren, beute, stockwerke: n }; return g;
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

  // ---------- Einrichtung: an Wänden, nie auf den Laufwegen ----------
  function einrichten(r, art, y, k) {
    const w = r.x1 - r.x0, d = r.z1 - r.z0, belegt = [], c = [r.x, y, r.z];
    // Fensterplätze für Bots, solange kein Möbel im Weg steht
    for (const f of (r.fen || []).filter((_, i) => i % 2 === 0).slice(0, 2)) { const p = [f[0], y, f[1]]; const i = kn(...p); kante(r.k, i); navi.fenster.push([i, +f[2].toFixed(2)]); r.linien.push([c, p]); }
    const frei = (x, q, hx, hz, luft = 0.5) => x - hx >= r.x0 + 0.02 && x + hx <= r.x1 - 0.02 && q - hz >= r.z0 + 0.02 && q + hz <= r.z1 - 0.02 && Math.hypot(Math.max(0, Math.abs(r.x - x) - hx), Math.max(0, Math.abs(r.z - q) - hz)) > luft
      && !r.linien.some(l => schneidet(x, q, hx, hz, l[0], l[1], luft)) && !r.tuer.some(t => Math.abs(t[0] - x) < hx + 0.9 && Math.abs(t[1] - q) < hz + 0.9) && !belegt.some(e => Math.abs(e[0] - x) < hx + e[2] && Math.abs(e[1] - q) < hz + e[3]);
    const stelle = (bw, bt, hoch, bau, frei0 = false) => { // bw = Breite an der Wand, bt = Tiefe
      for (let v = 0; v < 7; v++) {
        const s = Math.floor(z() * 4), a = z(), e = z(); let x, q, ry;
        if (frei0) { x = r.x0 + 0.9 + a * (w - 1.8); q = r.z0 + 0.9 + e * (d - 1.8); ry = s % 2 ? Math.PI / 2 : 0; }
        else if (s === 0) { x = r.x0 + bw / 2 + 0.1 + a * (w - bw - 0.2); q = r.z0 + bt / 2 + 0.1; ry = 0; } else if (s === 1) { x = r.x0 + bw / 2 + 0.1 + a * (w - bw - 0.2); q = r.z1 - bt / 2 - 0.1; ry = Math.PI; }
        else if (s === 2) { x = r.x0 + bt / 2 + 0.1; q = r.z0 + bw / 2 + 0.1 + a * (d - bw - 0.2); ry = Math.PI / 2; } else { x = r.x1 - bt / 2 - 0.1; q = r.z0 + bw / 2 + 0.1 + a * (d - bw - 0.2); ry = -Math.PI / 2; }
        const quer = Math.abs(Math.sin(ry)) > 0.5, hx = (quer ? bt : bw) / 2, hz = (quer ? bw : bt) / 2;
        if (!frei(x, q, hx, hz) || hoch > 1.1 && (r.fen || []).some(f => Math.abs(f[0] - x) < hx + 1 && Math.abs(f[1] - q) < hz + 1)) continue;
        belegt.push([x, q, hx + 0.1, hz + 0.1]); if (hoch) nur(() => kasten(x - hx, x + hx, y, y + hoch, q - hz, q + hz, P.wood, 'nur'));
        if (nah) optik(() => bau(x, q, ry)); return true;
      }
      return false;
    };
    const teil = (x, q, ry) => (f, W2, H, D, u, v, l = 0) => S.setz(f, new T.BoxGeometry(W2, H, D), [x + u * Math.cos(ry) + l * Math.sin(ry), y + v, q - u * Math.sin(ry) + l * Math.cos(ry)], [0, ry, 0]);
    const dinge = {
      bett: () => stelle(1.5, 2.1, 0.5, (x, q, ry) => { const p = teil(x, q, ry); p(MOEBEL, 1.5, 0.28, 2.05, 0, 0.2); p(MOEBEL, 1.5, 0.85, 0.07, 0, 0.5, -1); p(LEINEN, 1.4, 0.2, 1.95, 0, 0.43); p(POLSTER[Math.floor(S.z() * 4)], 1.46, 0.09, 1.3, 0, 0.53, 0.3); for (const s of [-0.35, 0.35]) p(LEINEN, 0.55, 0.12, 0.34, s, 0.58, -0.72); }),
      sofa: () => stelle(2.0, 0.9, 0.8, (x, q, ry) => { const p = teil(x, q, ry), f = POLSTER[Math.floor(S.z() * 4)]; p(f, 2, 0.4, 0.88, 0, 0.24); p(f, 2, 0.5, 0.24, 0, 0.6, -0.32); for (const s of [-0.9, 0.9]) p(f, 0.2, 0.62, 0.88, s, 0.31); for (const s of [-0.4, 0.4]) p(f, 0.76, 0.12, 0.6, s, 0.48, 0.1); }),
      schrank: () => stelle(1.2, 0.6, 2.05, (x, q, ry) => { const p = teil(x, q, ry); p(MOEBEL, 1.2, 2.05, 0.58, 0, 1.03); for (const s of [-0.3, 0.3]) { p(DIELE, 0.56, 1.85, 0.03, s, 1.05, 0.3); p(STAHL, 0.02, 0.14, 0.03, s * 0.2, 1.05, 0.33); } }),
      regal: () => stelle(1.25, 0.34, 1.8, (x, q, ry) => R.regal(x, y, q, ry)),
      kueche: () => stelle(2.4, 0.64, 0.92, (x, q, ry) => { const p = teil(x, q, ry); p(WEISS, 2.4, 0.86, 0.6, 0, 0.43); p(STAHL, 2.42, 0.05, 0.64, 0, 0.9); p(BLECH, 0.6, 0.88, 0.62, 0.85, 0.46, 0.01); for (const s of [-0.9, -0.3, 0.3]) p(RAHMEN, 0.02, 0.7, 0.01, s, 0.44, 0.31); p(WEISS, 2.2, 0.6, 0.32, 0, 1.85, -0.15); }),
      tisch: () => stelle(1.5, 0.9, 0.78, (x, q, ry) => { const um = S.z() < 0.3; R.tisch(x, y, q, ry, um); R.stuhl(x + 0.3, y, q + 0.75, S.z() * 6, S.z() < 0.4); }, true),
      schreibtisch: () => stelle(1.6, 0.8, 0.78, (x, q, ry) => { const p = teil(x, q, ry); p(MOEBEL, 1.6, 0.04, 0.8, 0, 0.75); for (const s of [-0.72, 0.72]) p(STAHL, 0.05, 0.73, 0.7, s, 0.37); p(STAHL, 0.4, 0.55, 0.6, 0.5, 0.3); p(RAHMEN, 0.55, 0.34, 0.03, -0.1, 1.05, -0.15); p(RAHMEN, 0.2, 0.12, 0.12, -0.1, 0.83, -0.15); p(RAHMEN, 0.42, 0.02, 0.14, -0.1, 0.78, 0.15); }),
      trennwand: () => stelle(2.2, 0.12, 1.4, (x, q, ry) => { const p = teil(x, q, ry); p(POLSTER[1], 2.2, 1.3, 0.06, 0, 0.72); for (const s of [-1.1, 1.1]) p(BLECH, 0.05, 1.42, 0.09, s, 0.71); p(BLECH, 2.2, 0.05, 0.09, 0, 1.4); }, true),
      akten: () => stelle(0.95, 0.6, 1.32, (x, q, ry) => { const p = teil(x, q, ry); for (const s of [-0.24, 0.24]) { p(BLECH, 0.46, 1.32, 0.6, s, 0.66); for (let i = 0; i < 4; i++) p(STAHL, 0.16, 0.03, 0.03, s, 0.2 + i * 0.32, 0.31); } }),
      ladenregal: () => stelle(2.6, 0.75, 1.5, (x, q, ry) => { const p = teil(x, q, ry); p(BLECH, 2.6, 1.5, 0.04, 0, 0.75); for (const v of [0.1, 0.5, 0.9, 1.25]) { p(WEISS, 2.6, 0.03, 0.72, 0, v); for (let i = 0; i < 7; i++) if (S.z() < 0.6) { const u = -1.1 + i * 0.36; p([KARTON, ...BUNT][Math.floor(S.z() * 5)], 0.22 + S.z() * 0.1, 0.14 + S.z() * 0.12, 0.22, u, v + 0.11, S.z() < 0.5 ? 0.2 : -0.2); } } }, true),
      tresen: () => stelle(2.8, 0.7, 1.08, (x, q, ry) => { const p = teil(x, q, ry); p(MOEBEL, 2.8, 1.02, 0.62, 0, 0.51); p(STAHL, 2.86, 0.05, 0.7, 0, 1.05); p(RAHMEN, 0.4, 0.3, 0.38, 0.8, 1.22); }, true),
      kisten: () => { const zwei = z() < 0.5; return stelle(1.25, 1.25, zwei ? 2.3 : 1.15, (x, q, ry) => { const p = teil(x, q, ry), f = S.z() < 0.5 ? P.wood : KARTON; for (let i = 0; i < (zwei ? 2 : 1); i++) { p(f, 1.2, 1.1, 1.2, 0, 0.6 + i * 1.15); if (f === P.wood) for (const v of [0.1, 1.05]) p(P.woodDark, 1.24, 0.1, 1.24, 0, v + i * 1.15 + 0.03); else p(LEINEN, 1.21, 0.02, 0.12, 0, 1.15 + i * 1.15); } }, z() < 0.6); },
      hochregal: () => stelle(3.2, 0.9, 2.6, (x, q, ry) => { const p = teil(x, q, ry); for (const s of [-1.58, 0, 1.58]) for (const l of [-0.42, 0.42]) p(STAHL, 0.07, 2.6, 0.07, s, 1.3, l); for (const v of [0.12, 1.0, 1.9]) { p(ROST, 3.2, 0.06, 0.9, 0, v); for (let i = 0; i < 4; i++) if (S.z() < 0.75) p(S.z() < 0.7 ? KARTON : P.wood, 0.5 + S.z() * 0.2, 0.4 + S.z() * 0.25, 0.6, -1.2 + i * 0.8, v + 0.32); } }, true),
      schutt: () => stelle(1.1, 1.1, 0, (x, q) => { const yy = y; S.als('optik', () => { for (let i = 0; i < 9; i++) S.setz(i % 2 ? KLINKER : PUTZ[2], new T.DodecahedronGeometry(0.06 + S.z() * 0.12, 0), [x + (S.z() - 0.5) * 1.1, yy + 0.04, q + (S.z() - 0.5) * 1.1], [S.z() * 3, S.z() * 3, 0], [1.3, 0.6, 1]); }); }, true),
    };
    const PLAN = { wohnen: [['bett', 'schrank', 'regal'], ['sofa', 'tisch', 'regal'], ['kueche', 'tisch', 'schrank'], ['bett', 'sofa', 'akten']][Math.floor(z() * 4)], buero: ['schreibtisch', 'akten', 'trennwand', 'schreibtisch', 'regal', 'trennwand'], laden: ['tresen', 'ladenregal', 'ladenregal', 'ladenregal', 'kisten', 'ladenregal'], lager: ['hochregal', 'kisten', 'hochregal', 'kisten', 'kisten', 'hochregal'], rohbau: ['kisten', 'schutt', 'schutt', 'kisten'] }[skelett ? 'rohbau' : art];
    const menge = Math.min(14, Math.max(2, Math.round(w * d / 6.5))); for (let i = 0; i < menge; i++) dinge[i < PLAN.length || art !== 'wohnen' ? PLAN[i % PLAN.length] : 'schutt']();
    if (nah && !skelett) optik(() => { R.unrat(r.x, y + 0.012, r.z, w - 0.8, d - 0.8, 8); const f = WEISS, L = art === 'wohnen' ? 0.35 : 1.4; for (const q of d > 6 ? [-d / 4, d / 4] : [0]) kasten(r.x - L / 2, r.x + L / 2, y + h - DECKE - 0.09, y + h - DECKE, r.z + q - 0.1, r.z + q + 0.1, f); });
    // Platz für eine Kiste: Ecke oder Wandstück ohne Möbel
    for (let v = 0; v < 24; v++) { const s = Math.floor(z() * 4), a = z(), x = s < 2 ? r.x0 + 1 + a * (w - 2) : s === 2 ? r.x0 + 0.85 : r.x1 - 0.85, q = s === 0 ? r.z0 + 0.85 : s === 1 ? r.z1 - 0.85 : r.z0 + 1 + a * (d - 2); if (frei(x, q, 0.7, 0.7, 0.05)) { beute.push({ x: +x.toFixed(2), y, z: +q.toFixed(2), rot: [0, Math.PI, Math.PI / 2, -Math.PI / 2][s] }); break; } }
  }
}

// ---------- Haustypen ----------
const L = [true, false], RE = [false, true], B2 = [true, true];
/** Alle Haustypen: Kürzel → Bauplan. Breiten sind Vielfache von 3 m, damit Häuserzeilen aufgehen. */
export const HAUSTYPEN = {
  reihe1: { name: 'Reihenhaus', b: 9, t: 16, n: 4, sockel: 0.9, tuer: 0, plan: 3, leiter: null, raum: 20 },
  reihe2: { name: 'Reihenhaus', b: 9, t: 17, n: 3, sockel: 0.9, tuer: 2, seite: -1, plan: 8, raum: 24 },
  reihe3: { name: 'Reihenhaus', b: 9, t: 16, n: 5, stil: 'kalk', tuer: 1, plan: 21, raum: 22, scharnier: [15, 35] },
  miet1: { name: 'Mietshaus', fahne: 'HOTEL', b: 12, t: 19, n: 5, leiter: 'vorn', plan: 5, wasserturm: true, raum: 22 },
  miet2: { name: 'Mietshaus mit Laden', schild: 'BÄCKEREI HARTWIG', b: 15, t: 19, n: 5, erd: 'laden', leiter: 'hinten', seite: -1, plan: 12, wasserturm: true, raum: 24 },
  miet3: { name: 'Mietshaus mit Laden', schild: 'WASCHSALON', b: 12, t: 18, n: 4, erd: 'laden', leiter: 'vorn', plan: 17, raum: 20, schaden: 0.4 },
  eckL: { name: 'Eckhaus mit Laden', schild: 'FEINKOST AM ECK', b: 18, t: 19, n: 4, erd: 'laden', seiten: L, seite: 1, leiter: 'hinten', plan: 31, wasserturm: true, scharnier: [46] },
  eckR: { name: 'Eckhaus mit Laden', schild: 'EISENWAREN BRANDT', b: 18, t: 19, n: 4, erd: 'laden', seiten: RE, seite: -1, leiter: 'hinten', plan: 34, wasserturm: true },
  eckHL: { name: 'Eckhaus', b: 15, t: 19, n: 6, seiten: L, seite: 1, plan: 45, stil: 'kalk', raum: 22 },
  eckHR: { name: 'Eckhaus', b: 15, t: 19, n: 6, seiten: RE, seite: -1, plan: 46, stil: 'kalk', raum: 22 },
  buero1: { name: 'Bürohaus', b: 21, t: 19, n: 5, stil: 'beton', nutzung: 'buero', seiten: B2, plan: 52, raum: 60 },
  buero2: { name: 'Bürohaus', schild: 'BUCHHANDLUNG', fahne: 'KONTOR', b: 18, t: 20, n: 7, stil: 'kalk', nutzung: 'buero', erd: 'laden', seite: -1, plan: 57, raum: 45, scharnier: [14] },
  hoch1: { name: 'Hochhaus', b: 24, t: 20, n: 4, stil: 'kalk', nutzung: 'buero', seiten: B2, plan: 61, raum: 60, scharnier: [37], turm: [[22, 12, 14, 3.5], [16, 9, 7, 3.5]] },
  hoch2: { name: 'Hochhaus', schild: 'KAUFHAUS LINDEN', fahne: 'LINDEN', b: 30, t: 20, n: 4, stil: 'beton', nutzung: 'buero', erd: 'laden', seiten: B2, seite: -1, plan: 66, raum: 70, turm: [[26, 10, 26, 4.75]] },
  hoch3: { name: 'Hochhaus', b: 24, t: 20, n: 3, stil: 'beton', nutzung: 'buero', seiten: B2, plan: 69, raum: 60, turm: [[21, 12, 19, 3.6]] },
  nadel: { name: 'Eisenhafener Turm', b: 36, t: 24, n: 5, stil: 'kalk', nutzung: 'buero', seiten: B2, plan: 73, raum: 70, turm: [[32, 16, 12, 3.5], [24, 13, 12, 3.5], [16, 11, 8, 3.5], [10, 8, 4, 3.5]], spitze: 26 },
  lager1: { name: 'Lagerhaus', b: 24, t: 20, n: 2, h: 4.4, nutzung: 'lager', seiten: B2, plan: 81, leiter: 'hinten', schaden: 0.6 },
  lager2: { name: 'Lagerhaus', b: 30, t: 20, n: 3, h: 4.4, nutzung: 'lager', seite: -1, seiten: B2, plan: 84, leiter: 'hinten', schaden: 0.6 },
  diner: { name: 'Imbiss', schild: 'IMBISS ZUR FÄHRE', fahne: 'IMBISS', b: 15, t: 12, n: 1, stil: 'beton', nutzung: 'laden', erd: 'laden', seiten: B2, plan: 91 },
  laden1: { name: 'Ladenzeile', schild: 'PFANDLEIHE', fahne: 'PFAND', b: 12, t: 16, n: 2, erd: 'laden', leiter: 'hinten', plan: 95, raum: 30 },
  rohbau: { name: 'Rohbau', b: 24, t: 20, n: 6, stil: 'beton', nutzung: 'lager', skelett: true, plan: 101 },
  parkhaus: { name: 'Parkhaus', b: 30, t: 20, n: 4, stil: 'beton', nutzung: 'lager', skelett: true, seite: -1, bruestung: 1.05, plan: 105 },
};
const SCHILDFARBE = [0x2b3a35, 0x5a1614, 0x1f2f45, 0x3a2c1c, 0x1b1b1d];
const bauer = (id) => (ctx) => haus(ctx, HAUSTYPEN[id]);
/** Kürzel → Baufunktion fn(ctx). */
export const HAEUSER = Object.fromEntries(Object.keys(HAUSTYPEN).map(id => [id, bauer(id)]));
export const buildReihenhaus = HAEUSER.reihe1, buildMietshaus = HAEUSER.miet1, buildLadenhaus = HAEUSER.miet2, buildEckhaus = HAEUSER.eckL, buildBuerohaus = HAEUSER.buero1, buildHochhaus = HAEUSER.hoch1, buildLagerhaus = HAEUSER.lager1, buildImbiss = HAEUSER.diner, buildRohbau = HAEUSER.rohbau, buildParkhaus = HAEUSER.parkhaus;
