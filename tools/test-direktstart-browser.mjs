// Direkt verbunden: Wer schon einen Namen oder ein Konto hat, steht nach dem Öffnen ohne Klick in der Lobby. Name und Konto lassen sich danach noch wechseln.
// Braucht Playwright und einen fertigen Build: node build.mjs && node tools/test-direktstart-browser.mjs [Bildordner]
import './probe.mjs';
import assert from 'node:assert/strict'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { spawn } from 'node:child_process'; import { fileURLToPath } from 'node:url';
import { anmeldeSchluessel, hashSchluessel } from '../src/net/konto.js';
import { starteBrowser } from './browser.mjs';
const BILDER = process.argv[2], ordner = fs.mkdtempSync(path.join(os.tmpdir(), 'ww-direkt-')), port = 20000 + Math.floor(Math.random() * 20000), PW = 'Drachenkaese-7', t0 = Date.now(), profile = path.join(ordner, 'profile.json');
fs.writeFileSync(profile, JSON.stringify({ kai: { d: { ep: 5000 }, ts: 1, konto: await hashSchluessel(await anmeldeSchluessel('Kai', PW)) } }));
const s = spawn(process.execPath, [fileURLToPath(new URL('../dist/weltenwanderer-server.cjs', import.meta.url)), String(port)], { env: { ...process.env, WW_PROFILE: profile }, stdio: ['ignore', 'pipe', 'inherit'] }); await new Promise(f => s.stdout.on('data', d => String(d).includes('läuft') && f()));
const b = await starteBrowser({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), fehler = [], ok = (was) => console.log(((Date.now() - t0) / 1000).toFixed(0).padStart(4) + ' s ok', was);
const url = `http://localhost:${port}/?grafik=niedrig&test=1&direkt=1`, online = () => fetch(`http://localhost:${port}/online`).then(r => r.json()).then(j => j.n);
async function geraet(name) {
  const c = await b.newContext({ viewport: { width: 1280, height: 720 } }), p = await c.newPage(); p.setDefaultTimeout(90000); p.on('pageerror', e => fehler.push(e.stack.slice(0, 500)));
  await p.addInitScript(() => { // ohne Grafikkarte: nur für Aufnahmen zeichnen
    for (const n of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'drawRangeElements']) { const o = WebGL2RenderingContext.prototype[n]; WebGL2RenderingContext.prototype[n] = function (...a) { if (window.__malen) return o.apply(this, a); }; }
    const raf = requestAnimationFrame.bind(window); window.requestAnimationFrame = f => window.__malen ? raf(f) : setTimeout(() => raf(f), 250); HTMLCanvasElement.prototype.requestPointerLock = () => Promise.reject(new Error('im Test gesperrt'));
  });
  if (name) await p.addInitScript(n => { if (!sessionStorage.getItem('erst')) { sessionStorage.setItem('erst', '1'); localStorage.setItem('ww-name', n); } }, name);
  return p;
}
const drin = (p, name) => p.waitForFunction(n => window.__ww?.me.id && document.querySelector('#intro.connected') && __ww.me.name === n && __ww.game.lobby.length, name, { polling: 100 });
const bild = async (p, n) => { if (!BILDER) return; await p.evaluate(() => { window.__malen = 1; return new Promise(f => setTimeout(f, 4000)); }); await p.screenshot({ path: `${BILDER}/${n}.jpg`, type: 'jpeg', quality: 88 }); await p.evaluate(() => { window.__malen = 0; }); };
const anmelden = async (p, name) => { await p.fill('#kontoSet [name=username]', name); await p.fill('#kontoSet [name=password]', PW); await p.click('#kontoSet [type=submit]'); };
try {
  const neu = await geraet(); await neu.goto(url); await neu.waitForFunction(() => window.__ww); await neu.waitForTimeout(2500);
  assert.equal(await neu.evaluate(() => __ww.me.id || 0), 0); assert(await neu.locator('#startbtn').isVisible() && await neu.locator('#startbtn').isEnabled()); assert.equal(await online(), 0); ok('ohne Namen bleibt das Startformular');
  await neu.fill('#pname', 'Mia'); await neu.click('#startbtn'); await drin(neu, 'Mia'); await neu.reload(); await drin(neu, 'Mia'); ok('danach ohne Klick verbunden');

  const p = await geraet('Ben'); await p.goto(url); await drin(p, 'Ben'); assert(await p.locator('#lbParty [data-act=start]').isVisible(), 'kann die Runde starten'); assert.equal(await p.evaluate(() => __ww.game.phase), 'lobby'); assert.equal(await online(), 2); await bild(p, 'verbunden'); ok('mit Namen sofort verbunden, keine Runde gestartet');
  await p.fill('#pname', 'Benno'); await p.keyboard.press('Enter'); await drin(p, 'Benno'); assert.equal(await p.evaluate(() => __ww.me.id === __ww.game.host), true); ok('Namen gewechselt');
  await p.click('.kontoBtn'); await anmelden(p, 'Kai'); await drin(p, 'Kai'); assert.equal(await p.evaluate(() => __ww.me.id === __ww.game.host), true); assert.equal(await p.locator('#pname').evaluate(e => e.readOnly), true); assert.match(await p.textContent('#lbLevel .lvl'), /10/); await bild(p, 'konto'); ok('verbunden angemeldet');
  await p.reload(); await drin(p, 'Kai'); ok('mit Konto sofort verbunden');

  await neu.goto('about:blank'); await neu.goto(url + '#lobby=' + await p.evaluate(() => sessionStorage.getItem('ww-lobby'))); await drin(neu, 'Mia'); await p.waitForFunction(() => __ww.game.lobby.filter(x => !x.bot).length === 2, null, { polling: 100 }); ok('Einladungslink führt ohne Klick in die Lobby');
  await Promise.all([(async () => {
    await p.evaluate(() => { __ww.net.send({ t: 'settings', spielart: 'dm', botCount: 0 }); }); await p.waitForFunction(() => __ww.world.map === 'viertel', null, { polling: 100 }); await p.evaluate(() => __ww.net.send({ t: 'start' })); await neu.waitForFunction(() => __ww.game.phase === 'match', null, { polling: 100 });
    await neu.evaluate(() => __ww.lobby.show()); await neu.waitForFunction(() => document.querySelector('#pname').readOnly && !document.querySelector('.kontoBtn').offsetParent, null, { polling: 100 }); ok('in der Runde sind Name und Konto fest');
  })(), (async () => {
    // Der Name gehört auf dem Server zu einem Konto: Anmeldung öffnet sich, danach drin
    const fremd = await geraet('Kai'); await fremd.goto(url); await fremd.waitForSelector('#kontoSet:not([hidden])'); assert(await fremd.locator('#startbtn').isEnabled()); await anmelden(fremd, 'Kai'); await drin(fremd, 'Kai'); ok('vergebener Name fragt nach dem Passwort');
    await fremd.click('.kontoBtn'); await fremd.click('#kontoSet [data-a=modus]'); await fremd.waitForFunction(() => window.__ww && !__ww.me.id && !document.querySelector('#intro.connected') && !document.querySelector('#pname').value, null, { polling: 100 }); await fremd.waitForTimeout(1500); assert(await fremd.locator('#startbtn').isEnabled()); ok('abgemeldet: zurück zum Startformular');
  })()]);
  assert.deepEqual(fehler, []); console.log('OK · Direkt verbunden');
} catch (e) { console.error(e); console.log(fehler.join('\n')); process.exitCode = 1; } finally { await b.close(); await new Promise(f => { s.on('exit', f); s.kill(); }); fs.rmSync(ordner, { recursive: true, force: true }); }
