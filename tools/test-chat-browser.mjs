// Teamchat im echten Spiel: Bots füllen das eigene Team auf, T öffnet die Zeile, Buchstaben steuern dabei nicht die Figur, Bots antworten.
// Vorher bauen: node build.mjs
// Start: node tools/test-chat-browser.mjs [Bilderordner außerhalb des Repos]
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright');

const bilder = process.argv[2] || '', datei = fileURLToPath(new URL('../dist/index.html', import.meta.url));
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const seite = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: bilder ? 2 : 1 });
seite.setDefaultTimeout(60000); const fehler = []; seite.on('pageerror', e => fehler.push(e.message));
await seite.addInitScript(() => { HTMLCanvasElement.prototype.requestPointerLock = () => Promise.reject(new Error('kein Mausfang im Test')); });
const oeffnen = async () => {
  await seite.goto(`file://${datei}?grafik=niedrig&test=1`);
  await seite.evaluate(() => { const g = __ww.grafik, r = __ww.renderer, zeichnen = g.render.bind(g), echt = r.render, leer = () => {}; window.zeichne = dt => { r.render = echt; zeichnen(dt); r.render = leer; }; g.render = leer; r.render = leer; }); // gezeichnet wird nur auf Wunsch
};
await oeffnen(); await seite.evaluate(() => { localStorage.setItem('ww-map', 'insel'); localStorage.setItem('ww-spielart', 'royale'); }); await oeffnen();
await seite.fill('#pname', 'Tester'); await seite.click('[data-mode="4"]'); await seite.fill('#bots', '11'); await seite.press('#bots', 'Tab'); await seite.click('#startbtn');
await seite.waitForFunction(() => __ww.me.id && document.querySelector('#intro.connected') && document.querySelector('#laden').hidden && __ww.net.server.botCount === 11);
await seite.evaluate(() => __ww.net.send({ t: 'start' })); await seite.waitForFunction(() => __ww.game.phase !== 'lobby');
assert.equal(await seite.evaluate(() => { const s = __ww.net.server; return [...s.players.values()].filter(p => p.bot && p.team === s.players.get(__ww.me.id).team).length; }), 3, 'Bots füllen das Team des Spielers auf');
// Landen: Spieler und sein Team auf festen Boden setzen
await seite.evaluate(() => { const { me, net, world } = __ww, s = net.server, ich = s.players.get(me.id), k = s.collision.kisten.find(c => c.kind === 'chest'); me.air = null; me.pos.set(k.x + 3, k.y + 0.3, k.z + 3); ich.state = { ...ich.state, p: me.pos.toArray(), po: 'idle' };
  for (const b of s.players.values()) if (b.bot && b.team === ich.team) { b.ai.dest = [k.x + 1 + b.id % 3, k.y + 0.05, k.z + 4]; b.state.p = b.ai.dest.slice(); b.state.p[1] += 0.5; b.state.po = 'glide'; b.ai.kursFest = true; b.ai.kursAb = Infinity; } });
await seite.waitForTimeout(2500); await seite.keyboard.press('t');
assert(await seite.evaluate(() => document.activeElement === document.querySelector('#chat input')), 'T öffnet die Chatzeile'); assert.equal(await seite.inputValue('#chat input'), '', 'das T selbst landet nicht im Feld');
await seite.keyboard.type('folgt mir'); if (bilder) await bild('chat-offen'); await seite.keyboard.press('Enter');
await seite.waitForFunction(() => /Tester folgt mir/.test(document.querySelector('#chat .zeilen').textContent));
await seite.waitForFunction(() => /(Ich folge dir|Bin direkt hinter dir)/.test(document.querySelector('#chat .zeilen').textContent));
assert(await seite.evaluate(() => document.querySelector('#chat form').hidden), 'Enter schließt die Zeile');
// Tab wechselt den Kanal, beim nächsten Öffnen bleibt er; Kurzbefehl zurück ins Team
const an = () => seite.textContent('#chat .kanaele [aria-checked=true]'); await seite.keyboard.press('t'); assert.equal(await an(), 'Team'); await seite.keyboard.press('Tab'); assert.equal(await an(), 'Lobby'); await seite.keyboard.type('alle da?'); await seite.keyboard.press('Enter');
await seite.waitForFunction(() => /Lobby Tester alle da\?/.test(document.querySelector('#chat .zeilen').textContent)); await seite.waitForTimeout(500); await seite.keyboard.press('t'); assert.equal(await an(), 'Lobby'); await seite.keyboard.type('/t zurück im Team'); await seite.keyboard.press('Enter');
await seite.waitForFunction(() => /Team Tester zurück im Team/.test(document.querySelector('#chat .zeilen').textContent));
await seite.keyboard.press('t'); await seite.keyboard.type('m'); await seite.keyboard.press('Escape');
assert(await seite.evaluate(() => document.querySelector('#chat form').hidden && document.querySelector('#menue').hidden), 'Esc schließt nur die Zeile'); assert.equal(await seite.evaluate(() => document.querySelectorAll('#chat .zeilen div').length > 1), true);
if (bilder) { await seite.evaluate(() => { const s = __ww.net.server, b = [...s.players.values()].find(p => p.bot && p.team === s.players.get(__ww.me.id).team), g = [...s.players.values()].find(p => p.bot && p.team !== b.team); s.handle(b.conn, { t: 'ping', x: b.state.p[0] + 12, y: b.state.p[1], z: b.state.p[2] + 6 }); s.handle(b.conn, { t: 'chat', text: 'Gegner gesichtet, 40 Meter im Norden!' }); const m = __ww.me; m.yaw = Math.atan2(m.pos.x - b.state.p[0], m.pos.z - b.state.p[2]); m.pitch = -0.1; }); await seite.waitForTimeout(400); await bild('chat'); }
async function bild(name) { await seite.evaluate(() => { __ww.update(1 / 60, performance.now() / 1000); window.zeichne(1 / 60); }); await seite.screenshot({ path: `${bilder}/${name}.png`, timeout: 90000 }); }
assert.deepEqual(fehler, []); await browser.close(); console.log('OK · Teamchat mit Bots');
