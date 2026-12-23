// Weltobjekte und Wegweiser für den Geldraub. Dieselben Ziele erscheinen auf Karte und Kompass.
import * as THREE from 'three';
import { mesh, toon } from '../world/materials.js';

const GOLD = '#ffce62', GRUEN = '#73edb6';

function geldsack() {
  const g = new THREE.Group(), segeltuch = toon(0x697553, { roughness: 1 }), band = toon(0xe4ac42, { emissive: 0x4c3100 });
  const profil = [[0, 0], [0.22, 0.02], [0.27, 0.13], [0.24, 0.36], [0.10, 0.49], [0.17, 0.61], [0, 0.59]];
  g.add(mesh(new THREE.LatheGeometry(profil.map(([x, y]) => new THREE.Vector2(x, y)), 12), segeltuch),
    mesh(new THREE.CylinderGeometry(0.13, 0.135, 0.05, 12).translate(0, 0.49, 0), band),
    mesh(new THREE.CylinderGeometry(0.258, 0.27, 0.085, 12).translate(0, 0.21, 0), band));
  return g;
}

/** Die Gruppe wird zusammen mit den anderen Zielen in modusWelt.js abgebaut. */
export function raubWelt(r, ring) {
  const g = new THREE.Group(), saecke = r.saecke.map(geldsack);
  const kreis = (p, farbe) => {
    const k = ring(p[3]); k.position.fromArray(p); k.userData.u.f.value.set(farbe); return k;
  };
  const tresor = kreis(r.tresor, GOLD), wagen = kreis(r.wagen, GRUEN);
  g.add(tresor, wagen, ...saecke);
  g.userData.update = (t, r, traeger) => {
    tresor.visible = r.saecke.some(s => s.st === 'tresor');
    wagen.visible = r.offen;
    tresor.userData.u.t.value = wagen.userData.u.t.value = t;
    tresor.userData.u.f.value.set(r.streit ? '#ff674c' : GOLD);
    saecke.forEach((g, i) => {
      const s = r.saecke[i], q = s.by ? traeger(s.by) : null;
      g.visible = r.offen && (s.by ? !!q : s.st !== 'wagen');
      if (!g.visible) return;
      if (q) {
        g.position.set(q.x + Math.sin(q.yaw) * 0.32, q.y + 0.85, q.z + Math.cos(q.yaw) * 0.32);
        g.rotation.set(0, q.yaw, 0);
      } else {
        g.position.fromArray(s.p || r.tresor);
        if (!s.p) g.position.x += i ? 0.38 : -0.38;
      }
    });
  };
  return g;
}

export function raubZiele(r, ich, remotes) {
  const l = [], raeuber = ich.team === 1, tragen = r.saecke.some(s => s.by === ich.id);
  if (!tragen && r.saecke.some(s => s.st === 'tresor')) {
    l.push({ p: r.tresor, f: GOLD, zeichen: 'T', text: raeuber ? r.offen ? 'Geld holen' : 'Tresor knacken' : 'Tresor halten' });
  }
  if (tragen || r.saecke.some(s => s.by)) l.push({ p: r.wagen, f: GRUEN, zeichen: 'F', text: raeuber ? 'Fluchtwagen' : 'Flucht stoppen' });
  if (!tragen) for (const s of r.saecke) {
    if (s.p) l.push({ p: s.p, f: GOLD, zeichen: '$', text: raeuber ? 'Aufheben' : 'Sicherstellen' });
    const q = s.by && remotes.get(s.by)?.cur;
    if (q && raeuber) l.push({ p: [q.x, q.y, q.z], f: GOLD, zeichen: '$', text: 'Begleiten' });
  }
  return l;
}

export function raubMeldung(t, ich, toast, sound) {
  if (t.was === 'genommen' && t.id === ich.id) { toast('Du trägst einen Geldsack! Zum Fluchtwagen', GRUEN); sound.pickup(); }
  else if (t.was === 'offen') { toast('Tresor offen!', GOLD); sound.beep(740, 0.3, 'triangle', 0.15, 1.3); }
  else if (t.was === 'geladen') toast(t.r.saecke.every(s => s.st === 'wagen') ? 'Flucht geglückt!' : 'Geldsack verladen', GRUEN);
  else if (t.was === 'verloren') toast('Geldsack am Boden', GOLD);
  else if (t.was === 'zurueck') toast('Geldsack zurück im Tresor', GOLD);
}
