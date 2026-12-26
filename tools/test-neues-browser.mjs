// Neuigkeiten im Browser: Karte mit dem neuesten Update auf dem Startbildschirm, Auswahlliste, Bilder, Pfeiltasten.
// Braucht Playwright und node build.mjs. Start: node tools/test-neues-browser.mjs [Bildordner|-] [Breite=1280]
import { createRequire } from 'node:module'; import http from 'node:http'; import path from 'node:path'; import fs from 'node:fs'; import { fileURLToPath } from 'node:url'; import assert from 'node:assert/strict';
import { neues } from './neues.mjs';
const { chromium } = createRequire(import.meta.url)('playwright'), ORDNER = process.argv[2] === '-' ? '' : process.argv[2], BREITE = +(process.argv[3] || 1280), LISTE = neues(), SEITE = fs.readFileSync(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../dist/index.html'));
if (ORDNER) fs.mkdirSync(ORDNER, { recursive: true });
const web = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html; charset=utf-8'); r.end(SEITE); }).listen(0, '127.0.0.1'); await new Promise(f => web.once('listening', f));
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await (await b.newContext({ viewport: { width: BREITE, height: Math.round(BREITE * 9 / 16) } })).newPage(), fehler = [];
p.setDefaultTimeout(60000); p.on('pageerror', e => fehler.push(e.stack.slice(0, 400)));
// Ohne Grafikkarte dauert jedes Bild lange: nur für Aufnahmen zeichnen (wie test-shop-browser)
await p.addInitScript(() => {
  for (const n of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'drawRangeElements']) { const o = WebGL2RenderingContext.prototype[n]; WebGL2RenderingContext.prototype[n] = function (...a) { if (window.__malen) return o.apply(this, a); }; }
  localStorage.setItem('ww-name', 'Tester'); localStorage.setItem('ww-fps', '0');
});
const text = (s) => p.locator(s).first().textContent(), bild = async (n) => { if (!ORDNER) return; await p.evaluate(() => new Promise(f => { window.__malen = 1; requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(f))); })); await p.screenshot({ path: `${ORDNER}/${n}.jpg`, type: 'jpeg', quality: 90 }); await p.evaluate(() => { window.__malen = 0; }); };
const titel = (u) => u.version ? 'Version ' + u.version + (u.artikel ? ': ' + u.artikel.titel : '') : u.punkte[0][0];
const inListe = (u) => u.version ? 'Version ' + u.version : titel(u), bilderZahl = (u) => u.artikel ? u.artikel.bilder.length : u.punkte.flatMap(x => x[2].bilder || []).length;
await p.goto(`http://127.0.0.1:${web.address().port}/?grafik=niedrig&test=1&solo=1`); await p.waitForFunction(() => window.__ww);
// Startbildschirm: Karte sichtbar, zeigt das Neueste und liegt auf nichts anderem
assert.equal(await text('#lbNeu b'), titel(LISTE[0])); const kasten = (s) => p.locator(s).boundingBox(), karte = await kasten('#lbNeu'), auf = await kasten('#lbHeute'), knopf = await kasten('#lbEmoteBtn');
assert(auf.y + auf.height <= karte.y && karte.y + karte.height <= knopf.y, 'Karte zwischen Aufgaben und Knöpfen'); await bild('start'); console.log('ok Startbildschirm');
await p.evaluate(() => document.querySelector('#lbNeu').click()); assert.equal(await p.locator('button[data-tab=neues]').getAttribute('aria-selected'), 'true');
assert.equal(await p.locator('[data-ne]').count(), LISTE.length); assert.equal(await text('[data-ne]'), inListe(LISTE[0]) + await text('[data-ne] small')); assert.equal(await text('.ne-inhalt h2'), titel(LISTE[0])); assert.match(await text('.ne-wann'), /von (Krewan|DerSigi)/); assert.doesNotMatch(await text('.ne-inhalt'), /– Krewan/); await bild('neueste'); console.log('ok Liste');
// Jedes Update ist wählbar, alle Bilder laden
const gesehen = await p.evaluate(async () => {
  const aus = [];
  for (const k of document.querySelectorAll('[data-ne]')) {
    k.click(); const bilder = [...document.querySelectorAll('.ne-inhalt img')];
    aus.push([document.querySelector('.ne-inhalt h2').textContent, document.querySelectorAll('[data-ne][aria-current=true]').length, await Promise.all(bilder.map(b => b.decode().then(() => b.naturalWidth, () => 0)))]);
  }
  return aus;
});
for (const [i, u] of LISTE.entries()) {
  const [kopf, gewaehlt, breit] = gesehen[i]; assert.equal(kopf, titel(u)); assert.equal(gewaehlt, 1);
  assert.equal(breit.length, bilderZahl(u)); assert(breit.every(w => w >= 400), 'Bild lädt nicht: ' + kopf);
}
const bilder = gesehen.reduce((n, g) => n + g[2].length, 0);
console.log(`ok ${LISTE.length} Updates mit ${bilder} Bildern`);
// Große Version: jedes Kapitel ist über seinen Knopf erreichbar
for (const [i, u] of LISTE.entries()) if (u.artikel) {
  await p.evaluate(n => document.querySelector(`[data-ne="${n}"]`).click(), i); await p.emulateMedia({ reducedMotion: 'reduce' }); assert.equal(await p.locator('[data-kap]').count(), u.artikel.kapitel.length);
  for (let k = 0; k < u.artikel.kapitel.length; k++) {
    const da = await p.evaluate(n => { document.querySelector(`[data-kap="${n}"]`).click(); const e = document.querySelector('.ne-inhalt'), r = e.getBoundingClientRect(), o = e.querySelector(`[data-kapitel="${n}"]`).getBoundingClientRect(); return o.top < r.bottom - 40 && o.bottom > r.top; }, k); assert(da, 'Kapitel ' + u.artikel.kapitel[k]);
    await bild(`version-${u.version}-${k}`);
  }
  assert(await p.evaluate(() => { const e = document.querySelector('.ne-inhalt'); return e.scrollWidth <= e.clientWidth + 1; }), 'Text ragt nicht zur Seite hinaus'); console.log(`ok Version ${u.version} mit ${u.artikel.kapitel.length} Kapiteln`);
}
// Pfeiltasten wählen, zurück über die Karte steht wieder das Neueste da
await p.evaluate(() => document.querySelector('[data-ne="1"]').focus()); await p.keyboard.press('ArrowDown'); assert.equal(await text('.ne-inhalt h2'), titel(LISTE[2])); await bild('auswahl');
await p.keyboard.press('Escape'); assert.equal(await p.locator('button[data-tab=spielen]').getAttribute('aria-selected'), 'true'); await p.evaluate(() => document.querySelector('#lbNeu').click()); assert.equal(await text('.ne-inhalt h2'), titel(LISTE[0])); console.log('ok Tastatur');
await b.close(); web.close(); if (fehler.length) { console.error(fehler.join('\n')); process.exit(1); } console.log('test-neues-browser ok');
