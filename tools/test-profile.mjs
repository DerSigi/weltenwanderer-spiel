// Konten (Benutzername + Passwort) und ihr Fortschritt (Skins, Freischaltungen). Start: node tools/test-profile.mjs
import assert from 'node:assert/strict';
import { GameServer } from '../src/net/gamelogic.js';
import { hostConnection } from '../src/net/spielnetz.js';
import { createProfilStore, profilKey, mergeProfil } from '../src/net/profile.js';
import { zaehleOrt } from '../src/net/orte.js';
import { anmeldeSchluessel, createAnmeldung } from '../src/net/konto.js';

let gespeichert = null;
const store = () => createProfilStore({ load: () => gespeichert, write: (o) => { gespeichert = JSON.parse(JSON.stringify(o)); }, delay: 0 });
const conn = (name) => ({ name, inbox: [], send(s) { this.inbox.push(JSON.parse(s)); } });
const welcome = (cn) => cn.inbox.find(m => m.t === 'welcome');
const warte = () => new Promise(r => setTimeout(r, 5));

assert.equal(profilKey('  Kai '), 'kai'); assert.equal(profilKey('KAI'), 'kai');
assert.equal(profilKey(''), null); assert.equal(profilKey('Spieler'), null); assert.equal(profilKey('Spieler 3'), null);
assert.equal(profilKey('Ein sehr langer Name mit Rest'), 'ein sehr langer');

const PW = 'Drachenkaese-7', key = await anmeldeSchluessel('Kai', PW), falsch = await anmeldeSchluessel('Kai', 'falschfalsch');
assert.match(key, /^[0-9a-f]{64}$/);
assert.equal(await anmeldeSchluessel(' KAI ', PW), key);
assert.notEqual(await anmeldeSchluessel('Lea', PW), key);
const hello = (game, cn, name, profil, konto, skin = 'wanderer', glider = 'standard') => game.hello(cn, { t: 'hello', name, skin, glider, profil, konto });
const abgelehnt = (cn) => cn.inbox.filter(m => m.t === 'anmeldung').at(-1)?.grund;

// Stand aus der Zeit vor den Konten
gespeichert = { kai: { d: { ep: 700, siege: 2 }, skin: 'wanderer', glider: 'standard', ts: 1 } };

// 1) Kai legt am ersten Rechner ein Konto an, übernimmt den alten Stand, schaltet frei und wählt einen Skin
let game = new GameServer(null, { profiles: store() });
const a = conn('Kai');
await hello(game, a, 'Kai', { d: { ep: 500, matches: 3 }, ts: 0 }, { key, neu: true });
assert.equal(welcome(a).konto, 'neu');
assert.equal(welcome(a).profil.d.ep, 700); assert.equal(welcome(a).profil.d.siege, 2);
game.handle(a, { t: 'profil', profil: { d: { ep: 900, matches: 4, kills: 7 }, skin: 'nebelfuchs', glider: 'melonensegel', ts: Date.now() - 60000 } });
// Werte können nicht sinken, Unsinn wird verworfen
game.handle(a, { t: 'profil', profil: { d: { ep: 10, matches: -5, kills: 'x' }, skin: 'gibtsnicht', ts: 5 } });
await warte();
assert.deepEqual(gespeichert.kai.d, { sekunden: 0, matches: 4, kills: 7, siege: 2, ep: 900, stat: { m: {}, p: [] }, auf: { t: 0, alt: 0, a: {} }, clan: {}, waffen: {}, sets: [], orte: {} });
assert.equal(gespeichert.kai.skin, 'nebelfuchs');
// Gespeichert sind nur Salz und Hash, weder Passwort noch Anmeldeschlüssel; nichts davon geht an die Spieler
const datei = JSON.stringify(gespeichert);
assert.match(gespeichert.kai.konto.salz, /^[0-9a-f]{32}$/); assert.ok(!datei.includes(PW) && !datei.includes(key));
assert.ok(!JSON.stringify(a.inbox).includes(gespeichert.kai.konto.hash) && !JSON.stringify(a.inbox).includes(gespeichert.kai.konto.salz));

// 2) Server neu gestartet, neues Gerät: ohne bzw. mit falschem Passwort kein Beitritt, mit richtigem auf derselben Verbindung alles zurück
game = new GameServer(null, { profiles: store() });
const b = conn('kai');
await hello(game, b, 'kai', { d: {} }); assert.equal(abgelehnt(b), 'konto');
await hello(game, b, 'kai', { d: {} }, { key: falsch, neu: true }); assert.equal(abgelehnt(b), 'passwort');
await hello(game, b, 'kai', { d: {} }, { key: 'x' }); assert.equal(abgelehnt(b), 'passwort');
game.handle(b, { t: 'profil', profil: { d: { ep: 99999 } } });
assert.equal(game.players.size, 0); assert.equal(welcome(b), undefined);
await hello(game, b, 'kai', { d: {}, ts: 0 }, { key });
const w = welcome(b);
assert.equal(w.konto, 'ok'); assert.equal(w.skin, 'nebelfuchs'); assert.equal(w.glider, 'melonensegel');
assert.equal(w.profil.d.ep, 900); assert.equal(b.player.skin, 'nebelfuchs');

// 3) Neuere Wahl auf dem Gerät gewinnt
const d = conn('Kai'); await hello(game, d, 'Kai', { d: {}, ts: Date.now() }, { key }, 'pilzpilot');
assert.equal(welcome(d).skin, 'pilzpilot');

// 4) Gast mit freiem Namen spielt mit, wird aber nicht gespeichert; Tippfehler beim Anmelden legt kein Konto an
const c = conn('Lea'); await hello(game, c, 'Lea', { d: { ep: 50 }, ts: 1 }, undefined, 'pilzpilot');
assert.equal(welcome(c).profil, undefined); assert.equal(welcome(c).skin, 'pilzpilot');
assert.equal(welcome(c).players.find(p => p.name === 'kai').skin, 'nebelfuchs');
game.handle(c, { t: 'profil', profil: { d: { ep: 60 } } });
const e = conn('Mia'); await hello(game, e, 'Mia', {}, { key: falsch, neu: false }); assert.equal(abgelehnt(e), 'unbekannt');
const f = conn('?'); await hello(game, f, '', {}, { key, neu: true }); assert.equal(abgelehnt(f), 'name');
await warte(); assert.deepEqual(Object.keys(gespeichert), ['kai']);

// 5) Verbindung bricht während der Prüfung ab: kein Geist in der Runde. Doppeltes hello: nur ein Beitritt
let n = game.players.size; const g = conn('Kai'), lauf = hello(game, g, 'Kai', {}, { key }); game.leave(g); await lauf; assert.equal(game.players.size, n);
const h = conn('Kai'); await Promise.all([hello(game, h, 'Kai', {}, { key }), hello(game, h, 'Kai', {}, { key })]); assert.equal(game.players.size, n + 1);

// 6) Nach fünf falschen Versuchen eine Minute Pause, auch bei gleichzeitigen Versuchen und richtigem Passwort
let zeit = 0; const an = createAnmeldung(store(), { jetzt: () => zeit });
const r = await Promise.all(Array.from({ length: 7 }, () => an('Kai', { key: falsch })));
assert.deepEqual(r.map(x => x.grund), [...Array(5).fill('passwort'), 'gesperrt', 'gesperrt']);
assert.deepEqual(await an('Kai', { key }), { ok: false, grund: 'gesperrt', warte: 60 });
zeit = 60001; assert.deepEqual(await an('Kai', { key }), { ok: true, neu: false });

// 7) Solo: keine Prüfung, kein Profil im welcome
const solo = new GameServer(), s1 = conn('Kai'); solo.join(s1, 'Kai', 'wanderer', 'standard', {});
assert.equal(welcome(s1).profil, undefined);

// 8) Tailscale-Gastgeber im Browser: Gäste warten auf ihn (er bleibt Leiter), Konten liegen in seinem localStorage
const lager = {}; globalThis.localStorage = { getItem: k => lager[k] ?? null, setItem: (k, v) => { lager[k] = v; } };
const raus = [], drin = [], sock = { readyState: 1, send: (t) => raus.push(JSON.parse(t)) };
const vomGast = (msg) => sock.onmessage({ data: JSON.stringify({ id: 1, data: JSON.stringify(msg) }) });
const anGast = (t) => raus.map(x => x.data && JSON.parse(x.data)).filter(m => m?.t === t);
const bis = async (f) => { for (let i = 0; i < 200 && !f(); i++) await new Promise(r => setTimeout(r, 10)); assert.ok(f()); };
const wirt = hostConnection(sock, (m) => drin.push(m), () => {}, null);
vomGast({ t: 'hello', name: 'Lea' }); await new Promise(r => setTimeout(r, 30)); assert.equal(raus.length, 0);
wirt.hello('Kai', 'wanderer', 'standard', { d: { ep: 5 } }, { key, neu: true });
await bis(() => anGast('welcome').length);
const wk = drin.find(m => m.t === 'welcome'); assert.equal(wk.konto, 'neu'); assert.equal(anGast('welcome')[0].host, wk.id);
sock.onmessage({ data: JSON.stringify({ id: 1 }) }); raus.length = 0;
vomGast({ t: 'hello', name: 'Kai' }); await bis(() => anGast('anmeldung').length); assert.equal(anGast('anmeldung')[0].grund, 'konto');
vomGast({ t: 'hello', name: 'Kai', konto: { key } }); await bis(() => anGast('welcome').length); assert.equal(anGast('welcome')[0].profil.d.ep, 5);
sock.onclose(); await new Promise(r => setTimeout(r, 1600)); // Speicher schreibt gebündelt nach 1,5 s
assert.ok(JSON.parse(lager['ww-host-profile']).kai.konto.hash);

assert.deepEqual(mergeProfil({ d: { ep: 5 }, skin: 'pilzpilot', kauf: ['skin:a', 'emote:b'], ts: 3 }, { d: { ep: 2, kills: 1 }, skin: 'nebelfuchs', kauf: ['skin:a', 'gleiter:c', 'Unsinn', 5], ts: 2 }),
  { d: { sekunden: 0, matches: 0, kills: 1, siege: 0, ep: 5, stat: { m: {}, p: [] }, auf: { t: 0, alt: 0, a: {} }, clan: {}, waffen: {}, sets: [], orte: {} }, skin: 'pilzpilot', glider: 'standard', siegpose: 'stolz', messer: 'feldmesser', ausweis: { banner: 'feldweg', bild: 'wanderer', titel: 'neuling' }, haut: {}, aufbau: {}, kauf: ['emote:b', 'gleiter:c', 'skin:a'], ts: 3 });
// Besuchte Welten: je Wert zählt der größere, Unsinn fällt weg, der erste Besuch und der erste Sieg geben einen Stempel
assert.deepEqual(mergeProfil({ d: { orte: { himeji: [4, 1], luxor: [2, 0] } } }, { d: { orte: { himeji: [3, 2], 'Böse!': [1, 1], stadt: 'x' } } }).d.orte, { himeji: [4, 2], luxor: [2, 0] });
{ const o = {}; assert.deepEqual([zaehleOrt(o, 'insel', { n: 1 }), zaehleOrt(o, 'insel', { n: 1 }), zaehleOrt(o, 'insel', { s: 1 }), zaehleOrt(o, 'insel', { s: 1 })], [true, false, true, false]); assert.deepEqual(o, { insel: [2, 2] }); }
console.log('test-profile ok');
