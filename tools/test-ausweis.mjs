// Spielerkarte: Listen, Bilder und Server-IDs passen zusammen, Freischaltung, Speichern je Konto, Weitergabe an Mitspieler. Start: node tools/test-ausweis.mjs
import assert from 'node:assert/strict'; import fs from 'node:fs';
const lager = {}; globalThis.localStorage = { getItem: (k) => lager[k] ?? null, setItem: (k, v) => { lager[k] = String(v); } };
const F = await import('../src/game/fortschritt.js'), { KATEGORIEN, AUSWEIS } = await import('../src/game/kosmetik.js'), ids = await import('../src/net/skinIds.js'), { TITEL } = await import('../src/game/ausweis.js');
const { mergeProfil, cleanProfil } = await import('../src/net/profile.js'), { GameServer } = await import('../src/net/gamelogic.js'), { modusById } = await import('../src/net/modi.js');

const quelle = fs.readFileSync(new URL('../src/ui/ausweisBilder.js', import.meta.url), 'utf8');
for (const [kat, liste] of [['banner', ids.BANNER_IDS], ['bild', ids.BILD_IDS], ['titel', ids.TITEL_IDS]]) {
  assert.deepEqual(KATEGORIEN[kat].liste.map(x => x.id).sort(), [...liste].sort(), kat); assert.equal(new Set(liste).size, liste.length, kat + ' doppelt');
  if (kat !== 'titel') for (const id of liste) { assert.ok(fs.existsSync(new URL(`../texturen/ausweis/${kat}/${id}.webp`, import.meta.url)), 'Bild fehlt: ' + id); assert.ok(quelle.includes(`/${kat}/${id}.webp`), 'nicht eingebunden: ' + id); }
}
for (const t of TITEL) { assert.ok(t.name.length <= 20, t.name); if (t.unlock?.stat) assert.equal(modusById(t.unlock.stat[0]).id, t.unlock.stat[0], t.id); }

// Freischalten: über Statistik, zusammen mit dem Outfit, im Shop
F.setName('Kai'); const frei = (kat, id) => F.unlockInfo(id, F.stats(), kat).frei;
assert.deepEqual(F.getAusweis(), { banner: 'feldweg', bild: 'wanderer', titel: 'neuling' });
F.setAuswahl('titel', 'flaggendieb'); assert.equal(F.getAusweis().titel, 'neuling', 'gesperrt bleibt gesperrt');
let neu = []; for (let i = 0; i < 3; i++) neu = F.addSieg('ctf').neu; assert.ok(frei('titel', 'flaggendieb')); assert.ok(neu.some(n => n.id === 'flaggendieb' && n.kat === 'titel'));
assert.equal(frei('bild', 'bob-moos'), false); assert.equal(F.unlockInfo('bob-moos', F.stats(), 'bild').ware, undefined, 'Porträts gibt es nicht einzeln');
assert.ok(F.kaufen('skin', 'bob-moos')); assert.ok(frei('bild', 'bob-moos')); assert.ok(F.kaufen('banner', 'warnband')); assert.equal(F.punkte(), 0);
F.setAuswahl('banner', 'warnband'); F.setAuswahl('bild', 'bob-moos'); F.setAuswahl('titel', 'flaggendieb'); F.setAuswahl('skin', 'pfadfinderin');
const meine = { banner: 'warnband', bild: 'bob-moos', titel: 'flaggendieb' }; assert.deepEqual(F.getAusweis(), meine);
F.setName('Lea'); assert.equal(F.getAusweis().banner, 'feldweg'); F.setName('Kai'); assert.deepEqual(F.getAusweis(), meine, 'übersteht das Neuladen');
// Ein Gastgeber mit altem Stand kennt das Feld nicht und darf nichts löschen
const alt = JSON.parse(JSON.stringify(F.profil())); delete alt.ausweis; F.uebernehmen(alt); assert.deepEqual(F.getAusweis(), meine);
assert.deepEqual(mergeProfil({ ts: 1, ausweis: { titel: 'legende' } }, { ts: 2, ausweis: { titel: 'albtraum' } }).ausweis.titel, 'albtraum');
assert.deepEqual(cleanProfil({ ausweis: { banner: '<b>', bild: 5, titel: 'constructor' } }).ausweis, { banner: 'feldweg', bild: 'wanderer', titel: 'neuling' });

// Server: gibt die Karte an alle weiter, säubert Unbekanntes, Bots haben eine eigene
const post = [], conn = () => ({ send: (s) => post.push(JSON.parse(s)) }), cb = conn(), g = new GameServer(), a = g.join(conn(), 'Kai', 'wanderer', 'standard', F.profil()), b = g.join(cb, 'Mila');
assert.deepEqual(post.findLast(m => m.t === 'welcome').players.find(p => p.id === a.id).ausweis, meine); assert.deepEqual(post.findLast(m => m.t === 'lobby').players.find(p => p.id === a.id).ausweis, meine);
g.handle(cb, { t: 'look', skin: 'wanderer', glider: 'standard', siegpose: 'stolz', ausweis: { banner: 'karbon', bild: 'x', titel: 'albtraum' } });
assert.deepEqual(post.findLast(m => m.t === 'look').ausweis, { banner: 'karbon', bild: 'wanderer', titel: 'albtraum' });
g.handle(cb, { t: 'look', skin: 'wanderer', glider: 'standard' }); assert.equal(b.ausweis.banner, 'karbon', 'alter Client ohne Feld ändert nichts');
for (let i = 0; i < 60; i++) { const k = ids.botAusweis(i, 'elwis'); assert.deepEqual(ids.cleanAusweis(k), k); }
console.log(`test-ausweis ok: ${ids.BANNER_IDS.length} Banner, ${ids.BILD_IDS.length} Profilbilder, ${ids.TITEL_IDS.length} Titel, ${AUSWEIS.length} Teile`); process.exit(0);
