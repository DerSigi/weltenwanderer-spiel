// Fahrzeugkatalog: Maße, Sitze, Fahrwerte und Trefferkörper. Reine Daten, für Server und Browser.
// Fahrzeugkoordinaten: Ursprung am Boden (Boot: Wasserlinie) unter der Mitte, vorn = -Z, rechts = +X, oben = +Y, Meter.
//
// sitze: p = Mitte der Sitzfläche (Oberkante Polster), ya = Blickrichtung der Figur gegen die Fahrtrichtung,
//        art = Sitzpose (src/characters/sitzposen.js), schuss = darf schießen. Sitz 0 fährt.
//        Das Auge liegt 0,80 m über der Sitzfläche und 0,06 m davor.
// griffe: Handgelenke links/rechts am Lenker (Fahrer), dreh = Drehachse des Lenkrads bzw. Lenkers, fuss = Fußpunkte
// Sitze außerdem: waffe = Bordwaffe (BORDWAFFEN), dicht = unter Panzerung, von außen nicht zu treffen, turm = dreht mit dem Turm,
//        optik = Kamera am Zielgerät statt im Sitz. panzerung = Anteil des Schadens, der durchkommt, je Seite.
// koerper: Stoßkapseln [x, z, Radius, Unterkante, Oberkante], boxen: Trefferkörper [Mitte x,y,z, halbe Maße x,y,z]
export const FAHRZEUGE = {
  auto: {
    name: 'Geländewagen „Wiesel“', kurz: 'Geländewagen', art: 'land', hp: 800,
    laenge: 4.2, breite: 1.9, hoehe: 1.95, radstand: 2.6, spur: 1.56, rad: 0.42, achsen: [-1.3, 1.3],
    vmax: 27, vrueck: 8, kraft: 8.5, bremse: 15, griff: 7.5, gleit: 1.7, quer: 11, lenkung: 0.58,
    sitze: [
      { p: [-0.42, 0.80, 0.08], ya: 0, art: 'lenkrad', name: 'Fahrer' }, { p: [0.42, 0.80, 0.08], ya: 0, art: 'sitz', schuss: true, name: 'Beifahrer' },
      { p: [-0.42, 0.90, 1.02], ya: 0, art: 'sitz', schuss: true, name: 'Hinten links' }, { p: [0.42, 0.90, 1.02], ya: 0, art: 'sitz', schuss: true, name: 'Hinten rechts' }],
    griffe: [[-0.60, 1.20, -0.38], [-0.24, 1.20, -0.38]], fuss: [[-0.54, 0.66, -0.5], [-0.30, 0.66, -0.5]],
    lenkrad: { p: [-0.42, 1.18, -0.42], r: 0.19, neigung: 0.42 },
    koerper: [[0, -1.25, 0.9, 0.5, 1.9], [0, 0, 0.92, 0.5, 1.95], [0, 1.25, 0.9, 0.5, 1.9]],
    boxen: [[0, 0.78, -1.35, 0.9, 0.36, 0.75], [0, 0.68, 0.6, 0.92, 0.32, 1.25]],
  },
  motorrad: {
    name: 'Geländemaschine „Hornisse“', kurz: 'Motorrad', art: 'land', zwei: true, hp: 350,
    laenge: 2.2, breite: 0.8, hoehe: 1.2, radstand: 1.46, spur: 0, rad: 0.34, achsen: [-0.73, 0.73],
    vmax: 33, vrueck: 3, kraft: 11, bremse: 14, griff: 8, gleit: 2.2, quer: 12, lenkung: 0.5,
    sitze: [{ p: [0, 0.88, 0.14], ya: 0, art: 'motorrad', name: 'Fahrer' }, { p: [0, 0.94, 0.56], ya: 0, art: 'sozius', schuss: true, name: 'Sozius' }],
    griffe: [[-0.37, 1.10, -0.33], [0.37, 1.10, -0.33]], fuss: [[-0.2, 0.40, 0.12], [0.2, 0.40, 0.12]], fussSozius: [[-0.21, 0.48, 0.5], [0.21, 0.48, 0.5]],
    lenkrad: { p: [0, 1.02, -0.40], neigung: 0.45 },
    koerper: [[0, -0.6, 0.42, 0.45, 1.5], [0, 0.45, 0.42, 0.45, 1.7]],
    boxen: [[0, 0.62, 0, 0.18, 0.3, 0.6], [0, 0.34, -0.73, 0.07, 0.34, 0.34], [0, 0.34, 0.73, 0.09, 0.34, 0.34]],
  },
  boot: {
    name: 'Schlauchboot „Kormoran“', kurz: 'Boot', art: 'wasser', hp: 600,
    laenge: 6.2, breite: 2.4, hoehe: 1.7, tiefgang: 0.35, achsen: [-2.2, 2.2],
    vmax: 21, vrueck: 5, kraft: 6.5, bremse: 5, griff: 1.7, gleit: 0.7, quer: 9,
    sitze: [
      { p: [-0.42, 0.85, 0.62], ya: 0, art: 'lenkrad', name: 'Steuer' }, { p: [0.42, 0.85, 0.62], ya: 0, art: 'sitz', schuss: true, name: 'Beifahrer' },
      { p: [-0.42, 0.66, -1.05], ya: 0, art: 'sitz', schuss: true, name: 'Bug links' }, { p: [0.42, 0.66, -1.05], ya: 0, art: 'sitz', schuss: true, name: 'Bug rechts' }],
    griffe: [[-0.60, 1.26, 0.14], [-0.24, 1.26, 0.14]], fuss: [[-0.52, 0.32, 0.02], [-0.32, 0.32, 0.02]],
    lenkrad: { p: [-0.42, 1.24, 0.10], r: 0.18, neigung: 0.5 },
    koerper: [[0, -1.9, 0.9, 0.05, 1.3], [0, 0, 1.15, 0.05, 1.7], [0, 1.9, 1.15, 0.05, 1.5]],
    boxen: [[0, 0.3, 0, 1.2, 0.32, 2.8], [0, 0.75, 0.0, 0.8, 0.35, 0.12], [0, 0.7, 2.95, 0.25, 0.5, 0.3]],
  },
  heli: {
    name: 'Leichthubschrauber „Libelle“', kurz: 'Helikopter', art: 'luft', hp: 900,
    laenge: 9.4, breite: 1.9, hoehe: 3.1, achsen: [-1.2, 1.2], spur: 1.9,
    vmax: 40, vrueck: 12, kraft: 10, griff: 0.9, steigen: 9, sinken: 8, decke: 330,
    sitze: [
      { p: [-0.42, 1.08, -0.95], ya: 0, art: 'knueppel', name: 'Pilot' }, { p: [0.42, 1.08, -0.95], ya: 0, art: 'sitz', schuss: true, name: 'Kopilot' },
      { p: [-0.50, 1.05, 0.32], ya: Math.PI / 2, art: 'tuer', schuss: true, name: 'Tür links' }, { p: [0.50, 1.05, 0.32], ya: -Math.PI / 2, art: 'tuer', schuss: true, name: 'Tür rechts' }],
    griffe: [[-0.70, 1.22, -0.98], [-0.42, 1.34, -1.36]], fuss: [[-0.54, 0.78, -1.62], [-0.30, 0.78, -1.62]],
    rotor: { y: 3.0, r: 4.7 }, heckrotor: { p: [0.22, 2.0, 6.3], r: 0.8 },
    koerper: [[0, -1.1, 0.95, 0.5, 2.4], [0, 0.4, 0.95, 0.5, 2.7], [0, 3.0, 0.4, 1.4, 2.4], [0, 5.6, 0.5, 1.2, 2.8]],
    boxen: [[0, 0.72, -0.3, 0.9, 0.26, 1.7], [0, 2.5, 0.4, 0.65, 0.28, 1.1], [0, 1.95, 3.8, 0.2, 0.22, 2.5]],
  },
  // Kettenfahrzeug: dreht auf der Stelle, schiebt leichte Fahrzeuge weg. turm: Drehachse, rohr: Lager und Mündung im Turm
  panzer: {
    name: 'Kampfpanzer „Keiler“', kurz: 'Panzer', art: 'land', kette: true, schwer: true, hp: 1600,
    laenge: 6.5, breite: 3.4, hoehe: 2.4, radstand: 4.2, spur: 2.7, rad: 0.33, achsen: [-2.1, 2.1],
    vmax: 13, vrueck: 6, kraft: 4.5, bremse: 9, griff: 9, gleit: 5, dreh: 0.85,
    turm: { p: [0, 1.5, 0.1], dreh: 0.75, heben: 0.5, runter: -0.19, hoch: 0.42 }, rohr: { p: [0, 0.4, -1.5], l: 3.9 }, optik: [-0.62, 1.12, -0.45],
    panzerung: { vorn: 0.08, seite: 0.14, hinten: 0.3 },
    sitze: [
      { p: [0, 0.44, -1.05], ya: 0, art: 'lenkrad', name: 'Fahrer', waffe: 'kanone', dicht: true, optik: true },
      { p: [0.5, 2.05, 0.5], ya: 0, art: 'luke', name: 'Turm-MG', waffe: 'turmmg', turm: true, griffe: [[-0.13, 0.42, -0.36], [0.13, 0.42, -0.36]] },
      { p: [-1.3, 1.5, 2.55], ya: Math.PI / 2, art: 'tuer', schuss: true, name: 'Heck links' }, { p: [1.3, 1.5, 2.55], ya: -Math.PI / 2, art: 'tuer', schuss: true, name: 'Heck rechts' }],
    griffe: [[-0.2, 0.86, -1.5], [0.2, 0.86, -1.5]], fuss: [[-0.16, 0.62, -1.85], [0.16, 0.62, -1.85]], mg: [0, 0.42, -0.6], // Lager des Maschinengewehrs gegen den Sitz, läuft auf dem Lukenring mit dem Schützen um
    koerper: [[-0.8, -2.3, 0.9, 0.62, 1.9], [0.8, -2.3, 0.9, 0.62, 1.9], [-0.8, -0.75, 0.9, 0.62, 2.3], [0.8, -0.75, 0.9, 0.62, 2.3], [-0.8, 0.8, 0.9, 0.62, 2.3], [0.8, 0.8, 0.9, 0.62, 2.3], [-0.8, 2.35, 0.9, 0.62, 1.9], [0.8, 2.35, 0.9, 0.62, 1.9]],
    boxen: [[0, 0.8, 0, 1.7, 0.7, 3.2], [0, 1.88, 0.1, 1.3, 0.38, 1.6]],
  },
  // Senkrechtstarter: hebt ab wie ein Helikopter und geht mit Tempo in den Flug über, weil die Karten keine Startbahnen haben
  jet: {
    name: 'Jagdflugzeug „Habicht“', kurz: 'Jagdflugzeug', art: 'luft', jet: true, hp: 700,
    laenge: 11, breite: 7.6, hoehe: 3.5, achsen: [-3.1, 1.6], spur: 2.4,
    vmax: 85, vrueck: 7, kraft: 15, bremse: 13, steigen: 9, sinken: 7, decke: 330, wende: 0.95, nicken: 0.9,
    muendungen: [[-0.78, 1.28, -3.0], [0.78, 1.28, -3.0]],
    sitze: [{ p: [0, 1.5, -2.55], ya: 0, art: 'knueppel', name: 'Pilot', waffe: 'bordkanone' }],
    griffe: [[-0.33, 1.72, -2.86], [0.02, 1.8, -2.98]], fuss: [[-0.14, 1.22, -3.3], [0.14, 1.22, -3.3]],
    koerper: [[0, -4.4, 0.5, 0.75, 1.9], [0, -2.4, 0.85, 0.65, 2.4], [0, -0.4, 0.95, 0.65, 2.3], [0, 1.8, 1.1, 0.65, 2.2], [0, 4.0, 1.0, 0.7, 2.6], [-2.4, 2.0, 0.8, 1.0, 1.7], [2.4, 2.0, 0.8, 1.0, 1.7]],
    boxen: [[0, 1.3, -3.2, 0.5, 0.42, 2.2], [0, 1.4, 1.4, 1.0, 0.55, 3.4], [0, 1.45, 1.9, 3.7, 0.12, 1.3], [-0.95, 2.6, 4.3, 0.12, 0.8, 0.7], [0.95, 2.6, 4.3, 0.12, 0.8, 0.7]],
  },
};
/** Bordwaffen. takt = Sekunden je Schuss, dmg = gegen Personen, fz = gegen Fahrzeuge (vor der Panzerung), mun = Vorrat je Fahrzeug (fehlt: unbegrenzt),
 *  dauer = Sekunden Dauerfeuer bis zum Überhitzen, fall = Granate fliegt ballistisch und rechnet der Server. sound = Klang wie eine Handwaffe. */
export const BORDWAFFEN = {
  kanone: { name: 'Panzerkanone', takt: 4.5, mun: 24, fall: 9.8, v: 180, range: 700, dmg: 110, direkt: 260, radius: 6.5, fz: 900, zoom: 2.6, sound: 'sniper' },
  turmmg: { name: 'Turm-MG', takt: 0.1, dauer: 5, spread: 0.9, range: 240, dmg: 16, fz: 16, zoom: 1.5, sound: 'lmg' },
  bordkanone: { name: 'Bordkanonen', takt: 0.07, dauer: 3.2, mun: 420, spread: 0.45, range: 600, dmg: 22, fz: 36, durch: 2.5, zoom: 1.7, sound: 'lmg' }, // durch: Panzerung schützt schlechter
};
export const FAHRZEUG_ARTEN = Object.keys(FAHRZEUGE);
/** Stehen nicht in Runden Battle Royale (Torbens Wunsch, #217), sind aber fertig und überall sonst einsetzbar. Leere Liste = wieder dabei. */
export const NICHT_IM_ROYALE = ['panzer', 'jet'];
