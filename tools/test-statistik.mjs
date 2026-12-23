// Statistik je Spielart, Partner und Zusammenführen der Stände. Start: node tools/test-statistik.mjs
import assert from 'node:assert/strict';
import { cleanStat, mergeStat, leereStat, zaehle, zaehlePartner, summe } from '../src/net/statistik.js';
import { cleanAnfrage, sortiere, seite, SEITE } from '../src/net/rangliste.js';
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

// Globale Rangliste: nur Konten, Reihenfolge, Seiten, Suche, eigener Platz
{
  const konto = { v: 'scrypt', N: 2 ** 14, r: 8, p: 1, salz: 'a'.repeat(32), hash: 'b'.repeat(64) }, st = createProfilStore();
  for (let i = 0; i < 120; i++) { st.update('Konto' + i, { d: { matches: 20 + i, siege: i, kills: 200 - i, stat: { m: { dm: { n: 20, s: 1, k: i, t: 10, b: i % 7 } }, p: [['Geheim', 3, 1]] } } }); st.setKonto('Konto' + i, konto); }
  st.update('Glueck', { d: { matches: 1, siege: 1 } }); st.setKonto('Glueck', konto); st.update('Ohne', { d: { matches: 999, siege: 999 } });
  const frage = (m, ich = 'konto3') => { const a = cleanAnfrage(m); return seite(sortiere(st.alle(), a.art, a.nach), a, ich); };
  const r = frage({}); assert.equal(r.alle, 121, 'ohne Konto kein Platz'); assert.equal(r.l.length, SEITE); assert.deepEqual(r.l.slice(0, 2).map(z => [z.platz, z.name, z.w.s]), [[1, 'konto119', 119], [2, 'konto118', 118]]); assert.equal(r.ich.platz, 117); assert(!JSON.stringify(r).includes('Geheim'), 'Partner bleiben privat');
  assert.deepEqual([frage({ ab: 100 }).l.length, frage({ ab: 9999 }).ab, frage({ ab: -5 }).ab, frage({ ab: null }).ab], [21, 100, 0, 100]); assert(frage({ ab: null }).l.some(z => z.ich));
  const su = frage({ suche: ' KONTO11 ' }); assert.equal(su.n, 11); assert.deepEqual([su.l[0].platz, su.l[10].name, su.l[10].platz], [1, 'konto11', 109], 'die Plätze gelten für die ganze Liste'); assert.deepEqual([frage({ suche: 'xyz' }).l, frage({ suche: 'xyz' }).ab], [[], 0]);
  assert.equal(frage({ nach: 'quote' }).l[0].name, 'konto119', 'eine einzige gewonnene Runde reicht nicht für Platz 1'); assert.equal(frage({ nach: 'quote' }, 'glueck').ich.platz, 121); assert.equal(frage({ art: 'dm', nach: 'k' }).l[0].w.k, 119); assert.equal(frage({}, 'fremd').ich, null);
  assert.deepEqual(cleanAnfrage({ art: '__proto__', nach: 'constructor', ab: 'x', suche: {} }), { art: null, nach: 's', ab: 0, suche: '' }); assert.equal(cleanAnfrage({ art: 'surf', nach: 'k' }).nach, 'w');
}
console.log('OK · Statistik: Rangliste, zählen, Partner, zusammenführen, säubern, speichern');
