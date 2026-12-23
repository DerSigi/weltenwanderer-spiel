// Kisten bewegen sich nicht. Bei Kartenwechsel entsteht eine neue Liste und damit ein neues Raster.
const BREITE = 32, raster = new WeakMap();
const zelle = x => Math.floor(x / BREITE);

function baue(liste) {
  const felder = new Map();
  for (let i = 0; i < liste.length; i++) {
    const k = liste[i], nr = zelle(k.x) * 65536 + zelle(k.z);
    let feld = felder.get(nr);
    if (!feld) felder.set(nr, feld = []);
    feld.push(i);
  }
  raster.set(liste, felder);
  return felder;
}

/** Vorauswahl inklusive Randzellen. Der Aufrufer prüft wie bisher die genaue Entfernung.
 * Listenreihenfolge bleibt für die Zufallswahl beim Absprung und Gleichstände wichtig. */
export function kistenBei(liste, x, z, weit) {
  if (liste.length < 128 || weit > 256) return liste;
  const felder = raster.get(liste) || baue(liste);
  const links = zelle(x - weit), rechts = zelle(x + weit), oben = zelle(z - weit), unten = zelle(z + weit);
  if (![links, rechts, oben, unten].every(Number.isSafeInteger)) return liste;
  const nummern = [];
  for (let i = links; i <= rechts; i++) for (let j = oben; j <= unten; j++) {
    const feld = felder.get(i * 65536 + j);
    if (feld) for (const n of feld) nummern.push(n);
  }
  nummern.sort((a, b) => a - b);
  for (let i = 0; i < nummern.length; i++) nummern[i] = liste[nummern[i]];
  return nummern;
}

/** Sichtbare und bedienbare Kisten für die ganze aktuelle Zelle vorhalten.
 * Beim Wechsel auch weit zurückgelassene Modelle aus der Szene nehmen. */
export function kistenUmfeld(liste, entfernen) {
  raster.delete(liste); // main.js füllt beim Kartenwechsel dieselbe Liste neu: das alte Raster zeigt auf Kisten der vorigen Karte
  const nachId = new Map();
  let weit = 0, spalte, zeile, nah = [];
  for (const k of liste) {
    nachId.set(k.cid, k);
    weit = Math.max(weit, k.weit);
  }
  return {
    nachId,
    bei(x, z) {
      const i = zelle(x), j = zelle(z);
      if (i === spalte && j === zeile) return nah;
      spalte = i; zeile = j;
      const mx = (i + .5) * BREITE, mz = (j + .5) * BREITE;
      const moeglich = k => Math.abs(k.x - mx) <= k.weit + BREITE / 2 && Math.abs(k.z - mz) <= k.weit + BREITE / 2;
      for (const k of nah) if (k.group && !moeglich(k)) entfernen(k);
      nah = kistenBei(liste, mx, mz, weit + BREITE / 2).filter(moeglich);
      return nah;
    },
  };
}
