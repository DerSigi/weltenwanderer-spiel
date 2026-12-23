// Eisenhafen 2.0: Hafen im Westen und Straßenleben, ergänzt den Plan aus stadt.mjs. Nur Daten, eigener Zufall: Häuser und Autos bleiben, wo sie sind.
// plan.kais  [{ x, z, w, d }] befestigte Flächen über tiefem Wasser · plan.dampf [[x, z]] dampfende Kanaldeckel · plan.kraene [[x, z, Phase]] Drehkräne (stadtleben.js)
import { HAUSTYPEN } from '../../buildings/stadt.js';
import { EFEU, BILDER, KUERZEL } from '../../buildings/fassadenschmuck.js';
import { aufzugAn } from '../../buildings/nahverkehr.js';

const zufall = (s) => { const z = () => (s = (s * 48271) % 2147483647) / 2147483647; z(); z(); return z; };
/** Halbe Maße [x, z] der Dinge auf dem Gehweg bei rot 0, dazu der Versatz ihrer Mitte nach vorn. */
const MASS = { cafe1: [2.5, 0.6, 0.75], cafe2: [2.5, 0.6, 0.75], cafe3: [2.5, 0.6, 0.75], auslage: [1.35, 0.45, 0.52], tonnen: [1, 0.35, 0.42], blumenkasten: [0.9, 0.25, 0], kuebel: [0.4, 0.4, 0], getraenke1: [0.5, 0.38, 0], getraenke2: [0.5, 0.38, 0], radio: [0.31, 0.22, 0], aufsteller1: [0.33, 0.2, 0], aufsteller2: [0.33, 0.2, 0],
  strassenbaum: [0.25, 0.25, 0], strassenbaum2: [0.35, 0.35, 0], zeitungskasten: [0.75, 0.2, 0], briefkasten: [0.28, 0.26, 0], telefon: [0.48, 0.42, 0], parkuhr: [0.06, 0.06, 0], fahrraeder: [1.05, 0.3, 0], litfass: [0.75, 0.75, 0], wartehaus: [1.82, 0.66, 0], bank: [1, 0.35, 0], beet: [1.5, 0.7, 0], fahnenmast: [0.15, 0.15, 0], brunnen: [5.3, 5.3, 0], eiche: [0.5, 0.5, 0] };
/** Was schon auf dem Gehweg steht: Radius. */
const RADIUS = { laterne: 0.35, ampel: 0.4, hydrant: 0.35, geruest: 3.4, kiosk: 2, stellung: 2.4, truemmer: 2.6, sperre: 3.2, muell: 1.4, seecontainer: 3.4, plakat: 4.2, plakat2: 4.2, leuchtwand: 5.4, leuchtwand2: 5.4, leuchtwand3: 5.4, leuchtwand4: 5.4, bus: 6, taxi: 3, wrack: 3, bank: 1.1, haltestelle: 0, hochbahn: 0 };

/** Abstand eines Punktes zu einer Strecke. */
const ab = (x, z, [ax, az], [bx, bz]) => { const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - ax - t * dx, z - az - t * dz); };

export function ausbau({ haeuser, bloecke, objekte, punkte, kanten, obj, pt, kette, ecken, kz, bahn, W, D }) {
  const z = zufall(4242), wahl = (l) => l[Math.floor(z() * l.length)], R = 10, wege = new Map(), dinge = new Map(), dampf = [], kraene = [];
  const rein = (m, x0, x1, z0, z1, e) => { for (let i = Math.floor(x0 / R); i <= Math.floor(x1 / R); i++) for (let j = Math.floor(z0 / R); j <= Math.floor(z1 / R); j++) { const k = i * 1000 + j; if (!m.has(k)) m.set(k, []); m.get(k).push(e); } };
  for (const [a, b] of kanten) { const p = punkte[a], q = punkte[b]; rein(wege, Math.min(p[0], q[0]) - 2, Math.max(p[0], q[0]) + 2, Math.min(p[1], q[1]) - 2, Math.max(p[1], q[1]) + 2, [p, q]); }
  const belegt = (x, zz, hx, hz) => rein(dinge, x - hx, x + hx, zz - hz, zz + hz, [x, zz, hx, hz]);
  for (const o of objekte) if (RADIUS[o.typ]) belegt(o.x, o.z, RADIUS[o.typ], RADIUS[o.typ]);
  /** Stellt ein Ding, wenn dort kein Weg der Bots vorbeiführt und nichts anderes steht. */
  function stelle(typ, x, zz, rot, mehr) {
    const [b, t, v] = MASS[typ], q = rot % 2, hx = q ? t : b, hz = q ? b : t, s = [0, 1, 0, -1][rot], c = [1, 0, -1, 0][rot], mx = x + s * v, mz = zz + c * v, k = (m) => m.get(Math.floor(mx / R) * 1000 + Math.floor(mz / R)) || [];
    if (k(dinge).some(([a, e, f, g]) => Math.abs(a - mx) < f + hx + 0.25 && Math.abs(e - mz) < g + hz + 0.25)) return false;
    for (const [p, e] of k(wege)) for (let i = 0; i <= 6; i++) for (const [px, pz] of [[mx - hx + hx * i / 3, mz - hz], [mx - hx + hx * i / 3, mz + hz], [mx - hx, mz - hz + hz * i / 3], [mx + hx, mz - hz + hz * i / 3]]) if (ab(px, pz, p, e) < 0.42) return false;
    obj(typ, x, zz, rot, mehr); belegt(mx, mz, hx, hz); return true;
  }

  // ---------- Hauswände: Cafés, Auslagen, Kübel, Tonnen ----------
  const VOR = { baeckerei: ['cafe1', 'aufsteller2', 'cafe3'], imbiss: ['cafe1', 'aufsteller1'], feinkost: ['auslage', 'auslage', 'cafe2'], buecher: ['cafe2', 'aufsteller2'], kaufhaus: ['blumenkasten', 'kuebel', 'cafe3'], pfand: ['fahrraeder', 'kuebel'], waschsalon: ['blumenkasten', 'tonnen'], eisenwaren: ['tonnen', 'aufsteller1'] };
  for (const { typ, x, front, dir } of haeuser) {
    const h = HAUSTYPEN[typ]; if (h.skelett) continue; const m = Math.floor((h.b - 1) / 2.45), tuer = ((h.tuer ?? Math.floor(m / 2)) - (m - 1) / 2) * 2.45, rot = dir > 0 ? 0 : 2, frei = h.sockel ? 3 : 1.7;
    const setze = (t, u) => { const b = MASS[t][0]; return Math.abs(u) + b < h.b / 2 - 0.15 && Math.abs(u - tuer) > frei + b && stelle(t, x + dir * u, front + dir * (MASS[t][2] ? 0.06 : MASS[t][1] + 0.12), rot); };
    const l = VOR[h.geschaeft] || (h.nutzung === 'lager' ? ['tonnen', 'tonnen'] : h.nutzung === 'buero' ? ['kuebel', 'kuebel', 'blumenkasten'] : ['tonnen', 'blumenkasten', 'fahrraeder', 'kuebel']), n = h.geschaeft ? 3 : 2;
    if (h.nutzung === 'buero' && !h.geschaeft) for (const s of [-1, 1]) setze('kuebel', tuer + s * (frei + 0.5)); // Kübel links und rechts vom Eingang
    for (let i = 0; i < n; i++) if (h.geschaeft || z() < 0.6) { const t = h.geschaeft ? l[i % l.length] : wahl(l); for (let v = 0; v < 6; v++) if (setze(t, (z() - 0.5) * (h.b - 2 * MASS[t][0] - 0.4))) break; }
  }

  // ---------- Licht an den Häusern: Neonschilder zwischen den Fenstern, LED-Leisten, Laufschriften ----------
  const G = 3.15, NEON = ['neonanker', 'neonbar', 'neontanz', 'neonkino', 'neonfisch', 'neonkaffee'];
  for (const { typ, x, front, dir } of haeuser) {
    const h = HAUSTYPEN[typ], rot = dir > 0 ? 0 : 2, m = Math.floor((h.b - 1) / 2.45), an = (t, u, y) => obj(t, x + dir * u, front, rot, { y: +(G + y).toFixed(2) }), spalte = (k) => (k - (m - 2) / 2) * 2.45; // Mitte zwischen zwei Fensterachsen
    if (/^hoch/.test(typ)) { const l = 'led' + h.n + wahl(['a', 'b', 'c']); if (z() < 0.75) for (const s of [-1, 1]) an(l, s * (h.b / 2 - 0.3), 1.2); if (!h.schild && z() < 0.6) an(wahl(['laufschrift1', 'laufschrift2', 'laufschrift3']), 0, 3.42); continue; }
    if (typ === 'nadel') { for (const s of [-1, 1]) { an('led5a', s * (h.b / 2 - 0.3), 1.2); } an('laufschrift1', 0, 3.42); continue; }
    if (typ === 'buero1') { if (z() < 0.35) an(wahl(['laufschrift1', 'laufschrift2']), 0, 3.42); continue; }
    if (h.skelett || h.nutzung === 'lager') continue; const f = !h.fahne && h.leiter !== 'vorn' && z() < (h.erd === 'laden' ? 0.85 : 0.22); if (f && m > 2) an(wahl(NEON), spalte(z() < 0.5 ? 0 : m - 2), 4.3);
    if (h.erd === 'laden' && z() < 0.75) { const t = h.tuer ?? Math.floor(m / 2), k = t > 0 && z() < 0.5 ? t - 1 : Math.min(m - 1, t + 1); if (k !== t) an(z() < 0.5 ? 'offen' : 'offen2', (k - (m - 1) / 2) * 2.45, 1.95); }
  }
  // Lichterketten über den Straßen zwischen zwei Häuserzeilen
  const haus = new Set(bloecke.filter(b => b.art === 'haus').map(b => b.x + ',' + b.z)); for (const b of bloecke) if (b.art === 'haus' && haus.has(b.x + ',' + (b.z + 70)) && z() < 0.45) { const t = z() < 0.4 ? 'lichterkette2' : 'lichterkette', u0 = -30 + z() * 24; for (let i = 0; i < 4; i++) obj(t, b.x + u0 + i * 7.5, b.z + 35, 0, { y: 9.9 }); }

  // ---------- Bordsteine: Bäume, Parkuhren, Kästen, Haltestellen, Gullys ----------
  const halte = (bahn?.halte || []).map(q => q + 20), anBahn = (x, zz) => bahn && Math.abs(x - bahn.x) < 13 && (Math.abs(x - bahn.x) < 9 || halte.some(q => Math.abs(q - zz) < 26));
  for (const b of bloecke) {
    const hx = b.w / 2, hz = b.d / 2, park = b.art === 'park', baum = z() < 0.25 ? 'strassenbaum' : 'strassenbaum2';
    for (const s of [-1, 1]) {
      const kante = b.z + s * hz, rot = s > 0 ? 0 : 2;
      for (let u = -hx + 7; u < hx - 6; u += 7) { const x = b.x + u + (z() - 0.5) * 1.2; if (anBahn(x, kante)) continue; if (z() < 0.45) stelle(baum, x, kante - s * 0.62, 0); }
      for (let u = -hx + 9.5; u < hx - 8; u += 6.8) { const x = b.x + u; if (!park && z() < 0.5) stelle('parkuhr', x, kante - s * 0.28, rot); }
      if (!park) for (const [t, p] of [['briefkasten', 0.3], ['zeitungskasten', 0.45], ['fahrraeder', 0.35]]) if (z() < p) for (let v = 0; v < 5; v++) if (stelle(t, b.x + (z() - 0.5) * (b.w - 16), kante - s * (0.12 + MASS[t][1]), rot === 0 ? 2 : 0)) break; // Vorderseite zum Gehweg
      for (const u of [-hx + 12, hx - 12]) if (z() < 0.8) obj('gully', b.x + u, kante + s * 0.3, 0);
      if (z() < 0.4) { const x = b.x + (z() - 0.5) * (b.w - 30), q = kante + s * 4.5; obj('deckel', x, q, 0, { y: 3.005 }); if (z() < 0.55) dampf.push([+x.toFixed(2), +q.toFixed(2)]); }
      // Avenuen: breiterer Gehweg, der Weg der Bots läuft nah an der Hauswand
      const ax = b.x + s * hx, ar = s > 0 ? 3 : 1; if (anBahn(ax, b.z)) continue;
      if (!park && z() < 0.3) stelle('wartehaus', ax - s * 1.15, b.z + (z() - 0.5) * 10, s > 0 ? 1 : 3);
      if (!park && z() < 0.3) stelle('litfass', ax - s * 1.05, b.z + (z() - 0.5) * (b.d - 20), 0);
      for (const t of ['telefon', 'zeitungskasten']) if (!park && z() < 0.35) for (let v = 0; v < 4; v++) if (stelle(t, ax - s * (0.15 + MASS[t][1]), b.z + (z() - 0.5) * (b.d - 18), ar)) break;
      for (let u = -hz + 9; u < hz - 8; u += 8) if (!anBahn(ax, b.z + u) && z() < 0.6) stelle(baum, ax - s * 0.9, b.z + u, 0);
      if (z() < 0.35) { const x = ax + s * 3.6, q = b.z + (z() - 0.5) * (b.d - 24); obj('deckel', x, q, 0, { y: 3.005 }); if (z() < 0.6) dampf.push([+x.toFixed(2), +q.toFixed(2)]); }
    }
    if (b.art === 'platz') { // Plätze: Rand mit Bäumen, Beeten und Bänken; die Mitte bleibt offen
      const px = hx - 7.5, pz = hz - 6.5; for (const s of [-1, 1]) { for (let u = -px; u <= px; u += 16) { stelle('strassenbaum2', b.x + u, b.z + s * pz, 0); stelle('beet', b.x + u + 4, b.z + s * pz, 0); stelle('bank', b.x + u + 4, b.z + s * (pz - 1.6), s > 0 ? 2 : 0); } for (let u = -pz + 7; u <= pz - 6; u += 14) stelle('strassenbaum2', b.x + s * px, b.z + u, 0); }
      for (const [u, v] of [[-10, -11], [10, 11], [-25, 5], [25, -5]]) stelle('litfass', b.x + u, b.z + v, 0);
    }
  }

  // ---------- Hafen: Westkai, 60 m tief, davor tiefes Wasser ----------
  const KW = -560, KO = -500, N0 = -350, S0 = 410, kais = [{ x: -530, z: 30, w: 60, d: S0 - N0 }, { x: -604, z: 396, w: 88, d: 16 }], wasser = (t, x, zz, rot) => obj(t, x, zz, rot, { y: 0 });
  for (let q = N0 + 10; q < S0 - 22; q += 20) obj('kaikante', KW, q, 0);
  const SCHIFF = 80; wasser('frachter', KW - 8.6, SCHIFF, 0);
  for (const [q, p] of [[56, 0.4], [34, 2.6], [122, 4.1], [-160, 1.2], [264, 5.2]]) { obj('portalkran', KW + 10.4, q, 0); kraene.push([KW + 10.4, q, p]); }
  // Wege: drei Längsspuren (Kante, hinter den Kränen, an der Straße), quer an jeder Straßeneinmündung
  const SP = [-557.3, -541.6, -503.2], quer = []; for (let j = 4; j < 14; j++) quer.push(kz(j) + 35); const reihen = quer.map(q => SP.map(x => pt(x, q)));
  for (const r of reihen) kette([...r]); for (let k = 1; k < 3; k++) kette(reihen.map(r => r[k])); const bogen = [[92, SP[0]], [94.5, -553.6], [103.5, -553.6], [106, SP[0]]].map(([q, x]) => pt(x, q)); kette(reihen.flatMap((r, i) => quer[i] === 70 ? [r[0], ...bogen] : [r[0]])); // Bogen um die Gangway
  for (let j = 4; j < 14; j++) { const o = ecken.get('0,' + j), u = ecken.get('0,' + (j + 1)), r = reihen[j - 4]; if (o) kanten.push([r[2], o[3]]); if (u) kanten.push([r[2], u[0]]); }
  { const n = pt(SP[0], N0 + 6), s = pt(SP[0], 396), m = pt(-600, 396), e = pt(-629, 396); kette([n, reihen[0][0]]); kette([reihen[9][0], s, m, e]); }
  // Containerhof zwischen den Spuren, je Abschnitt eine Aufgabe
  const STAPEL = ['stapel1', 'stapel2', 'stapel3', 'stapel1', 'cont1', 'cont2', 'contoffen', 'contoffen', 'cont3'], abschnitt = ['fisch', 'fisch', 'lager', 'cont', 'gut', 'cont', 'cont', 'gut', 'cont', 'lager', 'frei'];
  abschnitt.forEach((a, k) => { const m = kz(k + 4);
    if (a === 'cont') for (const x of [-534, -525.5, -517, -509]) for (const q of [-23, -8, 8, 23]) { if (z() < 0.2) { obj(wahl(['ladung', 'stapler', 'trommeln']), x, m + q, Math.floor(z() * 4)); continue; } obj(wahl(STAPEL), x, m + q + (z() - 0.5) * 1.2, z() < 0.5 ? 0 : 2); }
    else if (a === 'gut') { for (const x of [-535, -527, -518, -510]) for (const q of [-24, -13, -3, 8, 18, 26]) { const t = z(); if (t < 0.72) obj(wahl(['ladung', 'ladung', 'trommeln', 'stapler', 'ladung', 'stellung', 'muell']), x + (z() - 0.5) * 2, m + q, Math.floor(z() * 4)); } obj('contoffen', -522.5, m + 2, 1); obj('transporter', -507.5, m - 8, 2); }
    else if (a === 'lager') { for (const [x, q, r] of [[-531, -20, 0], [-531, -6, 0], [-531, 8, 0], [-531, 22, 0]]) obj(wahl(['stapel1', 'stapel3', 'contoffen', 'cont1']), x, m + q, r); for (const q of [-22, -12, -2, 10, 21]) obj(wahl(['ladung', 'trommeln', 'stapler', 'ladung']), -520 + (z() - 0.5) * 3, m + q, Math.floor(z() * 4)); obj('transporter', -509, m - 14, 0); obj('pickup', -509, m + 12, 2); obj('kiosk', -512, m, 1); }
    else if (a === 'fisch') { for (const x of [-536, -529, -521]) for (const q of [-24, -15, 14, 23]) if (z() < 0.85) obj(wahl(['netze', 'netze', 'ladung', 'netze']), x + z() * 2, m + q, Math.floor(z() * 4)); obj('contoffen', -512, m + 18, 0); obj('pickup', -511, m - 14, 2); obj('kiosk', -527, m - 2, 1); obj('stellung', -534, m + 4, 3); }
    else { for (const [x, q] of [[-530, -10], [-520, 6], [-512, -16]]) obj('stellung', x, m + q, Math.floor(z() * 4)); for (const q of [-20, -4, 12]) obj('bank', -546, m + q, 1); }
    obj('flutlicht', KW + 19.6, m - 12, 1); obj('flutlicht', KW + 19.6, m + 20, 3);
  });
  for (const q of [-8, 178]) obj('stellung', KW + 9, q, 3); obj('hafentor', -498.6, 35, 1); obj('neonwestkai', -498.5, 35, 1, { y: 7.65 });
  // Fischereihafen: drei Stege mit Kuttern
  [[-335, 'kutter1', 'kutter2'], [-298, 'kutter3', 'ruderboot'], [-250, 'kutter2', 'kutter1']].forEach(([q, a, b]) => { wasser('steg', KW, q, 3); kanten.push([pt(SP[0], q), reihen[0][0]]); wasser(a, KW - 15.5 - z() * 2, q - 4.4, 1); wasser(b, KW - 25 - z(), q + (b === 'ruderboot' ? 2.7 : 4.4), 3); });
  wasser('kutter3', KW - 26, 372, 1); wasser('kutter1', KW - 3.2, 330, 0); wasser('ruderboot', KW - 2.2, 306, 2);
  // Mole mit Leuchtturm, außen Wasserbausteine
  obj('leuchtturm', -640, 396, 0); for (let x = -643; x < -562; x += 10) { obj('steinwurf', x, 404, 1); } for (const q of [393, 399]) obj('steinwurf', -648, q, 0); for (let x = -643; x < -600; x += 10) obj('steinwurf', x, 388, 3); for (const x of [-575, -595, -615]) { obj('laterne', x, 389, 2); obj('bank', x - 6, 402, 2); }

  // ---------- Nahverkehr zum Mitfahren (world/nahverkehr.js): zwei Hochbahnzüge, Fähre, Glasaufzüge ----------
  const verkehr = [], NAMEN = ['BAHNHOF NORD', 'BAHNHOF OST', 'BAHNHOF MITTE', 'BAHNHOF SÜD'];
  if (bahn) for (const [x, rot, phase] of [[1.72, 0, 0], [-1.72, 2, 0.5]]) verkehr.push({ art: 'bahn', x: bahn.x + x, y: 9.4, rot, halte: bahn.halte.map(q => q + 20), namen: NAMEN, phase }); // 9,4 = Gleisdeck
  for (const [q, r] of [[-205, 1], [285, 8]]) { wasser('steg', KW, q, 3); kanten.push([pt(SP[0], q), reihen[r][0]]); } // Anleger; die Fähre legt am Stegkopf an
  verkehr.push({ art: 'faehre', x: KW - 26.05 - 3.1, y: 0, rot: 0, halte: [-205, 285], namen: ['FISCHEREIHAFEN', 'LEUCHTTURM'], phase: 0 });
  // Aufzüge an der Hofseite: erst der Turm, dann verteilt über die Stadt; der Platz vor der Hoftür muss frei sein
  const lifte = [], rang = { nadel: 0, hoch2: 1, hoch1: 2, hoch3: 2, buero1: 3 }, HOECHSTENS = { nadel: 1, hoch1: 3, hoch2: 3, hoch3: 3, buero1: 3 }, anzahl = {};
  for (const h of haeuser.filter(h => h.typ in rang).sort((a, b) => rang[a.typ] - rang[b.typ])) {
    const A = aufzugAn(h.typ), rot = h.dir > 0 ? 0 : 2, hz = h.front - h.dir * HAUSTYPEN[h.typ].t / 2, x = h.x + h.dir * A.x, zz = hz + h.dir * A.z, vz = zz - h.dir * 1.2; if ((anzahl[h.typ] || 0) >= HOECHSTENS[h.typ] || lifte.some(l => Math.hypot(l[0] - x, l[1] - zz) < 150)) continue;
    if (objekte.some(o => RADIUS[o.typ] && Math.abs(o.x - x) < 1.6 + RADIUS[o.typ] && Math.abs(o.z - vz) < 1.5 + RADIUS[o.typ] * 0.6)) continue;
    lifte.push([x, zz]); anzahl[h.typ] = (anzahl[h.typ] || 0) + 1; obj('aufzug_' + h.typ, h.x, hz, rot); verkehr.push({ art: 'aufzug', x: +x.toFixed(3), y: G, z: +zz.toFixed(3), rot, hub: +A.hub.toFixed(3), haus: h.typ });
  }
  // ---------- Zum Benutzen: Getränkeautomaten und Radios (world/geraete.js), eigener Zufall ----------
  const q = zufall(977), anWand = (h, t, versuche) => { const H = HAUSTYPEN[h.typ], m = Math.floor((H.b - 1) / 2.45), tuer = ((H.tuer ?? Math.floor(m / 2)) - (m - 1) / 2) * 2.45, frei = H.sockel ? 3 : 1.7, b = MASS[t][0]; for (let v = 0; v < versuche; v++) { const u = (q() - 0.5) * (H.b - 2 * b - 0.4); if (Math.abs(u - tuer) > frei + b && stelle(t, h.x + h.dir * u, h.front + h.dir * (MASS[t][1] + 0.06), h.dir > 0 ? 0 : 2)) return; } };
  for (const h of haeuser) { const H = HAUSTYPEN[h.typ]; if (H.skelett) continue; const a = q(), b = q(), t = q() < 0.5 ? 'getraenke1' : 'getraenke2'; if (a < (H.geschaeft ? 0.5 : 0.22)) anWand(h, t, 8); if (b < (H.geschaeft ? 0.55 : 0.08)) anWand(h, 'radio', 8); }
  if (bahn) for (const s of bahn.halte) for (const [x, r] of [[6.15, 3], [-6.15, 1]]) obj(r > 1 ? 'getraenke1' : 'getraenke2', bahn.x + x, s + 20 + (r > 1 ? 4.6 : -4.6), r, { y: 10.35 });
  for (const [x, zz, r] of [[-545.2, -92, 1], [-545.2, 12, 1], [-545.2, 190, 1], [-503.9, -30, 3], [-503.9, 160, 3]]) stelle('radio', x, zz, r); for (const zz of [-60, 110, 250]) stelle('getraenke2', -504.2, zz, 3);
  // ---------- Efeu und Graffiti an den Häusern (nur Optik, buildings/fassadenschmuck.js), eigener Zufall ----------
  const e = zufall(613), nimm = (l) => l[Math.floor(e() * l.length)], art = (p, n) => p + (1 + Math.floor(e() * n)), licht = new Map(); for (const o of objekte) if (/^neon/.test(o.typ)) { const k = Math.round(o.z); if (!licht.has(k)) licht.set(k, []); licht.get(k).push(o.x); }
  for (const h of haeuser) {
    const H = HAUSTYPEN[h.typ]; if (H.skelett) continue; const m = Math.floor((H.b - 1) / 2.45), tuer = H.tuer ?? Math.floor(m / 2), boden = H.sockel ?? 0.12, dach = boden + H.n * (H.h ?? 3.4), rot = h.dir > 0 ? 0 : 2, hinten = h.front - h.dir * H.t, pfeiler = (k) => (k - m / 2) * 2.45; // Pfeiler k steht links von Achse k
    const passt = Object.keys(EFEU).filter(t => EFEU[t] < dach - 0.6), wohn = !H.geschaeft && !H.erd && !H.schild && H.nutzung !== 'lager' && !H.turm;
    if (wohn && !H.fahne && H.leiter !== 'vorn' && passt.length && e() < 0.42) { const l = []; for (let k = 1; k < m; k++) if (k !== tuer && k !== tuer + 1 && !(licht.get(Math.round(h.front)) || []).some(x => Math.abs(x - h.x - h.dir * pfeiler(k)) < 2.4)) l.push(k); if (l.length) obj(nimm(passt), h.x + h.dir * pfeiler(nimm(l)), h.front, rot, { y: +(G + boden).toFixed(2) }); }
    if (H.nutzung !== 'lager' && !H.turm && H.leiter !== 'hinten' && passt.length && e() < 0.3) obj(nimm(passt), h.x + h.dir * pfeiler(1 + Math.floor(e() * (m - 1))), hinten, rot ? 0 : 2, { y: +(G + boden).toFixed(2) });
    for (const [z0, r, s, p] of [[h.front, rot, h.dir, 0.3], [hinten, rot ? 0 : 2, -h.dir, 0.65]]) for (let v = 0; v < 2; v++) if (e() < p) { const k = 1 + Math.floor(e() * (m - 1)); if (m > 1 && !(s === h.dir && (H.geschaeft || k === tuer || k === tuer + 1))) obj(art('kuerzel', KUERZEL), h.x + h.dir * pfeiler(k), z0 + s * 0.005, r, { y: +(G + 0.45 + e() * 0.5).toFixed(2) }); }
    // Freie Brandwand über dem niedrigeren Nachbarn: großes Schriftbild, vom Nachbardach aus gesprüht
    for (const s of [-1, 1]) { const kante = h.x + s * H.b / 2, n = haeuser.find(o => o !== h && o.front === h.front && o.dir === h.dir && Math.abs(o.x - s * HAUSTYPEN[o.typ].b / 2 - kante) < 0.3); if (!n || H.seiten?.[s * h.dir < 0 ? 0 : 1]) continue; const N = HAUSTYPEN[n.typ], oben = (N.sockel ?? 0.12) + N.n * (N.h ?? 3.4); if (N.turm || dach - oben < 3 || e() < 0.35) continue; obj(art('graffiti', BILDER), kante + s * 0.005, h.front - h.dir * (H.t * 0.36 + e() * 3), s > 0 ? 1 : 3, { y: +(G + oben + 1.05).toFixed(2) }); }
  }
  for (const o of objekte.filter(o => /^(cont[123]|contoffen)$/.test(o.typ) && o.x < -500)) if (e() < 0.45) { const s = e() < 0.5 ? 1 : -1; if (o.rot % 2 === 0) obj(art('graffiti', BILDER), o.x + s * 1.27, o.z + (o.typ === 'cont3' ? 0 : (e() - 0.5) * 5), s > 0 ? 1 : 3, { y: +((o.y ?? G) + 0.16).toFixed(2) }); }
  return { kais, dampf, kraene, verkehr };
}
