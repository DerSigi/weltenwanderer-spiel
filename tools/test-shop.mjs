// Shop: Siegpunkte, Preise, Käufe je Konto, IDs auf Server und Client gleich. Start: node tools/test-shop.mjs
import assert from 'node:assert/strict';
const lager = {}; globalThis.localStorage = { getItem: (k) => lager[k] ?? null, setItem: (k, v) => { lager[k] = String(v); } };
const F = await import('../src/game/fortschritt.js'), { KATEGORIEN } = await import('../src/game/kosmetik.js'), ids = await import('../src/net/skinIds.js');
const { skinById } = await import('../src/characters/skins/index.js');

// Jede Ware hat Modell bzw. Bewegung, der Server kennt jede ID
const gleich = (a, b, was) => assert.deepEqual([...a].sort(), [...b].sort(), was);
gleich(KATEGORIEN.skin.liste.map(s => s.id), ids.SKIN_IDS, 'SKIN_IDS'); gleich(KATEGORIEN.gleiter.liste.map(s => s.id), ids.GLIDER_IDS, 'GLIDER_IDS'); gleich(KATEGORIEN.pose.liste.map(s => s.id), ids.SIEGPOSE_IDS, 'SIEGPOSE_IDS'); gleich(KATEGORIEN.messer.liste.map(s => s.id), ids.MESSER_IDS, 'MESSER_IDS');
const waren = [];
for (const [kat, k] of Object.entries(KATEGORIEN)) {
  gleich(k.liste.map(s => s.id), Object.keys(k.unlocks), kat + ': Freischaltung ohne Eintrag');
  for (const s of k.liste) { assert.ok(s.name && s.desc && s.rarity, s.id); if (k.unlocks[s.id]?.preis) waren.push([kat, s.id, k.unlocks[s.id].preis]); }
}
for (const [kat, id, p] of waren) { assert.ok(Number.isInteger(p) && p > 0, id); assert.equal(ids.cleanKauf([kat + ':' + id]).length, 1, id); if (kat === 'skin') assert.ok(skinById(id)); }
assert.ok(waren.length, 'Der Shop ist leer');

F.setName('Kai'); assert.equal(F.punkte(), 0);
const [kat, id, preis] = waren.sort((a, b) => a[2] - b[2])[0];
assert.equal(F.kaufen(kat, id), false, 'ohne Punkte kein Kauf');
for (let i = 0; i < preis; i++) F.addSieg();
assert.equal(F.punkte(), preis); assert.equal(F.unlockInfo(id, F.stats(), kat).frei, false, 'genug Punkte allein schalten nichts frei');
assert.equal(F.kaufen(kat, id), true); assert.equal(F.punkte(), 0); assert.equal(F.unlockInfo(id, F.stats(), kat).frei, true);
assert.equal(F.kaufen(kat, id), false, 'nicht zweimal'); assert.equal(F.stats().siege, preis, 'Siege bleiben stehen');
assert.equal(F.kaufen('skin', 'wanderer'), false); assert.equal(F.kaufen('skin', 'gibtsnicht'), false);
// Käufe hängen am Namen; der Stand vom Host löscht nichts und bringt Käufe anderer Geräte mit
F.setName('Lea'); assert.equal(F.gekauft(kat, id), false); F.setName('Kai'); assert.equal(F.gekauft(kat, id), true);
F.uebernehmen({ d: { siege: preis + 4 }, kauf: ['emote:von-anderem-geraet'], ts: 1 });
assert.equal(F.gekauft(kat, id), true); assert.equal(F.gekauft('emote', 'von-anderem-geraet'), true); assert.equal(F.punkte(), 4);
// Kisten: Chancen ergeben 1, nichts doppelt, Preis der Kiste zählt statt des Ladenpreises, Gewinn übersteht den Host-Abgleich
const K = await import('../src/game/kisten.js');
for (const k of F.kisten()) { const { alle } = F.kistenInhalt(k.id), c = K.chancen(alle); assert.ok(Math.abs(c.reduce((a, b) => a + b, 0) - 1) < 1e-9); assert.equal(K.ziehe(alle, 0), alle[0]); assert.ok(K.ziehe(alle, 0.9999999999));  }
F.setName('Kiste'); assert.equal(F.kisteOeffnen('star'), null, 'ohne Punkte keine Kiste');
const star = K.kisteById('star'), n = F.kistenInhalt('star').alle.length, gezogen = new Set();
for (let i = 0; i < n * star.preis + 1; i++) F.addSieg();
for (let i = 0; i < n; i++) { const g = F.kisteOeffnen('star'), q = g.kat + ':' + g.s.id; assert.ok(!gezogen.has(q), 'doppelt: ' + q); gezogen.add(q); assert.equal(F.unlockInfo(g.s.id, F.stats(), g.kat).frei, true); assert.equal(F.kaufen(g.kat, g.s.id), false); }
assert.equal(F.punkte(), 1); assert.equal(F.kisteOeffnen('star'), null, 'leere Kiste kostet nichts');
F.uebernehmen(JSON.parse(JSON.stringify(F.profil()))); assert.equal(F.punkte(), 1); F.setName('Kai');
{ const { alle } = F.kistenInhalt('star'), c = K.chancen(alle), zahl = new Map(), N = 60000; for (let i = 0; i < N; i++) { const g = K.ziehe(alle); zahl.set(g, (zahl.get(g) || 0) + 1); } alle.forEach((g, i) => assert.ok(Math.abs(zahl.get(g) / N - c[i]) < 0.01, g.s.id)); }
// Emote-Rad: höchstens acht je Seite, nur eigene, läuft im Kreis
const s0 = F.emoteSeite(0); assert.ok(s0.liste.length && s0.liste.length <= 8); assert.deepEqual(F.emoteSeite(s0.seiten), s0); assert.deepEqual(F.emoteSeite(-s0.seiten), s0);
console.log(`test-shop ok: ${waren.length} Waren, zusammen ${waren.reduce((s, w) => s + w[2], 0)} Siegpunkte`);
