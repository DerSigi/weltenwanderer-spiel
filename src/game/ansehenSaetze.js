// Ansehen mit Waffen-Skin: Jede Bewegung besteht aus drei Teilen. Erst der eigene Handgriff der Waffe (GRIFFE), dann der Auftritt des Satzes (AUFTRITT), dazwischen die
// Haltungen der Waffe (POSE). So sieht jede der zehn Waffen mit jedem Satz anders aus. Ergebnis im Format von ansehen.js, dazu:
//   haut   kraft (Muster leuchtet), lauf (Front 0 hinten … 1 Mündung), weg (aufgelöst), schmelz (Tropfen), spreiz (Röntgen: Teile auseinander)
//   zier   bewegliche Zierteile (zierrat.js, BEWEGE)   mit = 0…1 linke Hand folgt der freien Bewegung der Waffe
//   ohneA = [von, bis] das große Schmuckstück fehlt an der Waffe, weil es gerade in der Szene unterwegs ist
//   welt   [Beginn, Ende, Welt] Front einer neuen Welt läuft über die Waffe   szene = Beginn der Szene in satzSzenen.js, dort zählt die Zeit ab hier
// Neuer Satz: Eintrag in AUFTRITT. Ansehen: node tools/ansehen-bilder.mjs <ordner> grenzer@yokai
const PI = Math.PI, U = 2 * PI;
// l = linke Seite mit dem Schmuckstück zum Auge, r = von oben und rechts, [nicken, gieren, rollen, x, y, z]
export const POSE = {
  stechling: { r: [0.3, -0.62, -0.42, -0.11, 0.085, 0.03], l: [0.3, 0.72, 0.5, -0.09, 0.1, 0.1], um: [0, 0, -0.03], hand: 1 }, flintbuechse: { r: [0.32, -0.42, -0.5, -0.1, 0.05, 0], l: [0.5, 0.55, 0.45, -0.06, 0.02, 0.03], um: [0, 0, -0.12] },
  wespe: { r: [0.3, -0.5, -0.6, -0.08, 0.06, 0.01], l: [0.27, 0.7, 0.47, -0.05, 0.05, 0.02], um: [0, 0, -0.05] }, grenzer: { r: [0.3, -0.55, -0.55, -0.12, 0.065, 0.01], l: [0.22, 0.66, 0.44, -0.04, 0.055, 0.01], um: [0, 0, -0.08] },
  dreischlag: { r: [0.3, -0.52, -0.52, -0.12, 0.05, 0], l: [0.25, 0.58, 0.38, -0.04, 0.05, 0.01], um: [0, 0, -0.1] }, donnerhahn: { r: [0.34, -0.55, -0.45, -0.11, 0.085, 0.02], l: [0.26, 0.72, 0.36, -0.07, 0.09, 0.05], um: 'abzug', hand: 1 },
  hornisse: { r: [0.28, -0.46, -0.52, -0.12, 0.035, 0], l: [0.3, 0.6, 0.45, -0.06, 0.04, 0], um: [0, 0, -0.1] }, falkenauge: { r: [0.3, -0.7, -0.35, -0.16, 0.042, 0], l: [0.22, 0.55, 0.33, -0.05, 0.022, -0.02], um: [0, 0, -0.12] },
  doppelzorn: { r: [0.3, -0.52, -0.46, -0.13, 0.05, 0], l: [0.3, 0.5, 0.35, -0.06, 0.05, 0], um: 'abzug' }, sternbrecher: { r: [0.3, -0.5, -0.52, -0.11, 0.05, 0], l: [0.26, 0.72, 0.41, -0.04, 0.057, 0], um: [0, 0, -0.08] },
};
// Handgriff je Waffe, Zeiten ab seinem Beginn (d = Dauer), p = Haltung dabei
export const GRIFFE = {
  stechling: { d: 1, p: 'l', teile: { offen: [[0.12, 0], [0.32, 0.95], [0.7, 0.95], [0.78, 0]] }, links: [[-0.35, 0.02, 'schlitten'], [0.82, 1.2, 'vorn']], ton: [[0.16, 'slide'], [0.77, 'close']] },
  flintbuechse: { d: 1, p: 'l', teile: { pumpe: [[0.05, 0], [0.3, 1], [0.6, 1], [0.8, 0]], offen: [[0.05, 0], [0.3, 1], [0.6, 1], [0.8, 0]] }, ton: [[0.12, 'slide'], [0.78, 'close']] },
  wespe: { d: 1, p: 'l', teile: { mag: [[0.1, 0], [0.35, 0.4], [0.6, 0.4], [0.82, 0]] }, links: [[-0.35, 0.05, 'magazin'], [0.88, 1.25, 'vorn']], ton: [[0.14, 'out'], [0.82, 'in']] },
  grenzer: { d: 0.9, p: 'l', teile: { offen: [[0.12, 0], [0.34, 1], [0.62, 1], [0.68, 0]] }, links: [[-0.3, 0.08, 'verschluss'], [0.72, 1.1, 'vorn']], ton: [[0.18, 'slide'], [0.67, 'close']] },
  dreischlag: { d: 1.1, p: 'l', teile: { offen: [[0.15, 0], [0.42, 1], [0.8, 1], [0.86, 0]] }, links: [[-0.3, 0.1, 'verschluss'], [0.9, 1.3, 'vorn']], ton: [[0.22, 'slide'], [0.85, 'close']] },
  donnerhahn: { d: 1.4, p: 'l', teile: { trommel: [[0.05, 0], [0.22, 1], [1.12, 1], [1.26, 0]], dreh: [[0.28, 0], [1.26, 3 * U]] }, links: [[-0.35, 0.05, 'trommel'], [1.3, 1.7, 'vorn']], ton: [[0.08, 'open'], [0.32, 'ratsche'], [1.25, 'close']] },
  hornisse: { d: 1.1, p: 'l', teile: { deckel: [[0.12, 0], [0.42, 1], [0.7, 1], [0.92, 0]] }, links: [[-0.35, 0.08, 'deckel'], [0.96, 1.4, 'vorn']], ton: [[0.16, 'open'], [0.9, 'close']] },
  falkenauge: { d: 1.3, p: 'l', teile: { offen: [[0.1, 0], [0.45, 1], [0.75, 1], [1.12, 0]] }, rechts: [[-0.3, 0.05, 'verschluss'], [1.18, 1.5, 'griff']], ton: [[0.14, 'open'], [0.4, 'slide'], [1.08, 'close']] },
  doppelzorn: { d: 1.2, p: 'l', teile: { knick: [[0.05, 0], [0.35, 1], [0.85, 1], [1.05, 0]] }, ton: [[0.08, 'open'], [1.04, 'close']] },
  sternbrecher: { d: 1.2, p: 'l', teile: { mag: [[0.1, 0], [0.4, 0.4], [0.8, 0.38], [1.02, 0]] }, links: [[-0.35, 0.05, 'magazin'], [1.08, 1.45, 'vorn']], ton: [[0.14, 'out'], [0.5, 'surren'], [1.02, 'in']], teilchen: [[0.4, 1, 60, 'strom']] },
};

/** Baumeister: Zeiten laufen ab b.t0 (Beginn des Auftritts). */
class Bau {
  constructor(id) { this.p = POSE[id]; this.d = { lage: [[0, 0, 0, 0, 0, 0, 0]], ton: [], teilchen: [], haut: {}, zier: {} }; this.t0 = 0; }
  /** Haltung zur Zeit t: Grundhaltung g ('l', 'r', '0' oder Werte) plus Versatz dv. */
  lage(t, g, dv = []) { const b = typeof g === 'string' ? this.p[g] || [0, 0, 0, 0, 0, 0] : g; this.d.lage.push([this.t0 + t, ...b.map((v, i) => v + (dv[i] || 0))]); return this; }
  spur(o, n, l) { const paar = n === 'links' || n === 'rechts' || n === 'welt'; (o[n] ||= []).push(...l.map(([t, ...v]) => [this.t0 + t, ...(paar ? [this.t0 + v[0], v[1]] : v)])); return this; }
  haut(n, ...l) { return this.spur(this.d.haut, n, l); }
  zier(n, ...l) { return this.spur(this.d.zier, n, l); }
  feld(n, ...l) { return this.spur(this.d, n, l); }
  ton(...l) { return this.feld('ton', ...l); }
  frei(...l) { this.d.um ||= this.p.um; return this.feld('frei', ...l); }
  teilchen(...l) { for (const [a, b, n, art] of l) this.d.teilchen.push([this.t0 + a, this.t0 + b, n, art]); return this; }
}

// Auftritt je Satz: (b, id) baut ab Zeit 0 (Waffe liegt in Haltung l) und gibt seine Dauer zurück
export const AUFTRITT = {
  // ---------- selten ----------
  roentgen(b) { // Ein Strahl fährt über die Waffe, dann schweben die Teile Lage für Lage auseinander und schnappen zurück
    b.lage(0.7, 'l', [0.02, -0.06, 0.04]).lage(1.7, 'l', [0.04, 0.16, 0.1, 0.02, -0.01, 0.02]).lage(2.05, 'l', [0.1, 0.05, 0.02, 0.01, 0.015, 0]);
    b.haut('lauf', [0, 0], [0.75, 1]).haut('kraft', [0, 0], [0.5, 0.8], [1.8, 1], [2.3, 0]).haut('spreiz', [0.6, 0], [1.2, 1], [1.7, 1], [2, 0]).zier('rad1', [0.1, 0], [2.2, 2]).zier('rad2', [0.1, 0], [2.2, 2]);
    b.ton([0.05, 'surren'], [0.7, 'klack'], [0.85, 'klack'], [1, 'klack'], [1.98, 'close'], [2.02, 'fang']); return 2.3;
  },
  spieluhr(b) { // Kurbel, Deckel auf, die Tänzerin dreht sich zur Melodie
    b.lage(0.8, 'l', [0.05, 0.03, 0.05, 0.01, 0.01, 0.03]).lage(2.1, 'l', [0.03, -0.05, -0.03, 0.01, 0.015, 0.03]);
    b.zier('kurbel', [0, 0], [0.5, 2], [2, 4], [2.5, 4]).zier('deckel', [0.35, 0], [0.75, 1], [2.05, 1], [2.4, 0]).zier('taenzerin', [0.55, 0], [0.95, 1], [1.95, 2.6], [2.02, 2.6], [2.3, 0]).haut('kraft', [0.4, 0], [0.9, 0.8], [2, 0.8], [2.5, 0]);
    b.ton([0, 'ratsche'], [0.42, 'klack'], [0.6, 'spieluhr'], [2.38, 'klack']).teilchen([0.7, 2, 14, 'gold']); return 2.5;
  },
  // ---------- episch ----------
  gewitterglas(b) { // Der Sturm wacht auf und springt auf die Finger der linken Hand über
    b.lage(0.6, 'l', [0, 0.04, 0.1]).lage(1.2, 'l', [0.04, 0.1, 0.16, 0.03, 0.01, 0]).lage(1.3, 'l', [0.08, 0.08, 0.12, 0.035, 0.02, 0.01]).lage(2.3, 'l', [0.03, 0.1, 0.16, 0.03, 0.01, 0]).lage(2.42, 'l', [0.1, 0.06, 0.1, 0.03, 0.02, 0.02]);
    b.haut('kraft', [0, 0], [0.8, 0.5], [1.2, 1], [2.4, 0.9], [2.9, 0]).feld('links', [0.35, 0.95, 'halte'], [2.45, 3, 'vorn']);
    b.ton([0.1, 'tiefe'], [0.7, 'knistern'], [1.2, 'donner'], [1.6, 'knistern'], [2.05, 'knistern'], [2.4, 'donner']).teilchen([1.1, 2.45, 26, 'strom']); return 3;
  },
  zirkus(b) { // Tuch darüber, weg ist sie, und in der anderen Hand taucht sie wieder auf
    const m = [0.16, 0.1, 0.1, -0.05, 0.03, 0.01]; b.lage(0.45, m).lage(3.05, m, [0.04, 0, 0, 0, 0.01, 0]);
    b.haut('weg', [0.55, 0], [0.85, 1], [1.35, 1], [1.6, 0]).haut('kraft', [0, 0], [0.4, 0.7], [3, 0.7], [3.5, 0]).feld('mit', [0.5, 0], [0.85, 1], [2.75, 1], [3, 0]);
    b.frei([0.8, 0, 0, 0, 0, 0, 0], [1.4, 0.1, -0.25, 0.1, -0.13, 0.015, -0.03], [2.15, 0.2, -0.35, 0.25, -0.13, 0.035, -0.03], [2.6, 0.1, -0.15, U * 0.6, -0.08, 0.1, -0.03], [3, 0, 0, U, 0, 0, 0]).feld('auf', [0.55, 0], [0.8, 1], [2.75, 1], [3, 0]);
    b.zier('stern', [0, 0], [3.4, 5]).ton([0.05, 'trommelwirbel'], [0.6, 'hauch'], [0.95, 'glitzern'], [1.42, 'tusch'], [2.4, 'wirbel'], [3, 'fang']).teilchen([0.7, 0.95, 160, 'gold'], [1.35, 1.55, 260, 'bonbon']); return 3.4;
  },
  // ---------- legendär ----------
  sternenkarte(b) { // Jäger und Bär treten aus dem Metall und kämpfen
    b.lage(0.8, 'l', [-0.05, 0.05, 0.05, 0.05, -0.02, -0.02]).lage(4, 'l', [-0.03, 0.09, 0.1, 0.05, -0.025, -0.02]).lage(4.15, 'l', [0.05, 0.05, 0.05, 0.03, 0, 0]);
    b.haut('kraft', [0, 0], [0.7, 1], [3.8, 0.7], [4.1, 1], [4.6, 0]).zier('ring1', [0, 0], [4.4, 3]).zier('ring2', [0, 0], [4.4, 4]).zier('nadel', [0, 0], [2, 1], [4.4, 4]);
    b.ton([0.1, 'glitzern'], [0.6, 'chor'], [1.75, 'hieb'], [1.9, 'pling'], [2.5, 'knurren'], [2.85, 'pling'], [3.3, 'wirbel'], [3.45, 'pling'], [4, 'glitzern']); return 4.6;
  },
  drachenei(b) { // Das Ei bebt, die Schale springt auf, ein junger Drache schaut heraus und spuckt Feuer
    b.lage(0.35, 'l', [0.01, 0.02, 0.05]).lage(0.5, 'l', [0.03, -0.02, 0]).lage(0.65, 'l', [0.01, 0.03, 0.06]).lage(0.8, 'l', [0.03, -0.01, 0.01]).lage(1.05, 'l', [0.05, 0.02, 0.04, 0.01, 0.01, 0.05]).lage(2.3, 'l', [0.04, 0.05, 0.06, 0.01, 0.012, 0.05]).lage(2.42, 'l', [0.09, 0.09, 0.02, 0.02, 0.02, 0.08]).lage(3.2, 'l', [0.05, 0.05, 0.05, 0.01, 0.012, 0.06]).lage(4, 'l', [0.03, 0.02, 0.03, 0, 0, 0.03]);
    b.haut('kraft', [0, 0], [0.8, 0.7], [2.2, 0.4], [2.5, 1], [3.1, 0.6], [4.2, 0]).zier('schaleU', [0.1, 0], [0.95, 0.9], [3.6, 0.9], [4.1, 0]).zier('schaleO', [0.85, 0], [1.05, 1], [3.55, 1], [3.8, 0]);
    b.ton([0.2, 'klack'], [0.5, 'klack'], [0.75, 'klack'], [0.95, 'knistern'], [1.25, 'fiepen'], [2.05, 'hauch'], [2.4, 'zischen'], [2.5, 'fiepen'], [3.3, 'fiepen'], [3.8, 'klack']).teilchen([0.95, 1.1, 120, 'funken'], [3.1, 3.5, 10, 'qualm']); return 4.3;
  },
  yokai(b) { // Die Maske erwacht, löst sich, kommt näher und schnappt nach einem
    b.lage(0.5, 'l', [0.02, 0.02, 0.03]).lage(1.3, 'l', [-0.08, 0.1, 0.06, 0.05, -0.03, -0.02]).lage(2.45, 'l', [-0.1, 0.12, 0.08, 0.055, -0.035, -0.02]).lage(2.62, 'l', [0.12, 0.02, -0.06, 0.08, -0.05, 0.07]).lage(3.1, 'l', [-0.04, 0.08, 0.05, 0.05, -0.02, 0]).lage(4, 'l', [0.02, 0.03, 0.02]);
    b.haut('kraft', [0, 0], [0.7, 0.8], [2.4, 0.7], [2.62, 1], [3.8, 0.5], [4.4, 0]).zier('kiefer', [0.25, 0], [0.4, 0.5], [0.52, 0], [0.62, 0.6], [0.74, 0], [0.95, 1], [1.2, 0.3], [3.9, 0.3], [4, 0.8], [4.1, 0]);
    for (const [i, k] of [1, -0.8, 0.9].entries()) b.zier('zettel' + i, [0.2, 0], [0.6, k], [1, -k * 0.6], [1.5, k], [2, -k * 0.7], [2.62, k * 1.6], [3.1, -k], [3.7, k * 0.5], [4.3, 0]);
    b.ton([0.05, 'tiefe'], [0.5, 'klack'], [0.73, 'klack'], [0.95, 'knurren'], [1.9, 'hauch'], [2.3, 'bruellen'], [2.6, 'klack'], [2.61, 'fang'], [3.5, 'hauch'], [4.09, 'klack']).teilchen([0.9, 1.6, 30, 'yokai'], [3.3, 4, 30, 'yokai']); b.d.ohneA = [b.t0 + 1.12, b.t0 + 3.75]; return 4.5;
  },
  startbahn(b) { // Ein Jet donnert vorbei. Kamera raus, Blitz!
    b.lage(0.6, 'l', [0.02, 0.04, 0.03]).lage(0.95, 'l', [-0.05, 0.12, 0.1, 0.03, -0.03, 0]).lage(1.1, 'l', [0.03, 0.06, 0, 0.035, -0.015, 0.01]).lage(1.25, 'l', [-0.03, 0.12, 0.1, 0.03, -0.035, 0]).lage(1.9, 'l', [-0.12, 0.2, 0.12, 0.07, -0.05, 0]).lage(3, 'l', [-0.12, 0.22, 0.12, 0.07, -0.05, 0]).lage(3.8, 'l', [0.03, 0.05, 0.02]);
    b.haut('kraft', [0, 0], [0.7, 1], [2, 0.6], [4, 0]).zier('rotor', [0, 0], [0.8, 4], [2, 20], [4.1, 30]).feld('links', [1.25, 1.75, 'kamera'], [2.95, 3.55, 'vorn']);
    b.ton([0, 'surren'], [0.35, 'jet'], [2.3, 'ausloeser'], [2.62, 'ausloeser'], [3.1, 'reiben']); return 4.2;
  },
  kommtwieder(b) { // Schmilzt zu flüssigem Metall, sammelt sich und steht wieder auf
    b.lage(0.7, 'l', [0.02, 0.06, 0.06]).lage(1.4, [0.1, -0.1, -0.1, -0.07, 0.06, -0.02]).lage(2.3, [0.14, -0.05, 0.05, -0.07, 0.065, -0.02]).lage(3.1, 'l', [0.05, 0.05, 0]).lage(3.5, 'l', [0.02, -0.05, 0.03]);
    b.haut('schmelz', [0.7, 0], [1.5, 1], [2.25, 1], [3.05, 0]).haut('kraft', [0.4, 0], [0.9, 1], [2.7, 1], [3.5, 0]).zier('auge', [0, 0], [0.7, 1], [3.1, 1], [3.8, 2]).feld('links', [0.6, 1.1, 'halte'], [2.9, 3.4, 'vorn']);
    b.ton([0.05, 'surren'], [0.7, 'blubbern'], [1.3, 'platsch'], [1.7, 'blubbern'], [2.3, 'blubbern'], [2.9, 'pling'], [3.1, 'fang']); return 3.9;
  },
  himmel(b, id) { // Mit der Waffe jonglieren wie mit einem Ball, dann der Torjubel
    const m = [0.2, 0.05, 0.05, -0.08, 0.0, -0.02], k = b.p.hand ? 1 : 0.62; b.lage(0.4, m).lage(0.55, m, [0.15, 0, 0, 0, 0.03, 0]).lage(1.05, m, [-0.05, 0, 0, 0, -0.03, 0]).lage(1.2, m, [0.15, 0, 0, 0, 0.03, 0]).lage(1.75, m, [-0.05, 0, 0, 0, -0.03, 0]).lage(1.92, m, [0.18, 0, 0, 0, 0.035, 0]).lage(2.75, m, [-0.1, 0, 0, 0, -0.04, 0]).lage(3.05, 'l', [0.35, 0.3, 0.1, 0.05, 0.05, 0]).lage(3.3, 'l', [0.25, 0.3, 0.1, 0.05, 0.02, 0]).lage(3.55, 'l', [0.35, 0.3, 0.1, 0.05, 0.05, 0]).lage(3.9, 'l', [0.25, 0.25, 0.1, 0.05, 0.02, 0]);
    const h = 0.115 * k; b.frei([0.5, 0, 0, 0, 0, 0, 0], [0.8, -PI, 0, 0, 0, h, -0.02], [1.1, -U, 0, 0, 0, 0, 0], [1.16, -U, 0, 0, 0, 0, 0], [1.48, -U, 0, PI, 0, h * 1.2, -0.02], [1.8, -U, 0, U, 0, 0, 0], [1.88, -U, 0, U, 0, 0, 0], [2.35, -2.5 * U, 0, U, 0, h * 1.8, -0.04], [2.8, -4 * U, 0, U, 0, 0, 0]).feld('auf', [0.42, 0], [0.55, 1], [2.68, 1], [2.82, 0]).feld('links', [0.05, 0.4, 'weg'], [3.9, 4.4, 'vorn']);
    b.haut('kraft', [0, 0], [0.5, 0.5], [2.8, 0.8], [3, 1], [3.9, 0.5], [4.5, 0]).zier('ball', [0, 0], [4.4, 6]);
    b.ton([0.55, 'wirbel'], [1.12, 'kick'], [1.2, 'wirbel'], [1.82, 'kick'], [1.95, 'wirbel'], [2.4, 'wirbel'], [2.8, 'fang'], [2.85, 'jubel'], [2.95, 'tusch']).teilchen([2.8, 2.95, 400, 'gold'], [2.95, 4, 50, 'gold']); return 4.5;
  },
  nachtschicht(b) { // Hüftschwung, und aus der Waffe wird ein Mikrofon
    const m = [0.28, -0.05, -0.05, -0.12, 0.055, 0]; b.lage(0.35, 'l', [0, 0.1, 0.22, 0.03, 0, 0]).lage(0.7, 'l', [0, -0.05, -0.12, -0.03, 0, 0]).lage(1.05, 'l', [0.02, 0.1, 0.22, 0.03, 0, 0]).lage(1.45, m, [0.1, 0, -0.1, -0.02, 0, 0]).lage(1.85, m, [0.2, 0, 0.18, 0.03, 0.015, 0.02]).lage(2.25, m, [0.12, 0, -0.18, -0.03, 0, 0.02]).lage(2.65, m, [0.22, 0, 0.18, 0.03, 0.015, 0.02]).lage(3.05, m, [0.3, 0, -0.1, -0.02, 0.03, 0.03]).lage(3.5, 'l', [0.02, 0.1, 0.15, 0.02, 0, 0]).lage(3.85, 'l', [0, -0.04, -0.06, -0.02, 0, 0]);
    b.haut('weg', [1.05, 0], [1.4, 1], [3.05, 1], [3.4, 0]).haut('kraft', [0, 0], [0.5, 1], [3.8, 1], [4.4, 0]).zier('zeiger', [0, 0], [0.35, 0.7], [0.7, 0.2], [1.05, 1], [3.4, 1], [3.85, 0.4], [4.3, 0]).feld('links', [0.95, 1.4, 'halte'], [3.1, 3.6, 'vorn']);
    b.ton([0, 'schwung'], [0.7, 'schwung'], [1.1, 'glitzern'], [1.45, 'schwung'], [2.25, 'schwung'], [3, 'jubel'], [3.1, 'glitzern']); return 4.4;
  },
  ausverkauft(b) { // Licht an: Konfetti, Scheinwerfer, das ganze Stadion singt mit
    for (let i = 0; i < 6; i++) b.lage(0.45 + i * 0.5, 'l', i % 2 ? [0.02, -0.02, -0.06, -0.012, 0.004, 0] : [0.09, 0.07, 0.1, 0.02, 0.02, 0.01]); b.lage(3.5, 'l', [0.3, 0.2, 0.12, 0.05, 0.05, 0]).lage(3.95, 'l', [0.24, 0.2, 0.12, 0.05, 0.03, 0]);
    b.haut('kraft', [0, 0], [0.45, 1], [0.7, 0.4], [0.95, 1], [1.2, 0.4], [1.45, 1], [1.7, 0.4], [1.95, 1], [2.2, 0.4], [2.45, 1], [2.7, 0.4], [3.4, 1], [4.4, 0]).zier('herz', [0, 0], [0.45, 1], [0.7, 0.1], [0.95, 1], [1.2, 0.1], [1.45, 1], [1.7, 0.1], [1.95, 1], [2.2, 0.1], [2.45, 1], [2.7, 0.1], [3.4, 1.4], [4.2, 0]);
    b.ton([0.02, 'klack'], [0.1, 'refrain'], [0.3, 'jubel'], [1.9, 'jubel'], [3.3, 'tusch'], [3.35, 'jubel']).teilchen([0.4, 3.9, 40, 'bonbon']); return 4.5;
  },
  schwur(b) { // Ritterschlag: Licht von oben, ein Schwert aus Licht berührt beide Seiten
    const m = [0.62, -0.3, -0.1, -0.12, 0.0, 0.02]; b.lage(0.7, m).lage(1.45, m, [0.02, 0, 0, 0, 0.004, 0]).lage(1.58, m, [-0.05, 0.02, -0.1, 0.004, -0.02, 0]).lage(1.9, m, [0.02, 0, 0, 0, 0.004, 0]).lage(2.3, m).lage(2.42, m, [-0.05, -0.02, 0.1, -0.004, -0.02, 0]).lage(2.8, m, [0.04, 0, 0, 0, 0.01, 0]).lage(3.5, 'l', [0.04, 0, 0, 0, 0.01, 0]);
    b.haut('lauf', [0.5, 0], [2.6, 1.1], [3.6, 1.1], [4.2, 0]).haut('kraft', [0.4, 0], [1.4, 0.5], [2.8, 1], [3.6, 0.6], [4.3, 0]).zier('fluegelR', [0.5, 0], [1, 1], [1.5, 0.2], [2, 1], [2.8, 0.3], [3.2, 1], [4, 0]).zier('fluegelL', [0.5, 0], [1, 1], [1.5, 0.2], [2, 1], [2.8, 0.3], [3.2, 1], [4, 0]);
    b.ton([0.2, 'chor'], [1.55, 'pling'], [2.4, 'pling'], [2.75, 'orgel']).teilchen([0.6, 3.4, 24, 'gold']); return 4.4;
  },
  aldente(b) { // Aufgegabelt, eingedreht, mit Soße übergossen
    b.lage(0.7, 'l', [0, 0.05, 0.05]).lage(1.1, 'l', [0.06, 0.08, 0, -0.01, 0.015, 0]).lage(1.4, 'l', [0.02, 0.03, 0.1, 0.01, 0, 0]).lage(1.7, 'l', [0.06, 0.08, 0, -0.01, 0.015, 0]).lage(2.1, 'l', [0.12, 0.05, 0.05, 0, 0.035, 0]).lage(2.35, 'l', [-0.02, 0.05, 0.05, 0, -0.01, 0]).lage(3.4, 'l', [0.03, 0.03, 0.04]);
    b.haut('kraft', [2.1, 0], [2.9, 0.8], [3.5, 0.85], [4.3, 0]).zier('nudelring', [0, 0], [1, 1], [2.1, 6], [4.2, 8]);
    b.ton([0.4, 'pling'], [0.8, 'reiben'], [1.3, 'reiben'], [2.12, 'platsch'], [2.3, 'blubbern'], [2.9, 'streichen'], [3.6, 'pling']); return 4.4;
  },
  // ---------- mythisch ----------
  welten(b) { // Durch den Riss, fünf Welten, und wieder zurück
    b.lage(0.5, 'l', [0, 0.03, 0.04]).lage(1.1, 'l', [0.02, 0.08, 0.1, 0.02, 0, -0.03]).lage(1.35, 'l', [0.04, 0.02, 0.02, 0, 0.01, 0.02]).lage(2.3, 'l', [-0.02, 0.1, 0.12, 0.02, 0, -0.03]).lage(2.55, 'r', [0, -0.1, -0.1]).lage(3.6, 'r', [0.04, 0, 0, 0, 0.01, 0]).lage(3.95, [0.15, 0.1, 0.05, -0.06, 0.04, -0.03]).lage(5, [0.15, 0.1, 0.05, -0.06, 0.04, -0.03]).lage(5.5, 'l', [0.04, 0.03, 0]).lage(6.5, 'l', [0.02, -0.03, 0.03]);
    b.frei([3.95, 0, 0, 0, 0, 0, 0], [4.3, 0, 0, 0.8, 0, 0.05, -0.03], [4.8, 0, 0, U + 0.8, 0, 0.05, -0.03], [5.15, 0, 0, 2 * U, 0, 0, 0]).feld('auf', [3.9, 0], [4.15, 1], [4.95, 1], [5.16, 0]).feld('links', [3.6, 4, 'weg'], [5.3, 5.8, 'vorn']);
    b.haut('kraft', [0, 0], [0.6, 0.8], [3.9, 0.7], [4.5, 1], [5.4, 0.8], [6.8, 0]).zier('ring', [0, 0], [3, 3], [5, 10], [6.9, 12]).zier('nadel', [0, 0], [0.6, 0.35], [1.8, -0.4], [3, 1.3], [4.2, 0.6], [5.2, 4], [6.8, 5]);
    b.feld('welt', [0.45, 1.25, 0], [1.6, 2.4, 1], [2.75, 3.5, 2], [4.05, 4.8, 3], [5.5, 6.4, 4]);
    b.ton([0.05, 'tiefe'], [0.45, 'riss'], [1.6, 'riss'], [2.75, 'riss'], [4, 'wirbel'], [4.05, 'riss'], [4.5, 'wirbel'], [5.15, 'fang'], [5.5, 'riss'], [5.6, 'chor']).teilchen([0.5, 6.3, 34, 'nebelstern']); return 7;
  },
};

const fertig = new Map();
/** Bewegung zu „<waffe>@<satz>“, sonst null. */
export function satzAblauf(id) {
  if (fertig.has(id)) return fertig.get(id); const [waffe, satz] = String(id).split('@'), G = GRIFFE[waffe], A = AUFTRITT[satz]; if (!G || !A) return null;
  const b = new Bau(waffe), g0 = 0.6, nach = 0.25; b.t0 = g0; b.lage(-0.12, G.p, [0, 0.04, 0.03]).lage(G.d * 0.55, G.p, [0.03, 0, -0.02, 0, 0.004, 0.02]).lage(G.d, G.p, [0, 0, 0]);
  const D = b.d; D.teile = Object.fromEntries(Object.entries(G.teile).map(([n, l]) => [n, l.map(([t, v]) => [t + g0, v])])); for (const n of ['links', 'rechts']) if (G[n]) D[n] = G[n].map(([a, e, z]) => [a + g0, e + g0, z]); if (G.ton) b.ton(...G.ton); if (G.teilchen) b.teilchen(...G.teilchen);
  b.t0 = g0 + G.d + nach; b.lage(0, 'l'); const dauer = A(b, waffe); D.szene = b.t0; D.d = b.t0 + dauer + 0.55; D.lage.push([D.d, 0, 0, 0, 0, 0, 0]); D.satz = satz; D.weit = 0;
  if (!D.teilchen.length) delete D.teilchen; fertig.set(id, D); return D;
}
export const SATZ_ABLAEUFE = Object.keys(AUFTRITT);
