// Textur-Sammlung: alle Oberflächen liegen als Ebenen in zwei Textur-Arrays (Farbe / Normale + Rauheit).
// Die Bilder erzeugt tools/texturen.py (eigene, prozedurale Texturen). main.js übergibt sie mit ladeTexturen(),
// damit Server und Node-Werkzeuge dieses Modul ohne Bilddateien laden können.
import * as THREE from 'three';

export const EBENEN = ['gras', 'erde', 'fels', 'sand', 'schnee', 'putz', 'holz', 'stein', 'ziegel', 'metall', 'stoff', 'polymer', 'leder', 'rinde', 'beton', 'haut'];
const N = EBENEN.length;
/** Nummer einer Oberfläche im Array. */
export const ebene = (name) => Math.max(0, EBENEN.indexOf(name));

function leer(fill, srgb) {
  const t = new THREE.DataArrayTexture(new Uint8Array(N * 4).map((_, i) => fill[i & 3]), 1, 1, N);
  einstellen(t, srgb); return t;
}
function einstellen(t, srgb, filter = 8) {
  t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true; t.anisotropy = filter; t.needsUpdate = true;
}
// Gemeinsame Uniforms aller Materialien. Werte werden nach dem Laden ausgetauscht.
export const texUniforms = {
  uTexC: { value: leer([128, 128, 128, 255], true) }, uTexN: { value: leer([128, 128, 200, 255], false) },
  uMittel: { value: Array.from({ length: N }, () => new THREE.Vector4(0.216, 0.216, 0.216, 0.78)) }, // Mittelwert je Ebene: Farbe (linear), Rauheit
};
export const laubTextur = new THREE.Texture(); laubTextur.colorSpace = THREE.SRGBColorSpace; laubTextur.anisotropy = 4;

async function pixel(url, size) {
  const img = new Image(); img.src = url; await img.decode();
  const c = document.createElement('canvas'); c.width = c.height = size; const x = c.getContext('2d', { willReadFrequently: true });
  x.drawImage(img, 0, 0, size, size); return x.getImageData(0, 0, size, size).data;
}
const lin = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };

/** bilder = { gras_c: url, gras_n: url, …, laub: url }, size = Kantenlänge je Ebene, filter = anisotrope Filterung (1 = aus). Darf im Spiel erneut aufgerufen werden, der letzte Aufruf gilt. */
let lauf = 0;
export async function ladeTexturen(bilder, size = 1024, filter = 8) {
  const nr = ++lauf, mittel = [];
  const C = new Uint8Array(size * size * 4 * N), D = new Uint8Array(size * size * 4 * N);
  await Promise.all(EBENEN.map(async (name, i) => {
    const [c, n] = await Promise.all([pixel(bilder[name + '_c'], size), pixel(bilder[name + '_n'], size)]);
    C.set(c, i * c.length); D.set(n, i * n.length);
    let r = 0, g = 0, b = 0, q = 0, k = 0;
    for (let j = 0; j < c.length; j += 4 * 61) { r += lin(c[j]); g += lin(c[j + 1]); b += lin(c[j + 2]); q += n[j + 2] / 255; k++; }
    mittel[i] = [r / k, g / k, b / k, q / k];
  }));
  if (nr !== lauf) return; // inzwischen wurde etwas anderes gewählt
  mittel.forEach((m, i) => texUniforms.uMittel.value[i].set(...m));
  for (const [key, data, srgb] of [['uTexC', C, true], ['uTexN', D, false]]) {
    const t = new THREE.DataArrayTexture(data, size, size, N); einstellen(t, srgb, filter);
    t.onUpdate = () => { t.image.data = null; t.onUpdate = null; }; // Kopie im Hauptspeicher freigeben
    texUniforms[key].value.dispose(); texUniforms[key].value = t;
  }
  const l = new Image(); l.src = bilder.laub; await l.decode(); laubTextur.image = l; laubTextur.needsUpdate = true;
}
