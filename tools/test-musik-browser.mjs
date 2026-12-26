// Soundtrack und Erzählerstimme im Browser: jede Datei lässt sich entpacken, Menümusik nach dem ersten Klick, Ankunft mit Stimme, Musik am Rundenende, Regler unter „Ton“.
// Braucht Playwright und einen fertigen Build: node build.mjs && node tools/test-musik-browser.mjs [Bildordner|-]
import assert from 'node:assert/strict'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { spawn } from 'node:child_process'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url'; import { SAETZE } from '../src/game/musik.js';
import { waehleArt } from './spielart-waehlen.mjs';
const { chromium } = createRequire(import.meta.url)('playwright'), BILDER = process.argv[2] === '-' ? '' : process.argv[2], t0 = Date.now(), fehler = [];
const ordner = fs.mkdtempSync(path.join(os.tmpdir(), 'ww-musik-')), port = 20000 + Math.floor(Math.random() * 20000);
const s = spawn(process.execPath, [fileURLToPath(new URL('../dist/weltenwanderer-server.cjs', import.meta.url)), String(port)], { env: { ...process.env, WW_PROFILE: path.join(ordner, 'profile.json') }, stdio: ['ignore', 'pipe', 'inherit'] });
await new Promise(f => s.stdout.on('data', d => String(d).includes('läuft') && f()));
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const ok = was => console.log(((Date.now() - t0) / 1000).toFixed(0).padStart(4) + ' s ok', was);
const p = await (await b.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: BILDER ? 2 : 1 })).newPage(); p.setDefaultTimeout(60000);
await p.addInitScript(() => { // ohne Grafikkarte: nur für Aufnahmen zeichnen
  for (const n of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'drawRangeElements']) { const o = WebGL2RenderingContext.prototype[n]; WebGL2RenderingContext.prototype[n] = function (...a) { if (window.__malen) return o.apply(this, a); }; }
  HTMLCanvasElement.prototype.requestPointerLock = () => Promise.reject(new Error('Test')); window.__saetze = []; addEventListener('ww-stimme', e => window.__saetze.push(e.detail));
});
p.on('pageerror', e => fehler.push(e.stack.slice(0, 500))); p.on('console', m => /Musik nicht ladbar/.test(m.text()) && fehler.push(m.text()));
const w = (f, a) => p.evaluate(f, a), bis = (f, was, a) => p.waitForFunction(f, a, { polling: 100, timeout: 60000 }).catch(() => assert.fail(was));
try {
  await p.goto(`http://localhost:${port}/?grafik=niedrig&test=1`); await p.fill('#pname', 'Torben'); await p.keyboard.press('Escape');
  await bis(() => window.__ww?.musik.bett, 'Menümusik läuft'); assert.equal(await w(() => __ww.musik.bettName), 'menue'); ok('Menümusik');
  const pegel = () => w(async () => { const c = __ww.sound.ctx, a = c.createAnalyser(), d = new Float32Array(a.fftSize); __ww.sound.groups.musik.connect(a); let m = 0; for (let i = 0; i < 20; i++) { await new Promise(f => setTimeout(f, 60)); a.getFloatTimeDomainData(d); for (const v of d) m = Math.max(m, Math.abs(v)); } a.disconnect(); return m; });
  await p.waitForTimeout(3000); const laut = await pegel(); assert.ok(laut > 0.005, 'Musik ist zu hören: ' + laut);

  const dauer = await w(async () => { const m = __ww.musik, o = {}; for (const [n, u] of [...Object.entries(m.stuecke), ...Object.entries(m.stimmen).map(([n, u]) => ['stimme ' + n, u])]) { const b = await __ww.sound.entpacke(u); o[n] = b.duration; } return o; });
  for (const [n, d] of Object.entries(dauer)) assert.ok(d > 0.6 && d < 75, `${n}: ${d} s`); assert.ok(Math.abs(dauer.menue - 61.64) < 0.03 && [1, 2, 3, 4].every(i => Math.abs(dauer['zombies_' + i] - 20.68) < 0.03), 'Schleifen haben die richtige Länge'); ok(`${Object.keys(dauer).length} Dateien entpackt`);

  await p.keyboard.press('F3'); for (const k of ['musik', 'stimme']) await p.locator(`#audioSet [data-k=${k}]`).waitFor();
  if (BILDER) { await w(() => { window.__malen = 1; }); await p.waitForTimeout(4000); await p.screenshot({ path: `${BILDER}/ton.png` }); await w(() => { window.__malen = 0; }); }
  await w(() => __ww.sound.setSettings({ musik: 0 })); await bis(() => !__ww.musik.bettName, 'Musik auf 0 schaltet ab'); await w(() => __ww.sound.setSettings({ musik: 0.7 })); await bis(() => __ww.musik.bett, 'und wieder an'); await p.keyboard.press('Escape'); ok('Regler');

  await p.click('#startbtn'); await bis(() => __ww.me.id && document.querySelector('#lbParty [data-act=start]'), 'beigetreten'); await waehleArt(p, '#lbParty', 'tdm'); await bis(() => __ww.game.spielart === 'tdm', 'Team-Deathmatch');
  await p.click('#lbParty [data-act=start]'); await bis(() => __ww.game.phase === 'match' && !__ww.lobby.visible, 'Runde läuft'); await bis(() => window.__saetze.length, 'Stimme zur Ankunft'); const karte = await w(() => __ww.game.map); assert.equal((await w(() => window.__saetze))[0].text, SAETZE['welt_' + karte]); assert.equal(await w(() => __ww.musik.bettName), ''); ok(`Ankunft (${karte}): „${(await w(() => window.__saetze))[0].text}“`);
  await p.waitForTimeout(16000); assert.equal(await pegel(), 0, 'danach ist es still'); ok('in der Runde still');
  await w(() => __ww.onNet({ t: 'end', team: __ww.me.team, name: 'Torben', stats: [] })); await bis(() => window.__saetze.some(x => /^Sieg/.test(x.text)), 'Stimme zum Sieg'); assert.ok(await pegel() > 0.005, 'Siegesmusik'); ok('Sieg');
  assert.deepEqual(fehler, []); console.log('OK · Musik und Erzählerstimme im Browser');
} catch (e) { console.error(e); console.log(fehler.join('\n')); process.exitCode = 1; } finally { await b.close(); await new Promise(f => { s.on('exit', f); s.kill(); }); fs.rmSync(ordner, { recursive: true, force: true }); }
