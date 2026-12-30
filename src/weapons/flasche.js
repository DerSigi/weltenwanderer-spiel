// Wodkaflasche: Nahkampfwaffe aus Glas (messer.js, Form 'flasche'). Man hält sie am Hals, der Boden zeigt nach vorn oben wie sonst die Klinge.
// Maße in mm wie bei den Messern: v = nach vorn (Boden), Öffnung bei OEFFNUNG. Der Wodka ist ein eigener Körper im Glas: Sein Shader schneidet ihn waagerecht ab,
// egal wie die Flasche steht. Wie voll sie ist, sagt pegel(material) (Höhe −1…1 im Umriss), pegelFuer() rechnet es aus dem Füllstand aus.
import * as THREE from 'three';

export const OEFFNUNG = -124;
const GLAS = [[-124, 9.4], [-124, 11.6], [-122, 13.4], [-114, 13.4], [-112, 12], [-104, 12.2], [-60, 12.8], [-24, 13.4], [-8, 16], [4, 21.5], [15, 28.5], [25, 33.2], [36, 35.6], [48, 36], [170, 36], [180, 35.4], [186, 32.5], [188, 28], [187, 22], [181, 10], [179, 0]];
const INNEN = [[-121, 0], [-121, 9], [-104, 9.4], [-60, 10], [-24, 10.6], [-8, 13.2], [4, 18.8], [15, 25.8], [25, 30.4], [36, 32.8], [48, 33.2], [164, 33.2], [171, 31], [174, 24], [172, 10], [171, 0]];
const BAUCH = [54, 158], BOGEN = 3.7, RADIUS = 36.35; // Etikett: von, bis, Winkel, Abstand zur Achse

/** Drehkörper um die Flaschenachse, Profil [v, r]. */
function koerper(profil, seg = 40) { const g = new THREE.LatheGeometry(profil.map(([v, r]) => new THREE.Vector2(r / 1000, v / 1000)), seg); g.rotateX(-Math.PI / 2); return g; }
/** Papier um den Bauch bzw. den Hals, die Mitte zeigt nach +y. Oben im Bild ist der Hals. */
function papier(v0, v1, r0, r1, bogen, seg) {
  const p = [], n = [], u = [], ix = [];
  for (let i = 0; i <= seg; i++) for (let j = 0; j < 2; j++) { const w = -(i / seg - 0.5) * bogen, r = (j ? r1 : r0) / 1000; p.push(Math.sin(w) * r, Math.cos(w) * r, -(j ? v1 : v0) / 1000); n.push(Math.sin(w), Math.cos(w), 0); u.push(i / seg, 1 - j); if (i && j) { const a = i * 2; ix.push(a - 2, a - 1, a, a, a - 1, a + 1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(ix); return g;
}

// ---------- Etikett (eigene Marke, auf Canvas gemalt) ----------
function etikett() {
  if (typeof document === 'undefined') return null; const c = document.createElement('canvas'); c.width = 1024; c.height = 912; const x = c.getContext('2d'), t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const malen = () => {
    const text = (s, y, px, farbe, art = '700', sperr = 0) => { x.font = `${art} ${px}px "Barlow Condensed","Arial Narrow",Arial,sans-serif`; x.letterSpacing = sperr + 'px'; x.fillStyle = farbe; x.fillText(s, 512 + sperr / 2, y); };
    x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.fillStyle = '#ece8dc'; x.fillRect(0, 0, 1024, 912);
    x.fillStyle = '#a5121b'; x.fillRect(0, 0, 1024, 40); x.fillRect(0, 872, 1024, 40); x.fillRect(0, 408, 1024, 236); x.fillStyle = '#c9a24a'; for (const y of [48, 394, 650, 856]) x.fillRect(0, y, 1024, 8);
    // Zwiebeltürme vor der Sonne
    x.fillStyle = '#e2b84e'; x.beginPath(); x.arc(512, 300, 118, Math.PI, 0); x.fill(); x.fillStyle = '#1d2f5c';
    const turm = (m, b, h) => { const y = 300 - h; x.fillRect(m - b / 2, y, b, h); x.beginPath(); x.moveTo(m, y - b * 1.7); x.bezierCurveTo(m + b * 0.12, y - b * 1.05, m + b * 0.95, y - b * 0.85, m + b * 0.62, y); x.lineTo(m - b * 0.62, y); x.bezierCurveTo(m - b * 0.95, y - b * 0.85, m - b * 0.12, y - b * 1.05, m, y - b * 1.7); x.fill(); };
    turm(512, 58, 90); turm(424, 42, 58); turm(600, 42, 58); turm(348, 32, 34); turm(676, 32, 34); x.fillRect(300, 284, 424, 26);
    text('ВОДКА', 376, 66, '#1d2f5c', '700', 14);
    x.save(); x.translate(512, 0); x.scale(500 / 700, 1); x.translate(-512, 0); text('FILMRISS', 596, 210, '#f6f0e0', '800', 4); x.restore();
    text('Gefiltert durch alte Socken', 708, 44, '#2a2620', '600'); text('MORGEN WEISST DU NICHTS', 758, 40, '#a5121b', '700', 1); text('0,7 l     40 % vol', 832, 54, '#1d2f5c', '700', 2);
    x.globalAlpha = 0.05; for (let i = 0; i < 900; i++) { x.fillStyle = i % 2 ? '#000' : '#fff'; x.fillRect((i * 397) % 1024, (i * 641) % 912, 14, 2); } x.globalAlpha = 1; t.needsUpdate = true;
  };
  malen(); document.fonts?.ready?.then(malen); return t;
}

// ---------- Glas und Wodka ----------
const daten = new WeakMap();
/** Werte je Material: licht (wie klingenLicht in messer.js), hoehe = Wasserlinie −1…1, schwapp = Neigung der Oberfläche. */
export function pegel(mat) { let d = daten.get(mat); if (!d) daten.set(mat, d = { hoehe: { value: 0.8 }, schwapp: { value: new THREE.Vector3() } }); return d; }
const MITTE = (OEFFNUNG + 174) / 2000, HALB = (174 - OEFFNUNG) / 2000, WEIT = 0.0332; // Umriss des Inhalts: Mitte, halbe Länge, Radius
const umriss = (a) => HALB * Math.abs(a) + WEIT * Math.sqrt(Math.max(0, 1 - a * a));

function glasStoff(licht) {
  const m = new THREE.MeshStandardMaterial({ color: 0xdcebf0, roughness: 0.05, metalness: 0, transparent: true, depthWrite: false, side: THREE.DoubleSide, envMapIntensity: 1.5 }); m.name = 'flasche-glas'; m.customProgramCacheKey = () => 'flasche-glas';
  m.onBeforeCompile = function (sh) {
    const l = licht(this); sh.uniforms.uLF = l.farbe; sh.uniforms.uLW = l.wert;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying float vL;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvL=-position.z/.188;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vL; uniform vec3 uLF,uLW;')
      .replace('#include <opaque_fragment>', `{ float s=(vL-uLW.x)*8., f=1.-abs(dot(normal,normalize(vViewPosition))); vec3 g=reflectedLight.directSpecular+reflectedLight.indirectSpecular+uLF*(uLW.y*exp(-s*s)*.5+uLW.z*.12*f);
        float rand=.05+.5*pow(f,3.), a=clamp(rand+max(g.r,max(g.g,g.b)),0.,1.); outgoingLight=(outgoingLight-reflectedLight.directSpecular-reflectedLight.indirectSpecular)*rand/a*vec3(.62,.8,.84)+g/a; diffuseColor.a=a; }
        #include <opaque_fragment>`);
  };
  return m;
}
function wodkaStoff() {
  const m = new THREE.MeshStandardMaterial({ color: 0xa9d6ee, roughness: 0.08, metalness: 0, transparent: true, depthWrite: false, side: THREE.DoubleSide, envMapIntensity: 1.2 }); m.name = 'flasche-wodka'; m.customProgramCacheKey = () => 'flasche-wodka';
  m.onBeforeCompile = function (sh) {
    const d = pegel(this); sh.uniforms.uPegel = d.hoehe; sh.uniforms.uSchwapp = d.schwapp;
    // Lot im Raum der Flasche: Zeilen der Modellmatrix, daher stimmt es auch bei gemeinsamem Material in jeder Hand
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uPegel; uniform vec3 uSchwapp; varying float vHoch; varying vec3 vOben;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        { vec3 w=normalize(vec3(uSchwapp.x,1.,uSchwapp.z)), o=normalize(w*mat3(modelMatrix)); float a=-o.z, h=${HALB.toFixed(5)}*abs(a)+${WEIT}*sqrt(max(0.,1.-a*a)); vHoch=dot(position,o)-(a*${MITTE.toFixed(5)}+uPegel*h); vOben=mat3(viewMatrix)*w; }`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vHoch; varying vec3 vOben;')
      .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif(vHoch>0.) discard; bool spiegel=!gl_FrontFacing&&dot(vOben,vViewPosition)>0.;')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nif(spiegel) normal=normalize(vOben);')
      .replace('#include <opaque_fragment>', `{ float f=1.-abs(dot(normal,normalize(vViewPosition))), linie=1.-smoothstep(.0006,.0016,-vHoch); vec3 g=reflectedLight.directSpecular+reflectedLight.indirectSpecular;
        float k=spiegel?.42:.2+.34*f*f; k=max(k,linie*.6); float a=clamp(k+max(g.r,max(g.g,g.b)),0.,1.); outgoingLight=((outgoingLight-g)*k+g)/a+linie*.12; diffuseColor.a=a; }
        #include <opaque_fragment>`);
  };
  return m;
}

/** Baut die Flasche. Untergruppe 'klinge' = Glas (dort liegt auch das Licht beim Ansehen), 'wodka' = Inhalt, 'kappe' = Schraubkappe. K = werkbank aus baukasten.js. */
export function baueFlasche(K, licht) {
  const teil = (geo, mat, ordnung, schatten = false) => { const m = new THREE.Mesh(geo, mat); m.renderOrder = ordnung; m.castShadow = schatten; m.receiveShadow = true; return m; };
  K.gruppe('kappe', [0, 0, OEFFNUNG], () => { K.dreh('alu', [[-128.5, 0], [-128.5, 13.2], [-127, 14.8], [-107, 14.8], [-106, 14.2], [-106, 12.4]], { seg: 48, farbe: 0xa8141c, rf: (a, w, r) => r === 14.8 ? r - 0.45 * (Math.sin(w * 24) > 0 ? 1 : 0) : r }); });
  const innen = K.fertig('Wodkaflasche', {}), klinge = new THREE.Group(); klinge.name = 'klinge';
  const griff = new THREE.Mesh(koerper([[-104, 0], [-104, 12.2], [-60, 12.8], [-14, 13.6], [-14, 0]], 24), new THREE.MeshBasicMaterial()); griff.visible = false; griff.name = 'griffform'; // danach greift die Faust, zu sehen ist nur das Glas
  const papierStoff = new THREE.MeshStandardMaterial({ color: 0xffffff, map: etikett(), roughness: 0.62, metalness: 0, side: THREE.DoubleSide }); papierStoff.name = 'flasche-etikett';
  const wodka = teil(koerper(INNEN), wodkaStoff(), 1); wodka.name = 'wodka';
  klinge.add(teil(koerper(GLAS, 48), glasStoff(licht), 2, true)); innen.add(klinge, wodka, griff, teil(papier(BAUCH[0], BAUCH[1], RADIUS, RADIUS, BOGEN, 36), papierStoff, 0));
  return innen;
}

// ---------- Füllstand ----------
const PROBEN = []; { let j = 0; for (let v = OEFFNUNG + 4; v < 174; v += 6) { j++; let i = 1; while (i < INNEN.length - 1 && (INNEN[i][0] < v || INNEN[i][0] <= INNEN[i - 1][0])) i++; const [a, ra] = INNEN[i - 1], [b, rb] = INNEN[i], r = ra + (rb - ra) * Math.min(1, Math.max(0, (v - a) / (b - a || 1))); for (let k = 0; k < 14; k++) { const w = k * 2.39996 + j, q = r * Math.sqrt((k + 0.5) / 14); PROBEN.push([Math.cos(w) * q / 1000, Math.sin(w) * q / 1000, -v / 1000, r * r]); } } }
const GEWICHT = PROBEN.reduce((s, p) => s + p[3], 0), reihe = PROBEN.map(() => [0, 0]);
/** Wasserlinie −1…1 für einen Füllstand 0…1, oben = Lot im Raum der Flasche (Vector3, Länge 1). */
export function pegelFuer(stand, oben) {
  if (stand <= 0.001) return -1.2; PROBEN.forEach((p, i) => { reihe[i][0] = p[0] * oben.x + p[1] * oben.y + p[2] * oben.z; reihe[i][1] = p[3]; }); reihe.sort((a, b) => a[0] - b[0]);
  let s = 0, i = 0; const ziel = stand * GEWICHT; while (i < reihe.length - 1 && s + reihe[i][1] < ziel) s += reihe[i++][1];
  const vor = i ? reihe[i - 1][0] : reihe[0][0] - 0.002, h = vor + (reihe[i][0] - vor) * Math.min(1, (ziel - s) / reihe[i][1]), a = -oben.z; return (h - a * MITTE) / umriss(a);
}
