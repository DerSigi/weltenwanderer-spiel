// Bereich „Bots“ im Pausemenü mit echten Klicks: hinzufügen, einzeln und alle kicken. Vorher bauen: node build.mjs
// Start: node tools/test-bots-verwalten-browser.mjs [Bilderordner außerhalb des Repos]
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
const bots = () => seite.evaluate(() => [[...__ww.net.server.players.values()].filter(p => p.bot).length, [...__ww.remotes.values()].filter(r => r.bot).length, document.querySelectorAll('#botsSet .bots-zeile').length]);
const warte = n => seite.waitForFunction(n => [...__ww.remotes.values()].filter(r => r.bot).length === n && document.querySelectorAll('#botsSet .bots-zeile').length === n, n);
const bild = async name => { if (!bilder) return; await seite.evaluate(() => { __ww.update(1 / 60, performance.now() / 1000); window.zeichne(1 / 60); }); await seite.screenshot({ path: `${bilder}/${name}.png`, timeout: 90000 }); };
await oeffnen(); await seite.evaluate(() => { localStorage.setItem('ww-arena-map', 'viertel'); localStorage.setItem('ww-spielart', 'dm'); localStorage.setItem('ww-bots', '3'); });

for (const art of ['dm', 'tdm']) {
  await seite.evaluate(a => localStorage.setItem('ww-spielart', a), art); await oeffnen(); await seite.fill('#pname', 'Tester'); await seite.click('#startbtn');
  await seite.waitForFunction(a => __ww.me.id && document.querySelector('#intro.connected') && document.querySelector('#laden').hidden && __ww.game.spielart === a, art);
  await seite.evaluate(() => { __ww.net.send({ t: 'settings', botCount: 3 }); __ww.net.send({ t: 'start' }); }); await seite.waitForFunction(() => __ww.game.phase === 'match');
  await seite.keyboard.press('Escape'); if (!await seite.isVisible('#menue')) await seite.keyboard.press('Escape');
  await seite.click('#menue nav [data-b=bots]'); await warte(3);
  if (art === 'dm') { await seite.click('[data-bot=dazu]'); await seite.click('[data-bot=dazu]'); await warte(5); }
  else {
    const team = () => seite.evaluate(() => [...__ww.net.server.players.values()].filter(p => p.team === __ww.me.team).length), vor = await team();
    await seite.click('[data-bot=wir]'); await seite.click('[data-bot=gegner]'); await warte(5); assert.equal(await team(), vor + 1, 'ein Bot im eigenen Team, einer beim Gegner');
  }
  await seite.waitForTimeout(1500); await bild('bots-' + art);
  const id = await seite.evaluate(() => { const k = document.querySelector('.bots-zeile [data-bot=weg]'); return +k.dataset.id; });
  await seite.click(`[data-id="${id}"]`); await warte(4); assert.equal(await seite.evaluate(i => __ww.remotes.has(i) || __ww.net.server.players.has(i), id), false);
  await seite.click('[data-bot=alle]'); assert.deepEqual(await bots(), [4, 4, 4], 'erst nachfragen'); await seite.click('[data-bot=alle]'); await warte(0); assert.deepEqual(await bots(), [0, 0, 0]);
}
assert.deepEqual(fehler, []); await browser.close(); console.log('OK · Bots im Pausemenü');
