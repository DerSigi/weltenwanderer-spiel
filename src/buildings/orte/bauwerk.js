// Baukasten für Bauwerke nach echten Orten: Grundrisse werden als Räume (Rechtecke) je Etage beschrieben, daraus entstehen
// Wände, Decken, Dächer, Brüstungen, Fenster und Türen von selbst. Gebaut wird wie in src/buildings/stadt.js in drei Stufen
// (ctx.stufe 0 nah mit Einrichtung, 1 mittel, 2 fern) und im Server nur als Kollision. Koordinaten in Metern, +x Osten, +z Süden.
//
// bauwerk(ctx, o), o:
//   name, plan (Startwert des Zufalls), sockel (Höhe des Erdgeschossbodens, 0,12)
//   grund (0) Nummer der Etage auf Geländehöhe, wenn darunter noch Keller liegen
//   farbe Außenwand (je Raum: aussen), zier Gesimse und Rahmen, dach Dachbelag, bruestung (0,95)
//   fenster { b, y0, y1, giebel, gitter } Standardfenster
//   etagen [{ h, raeume, oeff, fenster?, ding?, luken? }] von unten nach oben
//     raeume [{ n, r: [x0,z0,x1,z1] oder Liste davon, w Wandfarbe, boden, decke, f Fensterabstand (0 = keine), p Paneel unten, art Füllmöbel,
//               menge, luft (kein Boden, Geländer ringsum; wand: true = Wände), oval (runde Ecken), licht 'kron'|'feld'|'laterne'|null }]
//             bilder: [Abstand, Breite, Höhe] Gemälde ringsum
//             Räume mit gemeinsamer Kante bekommen eine Wand. Ohne Nachbar entsteht eine Außenwand, über dem Dach der unteren Etage eine Fassade.
//     oeff   [[art, x, z, breite?, { y0, y1, giebel }?]] auf einer Wand: t Tür · d Flügeltür · b Bogen · o ganz offen · l Mauerdurchbruch · g Tor ·
//             f Fenster · s Schaufenster · v vergittert (zu)
//     ding   [[name, x, z, rot 0–3, …weitere Angaben]] Einrichtung, rot 0 = Vorderseite nach Süden (+z); Namen in dinge.js
//     luken  [[x, z, breite?]] Löcher im Boden dieser Etage (auf dem Dach: letzter Eintrag mit raeume: [])
//   tuer Aussehen der Türen (edel | edeldunkel | stahl | gitter), haustuer das der Außentüren, je Öffnung { blatt }
//   treppen [{ r: [x0,z0,x1,z1], ri 'n'|'s'|'o'|'w' (Richtung bergauf), von, nach (Etagen oder { y }), art 'stein'|'holz'|'stahl'|'block', gel: false }]
//   saeulen [[x, z, r, y0, y1]] · extra(K) für alles Übrige
// Prüfen: node tools/test-orte.mjs [karte]
import { sammler, requisiten, alsStoff, GLAS } from '../baukasten.js';
import { DINGE, FUELLUNG, stelle, FARBEN as F } from './dinge.js';

export const FARBEN = F;
const D = 0.3, AUS = 0.06, MITTE = 0.16, INNEN = 0.3, HALB = 0.1; // Decke; Außenwand: Überstand, Schichtgrenze, Innenseite; halbe Innenwand
const zaehler = (s) => { s = (s * 7919 + 101) % 2147483647; const z = () => (s = (s * 48271) % 2147483647) / 2147483647; z(); z(); z(); return z; };
const sortiert = (l) => [...new Set(l.map(v => +v.toFixed(3)))].sort((a, b) => a - b);
const in_ = (r, x, z) => x > r[0] && x < r[2] && z > r[1] && z < r[3];
const ART = { t: { b: 1.4, y1: 2.3 }, d: { b: 2.2, y1: 2.55 }, b: { b: 2.6, y1: 2.75 }, o: { b: 3 }, l: { b: 1.8, y1: 2.35 }, g: { b: 4, y1: 3.2 }, f: {}, s: { b: 2.4, y0: 0.45, y1: 2.9 }, v: { b: 1.4, y1: 2.3 } };

const OVAL = (r) => typeof r.oval === 'number' ? r.oval : 0.62; // Anteil der runden Ecken an der halben Wand

export function bauwerk(ctx, o) {
  const { THREE: T } = ctx, stufe = ctx.stufe || 0, nah = stufe === 0 && !ctx.nurKollision, fern = stufe === 2 && !ctx.nurKollision;
  const g = new T.Group(), S = sammler(ctx), R = requisiten(ctx, S), z = zaehler(o.plan ?? 1);
  S.mauer = false; S.licht = 'gleich'; S.ruhig = true;
  const farbe = o.farbe ?? F.kalkstein, zier = o.zier ?? F.weiss, dachF = o.dach ?? F.dach, BR = o.bruestung ?? 0.95;
  const kasten = (x0, x1, y0, y1, z0, z1, f, mod = S.modus) => { if (x1 - x0 < 0.004 || y1 - y0 < 0.004 || z1 - z0 < 0.004) return; S.add(f, new T.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), mod); };
  const optik = (fn) => S.als('optik', fn), drinnen = (fn) => { const alt = S.drin; S.drin = true; fn(); S.drin = alt; }, nur = (fn) => S.als('nur', fn);
  const tueren = [], durch = [], navi = { p: [], k: [], aussen: [], fenster: [] }, beute = [], steigen = [], hinweise = [], fehler = [];
  const kn = (...p) => navi.p.push(p.map(v => +v.toFixed(2))) - 1;

  // ---------- Etagen und Raster ----------
  let hoch = o.sockel ?? 0.12;
  const ET = o.etagen.map((e, k) => { const y = hoch; hoch += e.h || 0; return { ...e, k, y, h: e.h || 0, raeume: (e.raeume || []).map(r => ({ ...r, rs: Array.isArray(r.r[0]) ? r.r : [r.r] })) }; });
  if (ET.at(-1).raeume.length) ET.push({ k: ET.length, y: hoch, h: 0, raeume: [] });
  const DACH = { n: 'Dach', dach: true }, raum = (e, x, q) => e?.raeume.find(r => r.rs.some(a => in_(a, x, q))) || null;
  const wer = (k, x, q) => raum(ET[k], x, q) || (k && raum(ET[k - 1], x, q) ? DACH : null);
  const Y = (v) => typeof v === 'number' ? ET[v].y : v.y;
  const treppen = (o.treppen || []).map(t => ({ gel: true, art: 'stein', ...t, y0: Y(t.von), y1: Y(t.nach) }));
  const loecher = (k) => [...treppen.filter(t => Math.abs(t.y1 - ET[k].y) < 0.02).map(t => t.r), ...(ET[k].luken || []).map(([x, q, b = 1.4]) => [x - b / 2, q - b / 2, x + b / 2, q + b / 2]), ...(ET[k].offen || [])];
  for (const e of ET) {
    const l = [...e.raeume, ...(ET[e.k - 1]?.raeume || [])].flatMap(r => r.rs);
    e.xs = sortiert(l.flatMap(r => [r[0], r[2]])); e.zs = sortiert(l.flatMap(r => [r[1], r[3]])); e.loch = loecher(e.k); e.sperr = []; e.haengt = [];
  }
  const GR = o.grund ?? 0, [X0, X1, Z0, Z1] = [ET[GR].xs[0], ET[GR].xs.at(-1), ET[GR].zs[0], ET[GR].zs.at(-1)];

  // Innenraum für das Licht: feines Raster je Etage, 0,2 m von den Außenwänden zurückgesetzt
  if (!ctx.nurKollision) {
    const M = 5, nx = Math.ceil((X1 - X0) * M) + 2, nz = Math.ceil((Z1 - Z0) * M) + 2, karte = ET.map(e => { const a = new Uint8Array(nx * nz); for (const r of e.raeume.flatMap(q => q.rs)) for (let i = Math.max(0, Math.round((r[0] - X0) * M)); i < Math.min(nx, Math.round((r[2] - X0) * M)); i++) for (let j = Math.round((r[1] - Z0) * M); j < Math.min(nz, Math.round((r[3] - Z0) * M)); j++) a[j * nx + i] = 1;
      const b = a.slice(); for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) if (a[j * nx + i] && !(i && j && a[j * nx + i - 1] && a[j * nx + i + 1] && a[(j - 1) * nx + i] && a[(j + 1) * nx + i])) b[j * nx + i] = 0; return b; });
    S.innen = (x, y, q) => { const i = Math.floor((x - X0) * M), j = Math.floor((q - Z0) * M); if (i < 0 || j < 0 || i >= nx || j >= nz) return false; for (const e of ET) if (e.h && y > e.y - 0.05 && y < e.y + e.h - 0.05) return karte[e.k][j * nx + i] === 1; return false; };
  }

  if (fern) { for (const e of ET) for (const r of e.raeume) for (const a of r.rs) kasten(a[0], a[2], e.y - (e.k ? 0 : e.y), e.y + e.h, a[1], a[3], farbe); o.fern?.({ T, S, kasten, ET, F }); S.innen = null; S.fertig(g); return fertig(); }

  // ---------- Platten: Rechtecke aus Rasterzellen, Löcher ausgespart ----------
  function platten(k, test, fn) {
    const e = ET[k], L = e.loch, xs = sortiert([...e.xs, ...L.flatMap(r => [r[0], r[2]])]), zs = sortiert([...e.zs, ...L.flatMap(r => [r[1], r[3]])]); let offen = [];
    for (let j = 0; j < zs.length; j++) {
      const neu = []; if (j < zs.length - 1) for (let i = 0; i < xs.length - 1; i++) {
        const x = (xs[i] + xs[i + 1]) / 2, q = (zs[j] + zs[j + 1]) / 2, w = !L.some(r => in_(r, x, q)) && test(x, q); if (!w) continue;
        const a = neu.at(-1); if (a && a.w === w && a.x1 === xs[i]) a.x1 = xs[i + 1]; else neu.push({ x0: xs[i], x1: xs[i + 1], z0: zs[j], w });
      }
      for (const a of offen) { const b = neu.find(c => c.x0 === a.x0 && c.x1 === a.x1 && c.w === a.w); if (b) b.z0 = a.z0; else fn(a.x0, a.x1, a.z0, zs[j], a.w); }
      offen = neu;
    }
  }
  for (const e of ET) {
    const k = e.k; platten(k, (x, q) => { const r = wer(k, x, q); return r && !r.luft; }, (x0, x1, z0, z1) => kasten(x0, x1, k ? e.y - D : -0.6, e.y, z0, z1, F.beton));
    if (nah || stufe === 1 && k === ET.length - 1) optik(() => platten(k, (x, q) => { const r = wer(k, x, q); return r && !r.luft && r; }, (x0, x1, z0, z1, r) => { S.drin = !r.dach; kasten(x0, x1, e.y, e.y + 0.012, z0, z1, r.dach ? dachF : r.boden ?? F.parkett); S.drin = false; }));
    if (nah && k) optik(() => platten(k, (x, q) => { const r = raum(ET[k - 1], x, q), u = wer(k, x, q); return r && !u?.luft && r; }, (x0, x1, z0, z1, r) => drinnen(() => kasten(x0, x1, e.y - D - 0.02, e.y - D + 0.01, z0, z1, r.decke ?? F.decke))));
    for (const r of e.loch) { e.sperr.push([(r[0] + r[2]) / 2, (r[1] + r[3]) / 2, (r[2] - r[0]) / 2 + 0.7, (r[3] - r[1]) / 2 + 0.7]); if (nah && wer(k, (r[0] + r[2]) / 2, (r[1] + r[3]) / 2)) optik(() => { const f = F.stahl, y = e.y; for (const [a, b, c, d] of [[r[0] - 0.05, r[0], r[1], r[3]], [r[2], r[2] + 0.05, r[1], r[3]], [r[0], r[2], r[1] - 0.05, r[1]], [r[0], r[2], r[3], r[3] + 0.05]]) kasten(a, b, y - D - 0.03, y + 0.02, c, d, f); }); }
  }
  for (const t of treppen) for (const e of ET) if (Math.abs(e.y - t.y0) < 0.02) e.sperr.push([(t.r[0] + t.r[2]) / 2, (t.r[1] + t.r[3]) / 2, (t.r[2] - t.r[0]) / 2 + 0.7, (t.r[3] - t.r[1]) / 2 + 0.7]);

  // ---------- Wände ----------
  for (const e of ET) {
    const k = e.k, { xs, zs } = e, seg = [], frei = (e.oeff || []).map(a => ({ art: a[0], x: a[1], z: a[2], ...ART[a[0]], ...(a[3] ? { b: a[3] } : {}), ...(a[4] || {}) })), FN = { b: 1.3, y0: 0.85, y1: 2.6, abstand: 3.2, ...o.fenster, ...e.fenster };
    const zelle = xs.slice(1).map((x, i) => zs.slice(1).map((q, j) => wer(k, (x + xs[i]) / 2, (q + zs[j]) / 2)));
    const lauf = (achse, linien, quer, hol) => { for (let i = 0; i < linien.length; i++) { let s = null; for (let j = 0; j < quer.length - 1; j++) { const A = hol(i - 1, j), B = hol(i, j); if (A === B) { s = null; continue; } if (s && s.A === A && s.B === B) s.u1 = quer[j + 1]; else seg.push(s = { achse, c: linien[i], u0: quer[j], u1: quer[j + 1], A, B }); } } };
    lauf('z', xs, zs, (i, j) => zelle[i]?.[j] ?? null); lauf('x', zs, xs, (i, j) => zelle[j]?.[i] ?? null);
    const art = (s) => { const { A, B } = s, d = (r) => r?.dach, i = (r) => r && !r.dach; if (d(A) || d(B)) return i(A) || i(B) ? 'aussen' : 'bruestung'; if (!A || !B) return 'aussen'; if (A.luft && B.luft) return null; if (A.luft && !A.wand || B.luft && !B.wand) return 'gelaender'; return 'innen'; };
    for (const s of seg) { s.typ = art(s); s.fest = s.typ === 'innen' || s.typ === 'aussen'; }
    const hell = (q) => q && !q.dach;
    for (const s of seg) {
      if (!s.typ) continue; const { achse, c, u0, u1, A, B } = s, meine = [];
      for (const f of frei) { const [u, w] = achse === 'x' ? [f.x, f.z] : [f.z, f.x]; if (Math.abs(w - c) < 0.06 && u > u0 && u < u1) { if (f.da) continue; f.da = true; f.b = f.b ?? FN.b; if (u - f.b / 2 < u0 - 0.01 || u + f.b / 2 > u1 + 0.01) fehler.push(`Öffnung ${f.art} bei ${f.x}, ${f.z} (Etage ${k}) ragt über die Wand ${u0}…${u1}`); meine.push({ ...f, u, y0: f.y0 ?? (f.art === 'f' ? FN.y0 : 0), y1: Math.min(f.y1 ?? (f.art === 'f' ? FN.y1 : 99), e.h ? e.h - D : 99) }); } }
      const verl = (ende) => !seg.some(t => t !== s && t.typ && t.achse === achse && t.c === c && (ende ? t.u0 === u1 : t.u1 === u0));
      if (s.typ === 'gelaender' || s.typ === 'bruestung') { gelaender(s, meine, e.y); continue; }
      const aus = s.typ === 'innen' ? 0 : hell(A) ? 1 : -1, r = aus > 0 ? A : B; // Außenrichtung
      if (aus && r.f !== 0) { // Fensterreihe
        const L = u1 - u0, ab = r.f || FN.abstand, n = r.oval ? Math.floor((L * (1 - OVAL(r)) + ab - FN.b) / ab) : Math.max(0, Math.floor((L - 0.9) / ab)) || (L > 2.6 ? 1 : 0);
        for (let i = 0; i < n; i++) { const u = (u0 + u1) / 2 + (i - (n - 1) / 2) * ab, [px, pz] = achse === 'x' ? [u, c + aus] : [c + aus, u]; if (meine.some(f => Math.abs(f.u - u) < (f.b + FN.b) / 2 + 0.35)) continue; if (treppen.some(t => t.y1 > e.y + 1 && t.y0 < e.y + 1 && in_([t.r[0] - 0.3, t.r[1] - 0.3, t.r[2] + 0.3, t.r[3] + 0.3], px, pz)) || (r.zu || []).some(q => Math.abs(q - u) < ab / 2)) continue; meine.push({ art: 'f', u, b: FN.b, y0: FN.y0, y1: FN.y1, giebel: FN.giebel, auto: true }); }
      }
      const oben = (q) => { const [px, pz] = achse === 'x' ? [(u0 + u1) / 2, c + q * 0.4] : [c + q * 0.4, (u0 + u1) / 2], w = k + 1 < ET.length && wer(k + 1, px, pz); return w && w.luft ? e.h : e.h - D + 0.04; };
      if (aus) {
        const v0 = verl(0) && achse === 'x' ? AUS : 0, v1 = verl(1) && achse === 'x' ? AUS : 0, z0 = verl(0) && achse === 'z' ? AUS : 0, z1 = verl(1) && achse === 'z' ? AUS : 0;
        schicht(achse, c + aus * AUS, c - aus * MITTE, u0 - v0 - z0, u1 + v1 + z1, !k ? -0.3 : k === GR ? e.y - 0.6 : e.y, e.y + e.h, e.y, meine, r.aussen ?? e.farbe ?? farbe);
        schicht(achse, c - aus * MITTE, c - aus * INNEN, u0, u1, e.y, e.y + oben(-aus), e.y, meine, r.w ?? F.wand, r, -aus);
      } else {
        const inn = (ende) => { const u = ende ? u1 + 0.3 : u0 - 0.3; return verl(ende) && [-0.3, 0.3].every(q => hell(achse === 'x' ? wer(k, u, c + q) : wer(k, c + q, u))) ? HALB : 0; };
        const e0 = achse === 'x' ? inn(0) : 0, e1 = achse === 'x' ? inn(1) : 0;
        schicht(achse, c - HALB, c, u0 - e0, u1 + e1, e.y, e.y + oben(-1), e.y, meine, A.w ?? F.wand, A, -1); schicht(achse, c, c + HALB, u0 - e0, u1 + e1, e.y, e.y + oben(1), e.y, meine, B.w ?? F.wand, B, 1);
      }
      if (aus && k && stufe < 2 && o.band !== false) optik(() => { const p = c + aus * AUS, q = aus > 0 ? [p - 0.01, p + 0.09] : [p - 0.09, p + 0.01]; achse === 'x' ? kasten(u0 - 0.1, u1 + 0.1, e.y - 0.27, e.y - 0.03, ...q, zier) : kasten(...q, e.y - 0.27, e.y - 0.03, u0 - 0.1, u1 + 0.1, zier); }); // Gurtgesims
      for (const f of meine) oeffnung(s, f, aus, e, FN, r);
    }
    for (const f of frei) if (!f.da) fehler.push(`Öffnung ${f.art} bei ${f.x}, ${f.z} (Etage ${k}) liegt auf keiner Wand`);
  }

  /** Eine Wandschicht von q0 bis q1 (quer), mit Öffnungen. raum + seite: Leisten, Paneel und Gesims auf der Raumseite. */
  function schicht(achse, q0, q1, u0, u1, y0, y1, boden, oeff, f, r = null, seite = 0) {
    const a = Math.min(q0, q1), b = Math.max(q0, q1), leg = (l, h, v0, v1, p0, p1, fa, mod) => achse === 'x' ? kasten(l, h, v0, v1, p0, p1, fa, mod) : kasten(p0, p1, v0, v1, l, h, fa, mod);
    S.drin = !!r; const innen = seite > 0 ? b : a, vor = (t) => seite > 0 ? [innen, innen + t] : [innen - t, innen];
    const voll = (l, h, v0, v1) => {
      if (h - l < 0.01 || v1 - v0 < 0.01) return; if (ctx.nurKollision) leg(l, h, v0, v1, a, b, f);
      else { // nur Vorder- und Rückseite (und die Enden der Wand): Stirnflächen zwischen den Stücken würden als helle Linien durchblitzen
        const x = achse === 'x', G = x ? new T.BoxGeometry(h - l, v1 - v0, b - a) : new T.BoxGeometry(b - a, v1 - v0, h - l), I = [...G.index.array], s = (i) => I.slice(i * 6, i * 6 + 6), E = [...(h === u1 ? s(x ? 0 : 4) : []), ...(l === u0 ? s(x ? 1 : 5) : [])];
        G.setIndex([...(x ? [...s(4), ...s(5)] : [...s(0), ...s(1)]), ...E]); x ? G.translate((l + h) / 2, (v0 + v1) / 2, (a + b) / 2) : G.translate((a + b) / 2, (v0 + v1) / 2, (l + h) / 2); S.add(f, G);
      }
      if (!r || !nah) return;
      optik(() => { if (v0 <= boden + 0.01) { if (r.p != null) { const t = Math.min(v1, boden + 1.0); leg(l, h, v0, t, ...vor(0.025), r.p); if (t === boden + 1.0) leg(l, h, t, t + 0.06, ...vor(0.045), r.p); } leg(l, h, v0, Math.min(v1, boden + 0.13), ...vor(0.035), r.leiste ?? zier); } if (v1 >= y1 - 0.01 && v1 - v0 > 0.3 && r.stuck !== false) { leg(l, h, y1 - 0.2, y1 - 0.03, ...vor(0.05), r.leiste ?? zier); leg(l, h, y1 - 0.12, y1 - 0.03, ...vor(0.12), r.leiste ?? zier); } });
    };
    let l = u0; for (const w of oeff.slice().sort((p, q) => p.u - q.u)) { const p = w.u - w.b / 2, q = w.u + w.b / 2; voll(l, p, y0, y1); voll(p, q, y0, boden + w.y0); voll(p, q, boden + w.y1, y1); l = q; } voll(l, u1, y0, y1); S.drin = false;
  }
  function oeffnung(s, f, aus, e, FN, r) {
    const { achse, c } = s, [q0, q1] = aus ? [Math.min(c + aus * AUS, c - aus * INNEN), Math.max(c + aus * AUS, c - aus * INNEN)] : [c - HALB, c + HALB], m = (q0 + q1) / 2, l = f.u - f.b / 2, h = f.u + f.b / 2, y0 = e.y + f.y0, y1 = e.y + f.y1;
    const leg = (a, b, v0, v1, p0, p1, fa, mod) => achse === 'x' ? kasten(a, b, v0, v1, p0, p1, fa, mod) : kasten(p0, p1, v0, v1, a, b, fa, mod), ort = (v) => achse === 'x' ? [f.u, v] : [v, f.u];
    if (f.art !== 'f' && f.art !== 's') { const [x, q] = ort(c); e.sperr.push([x, q, f.b / 2 + 0.55, 0.55 + f.b / 2]); if (f.art !== 'v') durch.push({ ...(f.y0 > 0.45 ? { klettern: true } : {}), art: f.art, x, y: y0, z: q, b: f.b, quer: achse === 'z', etage: e.k }); }
    if (f.art === 't' || f.art === 'd') {
      const [x, q] = ort(m), ry = (achse === 'x' ? 0 : Math.PI / 2) + (f.anschlag ? Math.PI : 0); tueren.push({ x, y: e.y, z: q, ry, b: +(f.b - 0.14).toFixed(2), h: +(f.y1 - 0.07).toFixed(2), art: 'haus', blatt: f.blatt ?? (aus ? o.haustuer : null) ?? o.tuer ?? 'edel', ...(f.art === 'd' ? { fluegel: 2 } : {}) });
      const [ax, az] = ort(m - 1.15), [bx, bz] = ort(m + 1.15), a = kn(ax, e.y, az), i = kn(x, e.y, q), b = kn(bx, e.y, bz); navi.k.push([a, i], [i, b]);
    }
    if (f.art === 'v' || f.art === 'f' && FN.gitter) for (let u = l + 0.12; u < h - 0.05; u += 0.17) leg(u - 0.014, u + 0.014, y0, y1, m - 0.014, m + 0.014, F.stahl); // feste Stäbe: hindurchschießen geht, hindurchgehen nicht
    if (stufe > 1) return;
    optik(() => {
      { // Laibung
        const w = f.art === 'l' ? F.ziegel : r?.w ?? F.wand, d = 0.012; if (f.art === 'l' || f.art === 'o') { leg(l, l + d, y0, y1, q0, q1, w); leg(h - d, h, y0, y1, q0, q1, w); leg(l, h, y1 - d, y1, q0, q1, w); } if (f.y0 > 0) leg(l, h, y0, y0 + d, q0, q1, zier);
      }
      const Z = f.art === 'l' ? null : aus ? zier : r?.leiste ?? zier, d = 0.07;
      if (Z && f.art !== 'o') { const u = aus ? 0.015 : 0.035; leg(l, l + d, y0, y1, q0 - u, q1 + u, Z); leg(h - d, h, y0, y1, q0 - u, q1 + u, Z); leg(l, h, y1 - d, y1, q0 - u, q1 + u, Z);
        if (nah && f.art !== 'f' && f.art !== 's') for (const [p, v] of aus ? [[aus > 0 ? q0 : q1, -aus]] : [[q0, -1], [q1, 1]]) { const w = v > 0 ? [p, p + 0.05] : [p - 0.05, p]; leg(l - 0.14, l, y0, y1 + 0.14, ...w, Z); leg(h, h + 0.14, y0, y1 + 0.14, ...w, Z); leg(l, h, y1, y1 + 0.14, ...w, Z); } }
      if (aus && (f.art === 'f' || f.art === 's' || f.art === 'd')) { // Faschen, Bank und Giebel außen
        const p = c + aus * AUS, w = (t) => aus > 0 ? [p - 0.02, p + t] : [p - t, p + 0.02]; leg(l - 0.16, l, y0, y1, ...w(0.05), zier); leg(h, h + 0.16, y0, y1, ...w(0.05), zier); leg(l - 0.2, h + 0.2, y1, y1 + 0.2, ...w(0.08), zier); if (f.art !== 'd') leg(l - 0.2, h + 0.2, y0 - 0.14, y0, ...w(0.16), zier);
        if (f.giebel && nah) { leg(l - 0.26, h + 0.26, y1 + 0.2, y1 + 0.3, ...w(0.2), zier); const sh = new T.Shape(), b = f.b / 2 + 0.26; if (f.giebel === 'rund') { sh.moveTo(-b, 0); sh.quadraticCurveTo(0, b * 0.9, b, 0); } else { sh.moveTo(-b, 0); sh.lineTo(0, b * 0.5); sh.lineTo(b, 0); } const G = new T.ExtrudeGeometry(sh, { depth: 0.16, bevelEnabled: false }); const [x, q] = ort(p); S.setz(zier, G, [x, y1 + 0.3, q], [0, achse === 'x' ? (aus > 0 ? 0 : Math.PI) : (aus > 0 ? Math.PI / 2 : -Math.PI / 2), 0]); }
      }
      if (f.art === 'f') {
        if (FN.gitter) { for (const v of [0.3, 0.7]) leg(l, h, y0 + (y1 - y0) * v, y0 + (y1 - y0) * v + 0.035, m - 0.02, m + 0.02, F.stahl); }
        else { const mi = y0 + (y1 - y0) * 0.52, zu = S.z() < 0.7; leg(l, h, mi - 0.025, mi + 0.025, m - 0.035, m + 0.035, zier); leg(l + d, h - d, y0, y0 + 0.05, m - 0.04, m + 0.04, zier); leg(f.u - 0.018, f.u + 0.018, mi, y1 - d, m - 0.02, m + 0.02, zier); if (nah) leg(l + d, h - d, (mi + y1) / 2 - 0.015, (mi + y1) / 2 + 0.015, m - 0.02, m + 0.02, zier); if (zu) leg(l + d, h - d, mi, y1 - d, m - 0.005, m + 0.005, GLAS); } // unten hochgeschoben: Fenster sind immer Einstiege
        if (nah && aus && r?.vorhang != null) drinnen(() => { for (const v of [-1, 1]) { const u = v > 0 ? h + 0.02 : l - 0.02, i = c - aus * (INNEN + 0.09); for (let j = 0; j < 4; j++) { const p = u - v * j * 0.1; leg(p - 0.055, p + 0.055, e.y + 0.03, y1 + 0.2, i - 0.035 - (j % 2) * 0.03, i + 0.035 + (j % 2) * 0.02, r.vorhang); } if (v > 0) leg(l - 0.25, h + 0.25, y1 + 0.2, y1 + 0.34, i - 0.1, i + 0.1, r.vorhang); } });
      }
      if (f.art === 's') { for (const q of [-1, 1]) leg(f.u + q * f.b / 6 - 0.025, f.u + q * f.b / 6 + 0.025, y0, y1, m - 0.03, m + 0.03, F.stahl); leg(l, h, y1 - 0.62, y1 - 0.57, m - 0.03, m + 0.03, F.stahl); leg(l, h, y1 - 0.57, y1 - d, m - 0.005, m + 0.005, GLAS); }
      if (f.art === 'v') { for (const v of [0.15, 1.1, 2.1]) if (y0 + v < y1) leg(l, h, y0 + v, y0 + v + 0.05, m - 0.025, m + 0.025, F.stahl); }
      if (f.art === 'l' && nah) { for (let i = 0; i < 16; i++) { const v = i % 2 ? 1 : -1, yy = y0 + S.z() * f.y1 * 0.97, b = 0.08 + S.z() * 0.2; leg(v > 0 ? h - b : l, v > 0 ? h : l + b, yy, yy + 0.1 + S.z() * 0.16, q0 + S.z() * 0.05, q1 - S.z() * 0.05, i % 3 ? F.ziegel : F.beton); } for (let i = 0; i < 6; i++) { const u = l + S.z() * f.b * 0.8, b = 0.15 + S.z() * 0.25; leg(u, u + b, y1 - 0.08 - S.z() * 0.12, y1, q0 + 0.02, q1 - 0.02, F.ziegel); }
        for (let i = 0; i < 26; i++) { const u = l - 0.5 + S.z() * (f.b + 1), v = m + (S.z() - 0.5) * 2.6, [x, q] = achse === 'x' ? [u, v] : [v, u]; S.setz(i % 3 ? F.ziegel : F.beton, new T.DodecahedronGeometry(0.03 + S.z() * 0.07, 0), [x, y0 + 0.03, q], [S.z() * 3, S.z() * 6, 0], [1.4, 0.7, 1]); } }
    });
  }
  /** Brüstung am Dachrand oder Geländer am Luftraum, mit Lücken für Öffnungen. */
  function gelaender(s, oeff, y) {
    const { achse, c, u0, u1 } = s, dach = s.typ === 'bruestung', aus = dach ? (s.A?.dach ? 1 : -1) : s.A.luft ? 1 : -1, leg = (a, b, v0, v1, p0, p1, fa, mod) => achse === 'x' ? kasten(a, b, v0, v1, p0, p1, fa, mod) : kasten(p0, p1, v0, v1, a, b, fa, mod);
    const zug = (a, b) => {
      if (b - a < 0.05) return;
      if (dach) { const [p0, p1] = aus > 0 ? [c - 0.24, c + AUS] : [c - AUS, c + 0.24]; leg(a - AUS, b + AUS, y, y + BR, p0, p1, o.bruestungF ?? farbe); optik(() => { leg(a - AUS - 0.04, b + AUS + 0.04, y + BR, y + BR + 0.09, p0 - 0.04, p1 + 0.04, zier); const [g0, g1] = aus > 0 ? [c, c + 0.34] : [c - 0.34, c]; leg(a - AUS * (achse === 'x' ? 5 : 0), b + AUS * (achse === 'x' ? 5 : 0), y - 0.36, y - 0.14, g0, g1, zier); leg(a, b, y - 0.55, y - 0.36, ...(aus > 0 ? [c, c + 0.18] : [c - 0.18, c]), zier); }); return; }
      const p = c + aus * 0.06, f = o.gelaender ?? F.stahl; for (const v of [0.5, 0.98]) leg(a, b, y + v, y + v + 0.05, p - 0.03, p + 0.03, f); if (nah) optik(() => { for (let u = a + 0.07; u < b; u += 0.16) leg(u - 0.011, u + 0.011, y, y + 1, p - 0.011, p + 0.011, f); leg(a, b, y + 1, y + 1.05, p - 0.05, p + 0.05, F.mahagoni); });
    };
    let l = u0; for (const f of oeff.sort((p, q) => p.u - q.u)) { durch.push({ art: f.art, x: achse === 'x' ? f.u : c, y, z: achse === 'x' ? c : f.u, b: f.b, quer: achse === 'z', etage: s.e, luecke: dach ? 'dach' : 'galerie' }); zug(l, f.u - f.b / 2); l = f.u + f.b / 2; } zug(l, u1);
  }

  // ---------- Treppen ----------
  for (const t of treppen) {
    S.drin = typeof t.von === 'number';
    const [x0, z0, x1, z1] = t.r, dy = t.y1 - t.y0, n = Math.round(dy / 0.18), v = t.ri === 's' || t.ri === 'o' ? 1 : -1, laengs = t.ri === 'n' || t.ri === 's', [a0, a1] = laengs ? [z0, z1] : [x0, x1], [b0, b1] = laengs ? [x0, x1] : [z0, z1], L = a1 - a0, tr = L / n, st = dy / n;
    if (tr < 0.245) fehler.push(`Treppe ${t.r} ist zu steil (${tr.toFixed(2)} m Auftritt)`);
    const F1 = t.farbe ?? (t.art === 'holz' ? F.eiche : t.art === 'stahl' ? F.stahl : t.art === 'block' ? zier : F.marmorhell), von = v > 0 ? a0 : a1, leg = (p0, p1, y0, y1, q0, q1, f, mod) => { const [l, h] = [Math.min(p0, p1), Math.max(p0, p1)]; laengs ? kasten(q0, q1, y0, y1, l, h, f, mod) : kasten(l, h, y0, y1, q0, q1, f, mod); };
    for (let i = 0; i < n; i++) { const y = t.y0 + (i + 1) * st, p = von + v * i * tr; leg(p, p + v * (tr + (i < n - 1 ? 0.02 : 0)), t.art === 'block' ? Math.min(0, t.y0) - 0.3 : y - (t.art === 'stahl' ? 0.06 : 0.26), y, b0, b1, F1); if (t.laeufer != null && nah) optik(() => { const m = (b0 + b1) / 2, w = Math.min(0.75, (b1 - b0) / 2 - 0.25); leg(p, p + v * tr, y, y + 0.015, m - w, m + w, t.laeufer); leg(p, p - v * 0.015, y - st, y + 0.015, m - w, m + w, t.laeufer); }); }
    const w = v * Math.atan2(dy, L), holm = (q, h, d, f) => S.setz(f, laengs ? new T.BoxGeometry(d, d, Math.hypot(L, dy)) : new T.BoxGeometry(Math.hypot(L, dy), d, d), laengs ? [q, (t.y0 + t.y1) / 2 + h, (z0 + z1) / 2] : [(x0 + x1) / 2, (t.y0 + t.y1) / 2 + h, q], laengs ? [-w, 0, 0] : [0, 0, w]);
    if (t.art === 'stahl') for (const q of [b0 + 0.03, b1 - 0.03]) optik(() => holm(q, -0.1, 0.12, F.stahl));
    if (t.gel) for (const [i, q] of [b0 + 0.04, b1 - 0.04].entries()) { if (t.gel === 'l' && i || t.gel === 'r' && !i) continue; nur(() => { holm(q, 1.02, 0.05); holm(q, 0.55, 0.05); }); if (stufe < 2) optik(() => { holm(q, 1.02, 0.06, t.art === 'stahl' ? F.stahl : F.mahagoni); if (nah) for (let j = 0; j < n; j++) { const y = t.y0 + (j + 1) * st, p = von + v * (j + 0.5) * tr; leg(p - 0.012, p + 0.012, y, y + 0.96, q - 0.012, q + 0.012, F.stahl); } }); }
    // Umwehrung des Lochs oben: beide Längsseiten und die Fußseite
    const eb = ET.find(e => Math.abs(e.y - t.y1) < 0.02 && e.k), voll = eb && wer(eb.k, (x0 + x1) / 2, (z0 + z1) / 2);
    if (voll && t.umwehrung !== false) { const y = t.y1, f = o.gelaender ?? F.stahl, zug = (p0, p1, q0, q1) => { for (const h of [0.5, 0.98]) leg(p0, p1, y + h, y + h + 0.05, q0, q1, f); }; for (const [q, i] of [[b0 - 0.03, 0], [b1 + 0.03, 1]]) { zug(a0, a1, q - 0.025, q + 0.025); if (nah) optik(() => { for (let p = a0 + 0.08; p < a1; p += 0.16) leg(p - 0.011, p + 0.011, y, y + 1, q - 0.011, q + 0.011, f); }); } const p = von - v * 0.03; zug(p - 0.025, p + 0.025, b0, b1); if (nah) optik(() => { for (let q = b0 + 0.08; q < b1; q += 0.16) leg(p - 0.011, p + 0.011, y, y + 1, q - 0.011, q + 0.011, f); }); }
    const m = (b0 + b1) / 2, pt = (p, y) => laengs ? [m, y, p] : [p, y, m], A = kn(...pt(von - v * 0.45, t.y0)), B = kn(...pt(von + v * (L + 0.4), t.y1)); navi.k.push([A, B]);
  }
  S.drin = false;

  // ---------- Säulen, runde Räume, Einrichtung ----------
  for (const [x, q, r, y0, y1, f = zier] of o.saeulen || []) { const H = y1 - y0; S.add(f, new T.CylinderGeometry(r * 0.86, r, H, nah ? 20 : 10).translate(x, y0 + H / 2, q)); optik(() => { for (const [y, h, b] of [[y0, 0.18, 1.36], [y0 + 0.18, 0.12, 1.18], [y1 - 0.32, 0.12, 1.1], [y1 - 0.2, 0.2, 1.4]]) b > 1.3 ? kasten(x - r * b, x + r * b, y, y + h, q - r * b, q + r * b, f) : S.add(f, new T.CylinderGeometry(r * b, r * b, h, nah ? 20 : 10).translate(x, y + h / 2, q)); }); }
  const ding = (e, [name, x, q, rot = 0, ...mehr], still = false) => {
    const d = DINGE[name]; if (!d) throw new Error('Unbekanntes Ding: ' + name); const { b, t, h } = typeof d.mass === 'function' ? d.mass(...mehr) : d, quer = rot % 2, hx = (quer ? t : b) / 2, hz = (quer ? b : t) / 2, y = e.y + (d.auf || 0);
    if (h && !still && !d.koerper) for (const s of e.sperr) if (s[4] !== 'ding' && Math.abs(s[0] - x) < s[2] + hx - 0.45 && Math.abs(s[1] - q) < s[3] + hz - 0.45) hinweise.push(`${name} bei ${x}, ${q} (Etage ${e.k}) steht vor Tür oder Treppe bei ${s[0].toFixed(1)}, ${s[1].toFixed(1)}`);
    if (h) e.sperr.push([x, q, hx, hz, 'ding']); else if (name === 'bild' || name === 'schirmwand' || name === 'tafelschild') e.haengt.push([x, q, quer ? 0.4 : hx, quer ? hz : 0.4]);
    drinnen(() => stelle({ T, S, g, ctx, nah }, name, x, y, q, rot, mehr));
  };
  for (const e of ET) for (const d of e.ding || []) ding(e, d);
  for (const e of ET) for (const r of e.raeume) if (!r.luft) {
    if (r.oval) drinnen(() => { for (const a of r.rs) { // runde Ecken: Wandstücke auf einer Viertelellipse
      const f = OVAL(r), ax = (a[2] - a[0]) / 2 * f, az = (a[3] - a[1]) / 2 * f, n = 6, H = e.h - D + 0.03;
      for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const cx = sx < 0 ? a[0] + ax : a[2] - ax, cz = sz < 0 ? a[1] + az : a[3] - az, P = (i, d = 0) => [cx + sx * Math.cos(i / n * Math.PI / 2) * (ax - INNEN + 0.1 + d), cz + sz * Math.sin(i / n * Math.PI / 2) * (az - INNEN + 0.1 + d)];
        for (let i = 0; i < n; i++) { const p = P(i), q = P(i + 1), l = Math.hypot(q[0] - p[0], q[1] - p[1]) + 0.05, ry = -Math.atan2(q[1] - p[1], q[0] - p[0]), m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], w = (h, d, y, fa) => S.setz(fa, new T.BoxGeometry(l, h, d), [m[0], e.y + y + h / 2, m[1]], [0, ry, 0]); w(H, 0.14, 0, r.w ?? F.wand); if (nah) optik(() => { w(0.13, 0.2, 0, r.leiste ?? zier); if (r.p != null) w(1, 0.18, 0, r.p); w(0.17, 0.26, H - 0.2, r.leiste ?? zier); }); }
        e.sperr.push([(cx + (sx < 0 ? a[0] : a[2])) / 2, (cz + (sz < 0 ? a[1] : a[3])) / 2, ax / 2 - 0.2, az / 2 - 0.2, 'ding']); }
    } });
    if (r.bilder) gemaelde(e, r); if (r.art) fuelle(e, r);
    if (nah && r.licht !== null) optik(() => drinnen(() => lampen(e, r)));
    for (const a of r.rs) { const x = (a[0] + a[2]) / 2, q = (a[1] + a[3]) / 2; beute.push({ n: r.n, x, y: e.y, z: q, rot: 0 }); }
  }
  /** Bilder ringsum an Innenwänden (und an fensterlosen Außenwänden), Türen bleiben frei. bilder: [Abstand, Breite, Höhe] */
  function gemaelde(e, r) {
    const [ab, b, h] = r.bilder; let nr = Math.floor(z() * 7);
    for (const a of r.rs) for (const [quer, w, rot] of [[0, a[1], 0], [0, a[3], 2], [1, a[0], 1], [1, a[2], 3]]) {
      const [l0, l1] = quer ? [a[1], a[3]] : [a[0], a[2]], n = Math.floor((l1 - l0 - 1) / ab), ri = rot === 0 || rot === 1 ? 1 : -1, nb = (u, d) => quer ? wer(e.k, w - ri * d, u) : wer(e.k, u, w - ri * d);
      for (let i = 0; i < n; i++) { const u = (l0 + l1) / 2 + (i - (n - 1) / 2) * ab, k = b * (0.75 + z() * 0.35), aussen = !(nb(u, 0.5) || {}).rs; nr++; if (nb(u, 0.5) === r || aussen && r.f !== 0) continue;
        const [x, q] = quer ? [w + ri * ((aussen ? INNEN : HALB) + 0.01), u] : [u, w + ri * ((aussen ? INNEN : HALB) + 0.01)]; if (e.haengt.some(p => Math.abs(p[0] - x) < p[2] + (quer ? 0.3 : k / 2 + 0.2) && Math.abs(p[1] - q) < p[3] + (quer ? k / 2 + 0.2 : 0.3)) || e.sperr.some(p => !(p[4] === 'ding') && Math.abs(p[0] - x) < p[2] + (quer ? 0.3 : k / 2 - 0.3) && Math.abs(p[1] - q) < p[3] + (quer ? k / 2 - 0.3 : 0.3))) continue;
        ding(e, ['bild', +x.toFixed(2), +q.toFixed(2), rot, nr, +k.toFixed(2), +(h * (0.8 + z() * 0.3)).toFixed(2)], true); }
    }
  }
  /** Füllmöbel an den Wänden, nie vor Türen, Treppen und schon gestellten Dingen. */
  function fuelle(e, r) {
    const liste = FUELLUNG[r.art]; if (!liste) throw new Error('Unbekannte Füllung: ' + r.art);
    for (const a of r.rs) {
      const w = a[2] - a[0], d = a[3] - a[1], menge = Math.round((r.menge ?? 1) * Math.max(2, (w + d) / 2.6));
      for (let i = 0; i < menge; i++) {
        const name = liste[i % liste.length], { b, t, h } = DINGE[name];
        for (let v = 0; v < 9; v++) {
          const s = Math.floor(z() * 4), q = z(), quer = s % 2, L = quer ? d : w; if (L < b + 0.9) continue; const u = 0.4 + b / 2 + q * (L - b - 0.8), n = INNEN + 0.04 + t / 2;
          const [x, zz, rot] = s === 0 ? [a[0] + u, a[1] + n, 0] : s === 2 ? [a[0] + u, a[3] - n, 2] : s === 1 ? [a[0] + n, a[1] + u, 1] : [a[2] - n, a[1] + u, 3], hx = (quer ? t : b) / 2, hz = (quer ? b : t) / 2;
          const nx = [0, -1, 0, 1][s], nz = [-1, 0, 1, 0][s]; let wand = true; for (const k of [-0.45, 0, 0.45]) { const px = x + nx * (t / 2 + 0.5) + (quer ? 0 : k * b), pz = zz + nz * (t / 2 + 0.5) + (quer ? k * b : 0); if (wer(e.k, px, pz) === r) wand = false; } if (!wand) continue; // offene Kante eines mehrteiligen Raums
          if (e.sperr.some(p => Math.abs(p[0] - x) < p[2] + hx + (p[4] ? 0.12 : 0.15) && Math.abs(p[1] - zz) < p[3] + hz + (p[4] ? 0.12 : 0.15))) continue;
          if (h > 1.05 && r.f !== 0 && !(wer(e.k, x + nx * (t / 2 + 0.7), zz + nz * (t / 2 + 0.7)) || 0).n) continue; // hohe Möbel nicht vor Fenster
          ding(e, [name, +x.toFixed(2), +zz.toFixed(2), rot], true); break;
        }
      }
    }
  }
  function lampen(e, r) {
    const art = r.licht || 'feld'; for (const a of r.rs) { const w = a[2] - a[0], d = a[3] - a[1], nx = Math.max(1, Math.round(w / (art === 'feld' ? 5 : 7))), nz = Math.max(1, Math.round(d / (art === 'feld' ? 4 : 7)));
      for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
        const x = a[0] + (i + 0.5) * w / nx, q = a[1] + (j + 0.5) * d / nz; let y = null; for (let k = e.k + 1; k < ET.length; k++) { const u = wer(k, x, q); if (!u?.luft) { y = ET[k].y - D - 0.02; if (ET[k].loch.some(l => in_([l[0] - 0.5, l[1] - 0.5, l[2] + 0.5, l[3] + 0.5], x, q))) y = null; break; } } if (y == null || r.luft) continue;
        if (art === 'feld') { kasten(x - 0.75, x + 0.75, y - 0.07, y, q - 0.17, q + 0.17, F.blank); kasten(x - 0.7, x + 0.7, y - 0.085, y - 0.07, q - 0.13, q + 0.13, F.leuchte); }
        else if (art === 'laterne') { for (const [f, r0, r1, h, t, n] of [[F.dunkel, 0.012, 0.012, 0.5, 0.25, 5], [F.dunkel, 0.03, 0.2, 0.16, 0.56, 6], [F.leuchte, 0.12, 0.085, 0.26, 0.77, 6], [F.dunkel, 0.1, 0.05, 0.06, 0.93, 6]]) S.add(f, new T.CylinderGeometry(r0, r1, h, n).translate(x, y - t, q)); for (let i = 0; i < 6; i++) { const w = i * Math.PI / 3; kasten(x + Math.cos(w) * 0.125 - 0.008, x + Math.cos(w) * 0.125 + 0.008, y - 0.9, y - 0.64, q + Math.sin(w) * 0.125 - 0.008, q + Math.sin(w) * 0.125 + 0.008, F.dunkel); } }
        else { const l = Math.min(1.9, (y - e.y) * 0.36), m = y - l, k = Math.min(1.5, l * 0.75); S.add(F.gold, new T.CylinderGeometry(0.02, 0.02, l, 6).translate(x, y - l / 2, q)); S.add(F.gold, new T.CylinderGeometry(0.16, 0.05, 0.08, 10).translate(x, y - 0.04, q)); S.add(F.gold, new T.SphereGeometry(0.13 * k, 10, 8).translate(x, m, q)); for (const [ra, h, n] of [[0.55 * k, 0, 8], [0.32 * k, 0.28 * k, 5]]) { S.add(F.gold, new T.TorusGeometry(ra, 0.018, 5, 20).rotateX(Math.PI / 2).translate(x, m + h, q)); for (let c = 0; c < n; c++) { const w2 = c / n * Math.PI * 2; S.add(F.weiss, new T.CylinderGeometry(0.018, 0.018, 0.12, 6).translate(x + Math.cos(w2) * ra, m + h + 0.07, q + Math.sin(w2) * ra)); S.add(F.leuchte, new T.SphereGeometry(0.03, 6, 5).scale(1, 1.6, 1).translate(x + Math.cos(w2) * ra, m + h + 0.17, q + Math.sin(w2) * ra)); } } }
      } }
  }
  o.extra?.({ T, S, R, g, ctx, F, kasten, optik, nur, nah, stufe, ET, kn, navi, steigen, ding: (k, ...d) => ding(ET[k], d), z, D });
  S.fertig(g); return fertig();

  function fertig() {
    if (fehler.length) throw new Error(o.name + ':\n  ' + fehler.join('\n  '));
    const flaechen = ET[GR].raeume.flatMap(r => r.rs).map(a => [(a[0] + a[2]) / 2, (a[1] + a[3]) / 2, a[2] - a[0], a[3] - a[1]]);
    g.userData = { name: o.name, footprint: Math.hypot(Math.max(-X0, X1), Math.max(-Z0, Z1)), hoehe: hoch + (o.aufbau || 2), masse: [2 * Math.max(-X0, X1), 2 * Math.max(-Z0, Z1)], flaechen, navi, steigen, tueren, durch, treppen: treppen.map(({ r, ri, y0, y1 }) => ({ r, ri, y0, y1 })), beute, stockwerke: ET.length - 1, hinweise, etagen: ET.map(e => e.y) }; return g;
  }
}
