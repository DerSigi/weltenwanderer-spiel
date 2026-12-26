// Kulissen der Bühne: das Basislager (basislager.js) für Hauptmenü und Siegerehrung und die leere Halle für Vorschaubilder.
// Die gewählte Karte zeigt sich im Portal des Basislagers, eigene Kulissen je Karte gibt es seit 3.0 nicht mehr.
import * as THREE from 'three';
import { toon, palette, mesh } from '../world/materials.js';
import { makeRng } from '../world/noise.js';
import { LAGER } from './basislager.js';

/** Vorgabe und Ausgangszustand der Bühne.
 *  sonne = Richtung zur Sonne, licht = [Farbe, Stärke], kante = Farbe des Kantenlichts, umgebung = Stärke des Umgebungslichts, fuehrung und rueck = Anteil des Lichts von vorn und des Kantenlichts, weite = halbe Breite des Schattenbereichs (0 = Halle),
 *  himmel = [Horizont, Mitte, Zenit, Wolken im Schatten, Wolken im Licht, Schein um die Sonne, Sonnenscheibe], wolken = Deckung, sterne = Helligkeit,
 *  dunst = [Farbe, Farbe zur Sonne hin, [ab Meter, Dichte, Höchstmaß]], strahlen = Lichtschein im Dunst, unscharf = Unschärfe in der Ferne, hell = Belichtung,
 *  teilchen = Farbe der Schwebeteilchen, fall = Fallgeschwindigkeit (Schnee, Regen; 0 = schweben),
 *  boden = { surf, kachel, staerke, farbe, nass (−1 trocken … 0 Pfützen … 1 nass), rau: [von, bis], ufer: ab diesem z Wasser, wasser: Farbe, weg: [halbe Breite, Farbe], marken: Hallenboden } */
export const HANGAR = {
  sonne: [-0.33, 0.2, -1], licht: [0xff9d58, 8.5], kante: 0xffb070, umgebung: 0.7, fuehrung: 1, rueck: 1, weite: 0,
  himmel: [[.62, .34, .19], [.13, .165, .23], [.035, .055, .10], [.05, .055, .075], [1.15, .52, .24], [1.9, .95, .38], [30, 17, 8]], wolken: 0.82, sterne: 0,
  dunst: [[.062, .066, .085], [.36, .18, .085], [19, .017, .88]], strahlen: [.62, .34, .18], unscharf: 5.5, hell: 1.12, teilchen: [1.5, .95, .55], fall: 0,
  boden: { surf: 'beton', kachel: 0.32, staerke: 0.55, farbe: 0x4d4f50, nass: 0, rau: [.34, .52], marken: true },
};

const FREI = 5; // so weit um die Figuren herum steht nichts
const ctx = (saat, stufe) => ({ THREE, toon, palette, mesh, rng: makeRng(saat), saat, stufe, far: stufe > 1 });

/** Werkzeug für die Kulissen. Gleiche Modelle werden gesammelt und am Ende als Instanzen angelegt. */
function werkzeug(sammler) {
  const gruppe = new THREE.Group(), lager = new Map(), S = sammler(), eigene = [], m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), hoch = new THREE.Vector3(0, 1, 0), o = new THREE.Vector3(), k3 = new THREE.Vector3();
  const K = {
    gruppe, S, zufall: makeRng(4),
    /** Modell fn an x, z (Drehung ry, Größe k, Höhe y). stufe = Detailstufe, saat = Variante */
    stelle(fn, x, z, ry = 0, { k = 1, y = 0, stufe = z < -45 ? 2 : z < -14 ? 1 : 0, saat = 1 } = {}) {
      if (!lager.has(fn)) lager.set(fn, new Map()); const l = lager.get(fn), s = saat * 4 + stufe; if (!l.has(s)) l.set(s, { saat, stufe, orte: [], nah: -1e3 });
      const e = l.get(s); e.nah = Math.max(e.nah, z); e.orte.push(new THREE.Matrix4().compose(o.set(x, y, z), q.setFromAxisAngle(hoch, ry), k3.setScalar(k)));
    },
    /** Eigenes Teil ohne Schattenwurf (Berge, Leuchtendes) */
    netz(geo, mat, schatten = false) { const m = new THREE.Mesh(geo, mat); m.castShadow = schatten; m.receiveShadow = schatten; eigene.push(m); gruppe.add(m); return m; },
    leucht: (r, g, b) => { const m = new THREE.MeshBasicMaterial({ color: new THREE.Color(r, g, b) }); eigene.push({ material: m }); return m; },
    /** n Dinge zufällig im Feld [x0, x1, z0, z1], nie auf der Standfläche und nie dort, wo aus(x, z) wahr ist */
    streue(fn, n, [x0, x1, z0, z1], { gross = [0.8, 1.2], arten = 3, aus = null, frei = FREI, stufe } = {}) {
      for (let i = 0, v = 0; i < n && v < n * 9; v++) {
        const x = x0 + (x1 - x0) * K.zufall(), z = z0 + (z1 - z0) * K.zufall(); if (Math.hypot(x, z) < frei || aus?.(x, z)) continue;
        K.stelle(fn, x, z, K.zufall() * 6.28, { k: gross[0] + (gross[1] - gross[0]) * K.zufall(), saat: 1 + (i++ % arten), ...(stufe != null ? { stufe } : {}) });
      }
    },
    fertig() {
      S.fertig(gruppe);
      for (const [fn, l] of lager) for (const e of l.values()) {
        const g = fn(ctx(e.saat, e.stufe)); g.updateMatrixWorld(true);
        g.traverse(t => {
          if (!t.isMesh || !t.visible) return;
          if (t.material.isShaderMaterial) { for (const p of e.orte) { const f = K.netz(t.geometry, t.material); f.matrixAutoUpdate = false; f.matrix.multiplyMatrices(p, t.matrixWorld); } return; } // Flammen kennen keine Instanzen
          const im = new THREE.InstancedMesh(t.geometry, t.material, e.orte.length); eigene.push(im); im.frustumCulled = false;
          e.orte.forEach((p, i) => im.setMatrixAt(i, m4.multiplyMatrices(p, t.matrixWorld))); im.castShadow = t.castShadow && e.nah > -60 && !t.userData.nahbei; im.receiveShadow = t.receiveShadow; gruppe.add(im);
        });
      }
      return { gruppe, ...K.mit, frei() { K.mit?.ende?.(); gruppe.removeFromParent(); gruppe.traverse(t => { t.geometry?.dispose(); if (t.isInstancedMesh) t.dispose(); }); for (const e of eigene) if (e.material?.type === 'MeshBasicMaterial' || e.material?.userData?.kulisse) e.material.dispose(); } };
    },
  };
  return K;
}

export const KULISSEN = { lager: LAGER };

/** Kulisse bauen: { gruppe, frei() }. sammler = Werkzeug aus buehne.js, das Einzelteile je Material zusammenführt */
export function baueKulisse(id, sammler) { const K = werkzeug(sammler); KULISSEN[id].baue(K); return K.fertig(); }
