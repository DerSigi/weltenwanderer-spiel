// Einzelstücke: Das Creator-Karambit gehört nur dem Konto „Sigi“. Alle anderen finden es nirgends in der Auswahl und kommen beim Host nicht damit durch, sehen es aber in Sigis Hand.
// Dazu der Drache beim Ansehen: Schrift, Bahn, Ende. Start: node tools/test-einzelstueck.mjs
import assert from 'node:assert/strict'; import * as THREE from 'three';
const ID = 'karambit-creator', ls = new Map(); globalThis.localStorage = { getItem: k => ls.get(k) ?? null, setItem: (k, v) => ls.set(k, String(v)), removeItem: k => ls.delete(k) };
const Konto = await import('../src/game/konto.js'), F = await import('../src/game/fortschritt.js'), { darfMesser } = await import('../src/net/skinIds.js'), { createProfilStore } = await import('../src/net/profile.js'), { GameServer } = await import('../src/net/gamelogic.js');

// Auswahl: Gast, Gast mit dem Namen Sigi und fremdes Konto bekommen es nicht, auch nicht mit allem Fortschritt
const nichts = (wer) => { F.setName(wer); const u = F.unlockInfo(ID, { level: 999, minuten: 1e6, matches: 1e6, kills: 1e6, siege: 1e6 }, 'messer'); assert.ok(!u.frei && u.geheim, wer); assert.ok(!F.kaufen('messer', ID)); F.setAuswahl('messer', ID); assert.equal(F.getAuswahl('messer'), 'feldmesser', wer); };
nichts(''); nichts('Sigi'); await Konto.anmelden('Torben', 'geheim123', { neu: true }); nichts('Torben');
for (const k of F.kisten()) assert.ok(!F.kistenInhalt(k.id).alle.some(x => x.s.id === ID), 'nicht in der ' + k.name);
// Ein gespeichertes oder vom Host geschicktes Profil mit dem Messer hilft auch nicht
F.uebernehmen({ messer: ID, kauf: ['messer:' + ID], ts: Date.now() + 1e6 }); assert.equal(F.getAuswahl('messer'), 'feldmesser');
Konto.abmelden(); await Konto.anmelden('sIgI', 'geheim123', { neu: true }); F.setName('sIgI'); assert.ok(F.unlockInfo(ID, undefined, 'messer').frei); F.setAuswahl('messer', ID); assert.equal(F.getAuswahl('messer'), ID);
Konto.abmelden(); F.setName('Sigi'); assert.equal(F.getAuswahl('messer'), 'feldmesser', 'nach dem Abmelden weg');
// Endlos Siegpunkte: nur angemeldet als Sigi. Alles lässt sich kaufen, der Stand sinkt nie, und jeder Kauf übersteht Speichern und Abgleich mit dem Host
assert.ok(F.punkte() < Infinity, 'Gast mit dem Namen Sigi'); await Konto.anmelden('Torben', 'geheim123', { neu: true }); F.setName('Torben'); assert.equal(F.punkte(), 0); assert.equal(F.punkteZahl(), '0');
await Konto.anmelden('Sigi', 'geheim123'); F.setName('Sigi'); assert.equal(Konto.kontoName(), 'Sigi'); assert.equal(F.punkte(), Infinity); assert.equal(F.punkteText(F.punkte()), '∞ Siegpunkte'); const siege = F.stats().siege;
const { KATEGORIEN } = await import('../src/game/kosmetik.js'), gekauft = [];
for (const [kat, k] of Object.entries(KATEGORIEN)) for (const s of k.liste) if (k.unlocks[s.id]?.preis) { assert.ok(F.kaufen(kat, s.id), s.id); gekauft.push([kat, s.id]); }
for (const k of F.kisten()) while (F.kistenInhalt(k.id).offen.length) { const g = F.kisteOeffnen(k.id); assert.ok(g, k.id); gekauft.push([g.kat, g.s.id]); }
F.uebernehmen(JSON.parse(JSON.stringify(F.profil()))); for (const [kat, id] of gekauft) assert.ok(F.gekauft(kat, id), 'verloren: ' + kat + ':' + id);
assert.equal(F.punkte(), Infinity); assert.equal(F.stats().siege, siege, 'Siege bleiben echt'); Konto.abmelden(); F.setName('Sigi'); assert.ok(F.punkte() < Infinity, 'nach dem Abmelden vorbei');
assert.ok(darfMesser('feldmesser', null) && darfMesser(ID, 'sigi') && !darfMesser(ID, 'sigi2') && !darfMesser(ID, null));

// Host: nur das angemeldete Konto darf es zeigen
const g = new GameServer(null, { profiles: createProfilStore() }), post = [], rein = (name, konto) => { const c = { send: () => {} }; g.join(c, name, 'wanderer', 'standard', null, konto); return c; }; g.join({ send: s => post.push(JSON.parse(s)) }, 'Zuschauer');
const zeigt = (c, w) => { post.length = 0; g.handle(c, { t: 'state', s: { p: [0, 0, 0], po: 'idle', w } }); return post.find(m => m.t === 'state').s.w; };
assert.equal(zeigt(rein('Sigi', { neu: false }), 'messer:' + ID), 'messer:' + ID, 'die anderen sehen es bei Sigi'); assert.equal(zeigt(rein('Sigi', null), 'messer:' + ID), 'messer:feldmesser', 'Gast mit dem Namen'); const t = rein('Torben', { neu: false });
assert.equal(zeigt(t, 'messer:' + ID), 'messer:feldmesser'); assert.equal(zeigt(t, 'messer:dolch-tiefsee'), 'messer:dolch-tiefsee'); assert.equal(zeigt(t, 'grenzer'), 'grenzer'); assert.equal(zeigt(t, null), null);

// Drache: Der Pinsel bleibt auf der Schrift, der Leib bleibt vor dem Auge und in Ruhe ist alles weg
const { createDrache, pinsel, ZEIT } = await import('../src/game/drache.js'), { ansehenVon } = await import('../src/game/ansehen.js'), { ZEICHEN } = await import('../src/game/drachenschrift.js');
assert.equal(ZEICHEN.map(z => z.z).join(''), '蒼龍天翔'); assert.deepEqual(ZEICHEN.map(z => z.striche.length), [13, 16, 4, 12], 'Strichzahl'); assert.ok(ZEIT.ende < ansehenVon('messer:' + ID).d);
const eltern = new THREE.Group(), d = createDrache(eltern), klinge = new THREE.Vector3(0.12, 0.02, -0.38), o = new THREE.Vector3(), art = new Set(), leib = d.gruppe.children.at(-1).geometry.attributes.position; let vor = null, sitzt = 0;
for (let t = 0; t < 10; t += 1 / 30) {
  d.update(t, 1, klinge, (a, p) => { art.add(a); assert.ok(p.toArray().every(Number.isFinite)); }); assert.equal(d.gruppe.visible, t > ZEIT.raus && t < ZEIT.ende); if (!d.gruppe.visible) continue;
  if (pinsel(t, o)) sitzt++; for (let i = 0; i < leib.array.length; i += 3) assert.ok(Number.isFinite(leib.array[i]) && leib.array[i + 2] < -0.15 && leib.array[i + 2] > -0.8, `Leib bei ${t.toFixed(2)} s: z ${leib.array[i + 2]}`);
  const k = d.gruppe.children[1].position.clone(); if (vor) assert.ok(k.distanceTo(vor) < 0.12, 'Kopf springt bei ' + t.toFixed(2)); vor = k;
}
assert.ok(sitzt > 60); assert.deepEqual([...art].sort(), ['drache', 'drachenasche', 'drachenatem']); d.update(3, 1, klinge); d.ruhe(); assert.equal(d.gruppe.visible, false);
console.log('test-einzelstueck ok'); process.exit(0);
