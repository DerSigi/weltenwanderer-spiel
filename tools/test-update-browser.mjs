// Update eines Dauerservers im Browser: Hinweis in der Runde, Countdown in der Lobby, Neustart, Seite lädt von selbst neu und tritt wieder bei.
// Braucht Playwright und einen fertigen Build: node build.mjs && node tools/test-update-browser.mjs [Bildordner]
import assert from 'node:assert/strict'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { spawn } from 'node:child_process'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright'), BILDER = process.argv[2], ordner = fs.mkdtempSync(path.join(os.tmpdir(), 'ww-update-')), datei = path.join(ordner, 'update.json'), port = 20000 + Math.floor(Math.random() * 20000), t0 = Date.now();
// Wie auf einem echten Server: Programm und Spielseite liegen im selben Ordner
fs.copyFileSync(fileURLToPath(new URL('../dist/weltenwanderer-server.cjs', import.meta.url)), path.join(ordner, 'weltenwanderer-server.cjs')); fs.copyFileSync(fileURLToPath(new URL('../dist/index.html', import.meta.url)), path.join(ordner, 'Weltenwanderer.html'));
const starte = () => spawn(process.execPath, [path.join(ordner, 'weltenwanderer-server.cjs'), String(port)], { env: { ...process.env, WW_UPDATE_DATEI: datei, WW_PROFILE: path.join(ordner, 'profile.json') }, stdio: 'ignore' }), schlaf = (ms) => new Promise(f => setTimeout(f, ms));
let s = starte(); const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const ok = (was) => console.log(((Date.now() - t0) / 1000).toFixed(0).padStart(4) + ' s ok', was);
try {
  for (let i = 0; i < 100 && !await fetch(`http://localhost:${port}/`).then(r => r.ok, () => false); i++) await schlaf(300);
  const p = await b.newPage({ viewport: { width: 1280, height: 720 } }), fehler = []; p.setDefaultTimeout(100000); p.on('pageerror', e => fehler.push(e.message)); await p.addInitScript(() => { HTMLCanvasElement.prototype.requestPointerLock = () => Promise.reject(new Error('im Test gesperrt')); });
  const bild = async (n) => { if (BILDER) await p.screenshot({ path: `${BILDER}/${n}.jpg`, type: 'jpeg', quality: 90 }); }, hinweis = (st) => p.waitForFunction(x => { const e = document.getElementById('updatehinweis'); return x ? e.dataset.st === x && !e.hidden : e.hidden; }, st, { polling: 200 });
  const bremse = () => p.evaluate(() => { const g = __ww.grafik, r = g.render; let n = 0; g.render = (dt, x) => { if (n++ % 60 === 0) r(dt, x); }; });
  await p.goto(`http://localhost:${port}/?grafik=niedrig&test=1`); await p.fill('#pname', 'Test'); await p.waitForTimeout(500); await p.click('#startbtn'); await p.waitForFunction(() => __ww.me.id, null, { polling: 200 }); await bremse(); ok('beigetreten');
  await p.evaluate(() => __ww.net.send({ t: 'settings', botCount: 0, spielart: 'dm' })); await p.waitForFunction(() => __ww.world.map === 'viertel', null, { polling: 200 }); await p.evaluate(() => __ww.net.send({ t: 'start' })); await p.waitForFunction(() => __ww.game.phase === 'match', null, { polling: 200 });
  fs.writeFileSync(datei, '{"version":"9.9"}'); await hinweis('wartet'); await p.waitForTimeout(1500); await bild('update-runde'); ok('Hinweis in der Runde: ' + await p.textContent('#updatehinweis'));
  await p.evaluate(() => __ww.net.send({ t: 'returnLobby', aufgeben: 1 })); await hinweis('countdown'); await p.waitForTimeout(2500); await bild('update-countdown'); ok('Countdown: ' + await p.textContent('#updatehinweis'));
  await p.evaluate(() => { __ww.net.send({ t: 'start' }); window.alteSeite = true; }); await p.waitForTimeout(500); assert.equal(await p.evaluate(() => __ww.game.phase), 'lobby', 'Startsperre');
  for (let i = 0; i < 90 && !fs.existsSync(datei + '.bereit'); i++) await schlaf(1000); assert(fs.existsSync(datei + '.bereit'), 'Freigabe'); await hinweis('neustart'); ok('Neustart freigegeben');
  s.kill(); await schlaf(4000); s = starte(); // das macht sonst das Update-Skript
  await p.waitForFunction(() => !window.alteSeite && window.__ww?.me.id, null, { polling: 300 }); assert.equal(await p.evaluate(() => __ww.me.name ?? document.querySelector('#pname').value), 'Test'); await hinweis(null); ok('Seite neu geladen und wieder beigetreten');
  assert(!fs.existsSync(datei) && !fs.existsSync(datei + '.bereit'), 'Signaldateien weg'); assert.deepEqual(fehler, []); console.log('OK · Update im Browser');
} finally { s.kill(); await b.close(); fs.rmSync(ordner, { recursive: true, force: true }); }
