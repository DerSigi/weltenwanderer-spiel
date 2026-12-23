// Debug-Menü „Leistung“ (F6) im Browser gegen den echten Server: einschalten, messen, Protokoll auf dem Server, gemerkte Wahl, ausschalten.
// Vorher bauen: node build.mjs · Start: node tools/test-leistung-browser.mjs [Bildordner außerhalb des Repos|-] [Karte=viertel]
import assert from 'node:assert/strict'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { spawn, execFileSync } from 'node:child_process'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const zeit = Date.now(), schritt = n => console.log(`${((Date.now() - zeit) / 1000).toFixed(0)} s  ${n}`);
const { chromium } = createRequire(import.meta.url)('playwright');
const [bilder = '-', karte = 'viertel'] = process.argv.slice(2), PORT = 8397, server = fileURLToPath(new URL('../dist/weltenwanderer-server.cjs', import.meta.url));
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ww-leistung-')), ordner = path.join(tmp, 'leistung');
const prozess = spawn(process.execPath, [server, String(PORT)], { env: { ...process.env, WW_PROFILE: path.join(tmp, 'konten.json'), WW_LOBBYS: '2' }, stdio: ['ignore', 'pipe', 'inherit'] });
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
try {
  await new Promise((ok, nein) => { let s = ''; prozess.stdout.on('data', d => { s += d; if (s.includes('Server läuft')) ok(); }); setTimeout(() => nein(new Error('Server startet nicht')), 90000); });
  const seite = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: bilder === '-' ? 1 : 1.5 }); seite.setDefaultTimeout(120000);
  const fehler = []; seite.on('pageerror', e => fehler.push(e.message)); const bild = n => bilder === '-' ? null : seite.screenshot({ path: `${bilder}/${n}.png` });
  await seite.addInitScript(() => { HTMLCanvasElement.prototype.requestPointerLock = () => Promise.reject(new Error('kein Mausfang im Test')); });
  // Ohne Grafikkarte dauert jedes Bild Sekunden: Die Leinwand zeichnet nur, solange window.malen gesetzt ist
  await seite.addInitScript(() => { const P = WebGL2RenderingContext.prototype; for (const f of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'drawRangeElements']) { const echt = P[f]; P[f] = function (...a) { if (window.malen) echt.apply(this, a); }; } });
  const adresse = `http://localhost:${PORT}/?grafik=niedrig&test=1`; await seite.goto(adresse);
  await seite.evaluate(k => { localStorage.setItem('ww-map', k); localStorage.setItem('ww-arena-map', k); localStorage.setItem('ww-spielart', 'tdm'); }, karte); await seite.evaluate(() => { localStorage.removeItem('ww-leistung'); }); await seite.reload();
  schritt('geladen'); await seite.evaluate(() => { __ww.messung.abschnittMs = 3000; }); await seite.fill('#pname', 'Messer'); await seite.click('#startbtn'); await seite.waitForFunction(() => __ww.me.id && document.querySelector('#laden').hidden);
  assert.equal(await seite.evaluate(() => __ww.messung.an), false, 'von Haus aus aus');
  await seite.keyboard.press('F6'); await seite.waitForSelector('#leistungSet:not([hidden])'); await seite.click('#leistungSet [data-c=an]'); await seite.click('#leistungSet [data-c=feld]');
  assert(await seite.evaluate(() => __ww.messung.an && !document.getElementById('leistung').hidden)); await seite.keyboard.press('F6');
  schritt('F6 geht'); await seite.click('[data-act=start]'); await seite.waitForFunction(() => __ww.game.phase === 'match' && document.querySelector('#laden').hidden);
  await seite.waitForFunction(() => __ww.messung.verlauf.filter(f => !f.k.lobby).length >= 2, null, { timeout: 240000 });
  schritt('gemessen'); const f = await seite.evaluate(() => __ww.messung.verlauf.at(-1)); console.log(JSON.stringify(f).slice(0, 1500)); console.log(JSON.stringify(await seite.evaluate(() => __ww.messung.geraet)));
  assert(f.teile.welt && f.teile.figuren && f.z.aufrufe > 0 && !f.teile.lobby && f.k.map === karte && f.k.phase === 'match');
  if (bilder !== '-') { await seite.evaluate(() => { const n = __ww.messung.nr; window.malen = true; window.fertig = () => __ww.messung.nr > n + 2; }); await seite.waitForFunction(() => window.fertig()); await bild('anzeige'); await seite.evaluate(() => { window.malen = false; }); }
  await seite.keyboard.press('F6'); await seite.waitForTimeout(700); await bild('menue'); await seite.keyboard.press('F6');
  const text = execFileSync(process.execPath, [server, 'leistung', ordner], { encoding: 'utf8' }); console.log(text); assert.match(text, /=== Messer/); assert.match(text, /Welt zeichnen/);
  await seite.goto(adresse); assert.equal(await seite.evaluate(() => __ww.messung.an), true, 'die Wahl bleibt gemerkt');
  await seite.keyboard.press('F6'); await seite.click('#leistungSet [data-c=an]'); assert(await seite.evaluate(() => !__ww.messung.an && document.getElementById('leistung').hidden));
  assert.deepEqual(fehler, []); console.log('Debug-Menü im Browser: alles in Ordnung');
} finally { await browser.close(); prozess.kill(); await new Promise(f => setTimeout(f, 500)); fs.rmSync(tmp, { recursive: true, force: true }); }
