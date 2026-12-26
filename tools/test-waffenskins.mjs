// Waffen-Skins: Listen auf Server und Client gleich, jede Waffe in jedem Satz baubar und erkennbar gleich groß, jedes Ansehen läuft ohne Sprung und endet in Ruhe,
// Kaufen, ganze Sätze, Kiste und Belohnungen, Übertragung an andere Spieler, Siegespose zum Outfit. Start: node tools/test-waffenskins.mjs
import assert from 'node:assert/strict'; import * as THREE from 'three';
const lager = {}; globalThis.localStorage = { getItem: (k) => lager[k] ?? null, setItem: (k, v) => { lager[k] = String(v); } };
const ids = await import('../src/net/skinIds.js'), { SAETZE, LANG } = await import('../src/weapons/saetze.js'), { SATZ_GLSL, setzeWelt, hautWelt, hautWerte, WELTEN } = await import('../src/weapons/haut.js'), { WEAPONS, WEAPON_IDS, RARITIES, weaponModel, waffenDef } = await import('../src/game/weapons.js');
const { SKINS } = await import('../src/characters/skins/index.js'), { createEgoWaffe } = await import('../src/game/egoWaffe.js'), { ansehenVon } = await import('../src/game/ansehen.js'), { waffeStufe } = await import('../src/game/waffeFern.js'), { MAPS } = await import('../src/world/terrain.js'), { AUFSAETZE, waffeMit } = await import('../src/game/aufsaetze.js');
const satzIds = SAETZE.map(s => s.id);
assert.deepEqual(satzIds, ids.SATZ_IDS, 'SATZ_IDS'); assert.deepEqual(WEAPON_IDS, ids.HAUT_WAFFEN, 'HAUT_WAFFEN'); assert.deepEqual([...SATZ_GLSL].sort(), [...satzIds].sort(), 'Oberfläche je Satz'); assert.deepEqual(Object.keys(LANG).sort(), [...WEAPON_IDS].sort());
for (const s of SAETZE) { assert.ok(s.name && s.desc && RARITIES[s.rarity] && s.fern.length === 2, s.id); if (s.figur) assert.ok(SKINS.some(k => k.id === s.figur), s.id + ': Outfit'); }
for (const m of MAPS) assert.ok(m.id in WELTEN || m.id === 'zufall', `Karte ${m.id} fehlt in WELTEN (haut.js): „Zwischen den Welten“ zeigt dort die Insel`);

// Modelle: gleiche Maße wie ohne Skin (Zierteile dürfen etwas überstehen), Fernmodell mit Farbe
for (const w of WEAPON_IDS) {
  const g0 = new THREE.Box3().setFromObject(weaponModel(w)).getSize(new THREE.Vector3());
  for (const s of satzIds) {
    const m = weaponModel(w, [], s), g = new THREE.Box3().setFromObject(m).getSize(new THREE.Vector3()); let haut = 0; m.traverse(o => { if (o.isMesh && o.material.name === 'haut-' + s) haut++; });
    assert.ok(haut > 0, `${w}@${s}: keine Oberfläche`); assert.ok(g.z - g0.z < 0.03 && g.y - g0.y < 0.09 && g.x - g0.x < 0.09, `${w}@${s}: ${g.toArray()} statt ${g0.toArray()}`);
  }
}
{ const m = weaponModel('grenzer', [], 'roentgen'); waffeStufe(m, 'grenzer', true); assert.ok(m.userData.fernNetz.geometry.index.count > 300, 'Röntgen ist auf Entfernung unsichtbar'); const n = weaponModel('grenzer'); waffeStufe(n, 'grenzer', true); assert.notEqual(m.userData.fernNetz.geometry, n.userData.fernNetz.geometry); }
// Mit Aufsätzen: Der Skin geht über Waffe und Aufsatz, jede Zusammenstellung hat ihr eigenes Modell
for (const s of ['yokai', 'roentgen', 'welten']) { const auf = ['daempfer', 'rotpunkt'].filter(a => AUFSAETZE[a]), m = weaponModel('grenzer', auf, s); assert.ok(auf.length); assert.notEqual(m.userData.schluessel, weaponModel('grenzer', [], s).userData.schluessel); let n = 0; m.traverse(o => { if (o.name === 'aufsatz') o.traverse(k => { if (k.isMesh && k.material.name === 'haut-' + s) n++; }); }); assert.ok(n > 0, s + ': Aufsatz ohne Skin'); assert.ok(m.userData.sight.length === 3); }
{ setzeWelt('luxor'); assert.equal(hautWelt.value, WELTEN.luxor); let n = 0; weaponModel('grenzer', [], 'welten').traverse(o => { if (o.material?.name === 'haut-welten') { n++; assert.equal(hautWerte(o.material).h2.value.y, WELTEN.luxor); } }); assert.ok(n); setzeWelt('gibtsnicht'); assert.equal(hautWelt.value, 0); }

// Ansehen: jede Waffe in jedem Satz
const camera = new THREE.PerspectiveCamera(), sound = { click() {}, beep() {}, reloadStep() {}, messer() {} }, partikel = { setze(...a) { assert.ok(a.every(Number.isFinite)); } };
const ego = createEgoWaffe({ camera, sound, partikel: () => partikel }), z = {}, lauf = (n) => { for (let i = 0; i < n; i++) ego.update(1 / 60, Object.assign(z, { zielen: 0, sprint: 0, tempo: 0, laden: null, yaw: 0, pitch: 0 })); }, P = () => ego.waffe.getWorldPosition(new THREE.Vector3());
const dauer = {}, arten = new Set();
for (const s of satzIds) for (const w of WEAPON_IDS) {
  const id = w + '@' + s, A = ansehenVon(id); arten.add(JSON.stringify([A.lage, A.links, A.haut, A.teile])); (dauer[s] ||= []).push(A.d);
  ego.setWaffe(id, waffenDef(w), 30); lauf(90); const ruhe = P(), q = ego.waffe.getWorldQuaternion(new THREE.Quaternion()); assert.equal(ego.ansehen(), true, id); let vor = P(); camera.updateMatrixWorld(true);
  for (let t = 0; t < A.d + 0.05; t += 1 / 60) { lauf(1); const p = P(); assert.ok(p.toArray().every(Number.isFinite), id); assert.ok(p.distanceTo(vor) < 0.09, `${id}: springt bei ${t.toFixed(2)} s um ${p.distanceTo(vor).toFixed(3)}`); vor = p; }
  assert.equal(ego.siehtAn, false, id); lauf(60); assert.ok(P().distanceTo(ruhe) < 0.03 && Math.abs(ego.waffe.getWorldQuaternion(new THREE.Quaternion()).dot(q)) > 0.999, id + ': endet nicht in Ruhe');
  ego.waffe.traverse(o => { if (o.isMesh && o.material.name.startsWith('haut')) { const h = hautWerte(o.material); assert.ok(h.h1.value.x === 0 && h.h1.value.w === 0 && h.h2.value.x === 0, id + ': Oberfläche bleibt verändert'); } });
}
assert.equal(arten.size, satzIds.length * WEAPON_IDS.length, 'jeder Skin hat seine eigene Bewegung');
{ const mittel = (r) => { const l = SAETZE.filter(s => s.rarity === r).flatMap(s => dauer[s.id]); return l.reduce((a, b) => a + b, 0) / l.length; }; const R = ['rare', 'epic', 'legendary', 'mythic'].map(mittel); for (let i = 1; i < R.length; i++) assert.ok(R[i] > R[i - 1], 'je seltener, desto länger: ' + R); }
{ const auf = ['daempfer', 'rotpunkt'].filter(a => AUFSAETZE[a]); ego.setWaffe('grenzer@yokai', waffeMit('grenzer', auf), 30); lauf(90); assert.equal(ego.waffe.userData.schluessel, weaponModel('grenzer', waffeMit('grenzer', auf).auf, 'yokai').userData.schluessel); assert.equal(ego.ansehen(), true); lauf(500); assert.equal(ego.siehtAn, false); }
// Abbruch durch einen Schuss setzt die Oberfläche zurück
for (const id of ['wespe@kommtwieder', 'stechling@zirkus', 'grenzer@welten']) { ego.setWaffe(id, waffenDef(id.split('@')[0]), 30); lauf(90); ego.ansehen(); lauf(200); ego.schuss(); lauf(60); assert.equal(ego.siehtAn, false, id); ego.waffe.traverse(o => { if (o.isMesh && o.material.name.startsWith('haut')) assert.equal(hautWerte(o.material).h1.value.w + hautWerte(o.material).h2.value.x, 0, id); }); }

// Laden, Kiste, Belohnung
const F = await import('../src/game/fortschritt.js'), { KATEGORIEN, SATZ_PREIS } = await import('../src/game/kosmetik.js'), W = KATEGORIEN.waffe;
assert.equal(W.liste.length, 150); for (const s of W.liste) { const u = W.unlocks[s.id]; assert.equal(s.id, s.satz + '-' + s.waffe); assert.ok(u, s.id); if (s.rarity === 'mythic') assert.ok(!u.preis, 'Mythisches gibt es nicht zu kaufen'); assert.equal(ids.cleanKauf(['waffe:' + s.id]).length, 1); }
for (const s of SAETZE) if (s.figur) assert.equal(W.liste.filter(x => W.unlocks[x.id].skin === s.figur).length, 1, s.id + ': eine Waffe kommt mit dem Outfit'); 
F.setName('Skins'); assert.deepEqual(F.getHaut(), {}); assert.equal(F.setHaut('grenzer', 'yokai'), false, 'nicht freigeschaltet'); assert.equal(F.satzKaufen('yokai'), false, 'ohne Punkte');
for (let i = 0; i < 29; i++) F.addSieg(); const vor = F.punkte();
assert.equal(F.kaufen('waffe', 'yokai-grenzer'), true); assert.equal(F.punkte(), vor - 4); assert.equal(F.setHaut('grenzer', 'yokai'), true); assert.equal(F.setHaut('grenzer', 'gibtsnicht'), false); assert.deepEqual(F.getHaut(), { grenzer: 'yokai' });
const rest = F.satzInfo('yokai'); assert.deepEqual([rest.habe, rest.von, rest.preis], [1, 10, Math.ceil(SATZ_PREIS.legendary * 0.9)]); assert.equal(F.satzKaufen('yokai'), true); assert.equal(F.punkte(), vor - 4 - rest.preis); assert.deepEqual(F.satzInfo('yokai'), { habe: 10, von: 10, preis: 0 }); assert.equal(F.satzKaufen('yokai'), false, 'nicht zweimal');
assert.equal(F.satzInfo('welten').preis, 0); assert.equal(F.satzKaufen('welten'), false); assert.equal(F.kistenInhalt('waffen').offen.some(x => x.s.satz === 'yokai'), false, 'Gekauftes fällt aus der Kiste');
F.uebernehmen(JSON.parse(JSON.stringify(F.profil()))); assert.equal(F.punkte(), vor - 4 - rest.preis, 'Preis des Satzes bleibt nach dem Abgleich'); assert.deepEqual(F.getHaut(), { grenzer: 'yokai' }); F.setName('Andere'); assert.deepEqual(F.getHaut(), {}); F.setName('Skins'); assert.deepEqual(F.getHaut(), { grenzer: 'yokai' });
assert.equal(F.setHaut('grenzer', null), true); assert.deepEqual(F.getHaut(), {});
// Outfit mit passendem Satz: eine Waffe kommt mit, ab drei ausgerüsteten gibt es die Siegespose
F.uebernehmen({ d: { siege: 200 }, kauf: ['skin:der-kock'], ts: 1 }); assert.ok(F.unlockInfo('startbahn-falkenauge', F.stats(), 'waffe').frei); F.setSkin('der-kock'); const pose = () => F.unlockInfo('eingespielt', F.stats(), 'pose');
F.setHaut('falkenauge', 'startbahn'); assert.deepEqual([pose().frei, pose().wert], [false, 1]); assert.equal(F.satzKaufen('startbahn'), true); F.setHaut('grenzer', 'startbahn'); F.setHaut('wespe', 'startbahn'); assert.equal(pose().frei, true); F.setAuswahl('pose', 'eingespielt'); assert.equal(F.getAuswahl('pose'), 'eingespielt'); F.setSkin('wanderer'); assert.equal(F.getAuswahl('pose'), 'stolz');

// Übertragung: Beitritt, Wechsel, Unsinn
assert.deepEqual(ids.cleanHaut({ grenzer: 'yokai', wespe: 'quatsch', messer: 'yokai', __proto__: { stechling: 'yokai' } }), { grenzer: 'yokai' }); for (const x of [null, undefined, 'a', 7, []]) assert.deepEqual(ids.cleanHaut(x), {});
const { GameServer } = await import('../src/net/gamelogic.js'), g = new GameServer(null), a = [], b = [], C = (l) => ({ send: s => l.push(JSON.parse(s)) }), ca = C(a), cb = C(b);
g.join(ca, 'A', 'wanderer', 'standard', { haut: { grenzer: 'yokai' } }); g.join(cb, 'B', 'wanderer', 'standard', { haut: { wespe: 'zirkus', x: 1 } });
assert.deepEqual(b.find(m => m.t === 'welcome').players.find(p => p.name === 'A').haut, { grenzer: 'yokai' }); assert.deepEqual(a.find(m => m.t === 'join' && m.name === 'B').haut, { wespe: 'zirkus' }); assert.deepEqual(a.find(m => m.t === 'welcome').haut, { grenzer: 'yokai' });
g.handle(cb, { t: 'look', skin: 'wanderer', glider: 'standard', haut: { stechling: 'himmel' } }); assert.deepEqual(a.findLast(m => m.t === 'look')?.haut, { stechling: 'himmel' });
console.log(`test-waffenskins ok: ${SAETZE.length} Sätze, ${W.liste.length} Skins, Ansehen im Mittel ${Object.entries(dauer).map(([s, l]) => s + ' ' + (l.reduce((x, y) => x + y) / l.length).toFixed(1)).join(', ')} s`); process.exit(0);
