// Dinge zum Benutzen in den Stadtkarten: Lichtschalter, Getränkeautomaten, Radios. Läuft im Browser und auf dem Server.
// Modelle nennen sie in userData.geraete: [{ art: 'licht'|'automat'|'radio', x, y, z, box? }] im eigenen Maß; world/stadt.js rechnet die Orte in die Welt um.
// box (nur Licht): Raum, der dunkel wird, [x0, y0, z0, x1, y1, z1], bleibt im Maß des Hauses (inst). Zustände: Licht 1 = aus; Radio 0 = aus, sonst Nummer des Senders.
// Neues Gerät: art eintragen, Verhalten in setze(), Text und Klang in game/geraeteClient.js.
export const REICHWEITE = 1.9, DUNKEL_HOECHSTENS = 12, SENDER = ['NACHTFALTER', 'HAFENWELLE', 'TANZPALAST'];
const RASTER = 8, AUGE = 1.3; // m; Griffhöhe über den Füßen

export class Geraete {
  constructor(liste) {
    this.liste = liste; this.raster = new Map(); this.dunkel = []; this.radios = new Map();
    liste.forEach((g, id) => { const k = this.schluessel(g.x, g.z); if (!this.raster.has(k)) this.raster.set(k, []); this.raster.get(k).push(id); });
  }
  schluessel(x, z) { return Math.floor(x / RASTER) * 4096 + Math.floor(z / RASTER); }
  /** Alle Geräte im Umkreis der Reichweite eines Punktes. */
  um(x, z, fn) { for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const id of this.raster.get(this.schluessel(x + i * RASTER, z + j * RASTER)) || []) fn(id, this.liste[id]); }
  abstand(id, x, y, z) { const g = this.liste[id]; return Math.hypot(g.x - x, g.y - y - AUGE, g.z - z); }
  /** Zustand nach dem nächsten Druck. */
  naechster(id) { const g = this.liste[id]; return g.art === 'licht' ? this.dunkel.includes(id) ? 0 : 1 : g.art === 'radio' ? ((this.radios.get(id) || 0) + 1) % (SENDER.length + 1) : 0; }
  setze(id, n) {
    const g = this.liste[id]; if (!g) return;
    if (g.art === 'radio') { if (n) this.radios.set(id, n); else this.radios.delete(id); }
    if (g.art !== 'licht') return; const i = this.dunkel.indexOf(id); if (i >= 0) this.dunkel.splice(i, 1);
    if (n) { this.dunkel.push(id); if (this.dunkel.length > DUNKEL_HOECHSTENS) this.dunkel.shift(); } // im ältesten Raum geht das Licht wieder an
  }
  /** Alles, was nicht im Grundzustand ist: [[id, Zustand], …], älteste zuerst. */
  stand() { return [...this.dunkel.map(id => [id, 1]), ...this.radios]; }
  zuruecksetzen() { this.dunkel.length = 0; this.radios.clear(); }
}
