// Shop im Browser: Reiter, Kauf mit Bestätigung, Kiste mit Spinner, Neuladen. Braucht Playwright und node build.mjs.
// Start: node tools/test-shop-browser.mjs [Bildordner] [Siege=30]
import { createRequire } from 'node:module'; import http from 'node:http'; import path from 'node:path'; import fs from 'node:fs'; import { fileURLToPath } from 'node:url'; import assert from 'node:assert/strict';
const { chromium } = createRequire(import.meta.url)('playwright'), ORDNER = process.argv[2], SIEGE = +(process.argv[3] || 30), SEITE = fs.readFileSync(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../dist/index.html'));
// Über http statt file://: dort verliert der Testbrowser beim Neuladen manchmal den localStorage
const web = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html; charset=utf-8'); r.end(SEITE); }).listen(0, '127.0.0.1'); await new Promise(f => web.once('listening', f)); const DATEI = `http://127.0.0.1:${web.address().port}/`;
if (ORDNER) fs.mkdirSync(ORDNER, { recursive: true });
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), c = await b.newContext({ viewport: { width: 1280, height: 720 } }), p = await c.newPage(), fehler = [], t0 = Date.now();
p.setDefaultTimeout(90000); p.on('pageerror', e => fehler.push(e.stack.slice(0, 400))); p.on('console', m => m.type() === 'error' && fehler.push(m.text().slice(0, 300)));
// Ohne Grafikkarte dauert jedes Bild lange, geprüft wird aber die Oberfläche: nur für Aufnahmen zeichnen (wie test-konto)
await p.addInitScript(() => {
  for (const n of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'drawRangeElements']) { const o = WebGL2RenderingContext.prototype[n]; WebGL2RenderingContext.prototype[n] = function (...a) { if (window.__malen) return o.apply(this, a); }; }
  const raf = requestAnimationFrame.bind(window); window.requestAnimationFrame = f => window.__malen ? raf(f) : setTimeout(() => raf(f), 60);
});
await p.addInitScript((n) => { if (localStorage.getItem('ww-name')) return; localStorage.setItem('ww-name', 'Tester'); localStorage.setItem('ww-profil:tester', JSON.stringify({ d: { siege: n, matches: 60, ep: 4000, kills: 80, sekunden: 9000 }, ts: 1 })); }, SIEGE);
const log = (x) => console.log(((Date.now() - t0) / 1000).toFixed(0).padStart(4) + ' s ok', x);
const text = (s) => p.locator(s).textContent(), punkte = async () => +(await p.evaluate(() => document.getElementById('lbShopTab').textContent) || 0);
const klick = (s) => p.evaluate(q => { const e = document.querySelector(q); if (!e) throw new Error('fehlt: ' + q); e.click(); }, s);
// Bilder erst, wenn alle Vorschaubilder da sind und die Kamera steht
const bild = async (n, warte = 1500) => { if (!ORDNER) return; await p.waitForFunction(() => ![...document.querySelectorAll('#intro img[data-foto]')].some(i => i.offsetParent && i.src.startsWith('data:image/gif'))); await p.waitForTimeout(warte); await p.screenshot({ path: `${ORDNER}/${n}.jpg`, type: 'jpeg', quality: 90 }); };
if (ORDNER) await p.addInitScript(() => { window.__malen = 1; });
await p.goto(DATEI + '?grafik=niedrig&test=1&lobby=shop&solo=1'); await p.waitForFunction(() => window.__ww && document.querySelectorAll('#lbSkins .lb-card').length > 5);
assert.equal(await punkte(), SIEGE); assert.match(await text('#lbSpindCount'), new RegExp(SIEGE + ' Siegpunkte')); log('Shop offen');
await klick('[data-item="der-stein"]'); assert.match(await text('#lbSkinName'), /Der Stein/); assert.match(await text('#lbEquip'), /kaufen/); await bild('shop-outfits', 4000);
await klick('#lbEquip'); assert.match(await text('#lbEquip'), /bestätigen/); assert.equal(await punkte(), SIEGE, 'erster Klick kauft nicht');
await klick('#lbEquip'); assert.equal(await punkte(), SIEGE - 3); assert.equal(await text('#lbEquip'), 'Ausrüsten'); await klick('#lbEquip'); assert.equal(await text('#lbEquip'), 'Ausgerüstet'); log('Outfit gekauft und angezogen');
for (const [k, id] of [['gleiter', 'e-gitarre'], ['emote', 'torjubel'], ['pose', null], ['messer', 'dolch-tiefsee']]) { await klick(`[data-kat="${k}"]`); if (id) await klick(`[data-item="${id}"]`); assert.ok(await p.locator('#lbSkins .lb-card').count() >= 5); await bild('shop-' + k, k === 'gleiter' ? 4000 : 1500); } log('Gleiter, Emotes, Siegesposen, Messer');
await klick('[data-kat="kiste"]'); assert.match(await text('#lbSkinName'), /Starkiste/); assert.match(await text('#lbEquip'), /öffnen/); await bild('shop-kisten', 3000);
await klick('[data-kiste="klingen"]'); assert.match(await text('#lbSkinName'), /Klingenkiste/); await bild('shop-klingenkiste', 3000); await klick('[data-kiste="star"]');
const vor = await punkte(), kauf = () => p.evaluate(() => JSON.parse(localStorage.getItem('ww-profil:tester')).kauf);
await klick('#lbEquip'); await p.waitForFunction(() => !document.getElementById('lbSpinner').hidden); assert.equal(await punkte(), vor - 2); const da = await kauf(); assert.ok(da.some(x => x.endsWith('@star')), 'Gewinn sofort gespeichert');
if (ORDNER) { await p.waitForTimeout(1200); await p.screenshot({ path: `${ORDNER}/spinner-laeuft.jpg`, type: 'jpeg', quality: 90 }); }
await p.waitForSelector('.sp-fertig [data-sp=zu]'); const name = await text('.sp-fuss b'), mitte = await p.evaluate(() => { const t = document.querySelector('.treffer'), m = document.querySelector('.sp-marke').getBoundingClientRect(); return new Promise(f => setTimeout(() => { const r = t.getBoundingClientRect(); f([t.querySelector('b').textContent, m.left > r.left && m.right < r.right]); }, 600)); });
assert.deepEqual(mitte, [name, true], 'Band hält auf dem Gewinn'); await bild('spinner-gewinn', 500); log('Kiste: ' + name);
await klick('[data-sp=noch]'); await p.keyboard.press('Space'); await p.waitForSelector('.sp-fertig [data-sp=zu]'); assert.equal(await punkte(), vor - 4); await klick('[data-sp=zu]'); assert.ok(await p.evaluate(() => document.getElementById('lbSpinner').hidden)); log('zweite Kiste übersprungen');
const alt = await kauf(); await p.reload(); await p.waitForFunction(() => window.__ww && document.querySelectorAll('#lbSkins .lb-card').length > 5); assert.deepEqual(await kauf(), alt); assert.equal(await punkte(), vor - 4); assert.equal(await p.evaluate(() => window.__ww.lobby.skin()), 'der-stein'); log('nach dem Neuladen alles da');
await b.close(); web.close(); if (fehler.length) { console.error(fehler.join('\n')); process.exit(1); } console.log('test-shop-browser ok');
