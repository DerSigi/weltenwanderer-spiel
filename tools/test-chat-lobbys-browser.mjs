// Chat zwischen zwei Lobbys im Browser gegen den echten Server: Kanäle umschalten, flüstern, antworten, Tippen löst nichts aus. Braucht Playwright und einen fertigen Build:
// node build.mjs && node tools/test-chat-lobbys-browser.mjs [Bildordner]
import assert from 'node:assert/strict'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { spawn } from 'node:child_process'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
import { anmeldeSchluessel, hashSchluessel } from '../src/net/konto.js';
const { chromium } = createRequire(import.meta.url)('playwright'), BILDER = process.argv[2], ordner = fs.mkdtempSync(path.join(os.tmpdir(), 'ww-chat-')), port = 20000 + Math.floor(Math.random() * 20000), PW = 'Drachenkaese-7', t0 = Date.now();
const konto = async (n) => ({ d: { ep: 5000 }, ts: 1, konto: await hashSchluessel(await anmeldeSchluessel(n, PW)) }), profile = path.join(ordner, 'profile.json');
fs.writeFileSync(profile, JSON.stringify({ kai: await konto('Kai'), ben: await konto('Ben') }));
const s = spawn(process.execPath, [fileURLToPath(new URL('../dist/weltenwanderer-server.cjs', import.meta.url)), String(port)], { env: { ...process.env, WW_PROFILE: profile }, stdio: ['ignore', 'pipe', 'inherit'] }); await new Promise(f => s.stdout.on('data', d => String(d).includes('läuft') && f()));
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), fehler = [], ok = (was) => console.log(((Date.now() - t0) / 1000).toFixed(0).padStart(4) + ' s ok', was);
async function geraet(name, zusatz = '') {
  const c = await b.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: BILDER ? 2 : 1 }), p = await c.newPage(); p.setDefaultTimeout(BILDER ? 90000 : 30000);
  await p.addInitScript(() => { // ohne Grafikkarte: nur für Aufnahmen zeichnen
    for (const n of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'drawRangeElements']) { const o = WebGL2RenderingContext.prototype[n]; WebGL2RenderingContext.prototype[n] = function (...a) { if (window.__malen) return o.apply(this, a); }; }
    const raf = requestAnimationFrame.bind(window); window.requestAnimationFrame = f => window.__malen ? raf(f) : setTimeout(() => raf(f), 250); HTMLCanvasElement.prototype.requestPointerLock = () => Promise.reject(new Error('im Test gesperrt'));
  });
  p.on('pageerror', e => fehler.push(name + ': ' + e.stack.slice(0, 500))); await p.goto(`http://localhost:${port}/?grafik=niedrig&test=1${zusatz}`);
  if (name !== 'Gustav') { await p.click('.kontoBtn'); await p.fill('#kontoSet [name=username]', name); await p.fill('#kontoSet [name=password]', PW); await p.click('#kontoSet [type=submit]'); await p.waitForSelector('#kontoSet', { state: 'hidden' }); } else await p.fill('#pname', name);
  await p.click('#startbtn'); await p.waitForFunction(() => window.__ww?.me.id && !document.getElementById('lbHausBtn').hidden, null, { polling: 100 }); return p;
}
const bild = async (p, n) => { if (!BILDER) return; await p.evaluate(() => { window.__malen = 1; return new Promise(f => setTimeout(f, 3500)); }); await p.screenshot({ path: `${BILDER}/${n}.jpg`, type: 'jpeg', quality: 88 }); await p.evaluate(() => { window.__malen = 0; }); };
const sieht = (p, re) => p.waitForFunction(r => new RegExp(r).test(document.querySelector('#chat .zeilen').textContent), re.source, { polling: 100 }), verlauf = (p) => p.textContent('#chat .zeilen');
const kanal = (p) => p.textContent('#chat .kanaele [aria-checked=true]'), schreib = async (p, t) => { await p.waitForTimeout(450); await p.keyboard.type(t); await p.keyboard.press('Enter'); };
try {
  const [kai, ben] = await Promise.all([geraet('Kai'), geraet('Gustav')]);
  // Lobby-Bildschirm: T öffnet, Tab wechselt, Enter startet keine Runde
  await kai.keyboard.press('t'); assert.equal(await kai.inputValue('#chat input'), ''); assert.equal(await kanal(kai), 'Lobby'); await schreib(kai, 'nur meine Lobby o'); await sieht(kai, /Lobby Kai nur meine Lobby o/);
  await kai.keyboard.press('Tab'); assert.equal(await kanal(kai), 'Alle'); await schreib(kai, 'Moin zusammen'); await sieht(ben, /Alle Kai Moin zusammen/); assert(!/nur meine/.test(await verlauf(ben))); assert(await kai.evaluate(() => __ww.game.phase === 'lobby' && __ww.lobby.visible), 'Tippen löst nichts aus'); ok('alle und Lobby');
  // Auf einen Namen klicken flüstert ihm
  await ben.click('#chat .alle .wer'); assert.equal(await kanal(ben), 'Flüstern'); assert.equal(await ben.getAttribute('#chat input', 'placeholder'), 'An Kai flüstern'); await schreib(ben, 'Hi Kai, Lust auf Duos?'); await sieht(kai, /Von Gustav Hi Kai/); await sieht(ben, /An Kai Hi Kai/);
  await schreib(kai, '/r Klar, komm rüber'); await sieht(ben, /Von Kai Klar, komm rüber/); assert.equal(await kanal(kai), 'Flüstern'); ok('Flüstern und Antworten'); await bild(kai, 'chat-lobby-fluestern');
  await kai.click('#chat .kanaele button:has-text("Alle")'); assert.equal(await kanal(kai), 'Alle'); assert(await kai.evaluate(() => document.activeElement === document.querySelector('#chat input')), 'Klick auf den Kanal behält die Zeile'); await kai.keyboard.press('Escape'); assert(await kai.evaluate(() => document.querySelector('#menue').hidden && !document.querySelector('#chat.offen'))); await bild(kai, 'chat-lobby-zu');
  await kai.click('[data-tab=spind]'); assert.equal(await kai.isVisible('#chat'), false); await kai.click('[data-tab=spielen]'); assert.equal(await kai.isVisible('#chat'), true);
  await kai.click('#lbParty [data-act=botsUp]'); await kai.focus('#lbParty [data-act=botsUp]'); await kai.keyboard.press('t'); assert(await kai.evaluate(() => document.activeElement === document.querySelector('#chat input')), 'T geht auch nach einem Klick auf einen Knopf'); await kai.keyboard.press('Escape');
  // Übungsplatz: T schreibt, statt das Team zu wechseln
  await kai.click('[data-act=welt]'); await kai.waitForFunction(() => !__ww.lobby.visible); const team = await kai.evaluate(() => __ww.me.team); await kai.keyboard.press('t'); assert.equal(await kanal(kai), 'Alle', 'gewählter Kanal bleibt'); await schreib(kai, 'Bin am Übungsplatz'); await sieht(ben, /Alle Kai Bin am Übungsplatz/); assert.equal(await kai.evaluate(() => __ww.me.team), team); assert.equal(await kai.evaluate(() => document.querySelector('#chat form').hidden), true); ok('Übungsplatz'); await bild(kai, 'chat-uebungsplatz');
  // Zu zweit in einer Lobby
  await ben.evaluate(c => __ww.net.send({ t: 'haus', was: 'wechsel', code: c }), await kai.evaluate(() => sessionStorage.getItem('ww-lobby'))); await ben.waitForFunction(() => __ww.game.lobby.filter(p => !p.bot).length === 2, null, { polling: 100 });
  await ben.keyboard.press('Escape'); await ben.click('#chat input'); await ben.click('#chat .kanaele button:has-text("Lobby")'); await schreib(ben, 'Bin da'); await sieht(kai, /Lobby Gustav Bin da/); ok('gleiche Lobby'); await bild(ben, 'chat-lobby-zuzweit');
  assert.deepEqual(fehler, []); console.log('OK · Chat über Lobbys im Browser');
} catch (e) { console.error(e); console.log(fehler.join('\n')); process.exitCode = 1; } finally { await b.close(); await new Promise(f => { s.on('exit', f); s.kill(); }); fs.rmSync(ordner, { recursive: true, force: true }); }
