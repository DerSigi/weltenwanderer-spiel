// Statistik je Spielart, Partner und Zusammenführen der Stände. Start: node tools/test-statistik.mjs
import assert from 'node:assert/strict';
import { cleanStat, mergeStat, leereStat, zaehle, zaehlePartner, summe } from '../src/net/statistik.js';
import { cleanProfil, mergeProfil, createProfilStore } from '../src/net/profile.js';

// Zählen
const a = leereStat(); zaehle(a, 'dm', { n: 1 }); zaehle(a, 'dm', { k: 1, b: 1 }); zaehle(a, 'dm', { k: 1, h: 1, b: 2 }); zaehle(a, 'dm', { t: 1 }); zaehle(a, 'dm', { s: 1 });
zaehle(a, 'dm', { n: 1 }); zaehle(a, 'dm', { k: 1, b: 1 }); zaehle(a, 'royale', { n: 1 });
assert.deepEqual(a.m.dm, { n: 2, s: 1, k: 3, h: 1, t: 1, b: 2, w: 0 }, 'beste Runde bleibt, der Rest wächst'); assert.deepEqual(summe(a), { n: 3, s: 1, k: 3, h: 1, t: 1, b: 2, w: 0 }); assert.equal(summe(a, 'ctf').n, 0);
{ const x = leereStat(); zaehle(x, 'surf', { w: 420 }); zaehle(x, 'surf', { w: 90 }); assert.equal(x.m.surf.w, 420, 'weiteste Strecke bleibt'); assert.equal(summe(mergeStat(x, { m: { surf: { w: 800 } } }), 'surf').w, 800); assert.equal(summe(x).b, 0, 'Meter zählen nicht als beste Runde'); }
zaehlePartner(a, ['Ben', 'Lea'], true); zaehlePartner(a, ['BEN', 'Spieler 4', 'Spieler'], false);
assert.deepEqual(a.p, [['Ben', 2, 1], ['Lea', 1, 1]], 'Schreibweise egal, namenlose Gäste zählen nicht');

// Zusammenführen: nichts sinkt, doppelt gemeldet zählt nicht doppelt
assert.deepEqual(mergeStat(a, JSON.parse(JSON.stringify(a))), cleanStat(a));
const b = { m: { dm: { n: 5, k: 1 }, ctf: { n: 1 } }, p: [['lea', 4, 0]] }, z = mergeStat(a, b);
assert.deepEqual(z.m.dm, { n: 5, s: 1, k: 3, h: 1, t: 1, b: 2, w: 0 }); assert.equal(z.m.ctf.n, 1); assert.deepEqual(z.p[0].slice(1), [4, 1]); assert.equal(z.p.length, 2);

// Unsinn von außen
for (const x of [null, 5, 'x', [], { m: [], p: {} }, { m: 'abc', p: [null, 3, [], [{}], ['']] }]) assert.deepEqual(cleanStat(x), leereStat());
const boese = cleanStat(JSON.parse('{"m":{"__proto__":{"n":9},"constructor":{"n":9},"<b>":{"n":9},"dm":{"n":-3,"k":"viele","s":1e99,"t":2.7}},"p":[["__proto__",3,1],["Ein viel zu langer Name",1,0]]}'));
assert.deepEqual(Object.keys(boese.m), ['dm']); assert.deepEqual(boese.m.dm, { n: 0, s: 1e9, k: 0, h: 0, t: 2, b: 0, w: 0 }); assert.equal(boese.p[0][0], '__proto__'); assert.equal(boese.p[1][0].length, 16); assert.equal({}.n, undefined);
assert.equal(cleanStat({ p: Array.from({ length: 500 }, (_, i) => ['P' + i, i, 0]) }).p.length, 100);

// Im Profil: alte Profile ohne Statistik, Speichern und Laden beim Host
assert.deepEqual(cleanProfil({ d: { kills: 3 } }).d.stat, leereStat()); assert.equal(mergeProfil({ d: { kills: 3, stat: a } }, { d: { kills: 9 } }).d.stat.m.dm.k, 3, 'ein alter Client löscht nichts');
let datei = null; const store = () => createProfilStore({ load: () => datei, write: (o) => { datei = JSON.parse(JSON.stringify(o)); }, delay: 0 });
const s = store(); s.update('Kai', { d: { stat: a } }); await new Promise(f => setTimeout(f, 10)); assert.deepEqual(store().get('kai').d.stat, cleanStat(a));
console.log('OK · Statistik: zählen, Partner, zusammenführen, säubern, speichern');
