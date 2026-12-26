// Vorzeichnen beim Laden: nie in der Lobby, genau einmal je Karte vor der Runde, auch wenn die Karte schon beim Öffnen der Seite stand.
// Zwei Browser am echten Server. Braucht Playwright und einen fertigen Build: node build.mjs && node tools/test-vorzeichnen-browser.mjs
import assert from 'node:assert/strict'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { spawn } from 'node:child_process'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright'), ordner = fs.mkdtempSync(path.join(os.tmpdir(), 'ww-vorzeichnen-')), port = 20000 + Math.floor(Math.random() * 20000), t0 = Date.now(), fehler = [];
const s = spawn(process.execPath, [fileURLToPath(new URL('../dist/weltenwanderer-server.cjs', import.meta.url)), String(port)], { env: { ...process.env, WW_PROFILE: path.join(ordner, 'profile.json') }, stdio: ['ignore', 'pipe', 'inherit'] }); await new Promise(f => s.stdout.on('data', d => String(d).includes('läuft') && f()));
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), ok = (was) => console.log(((Date.now() - t0) / 1000).toFixed(0).padStart(4) + ' s ok', was);
const bis = (p, f, arg) => p.waitForFunction(f, arg, { polling: 100 }), ruhe = () => new Promise(f => setTimeout(f, 1500));
async function geraet(name, code = '') {
  const c = await b.newContext({ viewport: { width: 960, height: 540 } }), p = await c.newPage(); p.setDefaultTimeout(60000); p.on('pageerror', e => fehler.push(name + ': ' + e.stack.slice(0, 500)));
  await p.addInitScript(() => { // nichts zeichnen
    for (const n of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'drawRangeElements']) WebGL2RenderingContext.prototype[n] = () => {};
    const raf = requestAnimationFrame.bind(window); window.requestAnimationFrame = f => setTimeout(() => raf(f), 100); HTMLCanvasElement.prototype.requestPointerLock = () => Promise.reject(new Error('im Test gesperrt'));
    localStorage.setItem('ww-spielart', 'dm'); localStorage.setItem('ww-arena-map', 'viertel');
  });
  await p.goto(`http://localhost:${port}/?grafik=niedrig&test=1${code && '#lobby=' + code}`); await p.waitForFunction(() => window.__ww);
  await p.evaluate(() => { window.__vor = []; const v = __ww.grafik.vorzeichnen; __ww.grafik.vorzeichnen = async m => { const e = { karte: __ww.world.map, phase: __ww.game.phase, vorher: __ww.renderer.info.programs.length }; __vor.push(e); await v(m); e.nachher = __ww.renderer.info.programs.length; }; });
  await p.fill('#pname', name); await p.click('#startbtn'); await bis(p, () => __ww.me.id && !document.getElementById('lbHausBtn').hidden); return p;
}
const vor = p => p.evaluate(() => __vor), klick = (p, act) => p.evaluate(a => document.querySelector(`#lbParty [data-act=${a}]`).click(), act), runde = p => bis(p, () => __ww.game.phase === 'match' && document.querySelector('#laden').hidden && !__ww.lobby.visible);
const lobby = async (...l) => { for (const p of l) await p.evaluate(() => { __ww.lobby.show(); __ww.net.send({ t: 'returnLobby', aufgeben: 1 }); }); for (const p of l) await bis(p, () => __ww.game.phase === 'lobby' && __ww.lobby.visible); };
try {
  const kai = await geraet('Kai'), code = await kai.evaluate(() => new Promise(f => { const alt = JSON.parse; JSON.parse = function (...a) { const m = alt.apply(this, a); if (m?.t === 'haus' && m.lobby?.code) { JSON.parse = alt; f(m.lobby.code); } return m; }; __ww.net.send({ t: 'haus', was: 'offen', an: false }); }));
  await ruhe(); assert.deepEqual(await vor(kai), []); ok('In der Lobby wird nichts vorgezeichnet');
  await klick(kai, 'start'); await runde(kai); let l = await vor(kai); assert.equal(l.length, 1); assert.equal(l[0].phase, 'lobby'); assert.ok(l[0].nachher > l[0].vorher + 40, JSON.stringify(l)); ok(`Allein: vor der Runde vorgezeichnet, ${l[0].vorher} → ${l[0].nachher} Shader`);
  await lobby(kai); const ben = await geraet('Ben', code); await ruhe(); assert.deepEqual(await vor(ben), []); assert.equal(await ben.evaluate(() => __ww.world.map), await kai.evaluate(() => __ww.world.map));
  await klick(kai, 'start'); for (const p of [kai, ben]) await runde(p); l = await vor(ben); assert.equal(l.length, 1); assert.equal(l[0].phase, 'lobby', 'die Runde muss auf Ben warten'); assert.equal((await vor(kai)).length, 1); ok('Zu zweit: Die Runde wartet, bis Ben vorbereitet ist, Kai zeichnet nicht noch einmal');
  assert.deepEqual(fehler, []); console.log('OK · Vorzeichnen im Browser');
} catch (e) { console.error(e); for (const p of b.contexts().flatMap(c => c.pages())) console.log(await p.evaluate(() => JSON.stringify({ phase: __ww.game.phase, karte: __ww.world.map, laden: !document.querySelector('#laden').hidden, lobby: __ww.lobby.visible, leute: __ww.game.lobby.length, vor: __vor }))); console.log(fehler.join('\n')); process.exitCode = 1; } finally { await b.close(); await new Promise(f => { s.on('exit', f); s.kill(); }); fs.rmSync(ordner, { recursive: true, force: true }); }
