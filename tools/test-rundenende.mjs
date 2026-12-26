// Zahlen der Runde, Rekorde und Kartenabstimmung (ohne Browser). Im Browser: test-komfort-browser.mjs - 640 ende
import assert from 'node:assert/strict';
import { Rundenwerte, rekorde } from '../src/game/rundenwerte.js';
import { auswertungHtml, lohntSich } from '../src/ui/auswertung.js';
import { starteWahl, stimme, beendeWahl } from '../src/net/abstimmung.js';
import { kartenFuer } from '../src/world/terrain.js';
import { modusById } from '../src/net/modi.js';

// Schrot: ein Schuss, ein Treffer, ein Kopftreffer; Messer zählt nicht zur Quote
const r = new Rundenwerte('royale', 'ahrweiler'); assert(!lohntSich(r.bilanz())); assert.equal(r.bilanz().quote, null);
r.schuss('schrot'); for (const kopf of [false, true, true]) r.kugel('schrot', kopf); r.schuss('schrot'); r.kugel('messer', false);
assert.deepEqual([r.schuesse, r.treffer, r.kopf], [2, 1, 1]);
// Schaden zählt nur, was wirklich verloren ging, auch vom Schild; fremde Kämpfe und Heilung nicht
const w = (an, von, vorher, nachher, heil) => r.werte({ an, von, ich: 1, vorher, nachher, name: 'Gegner ' + (an === 1 ? von : an), heil });
w(2, 1, 150, 90); w(2, 1, 90, 0); w(3, 4, 100, 0); w(1, 3, 100, 60); w(1, 0, 60, 55); w(1, 0, 55, 80, true); w(2, 0, 10, 90, true);
r.kill(2, 'Gegner 2', 'schrot', 41.6); r.kill(5, 'Gegner 5', 'messer', 0); r.tod(3, 'Gegner 3'); for (let i = 0; i < 100; i++) r.strecke(0.5); r.strecke(400);
const b = r.bilanz(); assert.deepEqual([b.schaden, b.erlitten, b.geheilt, b.kills, b.weit, b.weitVon, b.weg, b.quote, b.waffe.id, b.opfer.name, b.plage.name], [150, 45, 25, 2, 42, 'Gegner 2', 50, 0.5, 'schrot', 'Gegner 2', 'Gegner 3']);
// Rekorde: erste Runde ist keiner, je Spielart getrennt
let o = {}; const sp = { lies: () => o, schreib: (x) => { o = x; } }; assert.deepEqual(rekorde(b, sp).neu, []); assert.deepEqual(rekorde({ ...b, kills: 5, schaden: 90 }, sp), { neu: ['kills'], alt: { kills: 2, schaden: 150, weit: 42 } }); assert.deepEqual(rekorde({ ...b, art: 'gungame' }, sp).neu, []); assert.equal(o.royale.schaden, 150); assert.equal(o.royale.kills, 5);
const html = auswertungHtml({ ...b, opfer: { ...b.opfer, name: '<b>x' } }, { neu: ['weit'], alt: { weit: 3 } }, () => ({ name: 'Flinte' })); assert(/Neuer Rekord/.test(html) && /50 %/.test(html) && !/<b>x/.test(html) && !/undefined|NaN/.test(html));

// Abstimmung
const spiel = (karte = 'ahrweiler', art = 'royale') => ({ spielart: art, map: karte, phase: 'end', players: new Map([1, 2, 3].map(id => [id, { id }])), post: [], broadcast(m) { this.post.push(m); }, waehleKarte(id) { this.map = id; } }), alle = kartenFuer(modusById('royale')).map(m => m.id);
let g = spiel(alle[0]), a = starteWahl(g, 99); assert.equal(a.bis, 99); assert.equal(a.karten.at(-1), alle[0]); assert.equal(new Set(a.karten).size, Math.min(4, alle.length)); assert(a.karten.every(k => alle.includes(k)));
const [x, y] = a.karten, P = (i) => g.players.get(i); stimme(g, P(1), x); stimme(g, P(1), y); stimme(g, P(2), y); stimme(g, P(3), a.karten.at(-1)); stimme(g, P(3), 'gibtsnicht'); stimme(g, { id: 9, bot: true }, x);
assert.deepEqual(g.post.at(-1).s, { [y]: [1, 2], [alle[0]]: [3] }); g.zufall = true; assert.equal(beendeWahl(g), y); assert.equal(g.map, y); assert.equal(g.zufall, false); assert.equal(g.wahl, null); assert(/2 von 3/.test(g.post.at(-1).text)); assert.equal(beendeWahl(g), null);
// wer geht, stimmt nicht mehr; ohne Stimmen bleibt alles, auch „Zufällig“; Gleichstand entscheidet das Los
g = spiel(alle[0]); g.zufall = true; a = starteWahl(g, 1); stimme(g, P(1), a.karten[0]); g.players.delete(1); assert.equal(beendeWahl(g), null); assert(g.zufall && g.map === alle[0]);
for (const [z, i] of [[0, 0], [0.99, 1]]) { g = spiel(alle[0]); a = starteWahl(g, 1); stimme(g, P(1), a.karten[0]); stimme(g, P(2), a.karten[1]); assert.equal(beendeWahl(g, () => z), a.karten[i]); assert(/ausgelost/.test(g.post.at(-1).text)); }
g = spiel(alle[0]); a = starteWahl(g, 1); g.phase = 'lobby'; stimme(g, P(1), a.karten[0]); assert.equal(g.wahl.stimmen.size, 0);
console.log('OK · Rundenwerte, Rekorde und Kartenabstimmung');
