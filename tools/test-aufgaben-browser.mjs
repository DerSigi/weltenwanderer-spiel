// Tägliche Aufgaben im Browser: Liste in der Lobby, echte Messer-Kills von hinten in einer Runde, Meldung, Pausemenü, Siegpunkte im Shop.
// Braucht Playwright und node build.mjs. Start: node tools/test-aufgaben-browser.mjs [Bildordner]
import { createRequire } from 'node:module'; import http from 'node:http'; import path from 'node:path'; import fs from 'node:fs'; import { fileURLToPath } from 'node:url'; import assert from 'node:assert/strict';
import { aufgabenFuer, tagNr } from '../src/net/aufgaben.js';
const { chromium } = createRequire(import.meta.url)('playwright'), ORDNER = process.argv[2], SEITE = fs.readFileSync(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../dist/index.html'));
if (ORDNER) fs.mkdirSync(ORDNER, { recursive: true });
const web = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html; charset=utf-8'); r.end(SEITE); }).listen(0, '127.0.0.1'); await new Promise(f => web.once('listening', f));
let tage = 0; while (aufgabenFuer(tagNr() + tage)[2].id !== 'hinten') tage++; // Tag, an dem „3 Messer-Kills von hinten“ dran ist
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await (await b.newContext({ viewport: { width: 1280, height: 720 } })).newPage(), fehler = [];
p.setDefaultTimeout(60000); p.on('pageerror', e => fehler.push(e.stack.slice(0, 400)));
// Ohne Grafikkarte dauert jedes Bild lange: nur für Aufnahmen zeichnen (wie test-shop-browser)
await p.addInitScript(() => {
  for (const n of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'drawRangeElements']) { const o = WebGL2RenderingContext.prototype[n]; WebGL2RenderingContext.prototype[n] = function (...a) { if (window.__malen) return o.apply(this, a); }; }
});
await p.addInitScript((ms) => {
  const D = Date; window.__plus = ms; window.Date = class extends D { constructor(...a) { if (a.length) super(...a); else super(D.now() + window.__plus); } static now() { return D.now() + window.__plus; } };
  HTMLCanvasElement.prototype.requestPointerLock = () => Promise.reject(new Error('kein Mausfang im Test'));
  if (!localStorage.getItem('ww-name')) for (const [k, v] of [['ww-name', 'Tester'], ['ww-spielart', 'dm'], ['ww-bots', '6']]) localStorage.setItem(k, v);
}, tage * 864e5);
const text = (s) => p.evaluate(q => document.querySelector(q).textContent, s), klick = (s) => p.evaluate(q => document.querySelector(q).click(), s), bild = async (n) => { if (!ORDNER) return; await p.evaluate(() => new Promise(f => { window.__malen = 1; requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(f))); })); await p.screenshot({ path: `${ORDNER}/${n}.jpg`, type: 'jpeg', quality: 90 }); await p.evaluate(() => { window.__malen = 0; }); };
await p.goto(`http://127.0.0.1:${web.address().port}/?grafik=niedrig&test=1&solo=1`); await p.waitForFunction(() => window.__ww);
assert.equal(await text('#lbAufTab'), '3'); await klick('[data-tab=fortschritt]'); assert.equal(await p.locator('#lbAufgaben li').count(), 3); assert.match(await text('#lbAufgaben'), /Messer von hinten.*0 von 3/s); console.log(await p.evaluate(() => { const n = document.getElementById('lbAufTab'), r = () => Math.max(...[...document.querySelectorAll('#intro header *, .lb-tabs, .lb-tabs ~ *')].map(e => e.getBoundingClientRect().right)); const mit = r(); n.hidden = true; n.style.display = 'none'; const ohne = r(); n.style.display = ''; n.hidden = false; return 'BREITE ' + mit + ' ' + ohne; })); await bild('lobby'); console.log('ok Lobby');
await klick('[data-tab=spielen]'); await klick('#startbtn'); await p.waitForFunction(() => __ww.me.id && document.querySelector('#intro.connected') && document.querySelector('#laden').hidden);
console.log('ok beigetreten'); await p.evaluate(() => __ww.net.send({ t: 'start' })); await p.waitForFunction(() => __ww.game.phase === 'match' && __ww.me.inMatch && __ww.me.alive); console.log('ok Runde läuft');
// Hinter Bots stellen und wirklich zustechen, bis die Aufgabe geschafft ist
const stand = () => p.evaluate(() => JSON.parse(localStorage.getItem('ww-profil:tester')).d.auf), t0 = Date.now(); let a;
while (!((a = await stand())?.a.hinten?.[1])) {
  assert.ok(Date.now() - t0 < 40000, 'keine drei Treffer von hinten: ' + JSON.stringify(a));
  await p.evaluate(() => {
    const { me, remotes, nahkampf, camera } = __ww; if (!me.alive) return; me.hp = 100;
    const r = [...remotes.values()].find(x => x.alive && x.bot && x.hasPos); if (!r) return;
    const sx = Math.sin(r.yaw), sz = Math.cos(r.yaw); me.pos.set(r.cur.x + sx, r.cur.y, r.cur.z + sz); me.yaw = r.yaw; me.pitch = 0; me.slot = 2;
    camera.position.set(me.pos.x, me.pos.y + 1.5, me.pos.z); camera.rotation.set(0, r.yaw, 0, 'YXZ'); camera.updateMatrixWorld();
    nahkampf.schritt(2, true, false, true); nahkampf.schritt(0.3, true, false, false);
  });
  await p.waitForTimeout(150);
}
assert.deepEqual(a.a.hinten, [3, 2]); assert.match(await text('#aufgabe'), /geschafft/); await p.addStyleTag({ content: '#aufgabe{animation-play-state:paused!important;animation-delay:-1s!important}' }); assert.equal(await p.evaluate(() => getComputedStyle(document.getElementById('aufgabe')).opacity), '1', 'Meldung sichtbar'); await bild('meldung'); console.log('ok drei Kills von hinten', JSON.stringify(a.a));
await p.keyboard.press('Escape'); await p.waitForSelector('#menue:not([hidden])'); await klick('[data-b=aufgaben]'); assert.match(await text('#menue .aufgaben .fertig'), /von hinten/); await bild('pause'); console.log('ok Pausemenü');
await p.waitForTimeout(1800); const vorher = await p.evaluate(() => { const s = JSON.parse(localStorage.getItem('ww-profil:tester')).d; return s.siege + s.auf.alt + Object.values(s.auf.a).reduce((n, z) => n + z[1], 0); });
await p.goto(p.url() + '&lobby=shop'); await p.waitForFunction(() => window.__ww); assert.equal(+await text('#lbShopTab'), vorher); assert.ok(vorher >= 2); console.log('ok Shop: ' + vorher + ' Siegpunkte');
// Am nächsten Tag: neue Aufgaben, Punkte bleiben
await p.evaluate(() => { window.__plus += 864e5; }); await klick('[data-tab=fortschritt]'); assert.equal(await p.locator('#lbAufgaben .fertig').count(), 0); assert.doesNotMatch(await text('#lbAufgaben'), /3 von 3/); assert.equal(+await text('#lbShopTab'), vorher); console.log('ok nächster Tag');
await b.close(); web.close(); if (fehler.length) { console.error(fehler.join('\n')); process.exit(1); } console.log('test-aufgaben-browser ok');
