// Freundesliste, Einladung und Lobbywechsel im Browser gegen den echten Server. Braucht Playwright und einen fertigen Build:
// node build.mjs && node tools/test-lobbys-browser.mjs [Bildordner]
import './probe.mjs';
import assert from 'node:assert/strict'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { spawn } from 'node:child_process'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
import { anmeldeSchluessel, hashSchluessel } from '../src/net/konto.js';
const { chromium } = createRequire(import.meta.url)('playwright'), BILDER = process.argv[2], ordner = fs.mkdtempSync(path.join(os.tmpdir(), 'ww-lobbys-')), port = 20000 + Math.floor(Math.random() * 20000), PW = 'Drachenkaese-7', t0 = Date.now();
const konto = async (n) => ({ d: { ep: 5000 }, ts: 1, konto: await hashSchluessel(await anmeldeSchluessel(n, PW)) }), profile = path.join(ordner, 'profile.json');
fs.writeFileSync(profile, JSON.stringify({ kai: await konto('Kai'), ben: await konto('Ben') }));
const s = spawn(process.execPath, [fileURLToPath(new URL('../dist/weltenwanderer-server.cjs', import.meta.url)), String(port)], { env: { ...process.env, WW_PROFILE: profile }, stdio: ['ignore', 'pipe', 'inherit'] }); await new Promise(f => s.stdout.on('data', d => String(d).includes('läuft') && f()));
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), fehler = [], ok = (was) => console.log(((Date.now() - t0) / 1000).toFixed(0).padStart(4) + ' s ok', was);
async function geraet(name, zusatz = '', vorher = null) {
  const c = await b.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: BILDER ? 2 : 1 }), p = await c.newPage(); p.setDefaultTimeout(90000);
  await p.addInitScript(() => { // ohne Grafikkarte: nur für Aufnahmen zeichnen
    for (const n of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'drawRangeElements']) { const o = WebGL2RenderingContext.prototype[n]; WebGL2RenderingContext.prototype[n] = function (...a) { if (window.__malen) return o.apply(this, a); }; }
    const raf = requestAnimationFrame.bind(window); window.requestAnimationFrame = f => window.__malen ? raf(f) : setTimeout(() => raf(f), 250); HTMLCanvasElement.prototype.requestPointerLock = () => Promise.reject(new Error('im Test gesperrt'));
  });
  p.on('pageerror', e => fehler.push(name + ': ' + e.stack.slice(0, 500))); await p.goto(`http://localhost:${port}/?grafik=niedrig&test=1${zusatz}`);
  if (name !== 'Gast') { await p.click('.kontoBtn'); await p.fill('#kontoSet [name=username]', name); await p.fill('#kontoSet [name=password]', PW); await p.click('#kontoSet [type=submit]'); await p.waitForSelector('#kontoSet', { state: 'hidden' }); } else await p.fill('#pname', name);
  if (vorher) await vorher(p);
  await p.click('#startbtn'); await p.waitForFunction(() => window.__ww?.me.id && !document.getElementById('lbHausBtn').hidden, null, { polling: 100 }); return p;
}
const bild = async (p, n) => { if (!BILDER) return; await p.evaluate(() => { window.__malen = 1; return new Promise(f => setTimeout(f, 3500)); }); await p.screenshot({ path: `${BILDER}/${n}.jpg`, type: 'jpeg', quality: 88 }); await p.evaluate(() => { window.__malen = 0; }); };
const text = (p, sel, re) => p.waitForFunction(([q, r]) => new RegExp(r).test(document.querySelector(q)?.textContent || ''), [sel, re.source], { polling: 100 });
const knopf = (p, was) => p.click(`#lbHaus [data-h=${was}]`), stand = (p) => p.evaluate(() => ({ leitet: __ww.me.id === __ww.game.host, leute: __ww.game.lobby.filter(x => !x.bot).map(x => x.name).sort().join(), figuren: [...__ww.remotes.values()].filter(r => !r.dummy).map(r => r.name).sort().join(), karte: __ww.world.map, spiel: __ww.game.map, phase: __ww.game.phase, modelle: __ww.scene.children.length }));
const bis = async (p, f, was) => { let x; for (let i = 0; i < 400; i++) { x = await stand(p); if (f(x)) return x; await new Promise(r => setTimeout(r, 150)); } assert.fail(`${was}: ${JSON.stringify(x)}`); };
try {
  const [kai, ben] = await Promise.all([geraet('Kai'), geraet('Ben')]); assert((await stand(kai)).leitet && (await stand(ben)).leitet); ok('beide in eigener Lobby');
  await kai.fill('#lbHaus [name=name]', 'Ben'); await kai.keyboard.press('Enter'); await text(ben, '#lbHaus', /Kai.*Möchte dein Freund sein/); assert.equal((await stand(kai)).phase, 'lobby', 'Enter im Feld startet keine Runde'); await bild(ben, 'anfrage');
  await knopf(ben, 'annehmen'); await text(kai, '#lbHaus', /Ben.*Online/); ok('befreundet');
  await ben.evaluate(() => __ww.net.send({ t: 'settings', spielart: 'dm' })); await bis(ben, x => x.karte === 'viertel', 'Ben auf kleiner Karte');
  await knopf(kai, 'einladen'); await text(ben, '#einladung:not([hidden])', /Kai lädt dich ein/); await bild(ben, 'einladung'); await ben.click('#einladung [data-h=wechsel]');
  const nach = await bis(ben, x => x.leute === 'Ben,Kai' && x.figuren === 'Kai' && x.karte === x.spiel, 'Ben gewechselt'); assert.equal(nach.leitet, false); assert.equal(nach.karte, (await stand(kai)).karte); await bis(kai, x => x.figuren === 'Ben', 'Kai sieht Ben'); await text(ben, '#lbParty', /Warte auf Kai/); assert.equal(await ben.locator('#lbParty [data-act=start]').count(), 0); ok('Einladung angenommen, gleiche Karte, nur Kai kann starten');
  await bild(kai, 'lobby-anfuehrer'); await bild(ben, 'lobby-mitspieler');
  const code = await kai.evaluate(() => sessionStorage.getItem('ww-lobby')), gast = await geraet('Gast', '#lobby=' + code, async p => { await text(p, '#lbOnline:not([hidden])', /^2 Spieler online$/); await bild(p, 'online-vorher'); }); await bis(kai, x => x.leute === 'Ben,Gast,Kai', 'Gast über Link'); for (const p of [kai, ben, gast]) await text(p, '#lbOnline:not([hidden])', /^3 Spieler online$/); await bild(kai, 'online'); ok('Gast kommt über den Link, alle sehen 3 online');
  await kai.reload(); await kai.click('#startbtn'); await kai.waitForFunction(() => window.__ww?.me.id, null, { polling: 100 }); await bis(kai, x => x.leitet && x.leute === 'Ben,Gast,Kai', 'Kai nach Neuladen'); ok('Seite neu geladen: gleiche Lobby, wieder Anführer');
  // Aus der laufenden Runde heraus in eine eigene Lobby
  await kai.evaluate(() => __ww.net.send({ t: 'settings', spielart: 'dm', botCount: 2 })); await bis(ben, x => x.karte === 'viertel', 'Karte des Anführers'); await kai.evaluate(() => __ww.net.send({ t: 'start' })); await bis(ben, x => x.phase === 'match', 'Runde läuft'); await ben.evaluate(() => __ww.net.send({ t: 'haus', was: 'neu' }));
  const weg = await bis(ben, x => x.phase === 'lobby' && x.leute === 'Ben' && x.leitet && !x.figuren && x.karte === x.spiel, 'Ben hat Runde verlassen'); assert((await stand(kai)).phase === 'match'); ok('Runde verlassen, die andere läuft weiter, Karte ' + weg.karte);
  await gast.close(); assert.deepEqual(fehler, []); console.log('OK · Freunde und Lobbys im Browser');
} catch (e) { console.error(e); console.log(fehler.join('\n')); process.exitCode = 1; } finally { await b.close(); await new Promise(f => { s.on('exit', f); s.kill(); }); fs.rmSync(ordner, { recursive: true, force: true }); }
