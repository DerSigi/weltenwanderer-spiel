// Rundenstart wartet auf alle: Zwei Freunde in einer Lobby, Ben lädt langsam. Braucht Playwright und einen fertigen Build:
// node build.mjs && node tools/test-startwarten-browser.mjs [Bildordner]
import './probe.mjs';
import assert from 'node:assert/strict'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { spawn } from 'node:child_process'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright'), BILDER = process.argv[2], ordner = fs.mkdtempSync(path.join(os.tmpdir(), 'ww-startwarten-')), port = 20000 + Math.floor(Math.random() * 20000), t0 = Date.now();
if (BILDER) fs.mkdirSync(BILDER, { recursive: true });
const s = spawn(process.execPath, [fileURLToPath(new URL('../dist/weltenwanderer-server.cjs', import.meta.url)), String(port)], { env: { ...process.env, WW_PROFILE: path.join(ordner, 'profile.json') }, stdio: ['ignore', 'pipe', 'inherit'] }); await new Promise(f => s.stdout.on('data', d => String(d).includes('läuft') && f()));
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), fehler = [], ok = (was) => console.log(((Date.now() - t0) / 1000).toFixed(0).padStart(4) + ' s ok', was);
async function geraet(name, code = '') {
  const c = await b.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: BILDER ? 2 : 1 }), p = await c.newPage(); p.setDefaultTimeout(90000);
  await p.addInitScript(() => { // ohne Grafikkarte: nur für Aufnahmen zeichnen
    for (const n of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'drawRangeElements']) { const o = WebGL2RenderingContext.prototype[n]; WebGL2RenderingContext.prototype[n] = function (...a) { if (window.__malen) return o.apply(this, a); }; }
    const raf = requestAnimationFrame.bind(window); window.requestAnimationFrame = f => window.__malen ? raf(f) : setTimeout(() => raf(f), 250); HTMLCanvasElement.prototype.requestPointerLock = () => Promise.reject(new Error('im Test gesperrt'));
  });
  p.on('pageerror', e => fehler.push(name + ': ' + e.stack.slice(0, 500))); await p.goto(`http://localhost:${port}/?grafik=niedrig&test=1${code && '#lobby=' + code}`);
  await p.fill('#pname', name); await p.click('#startbtn'); await p.waitForFunction(() => window.__ww?.me.id && !document.getElementById('lbHausBtn').hidden, null, { polling: 100 }); return p;
}
const bis = (p, f, arg) => p.waitForFunction(f, arg, { polling: 100 }), zeile = (p) => p.evaluate(() => { const e = document.getElementById('startwarten'); return !e || e.hidden ? '' : e.innerText; });
const bild = async (p, n) => { if (!BILDER) return; await p.evaluate(() => { window.__malen = 1; return new Promise(f => setTimeout(f, 3500)); }); await p.screenshot({ path: `${BILDER}/${n}.jpg`, type: 'jpeg', quality: 88 }); await p.evaluate(() => { window.__malen = 0; }); };
try {
  const kai = await geraet('Kai');
  const code = await kai.evaluate(() => new Promise(f => { const alt = JSON.parse; JSON.parse = function (...a) { const m = alt.apply(this, a); if (m?.t === 'haus' && m.lobby?.code) { JSON.parse = alt; f(m.lobby.code); } return m; }; __ww.net.send({ t: 'haus', was: 'offen', an: false }); }));
  const ben = await geraet('Ben', code); await bis(kai, () => __ww.game.lobby.filter(p => !p.bot).length === 2); ok('zwei Freunde in einer Lobby');
  await ben.evaluate(() => { const net = __ww.net, alt = net.send; window.__halt = []; net.send = m => { if (m.t === 'karteFertig' && window.__halt) window.__halt.push(m); else alt(m); }; window.__los = () => { const l = window.__halt; window.__halt = null; l.forEach(alt); }; }); // Ben lädt langsam
  await kai.evaluate(() => __ww.net.send({ t: 'settings', spielart: 'tdm', map: 'viertel', botCount: 4, vorschau: true })); await bis(kai, () => __ww.game.map === 'viertel');
  await kai.click('#lbParty [data-act=start]'); await bis(kai, () => /Ben lädt noch/.test(document.getElementById('startwarten')?.innerText)); ok('Kai ist fertig: ' + (await zeile(kai)).replace(/\n/g, ' · '));
  assert.deepEqual(await kai.evaluate(() => [__ww.game.phase, __ww.lobby.visible, __ww.schiessstand.drin()]), ['lobby', false, true], 'Kai wartet auf dem Übungsplatz'); assert.match(await zeile(ben), /Bei dir wird die Karte noch geladen/);
  await bild(ben, 'ben-laedt'); await bis(kai, () => { const e = document.getElementById('startwarten'); return !e.hidden && /Ben lädt noch\s+Mit Enter/.test(e.innerText); }); await bild(kai, 'kai-wartet'); assert.equal(await kai.evaluate(() => __ww.game.phase), 'lobby'); ok('nach 10 s darf Kai ohne Ben starten');
  await ben.evaluate(() => __los()); for (const p of [kai, ben]) await bis(p, () => __ww.game.phase === 'match' && __ww.me.alive && !__ww.lobby.visible); assert.deepEqual([await zeile(kai), await zeile(ben)], ['', '']); ok('Ben ist da, die Runde beginnt für beide');
  // Zweite Runde auf einer anderen Karte, Kai startet mit Enter ohne Ben.
  await new Promise(f => setTimeout(f, 1500)); for (const p of [kai, ben]) await p.evaluate(() => __ww.net.send({ t: 'returnLobby', aufgeben: 1 })); for (const p of [kai, ben]) await bis(p, () => __ww.game.phase === 'lobby' && __ww.lobby.visible);
  await ben.evaluate(() => { window.__halt = []; }); await kai.evaluate(() => __ww.net.send({ t: 'settings', map: 'bank', vorschau: true })); await bis(kai, () => __ww.game.map === 'bank'); await kai.click('#lbParty [data-act=start]');
  await bis(kai, () => { const e = document.getElementById('startwarten'); return !e.hidden && /Ben lädt noch\s+Mit Enter/.test(e.innerText); }); await kai.keyboard.press('Enter'); for (const p of [kai, ben]) await bis(p, () => __ww.game.phase === 'match' && __ww.me.alive); ok('mit Enter ohne Warten gestartet');
  assert.deepEqual(fehler, []); console.log('OK · Rundenstart wartet im Browser');
} catch (e) { console.error(e); console.log(fehler.join('\n')); process.exitCode = 1; } finally { await b.close(); await new Promise(f => { s.on('exit', f); s.kill(); }); fs.rmSync(ordner, { recursive: true, force: true }); }
