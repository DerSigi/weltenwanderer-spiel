// Clans und Clan-Challenges: Namen, Mitglieder, Einladungen, Wochenwechsel, gemeinsames Zählen, Belohnung, Speichern. Start: node tools/test-clans.mjs
// Am fertigen Server mit mehreren Spielern: tools/test-clans-server.mjs, im Browser: tools/test-clans-browser.mjs
import assert from 'node:assert/strict';
const lager = {}; globalThis.localStorage = { getItem: (k) => lager[k] ?? null, setItem: (k, v) => { lager[k] = String(v); } };
const A = await import('../src/net/clanAufgaben.js'), { createClans, cleanName, cleanTag, MAX_MITGLIEDER } = await import('../src/net/clans.js'), { createProfilStore, mergeProfil, cleanProfil } = await import('../src/net/profile.js'), F = await import('../src/game/fortschritt.js'), { WEAPON_IDS } = await import('../src/game/weapons.js');

// Woche: Wechsel in der Nacht auf Montag, das Ende passt zur Nummer
const mo = new Date(2026, 11, 21, 0, 0, 1), so = new Date(2026, 11, 20, 23, 59, 59), w = A.wochenNr(mo); assert.equal(mo.getDay(), 1); assert.equal(A.wochenNr(so), w - 1); assert.equal(A.wochenNr(new Date(2026, 11, 27, 23, 59)), w); assert.equal(A.wochenEnde(w), new Date(2026, 11, 28).getTime());
// Jede Woche drei verschiedene Challenges ohne doppelte Gruppe, alle schaffbar, jede Waffe gibt es
const alle = Object.values(A.CHALLENGES).flat(), ids = alle.map(c => c.id); assert.equal(new Set(ids).size, ids.length); for (const id of ids) assert.match(id, /^[a-z]{2,16}$/);
const gesehen = new Set(); for (let i = w; i < w + 120; i++) { const l = A.challengesFuer(i, 4), g = l.map(c => c.gruppe).filter(Boolean); assert.equal(new Set(l.map(c => c.id)).size, 3); assert.equal(new Set(g).size, g.length); assert.deepEqual(l.map(c => c.punkte), [2, 3, 5]); for (const c of l) gesehen.add(c.id); } assert.equal(gesehen.size, ids.length, 'jede Challenge kommt vor');
const passend = [...WEAPON_IDS, 'messer'].map(x => ({ was: 'kill', w: x, kopf: true, weit: 99, runde: 1 })).concat([{ was: 'schaden', n: 90 }, { was: 'zeit', n: 15 }, { was: 'kiste' }, { was: 'sieg' }]); for (const c of alle) assert(passend.some(e => A.beitrag(c, e) > 0), c.id); assert.equal(A.beitrag(A.challengeById('kopf'), { was: 'kill', w: 'grenzer', kopf: false }), 0);
const ziel = (n) => A.challengesFuer(w, n)[0].ziel; assert.equal(ziel(1), ziel(2)); assert(ziel(5) > ziel(2)); assert.equal(ziel(10), ziel(30));

// Namen
for (const [n, r] of [['  Die   Wölfe ', 'Die Wölfe'], ['ab', null], ['x'.repeat(21), null], ['<b>Hallo</b>', null], ['Nr. 1-Team', 'Nr. 1-Team'], ['a\u202eb c', null], [5, null], ['   ', null]]) assert.equal(cleanName(n), r, String(n)); assert.equal(cleanTag('wlf'), 'WLF'); for (const t of ['w', 'wolfs', 'a b', '<>', null]) assert.equal(cleanTag(t), null);

let jetzt = new Date(2026, 11, 22, 12).getTime(), datei = null; const profile = createProfilStore(), namen = { kai: 'Kai', ben: 'Ben', dora: 'Dora', emil: 'Emil' };
const neu = () => createClans({ load: () => datei && JSON.parse(datei), write: (o) => { datei = JSON.stringify(o); }, kennt: (k) => k in namen, zeige: (k) => namen[k] || k, belohne: (k, clan) => profile.update(k, { d: { clan } }), belohnt: (k) => profile.get(k)?.d.clan || {}, uhr: () => jetzt, delay: 1e6 });
let C = neu(); const ich = (k) => C.stand(k).ich, nein = (r, re) => { assert.equal(r.ok, false); assert.match(r.text, re); };
assert(C.gruenden('kai', 'Die Wölfe', 'wlf', false).ok); assert.deepEqual([ich('kai').name, ich('kai').tag, ich('kai').leiter, C.tag('kai'), C.tag('ben')], ['Die Wölfe', 'WLF', true, 'WLF', '']);
nein(C.gruenden('kai', 'Noch einer', 'nx'), /schon in einem/); nein(C.gruenden('ben', 'die WÖLFE', 'zz'), /gibt es schon/); nein(C.gruenden('ben', 'Bären', 'WLF'), /Kürzel WLF/); nein(C.gruenden('ben', 'x', 'zz'), /3 bis 20/);
// Geschlossen: nur mit Einladung
const id = ich('kai').id; nein(C.beitreten('ben', id), /nur mit Einladung/); nein(C.einladen('kai', 'Niemand'), /kein Konto/); assert(C.einladen('kai', 'BEN').ok); assert.deepEqual(C.stand('ben').einladungen.map(e => [e.name, e.von]), [['Die Wölfe', 'Kai']]); assert(C.beitreten('ben', id).ok); assert.equal(C.stand('ben').einladungen.length, 0); assert.equal(ich('ben').leiter, false);
C.einladen('ben', 'dora'); nein(C.zurueck('dora', 'dora'), /gibt es nicht/); C.ablehnen('dora', id); nein(C.beitreten('dora', id), /Einladung/); for (const r of [C.raus('ben', 'kai'), C.offen('ben', true), C.leitung('ben', 'ben'), C.aendern('ben', 'Meins', 'me')]) nein(r, /leitet/);
assert(C.aendern('kai', 'Die Wölfe', 'wolf').ok); assert(C.offen('kai', true).ok); assert(C.beitreten('dora', id).ok); assert.equal(C.liste('emil').l[0].n, 3);

// Zusammen zählen: gedeckelt, nur für die laufende Woche, Belohnung nur für Mithelfer, auch offline, und nur einmal
const ch = ich('kai').woche.l[0], c0 = A.challengeById(ch.id); assert.equal(ch.ziel, c0.je * 2, 'Ziel vom Beginn der Woche'); C.beitrag('kai', w, { [ch.id]: 1e9, quatsch: 5, __proto__: 3 }); assert.equal(ich('kai').woche.l[0].stand, c0.max, 'gedeckelt'); C.beitrag('kai', w - 1, { [ch.id]: 10 }); C.beitrag('emil', w, { [ch.id]: 10 }); C.beitrag('kai', w, { [ch.id]: -5 }); C.beitrag('kai', w, null); assert.equal(ich('ben').woche.l[0].stand, c0.max); assert.equal(ich('ben').woche.l[0].mein, 0);
let fertig = []; for (let i = 0; i < 1000 && !fertig.length; i++) fertig = C.beitrag('ben', w, { [ch.id]: c0.max }); assert.equal(fertig[0].id, ch.id); assert.equal(ich('kai').woche.l[0].stand, ch.ziel); assert.equal(ich('kai').geschafft, 1);
const k = `${w}:${ch.id}`; for (const n of ['kai', 'ben']) assert.deepEqual(profile.get(n).d.clan, { [k]: 2 }); assert.equal(profile.get('dora'), null, 'ohne Beitrag keine Punkte'); assert.deepEqual(C.stand('kai').belohnt, { [k]: 2 }); C.beitrag('ben', w, { [ch.id]: 5 }); assert.equal(ich('kai').geschafft, 1);
// Neustart: alles noch da
C.flush(); const vorher = JSON.stringify(C.stand('kai')); C = neu(); assert.equal(JSON.stringify(C.stand('kai')), vorher); assert(!vorher.includes('"ben"'), 'nur angezeigte Namen');
// Clan gewechselt: dieselbe Challenge bringt in derselben Woche keine zweite Belohnung
C.verlassen('ben'); C.gruenden('ben', 'Zweitclan', 'zwei', true); for (let i = 0; i < 1000 && !C.von('ben').geschafft; i++) C.beitrag('ben', w, { [ch.id]: c0.max }); assert.equal(C.von('ben').geschafft, 1); assert.equal(A.punkteAusClan(profile.get('ben').d.clan), 2);
// Neue Woche: neue Challenges, Größe neu bestimmt, Erfolge bleiben
C.beitreten('emil', id); jetzt += 7 * 864e5; assert.equal(ich('kai').woche.w, w + 1); assert.equal(ich('kai').woche.l[0].ziel, A.challengesFuer(w + 1, 3)[0].ziel); assert(ich('kai').woche.l.every(z => !z.stand)); assert.equal(ich('kai').geschafft, 1);
// Leitung: wer geht, gibt sie weiter; der Letzte löst den Clan auf, Name und Kürzel sind wieder frei
assert(C.leitung('kai', 'Emil').ok); assert(ich('emil').leiter); assert(C.raus('emil', 'kai').ok); assert.equal(ich('kai'), null); C.verlassen('emil'); assert(ich('dora').leiter); C.verlassen('dora'); assert.equal(C.size, 1); assert(C.gruenden('emil', 'Die Wölfe', 'WOLF').ok);
for (let i = 0; i < MAX_MITGLIEDER; i++) { namen['m' + i] = 'M' + i; } C.offen('emil', true); const e = ich('emil').id; for (let i = 0; i < MAX_MITGLIEDER - 1; i++) assert(C.beitreten('m' + i, e).ok); nein(C.beitreten('kai', e), /voll/);
// Kaputte Datei
datei = JSON.stringify({ clans: [null, { id: 'x' }, { id: 'a'.repeat(12), name: 'Gut', tag: 'GUT', leiter: 'weg', mit: { kai: 1, 'Falsch Geschrieben': 2 } }, { id: 'b'.repeat(12), name: 'Doppelt', tag: 'DOP', mit: { kai: 1 } }] }); C = neu(); assert.equal(C.size, 1); assert(ich('kai').leiter);

// Profil und Shop: Punkte zählen, werden vereinigt, Unsinn fliegt raus
assert.deepEqual(cleanProfil({ d: { clan: { [k]: 2, 'x:kills': 3, '2900:kills': 99, '2901:kills': 1.5 } } }).d.clan, { [k]: 2 }); assert.deepEqual(mergeProfil({ d: { clan: { [k]: 2 } } }, { d: { clan: { '2999:siege': 5 } } }).d.clan, { [k]: 2, '2999:siege': 5 });
F.setName('Kai'); const p = F.punkte(); assert(F.clanBelohnung({ [k]: 2 })); assert.equal(F.clanBelohnung({ [k]: 2 }), false); assert.equal(F.punkte(), p + 2); assert.equal(JSON.parse(lager['ww-profil:kai']).d.clan[k], 2); F.setName('Ben'); F.setName('Kai'); assert.equal(F.punkte(), p + 2, 'nach dem Laden noch da');
console.log('test-clans ok');
