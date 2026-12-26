// In der Lobby lädt keine Karte: Blättern, Beitreten und ein Mitspieler am Übungsplatz bauen nichts, Übungsplatz und Rundenstart laden die gewählte Karte.
// Zwei Browser am echten Server. Braucht Playwright und einen fertigen Build: node build.mjs && node tools/test-lobby-laden-browser.mjs
import assert from 'node:assert/strict'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { spawn } from 'node:child_process'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright'), ordner = fs.mkdtempSync(path.join(os.tmpdir(), 'ww-lobbyladen-')), port = 20000 + Math.floor(Math.random() * 20000), t0 = Date.now(), fehler = [];
const s = spawn(process.execPath, [fileURLToPath(new URL('../dist/weltenwanderer-server.cjs', import.meta.url)), String(port)], { env: { ...process.env, WW_PROFILE: path.join(ordner, 'profile.json') }, stdio: ['ignore', 'pipe', 'inherit'] }); await new Promise(f => s.stdout.on('data', d => String(d).includes('läuft') && f()));
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), ok = (was) => console.log(((Date.now() - t0) / 1000).toFixed(0).padStart(4) + ' s ok', was);
const bis = (p, f, arg) => p.waitForFunction(f, arg, { polling: 100 }), gebaut = (p) => p.evaluate(() => __bau.splice(0).join()), ruhe = () => new Promise(f => setTimeout(f, 1500));
async function geraet(name, code = '') {
  const c = await b.newContext({ viewport: { width: 960, height: 540 } }), p = await c.newPage(); p.setDefaultTimeout(90000); p.on('pageerror', e => fehler.push(name + ': ' + e.stack.slice(0, 500)));
  await p.addInitScript(() => { // nichts zeichnen
    for (const n of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'drawRangeElements']) WebGL2RenderingContext.prototype[n] = () => {};
    const raf = requestAnimationFrame.bind(window); window.requestAnimationFrame = f => setTimeout(() => raf(f), 100); HTMLCanvasElement.prototype.requestPointerLock = () => Promise.reject(new Error('im Test gesperrt'));
    localStorage.setItem('ww-spielart', 'dm'); localStorage.setItem('ww-arena-map', 'viertel');
  });
  await p.goto(`http://localhost:${port}/?grafik=niedrig&test=1${code && '#lobby=' + code}`); await p.waitForFunction(() => window.__ww);
  // Auch fertige Texturen rufen neueWelt auf, das ist keine neue Karte
  await p.evaluate(() => { window.__bau = []; let da = __ww.world; const n = __ww.grafik.neueWelt; __ww.grafik.neueWelt = t => { if (__ww.world !== da) __bau.push((da = __ww.world).map); n(t); }; });
  await p.fill('#pname', name); await p.click('#startbtn'); await bis(p, () => __ww.me.id && !document.getElementById('lbHausBtn').hidden); return p;
}
const klick = (p, act) => p.evaluate(a => document.querySelector(`#lbParty [data-act=${a}]`).click(), act);
try {
  const kai = await geraet('Kai'), code = await kai.evaluate(() => new Promise(f => { const alt = JSON.parse; JSON.parse = function (...a) { const m = alt.apply(this, a); if (m?.t === 'haus' && m.lobby?.code) { JSON.parse = alt; f(m.lobby.code); } return m; }; __ww.net.send({ t: 'haus', was: 'offen', an: false }); }));
  await ruhe(); assert.equal(await gebaut(kai), ''); ok('Beitreten lädt nichts');
  const dauer = await kai.evaluate(async () => { let max = 0; for (let i = 0; i < 14; i++) { const t = performance.now(); document.querySelector('#lbParty [data-act=mapNext]').click(); max = Math.max(max, performance.now() - t); await new Promise(f => setTimeout(f, 250)); } return max; });
  await kai.evaluate(() => __ww.net.send({ t: 'settings', map: 'bank', vorschau: true })); await bis(kai, () => __ww.game.map === 'bank'); await ruhe();
  assert.equal(await gebaut(kai), ''); ok(`14 Karten geblättert, nichts geladen, längster Klick ${dauer.toFixed(0)} ms`);
  await klick(kai, 'welt'); await bis(kai, () => __ww.world.map === 'bank' && document.querySelector('#laden').hidden); assert.equal(await gebaut(kai), 'bank'); ok('Übungsplatz lädt die gewählte Karte');
  // Ben hat Speicherviertel im Browser, der Server steht auf der Notenbank
  const ben = await geraet('Ben', code); await ruhe(); assert.equal(await gebaut(ben), ''); assert.deepEqual(await ben.evaluate(() => [__ww.game.map, __ww.world.map]), ['bank', 'viertel']); ok('Ben tritt bei, ohne zu laden');
  await klick(ben, 'welt'); await bis(ben, () => __ww.world.map === 'bank' && document.querySelector('#laden').hidden); assert.equal(await gebaut(ben), 'bank'); ok('Ben lädt erst für den Übungsplatz');
  // Kai wählt in der Lobby Alcatraz, Ben geht hin: Bei Kai lädt nichts
  await kai.evaluate(() => __ww.lobby.show()); await ben.evaluate(() => __ww.lobby.show()); await kai.evaluate(() => __ww.net.send({ t: 'settings', map: 'alcatraz', vorschau: true })); await bis(ben, () => __ww.game.map === 'alcatraz');
  await klick(ben, 'welt'); await bis(ben, () => __ww.world.map === 'alcatraz' && document.querySelector('#laden').hidden); await ruhe();
  assert.equal(await gebaut(kai), ''); assert.equal(await kai.evaluate(() => __ww.world.map), 'bank'); assert.equal(await gebaut(ben), 'alcatraz'); ok('Ben am Übungsplatz, Kais Lobby lädt nicht mit');
  await klick(kai, 'start'); for (const p of [kai, ben]) await bis(p, () => __ww.game.phase === 'match' && __ww.me.alive && __ww.world.map === 'alcatraz' && document.querySelector('#laden').hidden);
  assert.deepEqual([await gebaut(kai), await gebaut(ben)], ['alcatraz', '']); ok('Rundenstart: Kai lädt, beide spielen auf Alcatraz');
  // Zurück in der Lobby gilt die vorgemerkte Karte, wieder ohne Laden. Ben sitzt beim Start noch in der Lobby.
  await kai.evaluate(() => { __ww.lobby.show(); }); for (const p of [kai, ben]) await p.evaluate(() => __ww.net.send({ t: 'returnLobby', aufgeben: 1 })); for (const p of [kai, ben]) await bis(p, () => __ww.game.phase === 'lobby' && __ww.lobby.visible);
  await klick(kai, 'mapNext'); await ruhe(); assert.deepEqual([await gebaut(kai), await gebaut(ben)], ['', '']); const ziel = await kai.evaluate(() => __ww.game.map); assert.equal(await ben.evaluate(() => __ww.game.map), ziel); assert.notEqual(ziel, 'alcatraz');
  await klick(kai, 'start'); for (const p of [kai, ben]) await bis(p, () => __ww.game.phase === 'match' && __ww.me.alive && document.querySelector('#laden').hidden);
  assert.deepEqual([await gebaut(kai), await gebaut(ben)], [ziel, ziel]); ok(`Zweite Runde: beide laden einmal ${ziel}`);
  assert.deepEqual(fehler, []); console.log('OK · Lobby lädt keine Karten');
} catch (e) { console.error(e); console.log(fehler.join('\n')); process.exitCode = 1; } finally { await b.close(); await new Promise(f => { s.on('exit', f); s.kill(); }); fs.rmSync(ordner, { recursive: true, force: true }); }
