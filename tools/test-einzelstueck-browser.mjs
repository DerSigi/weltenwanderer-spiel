// Creator-Karambit im Browser: Sigi hat es im Spind, ein anderes Konto sieht es weder im Spind noch im Shop oder Fortschritt; Ansehen mit dem Drachen im Spiel.
// Start (nach node build.mjs): node tools/test-einzelstueck-browser.mjs [Bildordner] [Sekunden,…]
import { createRequire } from 'node:module'; import http from 'node:http'; import path from 'node:path'; import fs from 'node:fs'; import { fileURLToPath } from 'node:url'; import assert from 'node:assert/strict';
const { chromium } = createRequire(import.meta.url)('playwright'), ORDNER = process.argv[2], ZEITEN = (process.argv[3] || '1.7,3.8,7.5').split(',').map(Number), SEITE = fs.readFileSync(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../dist/index.html')), ID = 'karambit-creator';
const web = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html; charset=utf-8'); r.end(SEITE); }).listen(0, '127.0.0.1'); await new Promise(f => web.once('listening', f)); const URL0 = `http://127.0.0.1:${web.address().port}/`;
if (ORDNER) fs.mkdirSync(ORDNER, { recursive: true }); const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), fehler = [];
async function seite(name, url, malen) {
  const c = await b.newContext({ viewport: { width: 1280, height: 720 } }), p = await c.newPage(); p.setDefaultTimeout(120000); p.on('pageerror', e => fehler.push(e.stack.slice(0, 400))); p.on('console', m => m.type() === 'error' && fehler.push(m.text().slice(0, 400)));
  await p.addInitScript(([n, m]) => { // ohne Grafikkarte nur zeichnen, wenn ein Bild gebraucht wird (wie test-shop-browser)
    window.__malen = m; for (const f of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'drawRangeElements']) { const o = WebGL2RenderingContext.prototype[f]; WebGL2RenderingContext.prototype[f] = function (...a) { if (window.__malen) return o.apply(this, a); }; }
    localStorage.setItem('ww-name', n); localStorage.setItem('ww-konto', JSON.stringify({ name: n, key: 'a'.repeat(64), ok: true, neu: false })); localStorage.setItem('ww-profil:' + n.toLowerCase(), JSON.stringify({ d: { siege: 90, matches: 200, ep: 90000, kills: 300, sekunden: 90000 }, messer: 'karambit-creator', ts: 5 })); }, [name, malen]);
  await p.goto(URL0 + url); return p;
}
const da = (p) => p.evaluate(i => document.getElementById('intro').innerHTML.includes(i) || document.getElementById('intro').textContent.includes('Creator-Karambit'), ID), klick = (p, s) => p.evaluate(q => document.querySelector(q).click(), s), lobby = '?grafik=niedrig&test=1&solo=1&lobby=';
async function auswahl(name, soll) {
  const p = await seite(name, lobby + 'spind', !!ORDNER && soll); await p.waitForFunction(() => window.__ww && document.querySelectorAll('#lbSkins .lb-card').length > 5);
  await klick(p, '[data-kat="messer"]'); assert.equal(await p.locator(`[data-item="${ID}"]`).count(), +soll, name + ' im Spind'); console.log(name, await p.locator('#lbSpindCount').textContent());
  if (soll && ORDNER) { await klick(p, `[data-item="${ID}"]`); await p.waitForFunction(() => ![...document.querySelectorAll('#intro img[data-foto]')].some(i => i.offsetParent && i.src.startsWith('data:image/gif'))); await p.waitForTimeout(1500); await p.screenshot({ path: ORDNER + '/spind-sigi.jpg', type: 'jpeg', quality: 90 }); }
  if (!soll) for (const tab of ['shop', 'fortschritt', 'spind']) { await klick(p, `[data-tab="${tab}"]`); await p.waitForTimeout(200); if (tab === 'shop') for (const k of ['messer', 'kiste']) { await klick(p, `[data-kat="${k}"]`); assert.ok(!await da(p), `${name}: ${tab} ${k}`); } assert.ok(!await da(p), `${name}: ${tab}`); }
  await p.context().close();
}
async function spiel() {
  const p = await seite('Sigi', '?shot=40,404,0,-0.05,1.7&demo=fp&test=1&grafik=mittel&messer=' + ID, true); await p.waitForFunction(() => document.title.startsWith('done'));
  const hand = await p.evaluate(() => { const { me, egoWaffe, update, switchSlot } = __ww; requestAnimationFrame = () => 0; me.slot = 2; switchSlot(2); window.__t = 0; window.__lauf = (n) => { for (let i = 0; i < n; i++) { update(1 / 60, 20 + __t); __t += 1 / 60; } }; __lauf(90); dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyI' })); __t = 0; return egoWaffe.siehtAn; }); assert.ok(hand, 'I startet das Ansehen');
  for (const z of ZEITEN) { const url = await p.evaluate(z => { __lauf(Math.round((z - __t) * 60)); for (let i = 0; i < 2; i++) __ww.grafik.render(1 / 60); const d = __ww.camera.getObjectByName('drache'); return [d.visible, __ww.renderer.domElement.toDataURL('image/jpeg', 0.92)]; }, z); assert.ok(url[0], `Drache bei ${z} s`); if (ORDNER) fs.writeFileSync(`${ORDNER}/drache-${z}.jpg`, Buffer.from(url[1].split(',')[1], 'base64')); }
  await p.evaluate(() => { __lauf(Math.round((11 - __t) * 60)); }); assert.equal(await p.evaluate(() => __ww.egoWaffe.siehtAn || __ww.camera.getObjectByName('drache').visible), false, 'danach ist er weg'); await p.context().close();
}
const e = await Promise.allSettled([auswahl('Sigi', true), auswahl('Torben', false), spiel()]); await b.close(); web.close();
for (const x of e) if (x.status === 'rejected') throw x.reason; assert.deepEqual(fehler, []); console.log('test-einzelstueck-browser ok');
