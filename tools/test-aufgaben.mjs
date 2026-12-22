// Tägliche Aufgaben: Auswahl je Tag, Zählen, Tageswechsel, Punkte im Shop, Abgleich mit dem Host. Start: node tools/test-aufgaben.mjs
import assert from 'node:assert/strict';
const lager = {}; globalThis.localStorage = { getItem: (k) => lager[k] ?? null, setItem: (k, v) => { lager[k] = String(v); } };
const A = await import('../src/net/aufgaben.js'), F = await import('../src/game/fortschritt.js'), { cleanProfil, mergeProfil } = await import('../src/net/profile.js'), { WEAPON_IDS } = await import('../src/game/weapons.js');
const kopie = (x) => JSON.parse(JSON.stringify(x)), heute = A.tagNr();

// Jeder Tag: drei verschiedene Aufgaben ohne doppelte Gruppe, leicht und mittel wechseln täglich
const ids = Object.values(A.AUFGABEN).flat().map(a => a.id); assert.equal(new Set(ids).size, ids.length); for (const id of ids) assert.match(id, /^[a-z]{2,16}$/);
for (let t = heute; t < heute + 420; t++) {
  const l = A.aufgabenFuer(t), g = l.map(a => a.gruppe).filter(Boolean); assert.equal(l.length, 3); assert.equal(new Set(g).size, g.length, 'Gruppe doppelt');
  assert.deepEqual(l.map(a => a.punkte), [A.PUNKTE.leicht, A.PUNKTE.mittel, A.PUNKTE.schwer]); const n = A.aufgabenFuer(t + 1); assert.notEqual(l[0].id, n[0].id); assert.notEqual(l[1].id, n[1].id);
}
// Jede Aufgabe ist schaffbar, jede Waffe darin gibt es, und ohne passendes Ereignis zählt nichts
const tagMit = (id) => { let t = 1000; while (!A.aufgabenFuer(t).some(a => a.id === id)) t++; return t; };
const passend = [...WEAPON_IDS, 'messer'].flatMap(w => [{ was: 'kill', w, kopf: true, hinten: true, weit: 99, runde: 99 }]).concat([{ was: 'schaden', n: 90 }, { was: 'zeit', n: 15 }, { was: 'kiste' }, { was: 'sieg' }]);
for (const id of ids) {
  const s = { t: tagMit(id), alt: 0, a: {} }; let n = 0; while (!s.a[id]?.[1] && n++ < 200) for (const e of passend) A.melde(s, e);
  const a = A.aufgabenFuer(s.t).find(x => x.id === id); assert.deepEqual(s.a[id], [a.ziel, a.punkte], id);
}
// „Drei Messer-Kills von hinten“ genau gezählt, danach keine Punkte mehr
{ const s = { t: tagMit('hinten'), alt: 0, a: {} }, stich = { was: 'kill', w: 'messer', hinten: true, runde: 1, weit: 1 }, fertig = () => A.melde(s, stich).fertig.some(a => a.id === 'hinten');
  A.melde(s, { ...stich, hinten: false }); A.melde(s, { ...stich, w: 'grenzer' }); assert.equal(s.a.hinten, undefined); assert.deepEqual([fertig(), fertig(), fertig(), fertig()], [false, false, true, false]); assert.deepEqual(s.a.hinten, [3, 2]); }
{ const s = { t: tagMit('serie'), alt: 0, a: {} }, k = (runde) => A.melde(s, { was: 'kill', w: 'wespe', runde, weit: 1 }); k(7); k(3); assert.equal(s.a.serie[0], 7, 'beste Runde, keine Summe'); k(12); assert.equal(s.a.serie[1], 2); }

// Tageswechsel: Punkte bleiben, zurückgestellte Uhr bringt nichts, Zukunft wird abgeschlossen
const s1 = { t: 500, alt: 3, a: { kills: [10, 1], kopf: [2, 0] } };
assert.deepEqual(A.tagesWechsel(s1, 501), { t: 501, alt: 4, a: {} }); assert.equal(A.tagesWechsel(s1, 499), s1); assert.equal(A.tagesWechsel(s1, 500), s1);
assert.deepEqual(A.cleanAufgaben({ t: heute + 900, alt: 1, a: { kills: [10, 1] } }), { t: 0, alt: 2, a: {} });
// Zusammenführen: nichts doppelt, nichts verloren, Reihenfolge egal
assert.deepEqual(A.mergeAufgaben(s1, kopie(s1)), s1); const s2 = { t: 500, alt: 3, a: { kills: [4, 0], hinten: [3, 2] } }; assert.equal(A.punkteAus(A.mergeAufgaben(s1, s2)), 6); assert.deepEqual(A.mergeAufgaben(s1, s2), A.mergeAufgaben(s2, s1));
const s3 = A.tagesWechsel(kopie(s1), 501); assert.deepEqual(A.mergeAufgaben(s1, s3), s3); assert.deepEqual(A.mergeAufgaben({ t: 501, alt: 0, a: {} }, s1), s3);
for (const x of [null, 5, 'x', [], { t: -1, a: [] }, { a: { '<b>': [1, 1], constructor: [1, 1], kills: 'x' } }]) assert.deepEqual(A.cleanAufgaben(x), A.leererStand());
assert.deepEqual(A.cleanAufgaben({ t: 5, a: { kills: [1e99, 999] } }).a.kills, [1e6, 10]);
assert.deepEqual(cleanProfil({ d: { siege: 3 } }).d.auf, A.leererStand()); assert.equal(mergeProfil({ d: { auf: s1 } }, { d: { siege: 9 } }).d.auf.alt, 3, 'ein alter Client löscht nichts');

// Im Profil: Punkte sind ausgebbar und überstehen Neuladen und Host-Abgleich
F.setName('Kai'); assert.equal(F.aufgaben().length, 3); let runden = 0; while (F.aufgaben().some(a => !a.fertig) && runden++ < 200) for (const e of passend) F.aufgabe(e);
assert.equal(F.punkte(), 4); assert.equal(F.stats().siege, 0, 'Siege bleiben Siege'); const host = kopie(F.profil()); F.uebernehmen(host); assert.equal(F.punkte(), 4);
F.setName('Lea'); assert.equal(F.punkte(), 0); assert.ok(F.aufgaben().every(a => !a.stand)); F.setName('Kai'); assert.equal(F.punkte(), 4); assert.ok(F.aufgaben().every(a => a.fertig));
assert.deepEqual(F.aufgabe({ was: 'kill', w: 'messer', hinten: true, kopf: true, weit: 99, runde: 99 }), []);
assert.equal(F.kaufen('skin', 'der-stein'), true); assert.equal(F.punkte(), 1); F.uebernehmen(host); assert.equal(F.punkte(), 1, 'Kauf und Aufgaben bleiben nach dem Abgleich');
// Gebündelter Stand geht beim Namenswechsel nicht verloren
F.setName('Mia'); const a = A.aufgabenFuer(heute).find(x => x.was === 'kill'); for (const e of passend) if (F.aufgaben().find(x => x.id === a.id).stand < 1) F.aufgabe(e); const stand = F.aufgaben().find(x => x.id === a.id).stand; assert.ok(stand > 0); F.setName('Lea'); F.setName('Mia'); assert.equal(F.aufgaben().find(x => x.id === a.id).stand, stand);
console.log(`test-aufgaben ok: ${ids.length} Aufgaben, höchstens ${A.PUNKTE.leicht + A.PUNKTE.mittel + A.PUNKTE.schwer} Siegpunkte am Tag`);
