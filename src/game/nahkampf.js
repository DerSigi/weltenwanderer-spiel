// Nahkampf mit dem Messer: Linksklick schneller Hieb, Rechtsklick kräftiger Stich, von hinten trifft beides viel härter.
// Das Messer liegt nicht im Inventar: Man hält es, wenn Platz 3 gewählt oder der gewählte Waffenplatz leer ist (messerInHand).
// Andere sehen den Hieb über die Nachricht 'shot' mit w: 'messer' (h: 1 = Stich), Treffer laufen über 'hit' mit w: 'messer'.
import * as THREE from 'three';

export const MESSERPLATZ = 2;
// ruecken = 200: Von hinten schaltet jeder Treffer aus, auch bei vollem Schild (100 Leben + 100 Schild).
// takt = Sekunden bis zum nächsten Angriff, treff = Zeitpunkt des Treffers, weit = Reichweite ab dem Auge, faecher = Strahlen in Grad zur Seite
export const HIEBE = {
  hieb:  { dmg: 55, ruecken: 200, takt: 0.5, treff: 0.13, weit: 1.95, faecher: [0, 9, -9, 18, -18, 27, -27] },
  stich: { dmg: 100, ruecken: 200, takt: 1.1, treff: 0.26, weit: 1.8,  faecher: [0, 7, -7] },
};
/** Steht der Angreifer im Rücken des Opfers? yaw = Blickrichtung des Opfers. */
export function vonHinten(ax, az, ox, oz, yaw) {
  const dx = ox - ax, dz = oz - az, l = Math.hypot(dx, dz) || 1; return (-Math.sin(yaw) * dx - Math.cos(yaw) * dz) / l > 0.55;
}

/** o: { me, camera, col, darf(), strahl(origin, dir, weit), fahrzeuge, ego, sound, senden(m), getroffen(r, dmg, ort, dir, ruecken), wand(treffer), funken(ort), treffer() } */
export function createNahkampf(o) {
  let pause = 0, lauf = null; const dir = new THREE.Vector3(), mitte = new THREE.Vector3(), hoch = new THREE.Vector3(0, 1, 0), ort = new THREE.Vector3();
  function treffen(art) {
    const h = HIEBE[art], von = o.camera.position; o.camera.getWorldDirection(mitte); let wand = null, wagen = null, r = null;
    for (const g of h.faecher) {
      dir.copy(mitte).applyAxisAngle(hoch, g * Math.PI / 180); const w = o.col.raycast(von, dir, h.weit), weit = w ? w.distance : h.weit; if (w && !g) wand = w;
      const p = o.strahl(von, dir, weit); if (p) { r = p; break; }
      if (!g) wagen = o.fahrzeuge.strahl(von, dir, weit);
    }
    if (r) {
      const hinten = vonHinten(o.me.pos.x, o.me.pos.z, r.r.cur.x, r.r.cur.z, r.r.yaw); ort.copy(von).addScaledVector(dir, r.t);
      o.getroffen(r.r, hinten ? h.ruecken : h.dmg, ort, dir, hinten); o.sound.messer('treffer'); o.treffer();
    } else if (wagen) { ort.copy(von).addScaledVector(mitte, wagen.t); o.fahrzeuge.treffer(wagen.f, 8, 'messer'); o.funken(ort); o.sound.messer('wand'); }
    else if (wand) { o.wand(wand); o.sound.messer('wand'); }
  }
  return {
    get laeuft() { return !!lauf; },
    ansehen() { if (!lauf && pause <= 0) o.ego.ansehen(); },
    /** Jedes Bild. inHand = Messer gehalten, hieb/stich = Maustasten. */
    schritt(dt, inHand, hieb, stich) {
      pause -= dt; if (!inHand) { lauf = null; return; }
      if (lauf && (lauf.t += dt) >= HIEBE[lauf.art].treff) { const a = lauf.art; lauf = null; if (o.darf()) treffen(a); }
      if (lauf || pause > 0 || !(hieb || stich) || !o.darf()) return;
      const art = stich ? 'stich' : 'hieb'; lauf = { art, t: 0 }; pause = HIEBE[art].takt;
      o.ego.hieb(art); o.sound.messer(art); const p = o.camera.position; o.camera.getWorldDirection(mitte);
      const a = p.toArray().map(v => +v.toFixed(2)); o.senden({ t: 'shot', w: 'messer', ...(art === 'stich' && { h: 1 }), a, b: a.map((v, i) => +(v + mitte.getComponent(i)).toFixed(2)) });
    },
    /** Beim Ziehen kurz warten, bis das Messer oben ist. */
    gezogen() { pause = Math.max(pause, 0.35); lauf = null; },
  };
}
