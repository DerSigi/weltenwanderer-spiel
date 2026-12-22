// Fahrzeugkatalog: Maße, Sitze, Fahrwerte und Trefferkörper. Reine Daten, für Server und Browser.
// Fahrzeugkoordinaten: Ursprung am Boden (Boot: Wasserlinie) unter der Mitte, vorn = -Z, rechts = +X, oben = +Y, Meter.
//
// sitze: p = Mitte der Sitzfläche (Oberkante Polster), ya = Blickrichtung der Figur gegen die Fahrtrichtung,
//        art = Sitzpose (src/characters/sitzposen.js), schuss = darf schießen. Sitz 0 fährt.
//        Das Auge liegt 0,80 m über der Sitzfläche und 0,06 m davor.
// griffe: Handgelenke links/rechts am Lenker (Fahrer), dreh = Drehachse des Lenkrads bzw. Lenkers, fuss = Fußpunkte
// koerper: Stoßkapseln [x, z, Radius, Unterkante, Oberkante], boxen: Trefferkörper [Mitte x,y,z, halbe Maße x,y,z]
export const FAHRZEUGE = {
  auto: {
    name: 'Geländewagen „Wiesel“', kurz: 'Geländewagen', art: 'land', hp: 800,
    laenge: 4.2, breite: 1.9, hoehe: 1.95, radstand: 2.6, spur: 1.56, rad: 0.42, achsen: [-1.3, 1.3],
    vmax: 27, vrueck: 8, kraft: 8.5, bremse: 15, griff: 7.5, gleit: 1.7, quer: 11, lenkung: 0.58,
    sitze: [
      { p: [-0.42, 0.80, 0.08], ya: 0, art: 'lenkrad', name: 'Fahrer' }, { p: [0.42, 0.80, 0.08], ya: 0, art: 'sitz', schuss: true, name: 'Beifahrer' },
      { p: [-0.42, 0.90, 1.02], ya: 0, art: 'sitz', schuss: true, name: 'Hinten links' }, { p: [0.42, 0.90, 1.02], ya: 0, art: 'sitz', schuss: true, name: 'Hinten rechts' }],
    griffe: [[-0.60, 1.20, -0.38], [-0.24, 1.20, -0.38]], fuss: [[-0.52, 0.45, -0.62], [-0.32, 0.45, -0.62]],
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
};
export const FAHRZEUG_ARTEN = Object.keys(FAHRZEUGE);
