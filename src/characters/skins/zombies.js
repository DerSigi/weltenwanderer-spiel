// Aussehen der Zombies (Zombie-Modus, Werte in src/net/zombieArten.js). Aufbau wie ein Skin (apply.js), steht aber weder im Spind noch im Shop.
// Eigene Entwürfe: verwahrloste Leute in zerrissener Alltagskleidung, fahle Haut, trübe Augen.
import { flaeche, kissen, sph, cone, box, xf, gewichte, rausch, wuerfel, ring, stufe } from '../bausatz.js';

const PI = Math.PI, sin = Math.sin, cos = Math.cos;
/** Eingefallenes Gesicht mit herabhängendem Kiefer. */
const gesicht = (x, y, z) => { const kiefer = stufe(0.1, 0.06, y) * (z < 0 ? 1 : 0.3), wange = Math.exp(-((Math.abs(x) - 0.05) ** 2) / 0.0005 - ((y - 0.115) ** 2) / 0.0009) * (z < 0 ? 1 : 0); return [x * (1 - 0.12 * wange - 0.05 * kiefer), y - 0.016 * kiefer, z + 0.009 * wange]; };
/** Fleck auf Brust (vorn = -1) oder Rücken (1): unregelmäßiger Rand, liegt knapp auf dem Stoff. */
function fleck(b, farbe, ob, x0, y0, r, vorn = -1, weit = 0, saat = 1) {
  b.add('torso', farbe, ob, flaeche(44, 3, (u, v) => {
    const a = u * PI * 2, q = r * v * (0.7 + 0.55 * rausch(cos(a) * 1.7 + saat * 3.1, sin(a) * 1.7, saat) + 0.16 * rausch(cos(a) * 6, sin(a) * 6 + saat, saat + 1)) + 0.0001, x = x0 + cos(a) * q, y = y0 + sin(a) * q * 1.35, rx = 0.178 + weit, rz = 0.119 + weit;
    return [x, y, vorn * (rz * Math.sqrt(Math.max(0.05, 1 - (x / rx) ** 2)) + 0.011 + 0.002 * (1 - v)), 0.8 + 0.3 * v];
  }, { dreh: null }));
}
function kopf(b, K, { haare = 0.7, saat = 1 } = {}) {
  K.kopf(b, { haare, bart: 0, saat, gesicht, brauen: 0.5 });
  // Mund: aufgerissen, mit Zähnen, darum getrocknetes Blut
  b.add('head', 0x120505, 'lippe', sph(0.021, 0, 0.083, -0.083, 1.05, 1, 0.75, 14, 9));
  for (let i = 0; i < 6; i++) { const x = (i - 2.5) * 0.0062; b.add('head', i % 4 === 1 ? 0x6b5a34 : 0xb3a57c, 'keramik', box(0.005, 0.0085, 0.004, x, 0.0975 - Math.abs(x) * 0.12, -0.0985 + Math.abs(x) * 0.25), box(0.005, 0.007, 0.004, x, 0.0695 + Math.abs(x) * 0.12, -0.0955 + Math.abs(x) * 0.25)); }
  b.add('head', 'blut', 'lippe', K.mitGesicht(gesicht, () => K.kopfhaut((x, y, z) => z < -0.05 && y < 0.112 + 0.012 * rausch(x * 90, 1, saat) && y > 0.028 && Math.abs(x) < 0.03 + 0.018 * rausch(3, y * 80, saat), 0.0008)));
  // dunkle Augenhöhlen
  b.add('head', 'hoehle', 'haut', K.mitGesicht(gesicht, () => K.kopfhaut((x, y, z) => { const d = Math.hypot((Math.abs(x) - 0.0315) / 0.021, (y - 0.163) / 0.016); return z < -0.04 && d < 1 && d > 0.55; }, 0.0006)));
}
function grund(b, K, { weit = 0, stiefel = true, haare, saat = 1, ob = 'stoff', obHose = 'stoff' } = {}) {
  K.kleidung(b, { ob, obHose, falten: 1.5, knie: false, handschuhe: false, weit, stiefel }); kopf(b, K, { haare, saat });
  for (const s of [-1, 1]) {
    const n = s < 0 ? 'L' : 'R'; K.hand(b, s, 'haut', 'haut', { handschuh: false, dicke: 1.06 }); b.add('palm' + n, 'blut', 'lippe', kissen(0.03, 0.05, 0.05, -s * 0.006, -0.06, 0, 0, 0, 0, { e: 0.6, nu: 12, nv: 5 }));
    b.add('foreArm' + n, 'haut', 'haut', sph(0.036, 0, -0.215, 0, 1, 1.5, 1.05, 12, 8)); // nackte Handgelenke unter zerrissenen Ärmeln
    // ausgefranster Saum
    const w = wuerfel(saat * 3 + s + 2); if (!weit) for (let i = 0; i < 9; i++) { const a = i / 9 * PI * 2; b.add('foreArm' + n, 'jacke', 'stoff', xf(box(0.022, 0.03 + 0.035 * w(), 0.004), cos(a) * (0.045 + weit * 0.5), -0.19, sin(a) * (0.046 + weit * 0.5), 0, PI / 2 - a, 0)); }
  }
}
const schlurfer = (b, K) => { grund(b, K, { saat: 3, haare: 0.9 }); fleck(b, 'blut', 'lippe', -0.03, 0.3, 0.085, -1, 0, 1); fleck(b, 'blut', 'lippe', 0.06, 0.1, 0.05, -1, 0, 2); fleck(b, 'dreck', 'filz', 0.04, 0.24, 0.09, 1, 0, 3); K.guertel(b, false); };
const laeufer = (b, K) => { grund(b, K, { saat: 5, haare: 0.4 }); K.schlauchtuch(b, false); fleck(b, 'blut', 'lippe', 0.02, 0.33, 0.07, -1, 0, 4); fleck(b, 'haut', 'haut', -0.06, 0.12, 0.05, -1, 0, 5); };
function spucker(b, K) {
  grund(b, K, { saat: 7, haare: 0 }); fleck(b, 'saeure', 'lippe', 0, 0.26, 0.11, -1, 0, 6);
  // geschwollene Säcke an Hals und Brust, leuchten schwach
  for (const [x, y, z, r] of [[-0.05, 0.47, -0.075, 0.042], [0.055, 0.465, -0.07, 0.038], [0.0, 0.43, -0.105, 0.045], [-0.09, 0.4, -0.09, 0.03], [0.1, 0.395, -0.085, 0.032]]) { b.add('torso', 'haut', 'latex', sph(r, x, y, z, 1, 0.9, 0.9, 14, 9)); b.add('torso', 'saft', 'glimmen', sph(r * 0.62, x, y - r * 0.1, z - r * 0.48, 1, 0.9, 0.7, 12, 8)); }
}
function brocken(b, K) {
  const w = 0.045; grund(b, K, { saat: 9, haare: 0, weit: w, ob: 'cordura', obHose: 'cordura' }); fleck(b, 'blut', 'lippe', -0.05, 0.28, 0.1, -1, w, 8);
  // Bauarbeiter: Warnweste mit Streifen, verbeulter Helm, dicke Schultern
  for (const y of [0.06, 0.2]) b.add('torso', 'streifen', 'satin', gewichte(ring(1, 0.018, 0, y, 0, PI / 2, 0, 0, 0.176 + w, 0.128 + w, 1, 36, 5), K.gewTorso)); K.helm(b); 
  for (const s of [-1, 1]) b.add('arm' + (s < 0 ? 'L' : 'R'), 'jacke', 'cordura', sph(0.095, s * 0.012, 0.0, 0, 1, 0.95, 1.05, 16, 10));
}
function koloss(b, K) {
  const w = 0.07; grund(b, K, { saat: 11, haare: 0, weit: w, ob: 'leder_alt', obHose: 'cordura' }); fleck(b, 'haut', 'haut', 0, 0.24, 0.13, -1, w, 9); fleck(b, 'blut', 'lippe', 0.02, 0.2, 0.07, -1, w + 0.006, 10);
  b.add('hips', 'jacke', 'leder_alt', ring(1, 0.055, 0, -0.035, 0, PI / 2, 0, 0, 0.16 + w, 0.115 + w, 1, 36, 8)); // Wulst über dem Bund
  // verwachsene Schultern mit Knochendornen, glimmende Adern auf dem Rücken
  const z = wuerfel(5);
  for (const s of [-1, 1]) {
    const n = 'arm' + (s < 0 ? 'L' : 'R'); b.add(n, 'haut', 'haut', sph(0.125, s * 0.03, 0.01, 0, 1, 0.95, 1.05, 18, 12), sph(0.085, 0, -0.17, 0, 0.95, 1.6, 1, 14, 9));
    for (let i = 0; i < 6; i++) { const a = i / 6 * PI * 2 + z(); b.add(n, 0xb8aa86, 'keramik', xf(cone(0.016 + 0.008 * z(), 0.07 + 0.05 * z(), 8), s * (0.075 + 0.03 * cos(a)), 0.1 + 0.03 * z(), 0.06 * sin(a), 0.5 * sin(a), 0, -s * (0.5 + 0.4 * cos(a)))); }
    b.add('foreArm' + (s < 0 ? 'L' : 'R'), 'haut', 'haut', sph(0.07, 0, -0.1, 0, 1, 1.7, 1, 14, 9));
  }
  for (let i = 0; i < 7; i++) b.add('torso', 'glut', 'glimmen', sph(0.014 + 0.012 * z(), (z() - 0.5) * 0.2, 0.08 + i * 0.05, 0.112 + w, 1, 1.6, 0.6, 10, 6));
}
const HAUT = 0x9aa588, FARBEN = { weiss_auge: 0xc9c08e, iris: 0xb9b48c, blut: 0x4a0f0c, dreck: 0x3a3226, hoehle: 0x4b4238, lippe: 0x5b4640 };
const art = (id, bau, skin, look, farben = {}) => ({ id: 'zombie-' + id, name: id, rarity: 'common', desc: '', look: { skin, hair: 0x2c2620, leather: 0x3a3029, leatherDark: 0x1f1b18, headStyle: 3, ...look }, bau, farben: { ...FARBEN, ...farben } });
export const ZOMBIES = [
  art('schlurfer', schlurfer, HAUT, { jacket: 0x6f7468, pants: 0x3d4048 }),
  art('laeufer', laeufer, 0xa39a86, { jacket: 0x6b2f28, pants: 0x2f3338, scarf: 0x4b4038 }),
  art('spucker', spucker, 0x8fa070, { jacket: 0x545b3a, pants: 0x3b3a30 }, { saeure: 0x5f7a1c, saft: 0x9fd02a }),
  art('brocken', brocken, 0x8d957f, { jacket: 0xa85a20, pants: 0x39404a }, { helm: 0xb9922c, streifen: 0xb8bcae }),
  art('koloss', koloss, 0x8a7f74, { jacket: 0x3b2c26, pants: 0x2b2a2c }, { glut: 0xe0521c }),
];
