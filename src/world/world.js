// Baut die gesamte Spielwelt (Gelände, Orte, Vegetation, Himmel) in eine Szene.
import * as THREE from 'three';
import { toon, palette, mesh } from './materials.js';
import { makeRng, makeNoise2D, fbm } from './noise.js';
import { createTerrain, heightAt, addPad, ROADS, roadDist, pads, WORLD_SIZE, WATER_LEVEL, setMap, extraMap, gestein, lobbyPoiIndex, MAP_ID } from './terrain.js';
import * as village from '../buildings/village.js';
import * as outpost from '../buildings/outpost.js';
import * as ruins from '../buildings/ruins.js';
import * as farm from '../buildings/farm.js';
import * as L from '../buildings/landmarks.js';
import * as nature from '../nature/nature.js';
import { bodenTextur, createGras } from './gras.js';
import { createWasser, createUmland } from './wasser.js';
import { stimmung } from '../render/stimmung.js';
import { wind } from '../nature/laub.js';
import { baueStadt } from './stadt.js';
import { Nahverkehr } from './nahverkehr.js';
import { Geraete } from './geraete.js';
import { Tueren } from './tueren.js';
import { sammleInteraktives, inSchneise, PFOSTEN } from './interaktiv.js';
import { kistenListe } from './kisten.js';

// Pflanzenmenge je Karte (Faktor auf die Anzahl der Lindenau-Insel; fehlend = 1).
const VEGETATION = {
  fjord: { oak: 0.2, birch: 0.7, pine: 1.7, pineMin: 6, bush: 0.7, rock: 1.5, flowers: 0.35, grass: 0.6 },
  mesa: { oak: 0.04, birch: 0, pine: 0.04, bush: 0.45, rock: 2.2, rockSmall: 1.6, flowers: 0.12, grass: 0.22 },
  stadt: { oak: 0.34, birch: 0.25, pine: 0.02, bush: 0.3, rock: 0.02, rockSmall: 0.05, flowers: 0.12, grass: 0.8 },
  calvarienberg: { oak: 5, birch: 2.5, pine: 1.2, pineMin: 0, bush: 1, rock: 0.2, rockSmall: 0.4, flowers: 1, grass: 1 },
  delta: { oak: 1.5, birch: 0.5, pine: 0.08, bush: 1.7, rock: 0.5, flowers: 1.1, grass: 1.1 },
};

/**
 * Baut die Welt der Karte `map` (Standard: Lindenau-Insel) in eine eigene Gruppe unter `target`.
 * dispose() entfernt sie wieder, damit eine andere Karte gebaut werden kann.
 */
/** Detailweite aus den Grafikeinstellungen (1 = Standard), setzt main.js */
export const detailweite = { wert: 1 };
export function buildWorld(target, { lowDetail = false, collisionOnly = false, map } = {}) {
setMap(map);
const EX = extraMap(), fels = gestein();
const scene = new THREE.Group(); scene.name = 'Welt ' + MAP_ID; target.add(scene);
// ---------- Orte & Gebäude ----------
ROADS.length=0; pads.length=0;
const ctxFor = (seed) => ({ THREE, toon, palette, mesh, rng: makeRng(seed), saat: seed, nurKollision: collisionOnly, gestein: fels }); // nurKollision: Server baut ohne Zierde
const animated = [];
const POIS = []; const placed = []; const colliders = []; // Geometrien in Weltkoordinaten
let seed = 100, stadt = null;

function place(fn, x, z, { rot = 0, face = null, y = null, pad = true, scale = 1, poi = null } = {}) {
  const g = fn(ctxFor(seed++));
  const fp = (g.userData.footprint || 0) * scale;
  if (pad && fp > 0) addPad(x, z, fp + 1, y ?? undefined);
  if (face) rot = Math.atan2(face[0] - x, face[1] - z);
  g.position.set(x, y ?? heightAt(x, z), z);
  g.rotation.y = rot; g.scale.setScalar(scale);
  g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  scene.add(g); placed.push(g);
  if (g.userData.update) animated.push(g.userData.update);
  if (poi) POIS.push({ name: poi, x, z, kind: g.userData.name });
  return g;
}

if (!EX) {
// Wege (vor dem Gelände, damit sie eingefärbt werden)
ROADS.push(
  [[40, 430], [70, 330], [120, 220], [150, 150]],
  [[150, 95], [185, 50], [240, 40], [285, -15], [298, -48]],
  [[150, 95], [140, 20], [127, -70]],
  [[103, -99], [40, -135], [-50, -120], [-120, -112]],
  [[-150, -130], [-200, -160], [-245, -190]],
  [[185, 50], [260, 120], [330, 220]],
);

addPad(40, 430, 8); // Startpunkt frei halten
// Gelände-Flächen für Dorf, Hof, Ruine vorab einebnen
const V = { x: 150, z: 120 }; addPad(V.x, V.z, 62);
const F = { x: -140, z: -115 }; addPad(F.x, F.z, 58);

// Dorf „Lindenau“
const vh = heightAt(V.x, V.z);
place(village.buildWell, V.x, V.z, { pad: false, poi: 'Lindenau' });
place(village.buildInn, V.x, V.z - 26, { pad: false });
for (const [x, z] of [[-30, -8], [30, -6], [-24, 26], [26, 28], [-44, 18], [46, 16], [0, 44], [-14, -46], [20, -46]])
  place(village.buildCottage, V.x + x, V.z + z, { face: [V.x, V.z], pad: false });
place(village.buildMarketStall, V.x - 9, V.z + 10, { face: [V.x, V.z], pad: false });
place(village.buildMarketStall, V.x + 10, V.z + 11, { face: [V.x, V.z], pad: false });
place(village.buildMarketStall, V.x + 12, V.z - 9, { face: [V.x, V.z], pad: false });

// Bauernhof „Mühlengrund“
place(farm.buildWindmill, F.x + 38, F.z - 30, { pad: false, face: [F.x, F.z], poi: 'Mühlengrund' });
place(farm.buildBarn, F.x - 22, F.z + 18, { pad: false, face: [F.x, F.z + 40] });
place(farm.buildStable, F.x - 26, F.z - 30, { pad: false, face: [F.x, F.z] });
place(farm.buildFieldPlot, F.x + 20, F.z + 16, { pad: false, rot: 0.1 });
place(farm.buildFieldPlot, F.x + 22, F.z + 34, { pad: false, rot: 0.1 });
place(village.buildCottage, F.x + 4, F.z - 4, { pad: false, face: [F.x + 20, F.z + 30] });

// Außenposten „Falkenwacht“
place(outpost.buildWatchtower, 300, -58, { face: [150, 120], poi: 'Falkenwacht' });
place(outpost.buildCampfire, 282, -32, { face: [300, -58] });
place(outpost.buildGate, 240, 40, { rot: Math.atan2(55, -10) });
place(outpost.buildCampfire, -300, 280, { face: [-380, 380], poi: 'Seelager' });

// Brücke über den Fluss
{
  const cx = 115, cz = -85; const ax = Math.cos(-0.885), az = -Math.sin(-0.885);
  const len = 24 * 1.5 / 2 + 3, bankH = 3.2;
  // Ufer bis unter die Brückenköpfe einebnen, sonst ragt der Osthang durch die Planken (Bewuchs behält seinen Abstand)
  for (const s of [1, -1]) { addPad(cx + s * ax * len, cz + s * az * len, 11, bankH); pads.at(-1).bewuchs = 5; }
  const b = place(outpost.buildBridge, cx, cz, { y: bankH, rot: -0.885, pad: false, poi: 'Flussbrücke' });
  b.scale.set(1.5, 1, 1.1);
}

// Ruinen der Stufenerbauer
place(ruins.buildTempleRuin, -262, -212, { face: [-150, -120], poi: 'Tempel der Stufenerbauer' });
place(ruins.buildArch, -228, -180, { face: [-150, -120] });
place(ruins.buildArch, -310, -258, { rot: 0.6 });
place(ruins.buildStatue, -236, -194, { face: [-150, -120] });
place(ruins.buildStatue, -246, -178, { face: [-150, -120] });
place(ruins.buildMonolith, 60, -385, { poi: 'Gipfelmonolith' });
place(ruins.buildMonolith, -430, 60, { poi: 'Westmonolith' });
place(ruins.buildMonolith, 340, 270, { poi: 'Wiesenmonolith' });
place(ruins.buildArch, 320, 250, { rot: 1.2 });
place(ruins.buildStatue, -60, 250, { face: [40, 430] });

// Kleine Plätze mit festem Zentrum. Nur ein gemeinsames Plateau pro Ort,
// sodass sich benachbarte Fundamente nicht gegenseitig verschieben.
function hamlet(name,x,z,r,layout) {
  const y=addPad(x,z,r);
  for (const [model,dx,dz,rot] of layout) {
    place(model,x+dx,z+dz,{y,pad:false,rot,face:rot==null?[x,z]:null});
  }
  POIS.push({name,x,z,kind:'Siedlung'});
}
const house=village.buildCottage, stall=village.buildMarketStall;
const watch=outpost.buildWatchtower, camp=outpost.buildCampfire;
hamlet('Nordpass',30,-330,34,[
  [watch,-17,-10],[house,13,-13],[farm.buildBarn,19,10],[camp,-5,9],[stall,-16,10]
]);
hamlet('Weidenmarkt',-60,30,39,[
  [village.buildInn,-4,-20],[village.buildWell,0,0,0],[house,-23,-1],
  [stall,-9,10],[stall,8,7],[house,21,-10],[house,15,20]
]);
hamlet('Küstenhof',390,120,41,[
  [farm.buildWindmill,19,-18],[farm.buildStable,-17,-12],[farm.buildFieldPlot,-18,14,.12],
  [farm.buildBarn,19,12],[house,1,25]
]);
hamlet('Westwacht',-420,-60,32,[
  [watch,-16,-11],[outpost.buildGate,0,19,0],[camp,5,-2],[house,15,-14],[house,-17,5]
]);
hamlet('Südhang',210,390,34,[
  [house,-17,9],[house,17,11],[farm.buildBarn,2,-16],[stall,15,-6],[village.buildWell,-4,1,0]
]);
hamlet('Steinbruch',-330,120,28,[
  [ruins.buildArch,-10,2,.52],[ruins.buildStatue,-3,-12],[camp,12,4],[house,3,16]
]);
// Trainingshof am Südrand, freie Sicht auf die Zielpuppen in der Mitte.
hamlet('Flugfeld',40,418,38,[
  [watch,-25,9],[house,25,11],[stall,13,22],[stall,-12,22],[camp,0,26]
]);
// Neue Orte (Issue #9) auf bisher leeren Flächen. Positionen in Polarform um das
// Ortszentrum: Winkel in Grad (0 = +z/Süden, 90 = +x/Osten) und Abstand in Metern.
// Gebäude stehen außen und blicken mit der Tür (+Z) zur Mitte, Deckungen (Mauern,
// Holz- und Frachtstapel) liegen weiter innen auf den Winkeln zwischen den Gebäuden,
// damit kein Eingang versperrt wird.
const at=(model,deg,r,rot)=>[model,Math.sin(deg*Math.PI/180)*r,Math.cos(deg*Math.PI/180)*r,rot];
const wall=L.buildStoneWall, logs=L.buildLogPile, crates=L.buildCrateStack, shed=L.buildShed;
const NEW_PLACES=[
  ['Gischtfeuer',490,-95,34,[
    at(L.buildLighthouse,90,17),at(house,200,19),at(shed,300,18),at(shed,20,18),
    at(crates,145,9),at(wall,250,9),at(logs,340,8),at(wall,55,10)]],
  ['Erzhalde',420,-300,36,[
    at(L.buildMineEntrance,180,18),at(watch,70,20),at(house,30,21),at(shed,295,18),
    at(logs,240,9),at(crates,120,9),at(wall,0,9),at(crates,340,13)]],
  ['Sonnenkoppel',440,380,40,[
    at(farm.buildStable,200,20),at(L.buildWaterTower,100,16),at(farm.buildBarn,300,22),
    at(farm.buildFieldPlot,40,22,.3),at(house,140,22),
    at(wall,250,9),at(crates,125,8),at(logs,0,9),at(wall,55,7)]],
  ['Salzsiederei',320,470,34,[
    at(house,150,18),at(house,210,18),at(shed,270,17),at(shed,90,17),at(stall,30,16),
    at(village.buildWell,0,0,0),at(wall,180,9),at(crates,240,9),at(wall,60,9),at(logs,330,10)]],
  ['Kapellenhain',60,170,34,[
    at(L.buildChapel,180,16),at(house,100,18),at(house,260,18),at(ruins.buildStatue,40,13),
    at(ruins.buildStatue,320,13),at(village.buildWell,0,0,0),at(wall,140,9),at(wall,220,9),at(crates,0,14)]],
  ['Spanholz',-220,60,34,[
    at(shed,0,17),at(shed,120,17),at(house,240,18),at(watch,180,18),
    at(logs,60,9),at(logs,300,9),at(logs,210,8),at(logs,150,9),at(crates,30,12)]],
  ['Rabenschanze',-400,-290,36,[
    at(watch,180,17),at(outpost.buildGate,90,22),at(house,270,18),at(shed,330,18),at(stall,30,17),
    at(wall,0,27),at(wall,45,27),at(wall,135,27),at(wall,225,27),at(wall,315,27),
    at(crates,225,8),at(logs,60,7),at(wall,135,9)]],
  ['Abendfeuer',-500,200,32,[
    at(L.buildLighthouse,270,16),at(house,30,17),at(house,150,17),at(shed,330,17),at(shed,210,17),
    at(wall,90,9),at(crates,0,8),at(wall,180,8)]],
  ['Birkenfurt',260,-160,34,[
    at(village.buildInn,180,16),at(house,90,19),at(house,270,19),at(shed,20,18),at(stall,330,16),
    at(logs,225,9),at(crates,135,9),at(crates,305,8)]],
  ['Wollgrund',-160,480,38,[
    at(farm.buildStable,0,20),at(house,180,18),at(L.buildWaterTower,100,17),at(shed,260,18),
    at(wall,45,11),at(wall,315,11),at(crates,140,9),at(logs,220,9)]],
  ['Ginsterhof',130,500,38,[
    at(farm.buildWindmill,180,20),at(farm.buildBarn,60,20),at(farm.buildFieldPlot,300,20,.2),at(house,0,20),
    at(crates,120,9),at(wall,240,9),at(logs,330,9)]],
  ['Hohlacker',260,200,38,[
    at(L.buildWaterTower,0,0,.4),at(farm.buildBarn,200,22),at(farm.buildFieldPlot,60,22,-.2),
    at(farm.buildFieldPlot,120,22,.15),at(house,300,20),at(shed,0,20),
    at(wall,160,10),at(crates,250,10),at(logs,30,10)]],
  ['Mondsteinkreis',-370,-180,34,[
    at(ruins.buildMonolith,0,17),at(ruins.buildMonolith,120,17),at(ruins.buildMonolith,240,17),
    at(ruins.buildStatue,60,14),at(ruins.buildStatue,180,14),at(ruins.buildStatue,300,14),
    at(ruins.buildArch,0,0,.3),at(crates,90,8),at(wall,210,9),at(wall,330,9)]],
  ['Lerchenhang',-80,330,32,[
    at(house,0,17),at(house,120,17),at(house,240,17),at(stall,60,13),at(stall,180,13),
    at(village.buildWell,0,0,0),at(crates,300,9),at(wall,90,8)]],
];
for (const [name,x,z,r,layout] of NEW_PLACES) hamlet(name,x,z,r,layout);
ROADS.push(
  [[30,-330],[0,-248],[-60,-150],[-60,30],[-106,72],[-140,-112]],
  [[-420,-60],[-330,-120],[-262,-212]],
  [[-420,-60],[-396,45],[-330,120]],
  [[390,120],[334,165],[260,120]],
  [[210,390],[167,337],[120,220]],
  [[60,170],[105,150],[150,120]],
  [[260,200],[262,150],[260,120]],
  [[-220,60],[-160,58],[-106,72]],
  [[260,-160],[255,-60],[285,-15]],
  [[130,500],[80,455],[40,418]],
  [[-80,330],[-70,280],[-60,250]]
);
} else if (EX.stadt) {
  // Stadtkarte: Straßen, Häuser und Objekte aus dem Plan (src/world/stadt.js)
  stadt = baueStadt(scene, EX, { ctxFor, collisionOnly }); colliders.push(...stadt.colliders);
  for (const [name, x, z] of EX.pois) POIS.push({ name, x, z, kind: 'Viertel' });
} else {
  // Zusatzkarte: Wege aus world.roads, Gebäude auf den 25-m-Bauplätzen der Orte.
  // Gebäude stehen außen (Tür zur Ortsmitte), Deckungen innen; Wegrichtungen bleiben frei.
  const lobbyIdx = lobbyPoiIndex(EX);
  for (const [a, b] of EX.roads) ROADS.push([[EX.pois[a][1], EX.pois[a][2]], [EX.pois[b][1], EX.pois[b][2]]]);
  const H = village.buildCottage, S = L.buildShed, M = village.buildMarketStall, T = outpost.buildWatchtower;
  const BIG = [
    [village.buildInn, H, S], [H, H, T, M], [farm.buildBarn, H, L.buildWaterTower], [S, S, H, M],
    [L.buildChapel, H, H], [L.buildMineEntrance, T, S], [L.buildLighthouse, S, H], [farm.buildWindmill, H, S],
  ];
  const SMALL = [[L.buildCrateStack, L.buildLogPile], [L.buildStoneWall, L.buildCrateStack], [L.buildLogPile, L.buildStoneWall], [L.buildCrateStack, L.buildLogPile, L.buildStoneWall]];
  const THEME = { fjord: [6, 2, 0, 5, 3, 1, 7, 4], mesa: [5, 1, 2, 3, 0, 4, 7, 6], delta: [3, 7, 0, 4, 1, 2, 6, 5] }[EX.id] || [0, 1, 2, 3, 4, 5, 6, 7];
  const angDist = (a, b) => Math.abs(((a - b) % 360 + 540) % 360 - 180);
  EX.pois.forEach(([name, x, z], i) => {
    const y = addPad(x, z, 24), lobby = i === lobbyIdx;
    // Richtungen der Wege, die hier beginnen (Grad, 0 = +z/Süden, 90 = +x/Osten)
    const blocked = EX.roads.flatMap(([a, b]) => a === i ? [b] : b === i ? [a] : [])
      .map(j => [Math.atan2(EX.pois[j][1] - x, EX.pois[j][2] - z) * 180 / Math.PI, 28]);
    if (lobby) blocked.push([180, 62]); // Norden frei für die Übungspuppen
    const big = lobby ? [T, H, M] : BIG[THEME[i % THEME.length]], small = lobby ? [] : SMALL[i % SMALL.length];
    const put = (models, r, sep, start) => {
      const used = [];
      for (const model of models) for (let k = 0; k < 24; k++) {
        const d = start + k * 15;
        if (blocked.some(([b, g]) => angDist(d, b) < g) || used.some(u => angDist(u, d) < sep)) continue;
        used.push(d); const a = d * Math.PI / 180;
        place(model, x + Math.sin(a) * r, z + Math.cos(a) * r, { y, pad: false, face: [x, z] }); break;
      }
      return used;
    };
    // Deckungen nicht vor die Türen der Gebäude stellen
    for (const d of put(big, lobby ? 20 : 16, 62, (i * 67) % 360)) blocked.push([d, 26]);
    put(small, 8.5, 70, (i * 67 + 40) % 360);
    POIS.push({ name, x, z, kind: lobby ? 'Übungsplatz' : 'Siedlung' });
  });
}

// ---------- Türen, Winden, Seilrutschen, Glocken (Modelle: game/interaktivClient.js) ----------
const interaktiv = sammleInteraktives(placed, POIS, heightAt, (x, z) => roadDist(x, z) > 4 && !placed.some(o => Math.hypot(o.position.x - x, o.position.z - z) < (o.userData.footprint || 0) + 5));
if (stadt) interaktiv.winden.push(...stadt.winden); // Kräne und Leuchtturm der Stadtkarte
if (stadt) interaktiv.tueren = new Tueren(stadt.tueren); // Stadtkarten: Türen aller Häuser
const verkehr = stadt && EX.verkehr ? new Nahverkehr(EX.verkehr, ctxFor) : null; colliders.verkehr = verkehr; // fahrende Bahn, Fähre, Aufzüge
const geraete = stadt?.geraete.length ? new Geraete(stadt.geraete) : null; colliders.geraete = geraete; // Lichtschalter, Automaten, Radios
colliders.tueren = interaktiv.tueren; colliders.glocken = interaktiv.glocken; // Collision übernimmt die beweglichen Blätter von hier
{ // feste Teile: Motorkästen der Winden und Pfosten der unteren Seilböcke
  const klotz = (w, h, d, x, y, z, ry, surf) => { const g = new THREE.BoxGeometry(w, h, d).rotateY(ry).translate(x, y + h / 2, z).toNonIndexed(); g.userData.oberflaeche = surf; colliders.push(g); };
  for (const w of interaktiv.winden) klotz(0.8, 0.95, 0.6, w.oben[0] + w.dx * 1.15, w.fuss - 0.1, w.oben[2] + w.dz * 1.15, Math.atan2(w.dx, w.dz), 'metall');
  for (const s of interaktiv.rutschen) for (const q of [-1, 1]) klotz(0.18, PFOSTEN + 0.4, 0.18, s.b[0] + s.dz * q * 0.95, s.b[1] - PFOSTEN - 0.3, s.b[2] - s.dx * q * 0.95, Math.atan2(s.dx, s.dz), 'holz');
}

// ---------- Gelände & Wasser ----------
const terrain = createTerrain(collisionOnly ? 384 : lowDetail ? 640 : 1024, collisionOnly);
scene.add(terrain);

// Wasser: durchsichtig am Ufer, spiegelt Landschaft und Himmel, Wellen und Schaum (src/world/wasser.js)
const boden = collisionOnly ? null : bodenTextur(terrain, placed, pads);
const STIMMUNG = stimmung(MAP_ID);
const water = collisionOnly ? new THREE.Mesh(new THREE.PlaneGeometry(8000, 8000)) : STIMMUNG.umland ? createUmland(STIMMUNG.umland) : createWasser(boden, STIMMUNG.wasser);
water.rotation.x = -Math.PI / 2; water.position.y = WATER_LEVEL; water.receiveShadow = true;
if (!collisionOnly) animated.push((t) => { water.userData.zeit?.(t); });
const gras = collisionOnly ? null : createGras(boden, VEGETATION[EX?.id]?.grass ?? 1);
if (gras) scene.add(gras);
scene.add(water);

// ---------- Vegetation (instanziert) ----------
const vn = makeNoise2D(77), vn2 = makeNoise2D(91);
const slopeAt = (x, z) => { const e = 1.5; return Math.hypot(heightAt(x + e, z) - heightAt(x - e, z), heightAt(x, z + e) - heightAt(x, z - e)) / (2 * e); };
const nearPad = (x, z, extra) => pads.some(p => Math.hypot(x - p.x, z - p.z) < (p.bewuchs ?? p.r) + extra);

// Pro Variante zwei Instanzpuffer statt eines eigenen LOD-Objekts je Pflanze.
// Nicht sichtbare Fernmodelle ausblenden. Im Nahbereich bleiben auch
// Schattenwerfer hinter der Kamera erhalten. Der Rand puffert kleine Drehungen.
const viewFrustum = new THREE.Frustum(), viewProj = new THREE.Matrix4();
const bounds = new THREE.Sphere(), lastRotation = new THREE.Quaternion();
let lastFov = 0, lastDetail = 1;
const vegetation = [];
const lastEye = new THREE.Vector3(Infinity,0,0);
// Zierde und Ziegel-/Steinlagen der Gebäude nur in der Nähe zeichnen (dahinter liegen glatte Flächen gleicher Farbe).
const nahTeile = collisionOnly ? [] : placed.map(g => { const l = []; g.traverse(o => { if (o.userData.fein || o.userData.optik && o.geometry.attributes.zusatz) l.push(o); }); return { x: g.position.x, z: g.position.z, l }; }).filter(b => b.l.length);
const beforeRender = target.onBeforeRender;
const onRender = target.onBeforeRender = function(renderer, current, camera, ...args) {
  beforeRender.call(this, renderer, current, camera, ...args);
  if (camera.userData.umgebung) { if (stadt && lastEye.x === Infinity) stadt.inst.aktualisieren(camera.position, null); return; } // Aufnahme der Umgebungskarte: Pflanzen nicht umsortieren
  const eye = camera.position;
  const moved = lastEye.distanceToSquared(eye) >= 16 || lastDetail !== detailweite.wert, D = lastDetail = detailweite.wert, D2 = D * D;
  if (!moved && !stadt?.inst.neu && lastRotation.angleTo(camera.quaternion)<.055 && Math.abs(lastFov-camera.fov)<2) return;
  if (moved) { lastEye.copy(eye); for (const b of nahTeile) { const d = Math.hypot(b.x - eye.x, b.z - eye.z); for (const o of b.l) o.visible = d < (o.userData.fein ? 125 : 95) * D; } }
  lastRotation.copy(camera.quaternion);
  lastFov=camera.fov;
  viewFrustum.setFromProjectionMatrix(viewProj.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
  stadt?.inst.aktualisieren(eye, viewFrustum, Math.min(1, Math.tan(camera.fov * Math.PI / 360) / 0.7), D);
  for (const { matrices, near, far, cutoff, limit } of vegetation) {
    if (!moved && limit<=48**2) continue;
    let n=0, f=0;
    for (const matrix of matrices) {
      const m = matrix.elements;
      const distance2 = (m[12]-eye.x)**2 + (m[13]-eye.y)**2 + (m[14]-eye.z)**2;
      if(distance2>limit*Math.max(1,D2)) continue; // früher ausblenden gibt es nicht, sonst fehlte Deckung
      if(distance2>100**2) {
        bounds.center.set(m[12],m[13],m[14]);
        bounds.radius=27+.09*Math.sqrt(distance2);
        if (!viewFrustum.intersectsSphere(bounds)) continue;
      }
      const close = distance2 < cutoff*D2;
      const index = close ? n++ : f++;
      for (const im of close ? near : far) im.setMatrixAt(index, matrix);
    }
    for (const batch of [near, far]) for (const im of batch) {
      im.count = batch === near ? n : f;
      im.visible = im.count > 0;
      im.instanceMatrix.clearUpdateRanges();
      if (im.count) {
        im.instanceMatrix.addUpdateRange(0,im.count*16);
        im.instanceMatrix.needsUpdate = true;
      }
    }
  }
};

const VEG = (EX && VEGETATION[EX.id]) || {}, AREA = (WORLD_SIZE / 1600) ** 2;
const veg = (key, n) => Math.round(n * (VEG[key] ?? 1) * AREA);
function scatter(fn, variants, count, accept, { tilt = 0, minS = 0.8, maxS = 1.25, padGap = 4, roadGap = 4, collide = null, trunkR = 0.3, trunkH = 4 } = {}) {
  const rng = makeRng(seed++);
  if (EX && roadGap >= 4) roadGap = Math.max(roadGap, 8); // Dämme (10 m Fahrbahn) frei halten
  if (collisionOnly && !collide) return;
  const protos = Array.from({ length: variants }, (_, i) => fn(ctxFor(1000 + seed * 7 + i)));
  const tiny = fn === nature.buildFlowers;
  const distant = tiny ? [] : protos.map((_,i) => fn({ ...ctxFor(1000 + seed * 7 + i), far:true }));
  const mats = protos.map(() => []);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), s = new THREE.Vector3(), p = new THREE.Vector3();
  let tries = 0;
  while (mats.reduce((a, b) => a + b.length, 0) < count && tries++ < count * 30) {
    const x = (rng() - 0.5) * WORLD_SIZE * 0.95, z = (rng() - 0.5) * WORLD_SIZE * 0.95;
    const h = heightAt(x, z);
    if (h < 1.8) continue;
    if (EX?.frei ? !EX.frei(x, z, padGap > 8 ? 2 : 0.5) : !accept(x, z, h, rng)) continue; // Stadt: nur auf der Wiese im Park
    if (roadGap && roadDist(x, z) < roadGap) continue;
    if (nearPad(x, z, padGap)) continue;
    const sc = minS + rng() * (maxS - minS);
    e.set((rng() - 0.5) * tilt, rng() * Math.PI * 2, (rng() - 0.5) * tilt);
    m4.compose(p.set(x, h, z), q.setFromEuler(e), s.set(sc, sc, sc));
    const vi = Math.floor(rng() * variants); if (collide && inSchneise(interaktiv.rutschen, x, z)) continue;
    mats[vi].push(m4.clone());
    if (collide === 'trunk') { const c = new THREE.CylinderGeometry(trunkR * sc, trunkR * sc * 1.2, trunkH * sc, 7, 1, true); c.translate(x, h + trunkH * sc / 2 - 0.3, z); c.userData.oberflaeche = 'rinde'; colliders.push(c); }
    else if (collide === 'mesh') distant[vi].children.forEach(ch => { if (ch.isMesh) colliders.push(ch.geometry.clone().applyMatrix4(m4)); });
  }
  if (collisionOnly) return;
  protos.forEach((g, i) => {
    const matrices = mats[i];
    if (!matrices.length) return;
    const batch = model => model.children.map(child => {
      const im = new THREE.InstancedMesh(child.geometry, child.material, matrices.length);
      im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      im.castShadow = child.castShadow;
      im.receiveShadow = child.receiveShadow;
      // Gesamtgrenze aller möglichen Positionen bleibt beim Umsortieren gültig.
      matrices.forEach((m, j) => im.setMatrixAt(j, m));
      im.computeBoundingSphere();
      scene.add(im);
      return im;
    });
    const range = tiny ? 48 : collide === 'trunk' ? 86 : 51;
    vegetation.push({ matrices, near:batch(g), far:tiny ? [] : batch(distant[i]), cutoff:range**2, limit:(tiny ? range : collide ? 670 : 240)**2 });
  });
}
const forest = (x, z) => fbm(vn, x / 260, z / 260, 3);
const pineMin = VEG.pineMin ?? 35;
scatter(nature.buildOakTree, 3, veg('oak', 1400), (x, z, h, r) => h < 110 && slopeAt(x, z) < 0.6 && (forest(x, z) > 0.12 || r() < 0.08), { padGap: 12, collide: 'trunk', trunkR: 0.32, trunkH: 4 });
scatter(nature.buildBirchTree, 2, veg('birch', 600), (x, z, h, r) => h < 90 && slopeAt(x, z) < 0.6 && forest(x, z) > 0.0 && forest(x, z) < 0.25, { padGap: 12, collide: 'trunk', trunkR: 0.17, trunkH: 5 });
scatter(nature.buildPineTree, 3, veg('pine', 2600), (x, z, h, r) => h > pineMin && h < 150 && slopeAt(x, z) < 0.85 && (fbm(vn2, x / 200, z / 200, 3) > -0.05 || h > 70), { padGap: 16, maxS: 1.4, collide: 'trunk', trunkR: 0.3, trunkH: 4 });
scatter(nature.buildBush, 2, veg('bush', 1300), (x, z, h) => h < 120 && slopeAt(x, z) < 0.7, { padGap: 2 });
scatter(nature.buildRockLarge, 3, veg('rock', 600), (x, z, h) => slopeAt(x, z) > 0.25 || h > 60 || fbm(vn2, x / 90, z / 90, 2) > 0.35, { tilt: 0.6, minS: 0.6, maxS: 2.2, roadGap: 6, collide: 'mesh' });
scatter(nature.buildRockSmall, 2, veg('rockSmall', 1600), () => true, { tilt: 0.8, minS: 0.6, maxS: 1.8, padGap: 1, roadGap: 2.5 });
scatter(nature.buildFlowers, 3, veg('flowers', 2500), (x, z, h) => h < 80 && slopeAt(x, z) < 0.4 && fbm(vn, x / 70, z / 70, 2) > 0.1, { padGap: 0, roadGap: 2 });

const clouds = new THREE.Group();
scene.add(clouds);


  // Kollisionsgeometrie der Gebäude sammeln
  for (const g of placed) {
    g.updateMatrixWorld(true);
    g.traverse(o => { if (o.isMesh && !o.userData.optik && !(o.material && o.material.emissive && o.material.emissive.getHex() !== 0)) { const c = o.geometry.clone().applyMatrix4(o.matrixWorld); c.userData = { oberflaeche: o.userData.oberflaeche || o.material?.userData?.surf }; colliders.push(c); } });
  }
  function dispose() {
    target.remove(scene);
    if (target.onBeforeRender === onRender) target.onBeforeRender = beforeRender;
    scene.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.isInstancedMesh) o.dispose(); }); // auch die Instanzpuffer, sonst bleiben sie je Kartenwechsel im Grafikspeicher
    boden?.dispose();
  }
  animated.push((t) => { wind.value = t; });
  // Diese Dinge erscheinen in Spiegelungen der Umgebungskarte
  for (const g of [terrain, water, ...placed]) g.traverse(o => o.layers.enable(1));
  colliders.interaktiv = interaktiv; colliders.kisten = (col) => kistenListe({ placed, POIS, beute: stadt?.beute }, col); // Winden, Seilrutschen und Kistenplätze für Bots
  return { POIS, interaktiv, verkehr, geraete, tueren: interaktiv.tueren.liste, animated, clouds, gras, terrain, water, colliders, placed, map: MAP_ID, dispose,
    // nur Stadtkarten: Instanzen (für Collision), Kistenplätze, Hausgrundrisse, Plan
    instanzen: stadt?.inst.liste, instanz: stadt?.inst, rolltreppen: stadt?.rolltreppen || [], beute: stadt?.beute, grundrisse: stadt?.grundrisse, plan: stadt ? EX : null };
}
