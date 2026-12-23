// Werkstatt: baut aus geprüften Daten (net/werkstattPruefen.js) Outfits, Gleiter und Emotes und hängt sie zu den eingebauten.
// Im Spiel heißen sie 'w-<id>'. Der Server liefert die Liste unter /werkstatt.json, ohne Server gibt es keine.
import * as THREE from 'three';
import { pruefe, GELENKNAMEN } from '../net/werkstattPruefen.js';
import { xf, kissen, gewichte, schlauch } from '../characters/bausatz.js';
import * as K from '../characters/koerper.js';
import { registriereSkin, entferneSkin } from '../characters/skins/index.js';
import { bausatz } from '../items/bausatz.js';
import { tragegurte, leine } from '../vehicles/schirm.js';
import { grundhaltung } from '../characters/emotes.js';
import { stelleBein } from '../characters/animation.js';
import { KATEGORIEN } from './kosmetik.js';

const RAD = Math.PI / 180;

/** Geometrie eines Teils an seinem Platz. */
function geometrie(t) {
  const [rx, ry, rz] = t.dreh.map((v) => v * RAD), v3 = (p) => new THREE.Vector3(...p);
  let g;
  if (t.form === 'quader') g = new THREE.BoxGeometry(...t.masse);
  else if (t.form === 'kugel') g = new THREE.SphereGeometry(t.radius, 18, 12);
  else if (t.form === 'zylinder') g = new THREE.CylinderGeometry(t.radius[0], t.radius[1], t.hoehe, 18);
  else if (t.form === 'kegel') g = new THREE.ConeGeometry(t.radius, t.hoehe, 16);
  else if (t.form === 'ring') g = new THREE.TorusGeometry(t.radius, t.dicke, 8, 28, t.bogen * RAD);
  else if (t.form === 'kissen') g = kissen(...t.masse, 0, 0, 0, 0, 0, 0, { e: t.rund });
  else if (t.form === 'rohr') g = Array.isArray(t.radius) ? schlauch(t.punkte, t.radius) : new THREE.TubeGeometry(new THREE.CatmullRomCurve3(t.punkte.map(v3)), 24, t.radius, 8, false);
  else if (t.form === 'dreh') g = new THREE.LatheGeometry(t.profil.map(([r, y]) => new THREE.Vector2(Math.max(r, 0.0002), y)), 24);
  else g = new THREE.ExtrudeGeometry(new THREE.Shape(t.punkte.map(([x, y]) => new THREE.Vector2(x, y))), { depth: t.dicke, bevelEnabled: false }).translate(0, 0, -t.dicke / 2);
  return xf(g, ...t.pos, rx, ry, rz, ...t.skala);
}
/** Spiegelbild an der Mittelebene (x → −x), Dreiecke wieder richtig herum. */
function spiegel(g) {
  const s = g.clone(); s.scale(-1, 1, 1);
  if (s.index) { const a = s.index.array; for (let i = 0; i < a.length; i += 3) [a[i + 1], a[i + 2]] = [a[i + 2], a[i + 1]]; }
  else for (const n of Object.keys(s.attributes)) { const a = s.attributes[n], k = a.itemSize; for (let i = 0; i < a.count; i += 3) for (let j = 0; j < k; j++) { const x = a.array[(i + 1) * k + j]; a.array[(i + 1) * k + j] = a.array[(i + 2) * k + j]; a.array[(i + 2) * k + j] = x; } }
  return s;
}
const gegenueber = (n) => n.replace(/[LR]$/, (s) => (s === 'L' ? 'R' : 'L'));

function skinVon(d, stand) {
  const G = d.grund, fuss = d.teile.find((t) => /^foot/.test(t.an)); // ohne Stiefel: Knöchel wie der eigene Fuß
  const bau = (b) => {
    if (G.kleidung) K.kleidung(b, { ...G.kleidung, knoechel: { farbe: fuss?.farbe ?? 'haut', ob: fuss?.material ?? 'haut', dick: 0.048, fein: 0.039 } });
    if (G.kopf) K.kopf(b, { ...G.kopf, unterHut: !!G.kopfbedeckung });
    if (G.weste) K.weste(b); if (G.guertel) K.guertel(b); if (G.rucksack) K.rucksack(b);
    if (G.kopfbedeckung === 'helm') K.helm(b); else if (G.kopfbedeckung === 'muetze') K.muetze(b); else if (G.kopfbedeckung === 'feldkappe') K.feldkappe(b);
    if (G.headset) K.headset(b);
    for (const t of d.teile) {
      const g = geometrie(t), dazu = (teilName, geo) => b.add(teilName, t.farbe, t.material, geo);
      // Kragen und Ähnliches am Oberkörper soll nicht mit dem Kopf aus der Ich-Ansicht verschwinden und umgekehrt: Gelenk entscheidet
      dazu(t.an, t.an === 'torso' ? gewichte(g, () => ['torso', 1]) : g);
      if (t.spiegeln) { const s = spiegel(g); dazu(gegenueber(t.an), t.an === 'torso' ? gewichte(s, () => ['torso', 1]) : s); }
    }
  };
  const jacke = d.farben.jacke;
  return { look: jacke === undefined ? null : { jacket: jacke }, bau, farben: d.farben, formKey: 'w:' + d.id + ':' + stand };
}

function gleiterVon(d) {
  return (ctx) => {
    const g = new THREE.Group(), k = bausatz(ctx);
    for (const t of d.teile) {
      const geo = geometrie(t); k.put(t.material, t.farbe, geo);
      if (t.spiegeln) k.put(t.material, t.farbe, spiegel(geo));
    }
    for (const p of d.leinen) leine(k, p);
    tragegurte(ctx, k); k.into(g);
    g.userData = { name: d.name, update: d.wippen ? (t) => { g.rotation.z = 0.035 * Math.sin(t * 1.3); g.rotation.x = 0.02 * Math.sin(t * 0.9 + 1); } : undefined };
    return g;
  };
}

function emoteVon(d) {
  const B = d.bilder, n = B.length, weich = (u) => u * u * (3 - 2 * u);
  return (p, t) => {
    grundhaltung(p); if (!p || !p.hips) return;
    const u = ((t % d.dauer) + d.dauer) % d.dauer;
    let i = n - 1; for (let j = 0; j < n; j++) if (B[j].t <= u) i = j;
    const a = B[i], b = B[(i + 1) % n], ta = u < B[0].t ? a.t - d.dauer : a.t, tb = i === n - 1 && u >= a.t ? b.t + d.dauer : b.t;
    const f = tb > ta ? weich(Math.max(0, Math.min(1, (u - ta) / (tb - ta)))) : 0, misch = (x, y) => x + (y - x) * f;
    p.hips.position.set(misch(a.huefte[0], b.huefte[0]), misch(a.huefte[1], b.huefte[1]), misch(a.huefte[2], b.huefte[2]));
    for (const name of GELENKNAMEN) {
      const o = p[name]; if (!o) continue;
      const von = a[name], nach = b[name]; if (!von && !nach) continue; const ruhe = [o.rotation.x, o.rotation.y, o.rotation.z];
      o.rotation.set(...[0, 1, 2].map((k) => misch(von ? von[k] * RAD : ruhe[k], nach ? nach[k] * RAD : ruhe[k])));
    }
    // Wer die Beine nicht selbst bewegt, steht mit beiden Füßen fest auf dem Boden
    for (const [L, x] of [[true, -0.13], [false, 0.13]]) { const s = L ? 'L' : 'R'; if (!['leg', 'shin', 'foot'].some((k) => a[k + s] || b[k + s])) stelleBein(p, L, x, 0.08, 0, 0, 0); }
  };
}

// ---------- Anmelden ----------
const geladen = new Map(); // 'art:id' → { roh, def }
const kategorie = (art) => (art === 'skin' ? 'skin' : art);
let stand = 0;

export function entferne(art, id) {
  const wid = 'w-' + id, kat = KATEGORIEN[kategorie(art)];
  if (art === 'skin') entferneSkin(wid);
  else { const i = kat.liste.findIndex((x) => x.id === wid); if (i >= 0) kat.liste.splice(i, 1); delete kat.unlocks[wid]; }
  geladen.delete(art + ':' + id);
}
/** Ein Stück anmelden (ersetzt ein gleichnamiges). d ist ungeprüft. → { ok, fehler, id, art } */
export function melde(d) {
  const r = pruefe(d); if (!r.ok) return r;
  const def = r.def, wid = 'w-' + def.id, unlock = def.preis ? { preis: def.preis } : null;
  entferne(def.art, def.id);
  const basis = { id: wid, name: def.name, desc: def.desc, rarity: def.rarity, werkstatt: true };
  if (def.art === 'skin') registriereSkin({ ...basis, ...skinVon(def, ++stand) }, unlock);
  else {
    const kat = KATEGORIEN[def.art];
    kat.liste.push({ ...basis, ...(def.art === 'gleiter' ? { build: gleiterVon(def) } : { pose: emoteVon(def), tief: def.tief }) });
    kat.unlocks[wid] = unlock;
  }
  geladen.set(def.art + ':' + def.id, { roh: JSON.stringify(def), def });
  return { ok: true, art: def.art, id: wid, def };
}
export const angemeldet = () => [...geladen.values()].map((x) => x.def);

let server = [], etag = null;
/** Liste vom Server holen und angleichen. → true, wenn sich etwas geändert hat. */
export async function ladeWerkstatt(erzwingen = false) {
  if (!/^https?:$/.test(location.protocol)) return false;
  let liste, e; try { const r = await fetch('/werkstatt.json', { cache: 'no-cache' }); if (!r.ok) return false; e = r.headers.get('etag'); if (e && e === etag && !erzwingen) return false; liste = (await r.json()).liste; } catch { return false; }
  if (!Array.isArray(liste)) return false;
  let neu = false; const da = new Set();
  for (const d of liste) {
    const r = pruefe(d); if (!r.ok) continue; const k = r.def.art + ':' + r.def.id; da.add(k);
    if (geladen.get(k)?.roh !== JSON.stringify(r.def)) { melde(r.def); neu = true; }
  }
  for (const k of server) if (!da.has(k) && geladen.has(k)) { const [art, id] = k.split(':'); entferne(art, id); neu = true; }
  server = [...da]; etag = e;
  return neu;
}
