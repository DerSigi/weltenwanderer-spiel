// Waffe ansehen: je Waffe und je Messer eine eigene Bewegung in der Ich-Ansicht (Taste I, bei vollem Magazin und beim Messer auch R).
// Messer: je seltener, desto mehr passiert (Drehungen, Würfe, Handwechsel, Licht und Teilchen an der Klinge). Rein zur Anzeige, keine Spielwerte, keine Nachricht ins Netz.
//
// Eine Bewegung besteht aus Spuren mit Stützpunkten [Sekunde, Werte…], dazwischen weich und ohne Überschwingen. Jede Spur beginnt und endet in Ruhe:
//   lage   nicken, gieren, rollen, x, y, z der Waffe samt Händen gegenüber der Ruhehaltung
//   frei   dieselben sechs Werte nur für die Waffe, die Hand bleibt stehen (Wirbeln, Werfen). Drehpunkt = um ('abzug' = Abzugsfinger, 'ring' = Fingerring am kleinen Finger). Beim Messer rollt „rollen“ um die Klingenachse
//   Alle Waffen kommen dabei etwas näher ans Auge, außer mit weit: 1
//   auf    0…1 rechte Hand geöffnet. haelt = Finger, die dabei gekrümmt bleiben (0 Zeigefinger … 3 kleiner Finger, 4 Daumen)
//   links, rechts   Handwege [von, bis, Ziel] wie beim Nachladen (reloadAnim.js), dazu: 'weg' aus dem Bild, 'finger' Zeigefinger auf der Klinge (Ort: Spur finger, mm),
//          'faust' fängt und hält das Messer (Zeit: haltL), 'spitze' trägt das Messer auf dem Zeigefinger
//   teile  bewegliche Teile der Waffe: offen, pumpe, mag, trommel, dreh, knick, deckel; beim Messer klinge und schenkel (in halben Drehungen)
//   ton    [Sekunde, Klang], teilchen [von, bis, Stück je Sekunde, Art], licht { farbe, lauf (Lichtstreifen 0 Griff … 1 Spitze), glut } für die Klinge, faden = sichtbar [von, bis], drache = der Drache aus drache.js erscheint
// Neue Waffe oder neues Messer: Eintrag unten, tools/test-ansehen.mjs prüft ihn. Ansehen: node tools/ansehen-bilder.mjs <ordner> [id …]
import { ART } from './effekte.js';
import { satzAblauf } from './ansehenSaetze.js';
import { AUSTRINKEN } from './austrinken.js';

const PI = Math.PI, U = 2 * PI;
const MITTE = [0, -0.03, 0.012], GRIFF = [0, -0.055, 0.02]; // Drehpunkte am Messer: Schwerpunkt, Griffmitte

export const WAFFEN = {
  // ---------- Schusswaffen ----------
  stechling: { d: 2.9, // Schlitten ein Stück zurück, Patrone prüfen, andere Seite
    lage: [[0, 0, 0, 0, 0, 0, 0], [0.45, 0.32, 0.42, 0.5, -0.05, 0.07, 0.03], [1.25, 0.34, 0.5, 0.55, -0.05, 0.075, 0.03], [1.75, 0.3, -0.55, -0.5, -0.09, 0.07, 0.02], [2.3, 0.34, -0.65, -0.45, -0.09, 0.075, 0.02], [2.9, 0, 0, 0, 0, 0, 0]],
    teile: { offen: [[0.62, 0], [0.8, 0.5], [1.12, 0.5], [1.2, 0]] }, links: [[0.15, 0.5, 'schlitten'], [1.25, 1.65, 'vorn']], ton: [[0.66, 'slide'], [1.19, 'close']] },
  flintbuechse: { d: 3, // hochkant, halb durchladen, in die Kammer schauen
    lage: [[0, 0, 0, 0, 0, 0, 0], [0.5, 0.55, 0.5, 0.35, -0.06, 0.02, 0], [0.8, 0.5, 0.55, 0.45, -0.06, 0.02, 0.05], [1.5, 0.52, 0.6, 0.5, -0.06, 0.025, 0.05], [1.68, 0.62, 0.5, 0.35, -0.06, 0.03, 0], [2.2, 0.35, -0.3, -0.55, -0.08, 0.05, 0], [2.45, 0.36, -0.32, -0.55, -0.08, 0.05, 0], [3, 0, 0, 0, 0, 0, 0]],
    teile: { pumpe: [[0.6, 0], [0.85, 0.75], [1.45, 0.75], [1.62, 0]], offen: [[0.6, 0], [0.85, 0.75], [1.45, 0.75], [1.62, 0]] }, ton: [[0.68, 'slide'], [1.58, 'close']] },
  wespe: { d: 2.8, // Magazin kurz ziehen und mit einem Klaps wieder hinein
    lage: [[0, 0, 0, 0, 0, 0, 0], [0.35, 0.3, 0.1, -0.7, -0.05, 0.06, -0.02], [0.95, 0.34, 0.15, -0.8, -0.05, 0.065, -0.02], [1.2, 0.3, 0.1, -0.7, -0.05, 0.05, -0.02], [1.28, 0.38, 0.08, -0.62, -0.05, 0.085, -0.02], [1.7, 0.25, 0.65, 0.45, -0.05, 0.05, 0.02], [2.2, 0.28, 0.75, 0.5, -0.05, 0.055, 0.02], [2.8, 0, 0, 0, 0, 0, 0]],
    teile: { mag: [[0.45, 0], [0.7, 0.36], [0.98, 0.36], [1.22, 0]] }, links: [[0.05, 0.38, 'magazin'], [1.35, 1.75, 'vorn']], ton: [[0.5, 'out'], [1.22, 'in']] },
  grenzer: { d: 3.2, // Auswurffenster, Verschluss anziehen, dann die linke Seite
    lage: [[0, 0, 0, 0, 0, 0, 0], [0.45, 0.2, 0.62, 0.4, -0.04, 0.05, 0], [1, 0.22, 0.68, 0.45, -0.04, 0.055, 0.03], [1.35, 0.22, 0.68, 0.42, -0.04, 0.055, 0], [1.9, 0.28, -0.5, -0.6, -0.12, 0.07, 0], [2.55, 0.32, -0.6, -0.65, -0.12, 0.075, 0], [3.2, 0, 0, 0, 0, 0, 0]],
    teile: { offen: [[0.7, 0], [0.92, 1], [1.2, 1], [1.26, 0]] }, links: [[0.35, 0.68, 'verschluss'], [1.3, 1.7, 'vorn']], ton: [[0.76, 'slide'], [1.24, 'close']] },
  dreischlag: { d: 3.6, // steil aufgestellt, Magazin wiegen, durchladen
    lage: [[0, 0, 0, 0, 0, 0, 0], [0.5, 0.85, 0.25, 0.1, -0.06, -0.01, 0.04], [1.5, 0.9, 0.4, 0, -0.06, -0.005, 0.04], [1.62, 0.96, 0.38, 0, -0.06, 0.015, 0.04], [2.1, 0.25, 0.55, 0.35, -0.04, 0.05, 0], [2.6, 0.25, 0.6, 0.4, -0.04, 0.055, 0.02], [2.9, 0.2, 0.5, 0.3, -0.04, 0.05, 0], [3.6, 0, 0, 0, 0, 0, 0]],
    teile: { mag: [[0.6, 0], [0.9, 0.62], [1.05, 0.5], [1.2, 0.6], [1.32, 0.55], [1.58, 0]], offen: [[2.25, 0], [2.5, 1], [2.66, 1], [2.71, 0]] },
    links: [[0.1, 0.5, 'magazin'], [1.7, 2.18, 'verschluss'], [2.75, 3.2, 'vorn']], ton: [[0.64, 'out'], [1.58, 'in'], [2.32, 'slide'], [2.7, 'close']] },
  donnerhahn: { d: 4.4, // Trommel ausklappen und drehen, zuschnippen, dann um den Abzugsfinger wirbeln
    lage: [[0, 0, 0, 0, 0, 0, 0], [0.4, 0.35, -0.15, -0.7, -0.05, 0.07, 0.02], [1.6, 0.38, -0.2, -0.75, -0.05, 0.075, 0.02], [1.78, 0.35, 0, -0.1, -0.05, 0.075, 0.02], [2.1, 0.12, 0.32, 0.12, -0.06, 0.07, -0.03], [3.35, 0.12, 0.32, 0.12, -0.06, 0.07, -0.03], [3.6, 0.3, 0.45, 0.25, -0.06, 0.08, 0], [3.9, 0.3, 0.48, 0.25, -0.06, 0.08, 0], [4.4, 0, 0, 0, 0, 0, 0]],
    teile: { trommel: [[0.42, 0], [0.6, 1], [1.6, 1], [1.74, 0]], dreh: [[0.7, 0], [1.75, 4 * U]] },
    um: 'abzug', frei: [[2.1, 0, 0, 0, 0, 0, 0], [3.35, 3 * U, 0, 0, 0, 0, 0]], auf: [[2, 0], [2.2, 1], [3.2, 1], [3.38, 0]], haelt: [0],
    links: [[0.1, 0.42, 'trommel'], [0.72, 0.95, 'weg'], [3.7, 4.2, 'vorn']], ton: [[0.46, 'open'], [0.75, 'ratsche'], [1.74, 'close'], [2.25, 'wirbel'], [2.6, 'wirbel'], [2.95, 'wirbel'], [3.37, 'fang']] },
  hornisse: { d: 4.2, // Gurt und Kasten prüfen, Klaps von unten, durchladen, das Gewicht zurechtrücken
    lage: [[0, 0, 0, 0, 0, 0, 0], [0.5, 0.3, 0.12, -0.6, -0.05, 0.03, 0], [1.05, 0.34, 0.16, -0.68, -0.05, 0.035, 0], [1.14, 0.42, 0.14, -0.6, -0.05, 0.06, 0], [1.4, 0.34, 0.14, -0.62, -0.05, 0.035, 0], [1.9, 0.2, 0.6, 0.4, -0.05, 0.02, 0], [2.25, 0.2, 0.62, 0.42, -0.05, 0.025, 0.04], [2.42, 0.18, 0.6, 0.38, -0.05, 0.02, -0.01], [2.85, 0.32, 0.6, 0.45, -0.06, 0.05, 0], [3.05, 0.2, 0.6, 0.45, -0.06, 0.005, 0], [3.25, 0.34, 0.62, 0.48, -0.06, 0.055, 0], [3.5, 0.3, 0.6, 0.45, -0.06, 0.04, 0], [4.2, 0, 0, 0, 0, 0, 0]],
    teile: { mag: [[0.85, 0], [1.02, 0.1], [1.12, 0]], offen: [[1.98, 0], [2.24, 1], [2.34, 1], [2.39, 0]] }, links: [[0.1, 0.5, 'magazin'], [1.45, 1.94, 'verschluss'], [2.42, 2.8, 'vorn']], ton: [[1.12, 'in'], [2.04, 'slide'], [2.38, 'close'], [3.06, 'out']] },
  falkenauge: { d: 4.2, // Verschluss öffnen, hineinschauen, schließen, dann das Fernrohr von der Seite
    lage: [[0, 0, 0, 0, 0, 0, 0], [0.5, 0.2, 0.5, 0.3, -0.05, 0.02, -0.02], [1.7, 0.24, 0.58, 0.36, -0.05, 0.025, -0.02], [2.2, 0.2, 0.45, 0.25, -0.05, 0.02, -0.02], [2.85, 0.3, -0.75, -0.3, -0.16, 0.04, 0], [3.5, 0.34, -0.85, -0.35, -0.16, 0.045, 0], [4.2, 0, 0, 0, 0, 0, 0]],
    teile: { offen: [[0.6, 0], [1, 1], [1.6, 1], [2, 0]] }, rechts: [[0.2, 0.55, 'verschluss'], [2.05, 2.4, 'griff']], ton: [[0.66, 'open'], [0.9, 'slide'], [1.95, 'close']] },
  doppelzorn: { d: 4.8, // aufklappen, durch die Läufe schauen, aus dem Handgelenk zuschnappen und einmal ganz herumwirbeln
    lage: [[0, 0, 0, 0, 0, 0, 0], [0.45, 0.1, 0.3, 0.2, -0.06, 0.02, 0], [1, 0.62, 0.12, 0.05, -0.1, 0.07, -0.06], [1.75, 0.66, 0.1, 0, -0.1, 0.075, -0.06], [2.05, 0.15, 0.3, 0.3, -0.07, 0.03, -0.02], [2.2, 0.45, 0.3, 0.2, -0.07, 0.05, -0.02], [2.6, 0.2, 0.15, 0.1, -0.03, 0.02, -0.12], [3.5, 0.2, 0.15, 0.1, -0.03, 0.02, -0.12], [3.62, 0.1, 0.2, 0.1, -0.03, -0.01, -0.08], [4, 0.3, 0.5, 0.35, -0.06, 0.05, 0], [4.25, 0.3, 0.52, 0.35, -0.06, 0.05, 0], [4.8, 0, 0, 0, 0, 0, 0]],
    teile: { knick: [[0.3, 0], [0.62, 1], [1.95, 1], [2.16, 0]] }, um: 'abzug', frei: [[2.6, 0, 0, 0, 0, 0, 0], [3.55, -U, 0, 0, 0, 0, 0]], auf: [[2.55, 0], [2.8, 0.8], [3.35, 0.8], [3.55, 0]], haelt: [0],
    links: [[1.75, 2.1, 'weg'], [3.7, 4.2, 'vorn']], ton: [[0.36, 'open'], [2.15, 'close'], [2.8, 'wirbel'], [3.1, 'wirbel'], [3.55, 'fang']] },
  sternbrecher: { d: 4.8, // Zelle ziehen, sie lädt sich in der Hand auf, einrasten, Entladung läuft über die Waffe, Rolle um die Längsachse
    lage: [[0, 0, 0, 0, 0, 0, 0], [0.45, 0.35, 0.2, -0.45, -0.05, 0.05, 0], [1.7, 0.4, 0.28, -0.55, -0.05, 0.055, 0], [1.85, 0.48, 0.25, -0.45, -0.05, 0.08, 0], [2.4, 0.25, 0.3, 0.1, -0.05, 0.04, -0.06], [3.3, 0.25, 0.3, 0.1, -0.05, 0.04, -0.06], [3.7, 0.25, 0.7, 0.4, -0.04, 0.055, 0], [4.15, 0.28, 0.75, 0.42, -0.04, 0.06, 0], [4.8, 0, 0, 0, 0, 0, 0]],
    teile: { mag: [[0.5, 0], [0.85, 0.45], [1.1, 0.38], [1.35, 0.43], [1.55, 0.38], [1.8, 0]] }, um: [0, 0.0, -0.03], frei: [[2.4, 0, 0, 0, 0, 0, 0], [2.65, 0, 0, 0.4, 0, 0.03, 0], [3.3, 0, 0, U, 0, 0, 0]], auf: [[2.38, 0], [2.6, 0.9], [3.1, 0.9], [3.3, 0]],
    links: [[0.08, 0.45, 'magazin'], [1.9, 2.3, 'weg'], [3.3, 3.75, 'vorn']], ton: [[0.55, 'out'], [0.95, 'surren'], [1.8, 'in'], [1.86, 'charge'], [2.7, 'wirbel'], [3.3, 'fang']],
    teilchen: [[0.8, 1.75, 80, 'strom'], [1.8, 2.3, 200, 'stromLauf']] },

  // ---------- Messer: gewöhnlich ----------
  'messer:feldmesser': { d: 2.6, // beide Seiten ansehen
    lage: [[0, 0, 0, 0, 0, 0, 0], [0.5, 0.35, 0.75, 0.55, -0.12, 0.08, 0.02], [1.1, 0.3, 1.05, 0.45, -0.12, 0.085, 0.02], [1.55, 0.4, -0.85, 0.35, -0.1, 0.08, 0.02], [2.1, 0.35, -1.1, 0.45, -0.1, 0.085, 0.02], [2.6, 0, 0, 0, 0, 0, 0]] },
  'messer:feld-nachtwache': { d: 2.8, // quer vors Auge halten, an der Schneide entlangsehen
    lage: [[0, 0, 0, 0, 0, 0, 0], [0.6, 0.2, 0.35, 1.05, 0, 0.1, 0.06], [1.2, 0.35, 0.3, 1.12, -0.01, 0.115, 0.08], [1.6, -0.25, 0.4, 1.15, -0.01, 0.115, 0.07], [2.1, -0.1, 0.45, 1.1, -0.01, 0.11, 0.06], [2.8, 0, 0, 0, 0, 0, 0]] },

  // ---------- ungewöhnlich ----------
  'messer:feld-unterholz': { d: 3, // einmal in der Hand um die eigene Achse rollen
    lage: [[0, 0, 0, 0, 0, 0, 0], [0.5, 0.3, 0.6, 0.25, -0.1, 0.08, 0.02], [1.7, 0.35, 0.7, 0.2, -0.1, 0.085, 0.02], [2.3, 0.35, -0.7, 0.4, -0.1, 0.085, 0.02], [3, 0, 0, 0, 0, 0, 0]],
    um: GRIFF, frei: [[0.7, 0, 0, 0, 0, 0, 0], [1.6, 0, 0, U, 0, 0, 0]], auf: [[0.62, 0], [0.85, 0.55], [1.4, 0.55], [1.62, 0]], ton: [[0.8, 'reiben'], [1.6, 'fang']] },
  'messer:jagd-dachbodenfund': { d: 3.4, // zweimal an die Klinge schnippen, der Rost rieselt
    lage: [[0, 0, 0, 0, 0, 0, 0], [0.55, 0.3, 0.55, 0.15, -0.13, 0.07, 0.02], [1.13, 0.3, 0.6, 0.15, -0.13, 0.07, 0.02], [1.2, 0.27, 0.56, 0.05, -0.12, 0.068, 0.02], [1.5, 0.3, 0.6, 0.15, -0.13, 0.07, 0.02], [1.57, 0.27, 0.56, 0.05, -0.12, 0.068, 0.02], [2.1, 0.35, -0.6, 0.5, -0.1, 0.085, 0.04], [2.7, 0.3, -0.75, 0.4, -0.1, 0.09, 0.05], [3.4, 0, 0, 0, 0, 0, 0]],
    links: [[0.35, 0.9, 'finger'], [1.65, 2.15, 'weg']], finger: [[0, 80, 26], [0.95, 80, 26], [1.13, 80, 0], [1.3, 88, 26], [1.38, 88, 26], [1.5, 88, 0], [1.68, 88, 28], [3.4, 88, 28]], ton: [[1.13, 'pling'], [1.5, 'pling']], teilchen: [[1.13, 1.23, 160, 'rost'], [1.5, 1.62, 190, 'rost']] },
  'messer:klapp-hosentasche': { d: 3.1, // zu, auf, noch einmal zu und auf
    lage: [[0, 0, 0, 0, 0, 0, 0], [0.45, 0.3, 0.75, 0.35, -0.11, 0.08, 0.02], [0.95, 0.35, 0.8, 0.35, -0.11, 0.085, 0.02], [1.1, 0.22, 0.75, 0.3, -0.11, 0.07, 0], [1.55, 0.35, 0.8, 0.35, -0.11, 0.085, 0.02], [1.7, 0.2, 0.75, 0.3, -0.11, 0.07, 0], [2.3, 0.35, -0.55, 0.4, -0.1, 0.085, 0.02], [3.1, 0, 0, 0, 0, 0, 0]],
    teile: { klinge: [[0.5, 0], [0.8, 1], [0.98, 1], [1.1, 0], [1.25, 0], [1.45, 1], [1.58, 1], [1.7, 0]] }, auf: [[0.4, 0], [0.6, 0.3], [1.65, 0.3], [1.9, 0]], ton: [[0.8, 'klack'], [1.1, 'klack'], [1.45, 'klack'], [1.7, 'klack']] },

  // ---------- selten ----------
  'messer:jagd-wellenstahl': { d: 3.9, // der Finger fährt die Maserung entlang, ein Lichtstreif folgt ihm
    lage: [[0, 0, 0, 0, 0, 0, 0], [0.6, 0.15, 0.55, 0.3, -0.14, 0.06, 0.03], [2, 0.3, 0.72, 0.36, -0.14, 0.065, 0.04], [2.6, 0.35, -0.75, 0.4, -0.1, 0.09, 0.04], [3.2, 0.3, -0.95, 0.35, -0.1, 0.09, 0.04], [3.9, 0, 0, 0, 0, 0, 0]],
    links: [[0.3, 0.85, 'finger'], [2, 2.5, 'weg']], finger: [[0, 20, 14], [0.8, 20, 2], [0.9, 20, 0], [1.9, 150, 0], [2.05, 165, 6], [3.9, 165, 20]], licht: { farbe: [1, 0.86, 0.62], lauf: [[0.9, 0, 0], [1, 0.05, 1.1], [1.9, 0.85, 1.1], [2.05, 1.1, 0]] }, ton: [[0.95, 'streichen'], [2.02, 'pling']] },
  'messer:klapp-haerteofen': { d: 3.8, // zuklappen, aus dem Handgelenk aufschlagen, ganze Drehung; die Klinge glüht noch einmal nach
    lage: [[0, 0, 0, 0, 0, 0, 0], [0.45, 0.3, 0.7, 0.3, -0.1, 0.07, 0.02], [0.95, 0.5, 0.6, 0.2, -0.1, 0.09, 0.05], [1.12, 0, 0.6, 0.3, -0.1, 0.05, -0.05], [1.5, 0.25, 0.5, 0.2, -0.1, 0.07, -0.02], [2.3, 0.25, 0.5, 0.2, -0.1, 0.07, -0.02], [2.7, 0.35, 0.95, 0.45, -0.11, 0.09, 0.04], [3.2, 0.32, 1.05, 0.4, -0.11, 0.09, 0.04], [3.8, 0, 0, 0, 0, 0, 0]],
    teile: { klinge: [[0.5, 0], [0.8, 1], [1, 1], [1.14, 0]] }, um: GRIFF, frei: [[1.45, 0, 0, 0, 0, 0, 0], [2.25, -U, 0, 0, -0.02, 0, 0], [2.4, -U, 0, 0, 0, 0, 0]], auf: [[0.4, 0], [0.6, 0.3], [1.1, 0.2], [1.6, 1], [2.1, 1], [2.32, 0]],
    licht: { farbe: [1.4, 0.5, 0.16], glut: [[1.05, 0], [1.2, 1.6], [2.4, 1.3], [3.3, 0]] }, ton: [[0.8, 'klack'], [1.14, 'klack'], [1.65, 'wirbel'], [2.3, 'fang']], teilchen: [[1.1, 1.25, 120, 'funken']] },
  'messer:dolch-raureif': { d: 4, // Atem auf die Klinge, sie beschlägt, dann um die eigene Achse gewirbelt: Eis splittert ab
    lage: [[0, 0, 0, 0, 0, 0, 0], [0.7, 0.25, 0.3, 0.75, -0.08, 0.1, 0.1], [1.55, 0.3, 0.35, 0.85, -0.08, 0.105, 0.1], [2, 0.3, 0.2, 0, -0.12, 0.08, 0], [3, 0.3, 0.25, 0, -0.12, 0.085, 0], [3.35, 0.3, -0.3, 0.2, -0.1, 0.08, 0.02], [4, 0, 0, 0, 0, 0, 0]],
    um: GRIFF, frei: [[1.95, 0, 0, 0, 0, 0, 0], [2.95, 0, 0, 3 * U, 0, 0, 0]], auf: [[1.85, 0], [2.1, 0.7], [2.75, 0.7], [3, 0]], licht: { farbe: [0.45, 0.75, 1], lauf: [[0.8, 0, 0], [0.95, 0.05, 0.5], [1.6, 1, 0.6], [1.8, 1.1, 0]] },
    ton: [[0.75, 'hauch'], [2.05, 'wirbel'], [2.4, 'knistern'], [2.98, 'fang']], teilchen: [[0.75, 1.4, 34, 'hauch'], [2.1, 2.9, 90, 'eis']] },
  'messer:falter-quecksilber': { d: 3.9, // zu, auf, zu, auf: der Grundschlag
    lage: [[0, 0, 0, 0, 0, 0, 0], [0.45, 0.3, 0.5, 0.2, -0.11, 0.08, 0], [0.95, 0.4, 0.6, 0.1, -0.11, 0.09, 0], [1.45, 0.2, 0.45, 0.3, -0.11, 0.07, -0.01], [1.95, 0.4, 0.6, 0.1, -0.11, 0.09, 0], [2.45, 0.2, 0.45, 0.3, -0.11, 0.07, -0.01], [2.9, 0.35, 0.9, 0.4, -0.11, 0.09, 0.02], [3.3, 0.33, 0.95, 0.4, -0.11, 0.09, 0.02], [3.9, 0, 0, 0, 0, 0, 0]],
    um: GRIFF, frei: [[0.3, 0, 0, 0, 0, 0, 0], [0.55, 0, 0, PI, 0, 0, 0], [2.55, 0, 0, PI, 0, 0, 0], [2.85, 0, 0, U, 0, 0, 0]], teile: { klinge: [[0.55, 0], [0.92, 1], [1.05, 1], [1.42, 0], [1.6, 0], [1.92, 1], [2.05, 1], [2.38, 0]], schenkel: [[0.6, 0], [1, 2], [1.08, 2], [1.5, 0], [1.65, 0], [2, 2], [2.08, 2], [2.46, 0]] },
    auf: [[0.3, 0], [0.55, 0.6], [2.4, 0.6], [2.85, 0]], ton: [[0.98, 'klack'], [1.48, 'klack'], [1.98, 'klack'], [2.44, 'klack']] },

  // ---------- episch ----------
  'messer:jagd-dschungelkatze': { d: 4.3, // hochwerfen, aus der Luft greifen, zwei Prankenhiebe, Streifen leuchten auf
    lage: [[0, 0, 0, 0, 0, 0, 0], [0.4, 0.2, 0.3, 0.1, -0.1, 0.02, -0.02], [0.6, 0.35, 0.3, 0.05, -0.1, 0.06, -0.03], [1.3, 0.3, 0.3, 0.05, -0.1, 0.05, -0.03], [1.42, 0.2, 0.3, 0.1, -0.1, 0, -0.02], [1.75, 0.1, -0.5, -0.9, 0.03, 0.12, 0], [1.98, -0.35, 0.5, 0.9, -0.3, 0.03, -0.1], [2.25, 0, 0.55, 1, -0.28, 0.12, -0.02], [2.48, -0.3, -0.35, -0.9, 0, 0.03, -0.1], [2.95, 0.3, 0.7, 0.4, -0.12, 0.09, 0.03], [3.6, 0.32, 0.95, 0.42, -0.12, 0.092, 0.03], [4.3, 0, 0, 0, 0, 0, 0]],
    um: MITTE, frei: [[0.55, 0, 0, 0, 0, 0, 0], [0.95, -U, 0, 0, -0.03, 0.2, 0], [1.35, -2 * U, 0, 0, 0, 0, 0]], auf: [[0.5, 0], [0.62, 0.9], [1.24, 0.8], [1.36, 0]], licht: { farbe: [1, 0.66, 0.2], lauf: [[2.9, 0, 0], [3, 0.05, 1.4], [3.5, 1, 1.4], [3.65, 1.15, 0]] },
    ton: [[0.62, 'wirbel'], [0.95, 'wirbel'], [1.35, 'fang'], [1.8, 'hieb'], [2.3, 'hieb'], [3.05, 'pling']] },
  'messer:klapp-abendglut': { d: 4.3, // zugeklappt hochwerfen, die Klinge springt am höchsten Punkt auf, Abendrot läuft über den Stahl
    lage: [[0, 0, 0, 0, 0, 0, 0], [0.45, 0.25, 0.5, 0.2, -0.11, 0.05, 0], [0.9, 0.15, 0.3, 0.1, -0.11, 0.02, -0.03], [1.08, 0.35, 0.3, 0.1, -0.11, 0.06, -0.03], [1.95, 0.3, 0.3, 0.1, -0.11, 0.05, -0.03], [2.08, 0.2, 0.3, 0.12, -0.11, 0.01, -0.02], [2.6, 0.32, 0.85, 0.4, -0.12, 0.09, 0.04], [3.6, 0.34, 1.05, 0.42, -0.12, 0.092, 0.04], [4.3, 0, 0, 0, 0, 0, 0]],
    teile: { klinge: [[0.45, 0], [0.75, 1], [1.4, 1], [1.56, 0]] }, um: GRIFF, frei: [[1.02, 0, 0, 0, 0, 0, 0], [1.5, -1.5 * U, 0, 0, -0.03, 0.2, 0], [2, -3 * U, 0, 0, 0, 0, 0]], auf: [[0.98, 0], [1.12, 0.9], [1.88, 0.8], [2.02, 0]],
    licht: { farbe: [1.3, 0.42, 0.3], glut: [[1.5, 0], [1.62, 1.5], [2.6, 0.7], [3.6, 0]], lauf: [[2.6, 0, 0], [2.7, 0.05, 1.3], [3.4, 1, 1.3], [3.55, 1.1, 0]] }, ton: [[0.75, 'klack'], [1.1, 'wirbel'], [1.56, 'klack'], [1.7, 'wirbel'], [2, 'fang'], [2.7, 'pling']], teilchen: [[1.5, 1.62, 200, 'funken'], [2.6, 3.4, 26, 'abend']] },
  'messer:dolch-spinnenkeller': { d: 4.8, weit: 1, // der Dolch seilt sich an einem Faden ab, pendelt, dreht sich und schnellt zurück in die Hand
    lage: [[0, 0, 0, 0, 0, 0, 0], [0.55, 0.3, 0.6, 0.3, -0.15, 0.22, -0.1], [3.1, 0.3, 0.6, 0.3, -0.15, 0.22, -0.1], [3.28, 0.2, 0.6, 0.3, -0.15, 0.13, -0.02], [3.7, 0.3, 0.6, 0.3, -0.12, 0.085, 0.03], [4.2, 0.32, 0.75, 0.35, -0.12, 0.09, 0.03], [4.8, 0, 0, 0, 0, 0, 0]],
    um: [0, -0.112, 0.045], frei: [[0.6, 0, 0, 0, 0, 0, 0], [0.95, PI + 0.3, 0, 0, 0, 0, -0.01], [1.35, PI + 0.38, 0.42, 1, 0, -0.085, -0.01], [1.75, PI + 0.38, -0.36, 2.4, 0, -0.095, -0.01], [2.15, PI + 0.38, 0.28, 3.9, 0, -0.095, -0.01], [2.55, PI + 0.38, -0.18, 5.4, 0, -0.095, -0.01], [2.95, PI + 0.38, 0.05, U, 0, -0.085, -0.01], [3.28, U, 0, U, 0, 0, 0]],
    auf: [[0.55, 0], [0.8, 0.75], [3.05, 0.75], [3.28, 0]], haelt: [0, 4], faden: [0.7, 3.24], licht: { farbe: [1, 0.08, 0.06], glut: [[1, 0], [1.6, 0.8], [2.1, 0.3], [2.6, 0.9], [3.3, 0]] }, ton: [[0.75, 'faden'], [1.6, 'knistern'], [2.4, 'knistern'], [3.08, 'wirbel'], [3.28, 'fang']] },
  'messer:falter-giftkueche': { d: 4.7, // schnelle Schläge, ganze Drehung, Gift tropft und dampft
    lage: [[0, 0, 0, 0, 0, 0, 0], [0.4, 0.3, 0.5, 0.2, -0.11, 0.08, 0], [0.7, 0.45, 0.6, 0, -0.12, 0.095, 0], [1, 0.15, 0.4, 0.3, -0.1, 0.07, -0.01], [1.3, 0.45, 0.6, 0, -0.12, 0.095, 0], [1.6, 0.15, 0.4, 0.3, -0.1, 0.07, -0.01], [2, 0.25, 0.3, 0.1, -0.12, 0.08, -0.03], [2.75, 0.25, 0.3, 0.1, -0.12, 0.08, -0.03], [3.2, -0.2, 0.5, 1.1, -0.04, 0.12, 0.03], [4, -0.15, 0.55, 1.15, -0.04, 0.125, 0.03], [4.7, 0, 0, 0, 0, 0, 0]],
    um: GRIFF, frei: [[0.2, 0, 0, 0, 0, 0, 0], [0.42, 0, 0, PI, 0, 0, 0], [1.7, 0, 0, PI, 0, 0, 0], [2, 0, 0, U, 0, 0, 0], [2.75, 2 * U, 0, U, -0.02, 0, 0], [2.9, 2 * U, 0, U, 0, 0, 0]],
    teile: { klinge: [[0.42, 0], [0.66, 1], [0.72, 1], [0.96, 0], [1.04, 0], [1.26, 1], [1.32, 1], [1.56, 0], [2, 0], [2.35, 0.55], [2.75, 0]], schenkel: [[0.46, 0], [0.7, 2], [0.76, 2], [1.02, 0], [1.08, 0], [1.3, 2], [1.36, 2], [1.62, 0], [2, 0], [2.4, 1.1], [2.78, 0]] },
    auf: [[0.2, 0], [0.42, 0.65], [1.6, 0.65], [2.05, 1], [2.65, 1], [2.88, 0]], licht: { farbe: [0.25, 1, 0.3], glut: [[0.4, 0], [1.6, 0.6], [2.7, 1.2], [3.6, 0.7], [4.3, 0]] },
    ton: [[0.68, 'klack'], [1, 'klack'], [1.28, 'klack'], [1.6, 'klack'], [2.1, 'wirbel'], [2.45, 'wirbel'], [2.8, 'fang'], [3.3, 'blubbern']], teilchen: [[0.5, 3.9, 16, 'gift'], [3.1, 4, 9, 'gifttropfen']] },
  'messer:kralle-wellenstahl': { d: 4.2, // zwei Umdrehungen um den Ring, im umgekehrten Griff halten, zurückdrehen
    lage: [[0, 0, 0, 0, 0, 0, 0], [0.45, 0.3, 0.45, 0.1, -0.12, 0.1, -0.03], [1.55, 0.3, 0.5, 0.1, -0.12, 0.1, -0.03], [1.95, 0.4, 0.8, 0.2, -0.12, 0.13, 0], [2.5, 0.42, 0.95, 0.22, -0.12, 0.135, 0], [3.2, 0.32, 0.6, 0.35, -0.12, 0.09, 0.02], [3.6, 0.32, 0.75, 0.4, -0.12, 0.09, 0.02], [4.2, 0, 0, 0, 0, 0, 0]],
    um: 'ring', frei: [[0.45, 0, 0, 0, 0, 0, 0], [0.6, -0.5, 0, 0, 0, 0, 0], [1.6, -5 * PI + 0.2, 0, 0, 0, 0, 0], [1.75, -5 * PI, 0, 0, 0, 0, 0], [2.5, -5 * PI, 0, 0, 0, 0, 0], [3, -6 * PI, 0, 0, 0, 0, 0]], auf: [[0.4, 0], [0.58, 1], [1.6, 1], [1.8, 0.7], [2.5, 0.7], [2.85, 1], [3.02, 0]], haelt: [3],
    licht: { farbe: [1, 0.84, 0.6], lauf: [[1.8, 0, 0], [1.9, 0.05, 1.1], [2.35, 1, 1.1], [2.5, 1.1, 0]] }, ton: [[0.6, 'wirbel'], [0.95, 'wirbel'], [1.3, 'wirbel'], [1.72, 'fang'], [2.6, 'wirbel'], [3, 'fang']] },

  // ---------- legendär ----------
  'messer:dolch-tiefsee': { d: 6, // die Hand lässt los, der Dolch schwebt wie im tiefen Wasser, dreht sich langsam, Blasen steigen auf, die Hand greift zu
    lage: [[0, 0, 0, 0, 0, 0, 0], [0.6, 0.35, 0.1, -0.1, -0.14, 0.05, -0.03], [4.1, 0.35, 0.1, -0.1, -0.14, 0.05, -0.03], [4.25, 0.25, 0.1, -0.05, -0.14, 0.03, -0.02], [4.8, 0.32, 0.8, 0.35, -0.12, 0.09, 0.04], [5.3, 0.34, 0.95, 0.38, -0.12, 0.09, 0.04], [6, 0, 0, 0, 0, 0, 0]],
    um: MITTE, frei: [[0.7, 0, 0, 0, 0, 0, 0], [1.4, 0.35, 0.2, 0.8, -0.02, 0.09, -0.02], [2.2, PI, 0.45, 2.6, -0.05, 0.12, -0.03], [3, 1.6 * PI, -0.35, 4.4, -0.01, 0.1, -0.03], [3.7, 1.92 * PI, -0.1, 6, 0, 0.08, -0.01], [4.15, U, 0, U, 0, 0, 0]],
    auf: [[0.6, 0], [1.1, 1], [3.8, 1], [4.17, 0]], rechts: [[0.9, 1.5, 'tief'], [3.45, 4.05, 'griff']], licht: { farbe: [0.12, 0.5, 1.3], glut: [[0.6, 0], [1.6, 1.5], [2.6, 0.8], [3.5, 1.7], [4.4, 0.5], [5.2, 0]], lauf: [[4.5, 0, 0], [4.6, 0.05, 1.5], [5.1, 1, 1.5], [5.25, 1.1, 0]] },
    ton: [[0.75, 'tiefe'], [1.3, 'blubbern'], [2.3, 'blubbern'], [3.3, 'blubbern'], [4.15, 'fang'], [4.6, 'pling']], teilchen: [[0.8, 4.1, 26, 'blasen'], [4.15, 4.25, 260, 'blasen']] },
  'messer:falter-zuckerwatte': { d: 5.8, // Schläge, Wurf mit doppeltem Überschlag, Griff aus der Luft, zweiter Durchgang gegenläufig, bunter Glitzer
    lage: [[0, 0, 0, 0, 0, 0, 0], [0.4, 0.3, 0.5, 0.2, -0.11, 0.08, 0], [0.75, 0.45, 0.6, 0, -0.12, 0.095, 0], [1.1, 0.15, 0.4, 0.3, -0.1, 0.05, -0.02], [1.3, 0.1, 0.3, 0.15, -0.12, 0.01, -0.04], [1.5, 0.35, 0.3, 0.1, -0.12, 0.05, -0.04], [2.4, 0.3, 0.3, 0.1, -0.12, 0.05, -0.04], [2.52, 0.2, 0.3, 0.12, -0.12, 0.01, -0.03], [2.9, 0.4, 0.6, 0, -0.12, 0.09, 0], [3.3, 0.2, 0.4, 0.3, -0.11, 0.07, 0], [3.7, 0.3, 0.2, 0.1, -0.12, 0.085, -0.03], [4.4, 0.3, 0.2, 0.1, -0.12, 0.085, -0.03], [4.8, 0.35, 0.95, 0.42, -0.12, 0.09, 0.03], [5.2, 0.33, 1.02, 0.4, -0.12, 0.09, 0.03], [5.8, 0, 0, 0, 0, 0, 0]],
    um: GRIFF, frei: [[0.2, 0, 0, 0, 0, 0, 0], [0.42, 0, 0, PI, 0, 0, 0], [1.4, 0, 0, PI, 0, 0, 0], [1.94, -2 * U, 0, 1.5 * PI, -0.05, 0.22, -0.02], [2.46, -4 * U, 0, U, 0, 0, 0], [3.65, -4 * U, 0, U, 0, 0, 0], [4.4, -4 * U, 0, 5 * U, 0, 0, 0]],
    teile: { klinge: [[0.42, 0], [0.7, 1], [0.78, 1], [1.05, 0], [1.45, 0], [1.9, 0.75], [2.4, 0], [2.6, 0], [2.88, 1], [2.96, 1], [3.24, 0]], schenkel: [[0.46, 0], [0.76, 2], [0.82, 2], [1.12, 0], [1.45, 0], [1.95, 1.6], [2.44, 0], [2.64, 0], [2.94, 2], [3, 2], [3.32, 0]] },
    auf: [[0.2, 0], [0.42, 0.65], [1.1, 0.5], [1.4, 0.5], [1.52, 1], [2.34, 0.8], [2.48, 0.1], [2.7, 0.65], [3.3, 0.65], [3.75, 0.8], [4.2, 0.8], [4.42, 0]], licht: { farbe: [1, 0.55, 1.1], glut: [[0.4, 0], [1.6, 0.7], [2.5, 1.1], [4.4, 0.6], [5.1, 0]], lauf: [[4.6, 0, 0], [4.7, 0.05, 1.4], [5.15, 1, 1.4], [5.3, 1.1, 0]] },
    ton: [[0.73, 'klack'], [1.08, 'klack'], [1.48, 'wirbel'], [1.85, 'wirbel'], [2.2, 'wirbel'], [2.46, 'fang'], [2.92, 'klack'], [3.28, 'klack'], [3.8, 'wirbel'], [4.4, 'fang'], [4.7, 'glitzern']], teilchen: [[0.5, 4.4, 55, 'bonbon'], [2.44, 2.54, 420, 'bonbon'], [4.7, 5.1, 60, 'bonbon']] },
  'messer:kralle-purpurnebel': { d: 5.8, // Wirbel am Ring, Wurf in die linke Hand, dort weiter gewirbelt und zurückgeworfen, Nebel zieht Schlieren
    lage: [[0, 0, 0, 0, 0, 0, 0], [0.4, 0.3, 0.4, 0.05, -0.08, 0.1, -0.04], [1.4, 0.3, 0.35, 0, -0.03, 0.08, -0.05], [4.2, 0.3, 0.3, 0, -0.03, 0.08, -0.05], [4.36, 0.2, 0.3, 0.05, -0.07, 0.07, -0.04], [4.8, 0.35, 0.85, 0.3, -0.12, 0.11, 0.02], [5.2, 0.35, 0.95, 0.32, -0.12, 0.11, 0.02], [5.8, 0, 0, 0, 0, 0, 0]],
    um: 'ring', frei: [[0.4, 0, 0, 0, 0, 0, 0], [1.35, -2 * U, 0, 0, 0, 0, 0], [1.5, -2 * U, 0, 0, 0, 0, 0], [1.8, -2.6 * U, 0, 0, -0.1, 0.12, -0.05], [2.15, -3 * U, 0, 0, -0.2, 0, -0.1], [2.35, -3 * U, 0, 0, -0.2, 0, -0.1], [3.35, -6 * U, 0, 0, -0.2, 0, -0.1], [3.6, -6 * U, 0, 0, -0.2, 0, -0.1], [3.95, -5.4 * U, 0, 0, -0.1, 0.12, -0.05], [4.3, -5 * U, 0, 0, 0, 0, 0]],
    auf: [[0.35, 0], [0.55, 1], [1.3, 1], [1.46, 0.1], [1.6, 1], [4.14, 0.8], [4.32, 0]], haelt: [3], links: [[1, 1.75, 'faust'], [3.75, 4.5, 'weg']], haltL: [2.15, 3.6], aufL: [[0, 0.9], [2.02, 0.8], [2.16, 0], [2.3, 0], [2.45, 1], [3.25, 1], [3.38, 0], [3.56, 0], [3.66, 1], [5.8, 1]],
    licht: { farbe: [0.9, 0.2, 1.3], glut: [[0.4, 0], [1.4, 0.9], [2.1, 0.6], [3.3, 1.6], [4.4, 0.7], [5.2, 0]] }, ton: [[0.55, 'wirbel'], [0.95, 'wirbel'], [1.6, 'wirbel'], [2.15, 'fang'], [2.5, 'wirbel'], [2.8, 'wirbel'], [3.1, 'wirbel'], [3.7, 'wirbel'], [4.3, 'fang'], [4.6, 'tiefe']], teilchen: [[0.45, 4.4, 60, 'nebel'], [0.45, 4.6, 26, 'nebelstern']] },
  'messer:kralle-vulkan': { d: 5.8, // Wirbel wird schneller, die Klinge heizt sich auf, Funken fliegen; Halt im umgekehrten Griff, Glut pulsiert und verglimmt
    lage: [[0, 0, 0, 0, 0, 0, 0], [0.45, 0.3, 0.45, 0.05, -0.12, 0.1, -0.04], [2.5, 0.32, 0.5, 0.05, -0.12, 0.105, -0.05], [2.62, 0.2, 0.55, 0.1, -0.12, 0.08, -0.06], [2.95, 0.45, 0.9, 0.2, -0.12, 0.14, 0], [4, 0.47, 1.05, 0.22, -0.12, 0.145, 0], [4.3, 0.3, 0.5, 0.1, -0.12, 0.1, -0.03], [4.85, 0.33, 0.8, 0.38, -0.12, 0.095, 0.03], [5.2, 0.33, 0.85, 0.38, -0.12, 0.095, 0.03], [5.8, 0, 0, 0, 0, 0, 0]],
    um: 'ring', frei: [[0.45, 0, 0, 0, 0, 0, 0], [1.2, -1.2 * U, 0, 0, 0, 0, 0], [1.8, -3 * U, 0, 0, 0, 0, 0], [2.5, -6.3 * U, 0, 0, 0, 0, 0], [2.65, -6.5 * U, 0, 0, 0, 0, 0], [4.05, -6.5 * U, 0, 0, 0, 0, 0], [4.7, -8 * U, 0, 0, 0, 0, 0]], auf: [[0.4, 0], [0.6, 1], [2.5, 1], [2.68, 0.7], [4, 0.7], [4.2, 1], [4.55, 1], [4.72, 0]], haelt: [3],
    licht: { farbe: [1.8, 0.5, 0.12], glut: [[0.5, 0], [1.4, 1], [2.55, 4.5], [3, 2.2], [3.3, 4], [3.6, 2], [3.9, 3.4], [4.7, 1], [5.4, 0]] }, ton: [[0.6, 'wirbel'], [1.05, 'wirbel'], [1.4, 'wirbel'], [1.7, 'wirbel'], [1.9, 'wirbel'], [2.1, 'wirbel'], [2.3, 'wirbel'], [2.63, 'fang'], [2.66, 'zischen'], [3.4, 'knistern'], [4.2, 'wirbel'], [4.7, 'fang']],
    teilchen: [[0.9, 1.7, 40, 'glut'], [1.7, 2.6, 150, 'glut'], [2.6, 2.7, 500, 'glut'], [2.7, 4.2, 40, 'glut'], [2.7, 4.4, 10, 'qualm']] },
  'messer:karambit-creator': { d: 9.85, drache: 1, // Wirbel am Ring, dann hält die Hand still: Der Drache schlüpft aus der Klinge, schreibt 蒼龍天翔 und kehrt zurück (drache.js), zum Schluss ein schneller Wirbel
    lage: [[0, 0, 0, 0, 0, 0, 0], [0.35, 0.3, 0.4, 0.05, -0.08, 0.09, -0.04], [1.05, 0.32, 0.45, 0.05, -0.08, 0.095, -0.05], [1.2, 0.2, 0.55, 0.1, -0.07, 0.075, -0.05], [1.5, 0.5, 0.95, 0.2, -0.05, 0.07, 0], [4.6, 0.54, 1.05, 0.24, -0.05, 0.075, 0], [7.95, 0.5, 0.95, 0.2, -0.05, 0.07, 0], [8.15, 0.6, 0.9, 0.12, -0.06, 0.09, 0.02], [8.45, 0.35, 0.5, 0.05, -0.08, 0.09, -0.04], [9.2, 0.32, 0.45, 0.05, -0.08, 0.09, -0.04], [9.85, 0, 0, 0, 0, 0, 0]],
    um: 'ring', frei: [[0.35, 0, 0, 0, 0, 0, 0], [1.15, -3 * U, 0, 0, 0, 0, 0], [8.4, -3 * U, 0, 0, 0, 0, 0], [9.25, -7 * U, 0, 0, 0, 0, 0]], auf: [[0.3, 0], [0.48, 1], [1.02, 1], [1.18, 0], [8.35, 0], [8.5, 1], [9.1, 1], [9.27, 0]], haelt: [3],
    licht: { farbe: [0.6, 1, 1.4], glut: [[0.35, 0], [1.15, 2.4], [1.7, 0.8], [6.4, 0.6], [6.9, 1.6], [7.95, 1.2], [8.35, 3.2], [8.95, 1], [9.55, 0]], lauf: [[0.95, 0, 0], [1, 0.05, 2.5], [1.35, 1, 2.5], [1.45, 1.1, 0], [7.85, 1.1, 0], [7.95, 1, 3], [8.45, 0, 3], [8.55, -0.1, 0]] },
    ton: [[0.42, 'wirbel'], [0.68, 'wirbel'], [0.92, 'wirbel'], [1.15, 'fang'], [1.17, 'drache'], [2.15, 'pinsel'], [2.65, 'pinsel'], [3.3, 'pinsel'], [3.85, 'pinsel'], [4.8, 'pinsel'], [5.35, 'pinsel'], [5.8, 'pinsel'], [6.7, 'bruellen'], [7.8, 'glitzern'], [8.05, 'zischen'], [8.55, 'wirbel'], [8.8, 'wirbel'], [9.05, 'wirbel'], [9.25, 'fang']], teilchen: [[0.4, 1.5, 70, 'drache'], [7.95, 9.25, 60, 'drache']] },
  'messer:feld-goldrausch': { d: 6, // hoch geworfen, dreifacher Überschlag, landet mit dem Knauf auf dem Zeigefinger, kreiselt dort im Goldregen, zurück in die Faust
    lage: [[0, 0, 0, 0, 0, 0, 0], [0.4, 0.2, 0.1, 0, -0.12, 0, -0.02], [0.62, 0.6, -0.1, -0.25, -0.13, 0.05, -0.05], [3.7, 0.72, -0.25, -0.3, -0.13, 0.03, -0.05], [4.1, 0.4, 0, -0.1, -0.12, 0.05, -0.03], [4.6, 0.32, 0.85, 0.4, -0.12, 0.09, 0.05], [5.3, 0.34, 1.05, 0.42, -0.12, 0.092, 0.05], [6, 0, 0, 0, 0, 0, 0]],
    um: MITTE, frei: [[0.55, 0, 0, 0, 0, 0, 0], [1.05, -1.5 * U, 0, 0, -0.02, 0.22, -0.02], [1.6, -3 * U, 0, 0, 0, 0.09, -0.02], [1.75, -3 * U, 0, 0.6, 0, 0.09, -0.02], [3.45, -3 * U, 0, 6 * U, 0, 0.09, -0.02], [3.7, -3 * U, 0, 6 * U, 0, 0.13, -0.02], [4.05, -3 * U, 0, 6 * U, 0, 0, 0]],
    auf: [[0.5, 0], [0.64, 0.9], [3.8, 0.9], [4.06, 0]], rechts: [[0.9, 1.45, 'spitze'], [3.55, 3.95, 'griff']], licht: { farbe: [1.5, 1, 0.3], glut: [[1.5, 0], [1.7, 0.45], [3.4, 0.6], [4.2, 0.2], [5, 0]], lauf: [[4.5, 0, 0], [4.6, 0.05, 2], [5.2, 1, 2], [5.35, 1.1, 0]] },
    ton: [[0.62, 'wirbel'], [0.9, 'wirbel'], [1.25, 'wirbel'], [1.6, 'pling'], [1.8, 'glitzern'], [2.7, 'glitzern'], [4.05, 'fang'], [4.6, 'pling']], teilchen: [[0.6, 1.6, 40, 'gold'], [1.6, 1.7, 500, 'gold'], [1.7, 3.6, 70, 'gold'], [4.6, 5.2, 40, 'gold']] },
};
WAFFEN['messer:wodkaflasche'] = AUSTRINKEN;
// Neuere Messer: Bewegung eines Messers gleicher Seltenheit, ruhiger oder weiter ausgeführt und mit eigenem Licht.
// k = Zeitdehnung (ab 1), w = Ausschlag der Armbewegung; die Ruhelage am Anfang und Ende bleibt. teilchen: Art ersetzen, null = keine.
function abwandlung(von, k, w, { farbe, teilchen } = {}) {
  const a = WAFFEN['messer:' + von], z = (l) => l && l.map(([t, ...v]) => [t * k, ...v]), o = { ...a, d: a.d * k, lage: a.lage.map(([t, ...v]) => [t * k, ...v.map((x) => x * w)]) };
  for (const n of ['frei', 'auf', 'aufL', 'finger']) if (a[n]) o[n] = z(a[n]);
  for (const n of ['links', 'rechts']) if (a[n]) o[n] = a[n].map(([x, y, art]) => [x * k, y * k, art]);
  if (a.teile) o.teile = Object.fromEntries(Object.entries(a.teile).map(([n, r]) => [n, z(r)]));
  if (a.haltL) o.haltL = a.haltL.map((t) => t * k); if (a.faden) o.faden = a.faden.map((t) => t * k);
  if (a.ton) o.ton = a.ton.map(([t, art]) => [t * k, art]);
  if (a.licht) o.licht = { farbe: farbe || a.licht.farbe, ...(a.licht.lauf && { lauf: z(a.licht.lauf) }), ...(a.licht.glut && { glut: z(a.licht.glut) }) };
  if (teilchen === null) delete o.teilchen; else if (a.teilchen) o.teilchen = a.teilchen.map(([x, y, n, art]) => [x * k, y * k, n, teilchen || art]);
  return o;
}
for (const [id, ...wie] of [
  ['feld-bretterbude', 'feldmesser', 1.06, 0.92],
  ['kukri-blank', 'feld-unterholz', 1.08, 1.06], ['beil-metzgerei', 'feld-unterholz', 1.15, 0.9], ['machete-gestruepp', 'jagd-dachbodenfund', 1.05, 0.94, { teilchen: null }],
  ['jagd-bienenstock', 'jagd-wellenstahl', 1.04, 1.05, { farbe: [1.3, 0.85, 0.2] }], ['klapp-platine', 'klapp-haerteofen', 1.05, 0.95, { farbe: [0.3, 1.3, 0.5] }],
  ['dolch-marmorsaal', 'jagd-wellenstahl', 1.1, 0.93, { farbe: [1, 0.95, 0.85] }], ['feld-zuckerstange', 'jagd-wellenstahl', 1.07, 0.97, { farbe: [1.3, 0.35, 0.35] }],
  ['machete-koi', 'jagd-dschungelkatze', 1.05, 0.94, { farbe: [1.3, 0.55, 0.2] }], ['kukri-sternenhimmel', 'jagd-dschungelkatze', 1.12, 1.03, { farbe: [0.6, 0.7, 1.5] }],
  ['falter-oelfilm', 'falter-giftkueche', 1.06, 0.95, { farbe: [0.8, 0.6, 1.3], teilchen: null }], ['beil-marmorschwarz', 'jagd-dschungelkatze', 1.18, 0.9, { farbe: [1.4, 1, 0.35] }],
  ['kralle-drachenhaut', 'kralle-vulkan', 1.05, 0.95, { farbe: [0.25, 1.6, 0.6], teilchen: 'gift' }], ['machete-magma', 'feld-goldrausch', 1.04, 0.95, { farbe: [1.8, 0.5, 0.12], teilchen: 'glut' }],
  ['kukri-magma', 'dolch-tiefsee', 1.03, 1.04, { farbe: [1.8, 0.45, 0.1], teilchen: 'glut' }],
]) WAFFEN['messer:' + id] = abwandlung(...wie);
/** Bewegung zu einer Kennung ('grenzer', 'messer:<id>'). Unbekanntes bekommt die schlichte Bewegung seiner Art. */
export const ansehenVon = (id) => WAFFEN[id] || satzAblauf(id) || WAFFEN[String(id).split('@')[0]] || (String(id).startsWith('messer') ? WAFFEN['messer:feldmesser'] : WAFFEN.grenzer);

// ---------- Spuren ----------
/** Stützpunkte vorbereiten: Steigungen so, dass nichts überschwingt (monoton kubisch). */
export function spur(roh) {
  const n = roh.length, m = roh[0].length - 1, t = roh.map(p => p[0]), v = roh.map(p => p.slice(1)), s = v.map(() => new Array(m).fill(0));
  for (let i = 1; i < n - 1; i++) for (let j = 0; j < m; j++) {
    const h0 = t[i] - t[i - 1], h1 = t[i + 1] - t[i], a = (v[i][j] - v[i - 1][j]) / h0, b = (v[i + 1][j] - v[i][j]) / h1;
    if (a * b > 0) { const w0 = 2 * h1 + h0, w1 = h1 + 2 * h0; s[i][j] = (w0 + w1) / (w0 / a + w1 / b); }
  }
  return { n, m, t, v, s };
}
/** Werte einer Spur zur Zeit t nach z schreiben (vor dem ersten und nach dem letzten Punkt bleibt sie stehen). */
export function lies(sp, t, z) {
  const { n, m, t: T, v, s } = sp; let i = 1; if (t <= T[0] || n < 2) { for (let j = 0; j < m; j++) z[j] = v[0][j]; return z; } if (t >= T[n - 1]) { for (let j = 0; j < m; j++) z[j] = v[n - 1][j]; return z; }
  while (t > T[i]) i++; const h = T[i] - T[i - 1], x = (t - T[i - 1]) / h, x2 = x * x, x3 = x2 * x, a = 2 * x3 - 3 * x2 + 1, b = x3 - 2 * x2 + x, c = 3 * x2 - 2 * x3, d = x3 - x2;
  for (let j = 0; j < m; j++) z[j] = a * v[i - 1][j] + b * h * s[i - 1][j] + c * v[i][j] + d * h * s[i][j]; return z;
}
const TEILE = ['offen', 'pumpe', 'mag', 'trommel', 'dreh', 'knick', 'deckel', 'klinge', 'schenkel'];
const DREHT = new Set(['rad1', 'rad2', 'kurbel', 'stern', 'ring1', 'ring2', 'nadel', 'ring', 'rotor', 'auge', 'ball', 'nudelring']); // Zierteile, die ganze Umdrehungen machen
const wickle = (w, p = U) => w - Math.round(w / p) * p;

/** Ablauf einer Bewegung. Nach update() stehen alle Werte bereit, bei Abbruch laufen sie in Sekundenbruchteilen gegen Ruhe. */
export class Ansehen {
  constructor() {
    this.an = false; this.g = 0; this.t = 0; this.def = null; this.fertig = new Map(); // g = Gewicht 0…1
    this.lage = [0, 0, 0, 0, 0, 0]; this.frei = [0, 0, 0, 0, 0, 0]; this.auf = 0; this.aufL = 0; this.finger = [0, 0]; this.fang = [0, 0, 0, 0, 0, 0]; this.lauf = [0, 0]; this.glut = 0; this.faden = false;
    this.teile = Object.fromEntries(TEILE.map(n => [n, 0])); this.mit = 0; this.haut = { kraft: 0, lauf: 0, weg: 0, schmelz: 0, spreiz: 0 }; this.zier = {}; /* Waffen-Skins, ansehenSaetze.js */ this.eins = [0]; this.rest = []; this.neu = []; this.stopp = false;
  }
  bereite(id) {
    let f = this.fertig.get(id); if (f) return f; const d = ansehenVon(id), s = (r) => r ? spur(r) : null;
    f = { d, messer: String(id).startsWith('messer'), lage: s(d.lage), frei: s(d.frei), auf: s(d.auf), aufL: s(d.aufL), finger: s(d.finger), lauf: s(d.licht?.lauf), glut: s(d.licht?.glut), teile: Object.entries(d.teile || {}).map(([n, r]) => [n, spur(r)]), mit: s(d.mit), haut: Object.entries(d.haut || {}).map(([n, r]) => [n, spur(r)]), zier: Object.entries(d.zier || {}).map(([n, r]) => [n, spur(r)]) };
    this.fertig.set(id, f); return f;
  }
  start(id) { this.f = this.bereite(id); this.def = this.f.d; this.an = true; this.stopp = false; this.g = 1; this.t = 0; this.rest.length = 0; for (let i = 0; i < (this.def.teilchen?.length || 0); i++) this.rest.push(0); }
  /** Abbrechen: weich in die Ruhe, sofort = ohne Übergang (Waffe wird gewechselt). */
  ende(sofort = false) { if (!this.an) return; if (sofort) { this.an = false; this.g = 0; this.nullen(); } else this.stopp = true; }
  nullen() { this.lage.fill(0); this.frei.fill(0); this.auf = this.aufL = this.glut = 0; this.lauf.fill(0); this.faden = false; for (const n of TEILE) this.teile[n] = 0; this.mit = 0; for (const n in this.haut) this.haut[n] = 0; for (const n in this.zier) this.zier[n] = 0; this.neu.length = 0; }
  /** ton(art) und teilchen(art) werden zu ihren Zeiten gerufen. */
  update(dt, ton, teilchen) {
    if (!this.an) return; const { f, def, eins } = this, vor = this.t;
    if (this.stopp) { this.g *= Math.exp(-dt * 20); if (this.g < 0.01) { this.ende(true); return; } }
    else { this.t += dt; if (this.t >= def.d) { this.ende(true); return; } }
    const t = this.t, g = this.g; this.nullen(); lies(f.lage, t, this.lage); if (!def.weit) { const n = Math.min(1, t / 0.55, (def.d - t) / 0.6), k = n * n * (3 - 2 * n), m = f.messer; this.lage[3] -= (m ? 0.045 : 0.02) * k; this.lage[4] += (m ? 0.05 : 0.025) * k; this.lage[5] += (m ? 0.12 : 0.05) * k; } if (f.frei) lies(f.frei, t, this.frei);
    if (f.auf) this.auf = lies(f.auf, t, eins)[0]; if (f.aufL) this.aufL = lies(f.aufL, t, eins)[0]; if (f.finger) lies(f.finger, t, this.finger);
    if (f.lauf) lies(f.lauf, t, this.lauf); if (f.glut) this.glut = lies(f.glut, t, eins)[0]; for (const [n, s] of f.teile) this.teile[n] = lies(s, t, eins)[0];
    if (f.mit) this.mit = lies(f.mit, t, eins)[0]; for (const [n, s] of f.haut) this.haut[n] = lies(s, t, eins)[0]; for (const [n, s] of f.zier) this.zier[n] = lies(s, t, eins)[0];
    if (def.haltL) { const [a, b] = def.haltL; lies(f.frei, t < a ? a : t > b ? b : t, this.fang); }
    this.faden = !!def.faden && !this.stopp && t > def.faden[0] && t < def.faden[1];
    if (this.stopp) { // Drehungen auf dem kürzesten Weg zurück
      for (let i = 0; i < 6; i++) { this.lage[i] *= g; this.frei[i] = (i < 3 ? wickle(this.frei[i]) : this.frei[i]) * g; }
      const T = this.teile; T.dreh = wickle(T.dreh); T.schenkel = wickle(T.schenkel, 2); for (const n of TEILE) T[n] *= g; this.auf *= g; this.glut *= g; this.lauf[1] *= g; for (const n in this.haut) this.haut[n] *= g; for (const n in this.zier) this.zier[n] = (DREHT.has(n) ? wickle(this.zier[n], 1) : this.zier[n]) * g; return;
    }
    if (ton && def.ton) for (const [z, a] of def.ton) if (z > vor && z <= t) ton(a);
    if (teilchen && def.teilchen) def.teilchen.forEach(([a, b, n, art], i) => { if (t < a || t > b) return; for (this.rest[i] += n * dt; this.rest[i] >= 1; this.rest[i]--) teilchen(art); });
  }
}

// ---------- Klänge: aus den Grundtönen von sound.js ----------
export function ansehenTon(s, art) {
  if (!s) return; const r = 0.94 + Math.random() * 0.12, k = (f, d, v, ty = 'bandpass', q = 1.2, de = 0) => s.click?.(f * r, d, v, ty, q, de), b = (f, d, ty, v, sl) => s.beep?.(f * r, d, ty, v, sl), bz = (f, d, ty, v, sl, de = 0) => s.beep?.(f, d, ty, v, sl, null, de);
  switch (art) {
    case 'wirbel': k(900, 0.12, 0.16, 'bandpass', 1.4); k(1500, 0.1, 0.12, 'bandpass', 1.6, 0.05); break;
    case 'fang': k(700, 0.07, 0.32, 'lowpass'); k(2200, 0.035, 0.12, 'bandpass', 1.4, 0.012); break;
    case 'klack': k(3600, 0.03, 0.34, 'bandpass', 3); k(1700, 0.05, 0.22, 'bandpass', 1.5, 0.018); break;
    case 'pling': b(3100, 0.5, 'sine', 0.03, 0.985); b(4720, 0.34, 'sine', 0.014, 0.99); k(5200, 0.02, 0.12, 'bandpass', 4); break;
    case 'glitzern': for (let i = 0; i < 5; i++) k(5200 + i * 700, 0.05, 0.05, 'bandpass', 12, i * 0.07); b(4200, 0.5, 'sine', 0.012, 1.05); break;
    case 'streichen': for (let i = 0; i < 9; i++) k(2400 + i * 190, 0.14, 0.035, 'bandpass', 3, i * 0.1); break;
    case 'reiben': for (let i = 0; i < 4; i++) k(800, 0.1, 0.07, 'bandpass', 1, i * 0.18); break;
    case 'ratsche': for (let i = 0; i < 16; i++) k(3000, 0.014, 0.16, 'bandpass', 4, i * i * 0.0032 + i * 0.012); break;
    case 'hauch': for (let i = 0; i < 5; i++) k(1300 - i * 90, 0.24, 0.05, 'bandpass', 0.8, i * 0.12); break;
    case 'knistern': for (let i = 0; i < 9; i++) k(3500 + Math.random() * 3500, 0.012, 0.11, 'bandpass', 6, Math.random() * 0.5); break;
    case 'zischen': k(5200, 0.7, 0.14, 'highpass', 0.7); k(2600, 0.4, 0.07, 'bandpass', 1, 0.05); break;
    case 'blubbern': for (let i = 0; i < 5; i++) k(340 + Math.random() * 420, 0.06, 0.26, 'bandpass', 9, i * 0.07 + Math.random() * 0.05); break;
    case 'tiefe': b(92, 1.3, 'sine', 0.09, 0.7); b(138, 1, 'sine', 0.05, 0.75); break;
    case 'faden': for (let i = 0; i < 6; i++) k(4200 - i * 330, 0.06, 0.05, 'bandpass', 6, i * 0.06); break;
    case 'surren': b(180, 0.8, 'sawtooth', 0.02, 2.6); b(362, 0.8, 'sine', 0.03, 2.6); break;
    case 'drache': b(70, 1.6, 'sine', 0.1, 2.2); b(141, 1.4, 'triangle', 0.03, 2); for (let i = 0; i < 6; i++) k(500 + i * 260, 0.3, 0.07, 'bandpass', 0.9, i * 0.12); break;
    case 'pinsel': for (let i = 0; i < 7; i++) k(1500 + Math.random() * 1500, 0.09, 0.05, 'bandpass', 1.6, i * 0.065 + Math.random() * 0.03); b(2350, 0.3, 'sine', 0.008, 1.04); break;
    case 'bruellen': b(118, 1.1, 'sawtooth', 0.05, 0.55); b(83, 1.3, 'sawtooth', 0.045, 0.6); for (let i = 0; i < 9; i++) k(260 + Math.random() * 380, 0.16, 0.16, 'bandpass', 1.1, i * 0.07); break;
    // Waffen-Skins
    case 'spieluhr': [659, 784, 988, 1175, 988, 784, 880, 988].forEach((f, i) => { bz(f * 2, 0.42, 'sine', 0.03, 0.999, i * 0.17); k(f * 4, 0.02, 0.05, 'bandpass', 8, i * 0.17); }); break;
    case 'refrain': [523, 659, 784, 659, 880, 784, 659, 523].forEach((f, i) => { bz(f, 0.26, 'triangle', 0.03, 1, i * 0.25); bz(f / 2, 0.26, 'sine', 0.03, 1, i * 0.25); k(90, 0.1, 0.25, 'lowpass', 1, i * 0.25); }); break;
    case 'donner': k(110, 1.1, 0.5, 'lowpass', 0.7); k(420, 0.35, 0.3, 'lowpass', 0.8, 0.02); k(4200, 0.05, 0.3, 'highpass', 0.8); break;
    case 'jet': for (let i = 0; i < 12; i++) k(300 + i * 90 - Math.max(0, i - 6) * 150, 0.34, 0.05 + 0.03 * (6 - Math.abs(i - 6)), 'lowpass', 0.8, i * 0.11); b(1500, 1.4, 'sawtooth', 0.008, 0.5); break;
    case 'ausloeser': k(5200, 0.02, 0.3, 'bandpass', 3); k(2300, 0.03, 0.24, 'bandpass', 2, 0.06); b(5200, 0.5, 'sine', 0.006, 1.3); break;
    case 'jubel': for (let i = 0; i < 16; i++) k(700 + Math.random() * 900, 0.4, 0.05 + 0.05 * Math.sin(i / 15 * PI), 'bandpass', 0.9, i * 0.08); break;
    case 'trommelwirbel': for (let i = 0; i < 22; i++) k(320, 0.04, 0.08 + i * 0.006, 'bandpass', 1.2, i * 0.04); break;
    case 'tusch': for (const f of [523, 659, 784, 1047]) { bz(f, 0.5, 'sawtooth', 0.014, 1, 0); bz(f * 1.001, 0.4, 'triangle', 0.02, 1, 0.02); } k(6000, 0.6, 0.12, 'highpass', 0.7); break;
    case 'chor': for (const f of [220, 330, 440, 554]) bz(f, 1.8, 'sine', 0.022, 1, 0); break;
    case 'orgel': for (const f of [147, 294, 370, 440, 587]) bz(f, 1.3, 'triangle', 0.022, 1, 0); break;
    case 'knurren': b(95, 0.8, 'sawtooth', 0.04, 0.8); for (let i = 0; i < 7; i++) k(210 + Math.random() * 160, 0.12, 0.16, 'bandpass', 1.4, i * 0.09); break;
    case 'fiepen': b(1500, 0.16, 'triangle', 0.03, 1.5); bz(2100 * r, 0.14, 'triangle', 0.025, 0.7, 0.15); break;
    case 'platsch': k(520, 0.18, 0.4, 'lowpass', 1); for (let i = 0; i < 5; i++) k(600 + Math.random() * 900, 0.05, 0.16, 'bandpass', 5, 0.05 + i * 0.04); break;
    case 'kick': k(180, 0.08, 0.5, 'lowpass', 1); k(1100, 0.03, 0.2, 'bandpass', 1.2); break;
    case 'schwung': [196, 247, 294, 330].forEach((f, i) => { bz(f, 0.13, 'triangle', 0.035, 1, i * 0.15 + (i % 2) * 0.04); k(5200, 0.03, 0.08, 'highpass', 1, i * 0.15); }); break;
    case 'riss': b(160, 0.9, 'sawtooth', 0.02, 4); b(1200, 0.8, 'sine', 0.018, 0.4); for (let i = 0; i < 6; i++) k(900 + i * 500, 0.2, 0.09, 'bandpass', 1.2, i * 0.08); break;
    // Wodkaflasche (austrinken.js)
    case 'plopp': b(240, 0.07, 'sine', 0.22, 2.6); k(900, 0.05, 0.4, 'bandpass', 2); k(4200, 0.12, 0.07, 'highpass', 0.8, 0.02); break;
    case 'spucken': k(2600, 0.07, 0.25, 'bandpass', 0.9); k(700, 0.05, 0.2, 'lowpass', 1); break;
    case 'schluck': b(150, 0.11, 'sine', 0.2, 0.55); k(420, 0.09, 0.34, 'bandpass', 5); k(760, 0.06, 0.24, 'bandpass', 8, 0.13); k(560, 0.07, 0.24, 'bandpass', 8, 0.2); break;
    case 'aah': for (let i = 0; i < 7; i++) k(1500 - i * 110, 0.2, 0.07 - i * 0.006, 'bandpass', 1.4, i * 0.09); break;
    case 'ruelps': for (let i = 0; i < 13; i++) { const f = 105 - i * 2.4 + Math.random() * 16; bz(f, 0.07, 'sawtooth', 0.055 * Math.sin((i + 1.5) / 15 * PI), 0.86, i * 0.045); k(430 - i * 12, 0.06, 0.2 * Math.sin((i + 1) / 14 * PI), 'bandpass', 2.5, i * 0.045); } break;
    case 'scherben': k(5200, 0.05, 0.3, 'highpass', 0.8); for (let i = 0; i < 11; i++) k(3400 + Math.random() * 4200, 0.05, 0.2 * (1 - i / 13), 'bandpass', 9, i * 0.028 + Math.random() * 0.03); break;
    case 'hieb': s.messer?.('hieb'); break;
    default: s.reloadStep?.(art);
  }
}

// ---------- Teilchen: p = Partikel aus effekte.js, o = Ort in der Welt, c = Klingenlage 0…1 ----------
const R = Math.random, w = (a, b) => a + (b - a) * R();
const BONBON = [[2.2, 0.6, 1.5], [0.5, 1.5, 2.4], [2.4, 1.5, 0.5], [1.2, 0.8, 2.6]];
export function ansehenTeilchen(p, art, { x, y, z }) {
  if (!p) return; const s = (vx, vy, vz, l, g0, g1, zug, fall, r, g, b, a, typ, streck = 0, dreh = 0) => p.setze(x, y, z, vx, vy, vz, l, g0, g1, zug, fall, r, g, b, a, typ, streck, dreh), q = (v) => w(-v, v);
  switch (art) {
    case 'glut': s(q(0.45), w(-0.1, 0.7), q(0.45), w(0.35, 1.1), w(0.0012, 0.0026), 0.0005, 1.5, -0.25, 9, 6, 3, 1, ART.FUNKE, 0.012); break;
    case 'funken': s(q(0.9), w(0, 1.1), q(0.9), w(0.15, 0.45), 0.0013, 0.0006, 2, 5, 11, 8, 5, 1, ART.FUNKE, 0.014); break;
    case 'qualm': s(q(0.03), w(0.1, 0.2), q(0.03), w(0.7, 1.2), 0.008, 0.06, 1, -0.05, 0.2, 0.18, 0.17, 0.16, ART.RAUCH, 0, 0.8); break;
    case 'abend': s(q(0.05), w(0.02, 0.14), q(0.05), w(0.5, 1), 0.004, 0.001, 1, -0.05, 2.4, 0.8, 0.45, 1, ART.SCHEIN); break;
    case 'gold': if (R() < 0.55) s(q(0.32), w(-0.1, 0.4), q(0.32), w(0.5, 1), w(0.0014, 0.0028), 0.001, 1.2, 1.1, 1.5, 0.95, 0.25, 1, ART.TROPFEN); else s(q(0.2), q(0.2), q(0.2), w(0.2, 0.5), w(0.005, 0.011), 0.002, 1, 0.2, 3.4, 2.1, 0.6, 1, ART.SCHEIN); break;
    case 'bonbon': { const f = BONBON[R() * 4 | 0]; s(q(0.24), q(0.24), q(0.24), w(0.3, 0.8), w(0.003, 0.009), 0.001, 1.6, 0.15, f[0], f[1], f[2], 1, ART.SCHEIN); break; }
    case 'nebel': s(q(0.05), q(0.05), q(0.05), w(0.5, 1), 0.012, w(0.035, 0.06), 1.5, -0.03, 0.42, 0.12, 0.6, 0.2, ART.RAUCH, 0, 1.2); break;
    case 'nebelstern': s(q(0.12), q(0.12), q(0.12), w(0.4, 0.9), w(0.003, 0.007), 0.001, 1.5, 0, 1.7, 0.5, 2.4, 1, ART.SCHEIN); break;
    case 'gift': s(q(0.03), w(0, 0.08), q(0.03), w(0.6, 1.1), 0.01, w(0.03, 0.05), 1, -0.04, 0.14, 0.5, 0.16, 0.18, ART.RAUCH, 0, 1); break;
    case 'gifttropfen': s(0, -0.05, 0, 0.6, 0.003, 0.0028, 0, 3.5, 0.15, 0.9, 0.2, 0.9, ART.TROPFEN, 0.01); break;
    case 'blasen': { const g = w(0.0014, 0.0045); s(q(0.05), w(0.08, 0.24), q(0.05), w(0.6, 1.4), g, g * 1.5, 0.8, -0.08, 0.35, 0.6, 0.9, 0.5, ART.TROPFEN); break; }
    case 'perlen': { const g = w(0.0016, 0.0042); s(q(0.012), w(0.03, 0.09), q(0.012), w(0.16, 0.34), g, g * 1.2, 0.5, 0, 0.75, 0.9, 1, 0.55, ART.TROPFEN); break; }
    case 'spritzer': s(q(0.16), w(0.02, 0.3), q(0.16), w(0.2, 0.4), w(0.0012, 0.0028), 0.001, 1, 4, 0.75, 0.88, 1, 0.8, ART.TROPFEN, 0.01); break;
    case 'neige': s(0, 0, 0, 0.5, 0.003, 0.0028, 0, 4, 0.8, 0.92, 1, 0.95, ART.TROPFEN, 0.012); break;
    case 'eis': s(q(0.5), w(-0.2, 0.4), q(0.5), w(0.3, 0.7), w(0.0012, 0.003), 0.0008, 2, 1.6, 0.9, 1.15, 1.4, 0.9, ART.SPLITTER, 0, 6); break;
    case 'hauch': s(q(0.06), w(0, 0.09), q(0.06), w(0.6, 1.1), 0.014, w(0.05, 0.08), 1.5, -0.02, 0.75, 0.85, 0.95, 0.16, ART.RAUCH, 0, 0.8); break;
    case 'rost': s(q(0.12), w(-0.05, 0.12), q(0.12), w(0.4, 0.7), w(0.0008, 0.002), 0.0008, 1, 3.5, 0.45, 0.17, 0.06, 0.9, ART.BROCKEN); break;
    case 'drache': s(q(0.09), w(-0.06, 0.08), q(0.06), w(0.3, 0.8), w(0.0025, 0.007), 0.001, 1.6, 0.05, 1.3, 2.3, 3.2, 1, ART.SCHEIN); break;
    case 'drachenatem': s(q(0.02), q(0.02), q(0.02), w(0.12, 0.26), 0.005, w(0.01, 0.018), 1, 0, 0.4, 0.62, 0.85, 0.3, ART.RAUCH, 0, 1); break;
    case 'drachenasche': s(q(0.06), w(0.03, 0.16), q(0.05), w(0.5, 1.1), w(0.002, 0.006), 0.0008, 1.2, -0.06, 1.1, 2, 2.8, 1, ART.SCHEIN); break;
    case 'yokai': s(q(0.08), w(0.03, 0.22), q(0.08), w(0.35, 0.8), w(0.005, 0.012), 0.001, 1.2, -0.2, ...(R() < 0.5 ? [2.6, 0.3, 0.2] : [0.7, 0.3, 2.8]), 1, ART.SCHEIN); break;
    case 'strom': case 'stromLauf': s(q(0.25), q(0.25), q(0.25), w(0.07, 0.16), w(0.014, 0.034), 0.012, 0, 0, 1.2, 3, 6, 1, R() < 0.5 ? ART.BLITZ : ART.SCHEIN); break;
  }
}
