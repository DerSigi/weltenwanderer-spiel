// Reiter „Statistiken“: zwei Freunde spielen eine Runde Team-Deathmatch, danach stimmen Zahlen, Partner und Rangliste. Braucht Playwright und einen fertigen Build:
// node build.mjs && node tools/test-statistik-browser.mjs [Bildordner]
import assert from 'node:assert/strict'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { spawn } from 'node:child_process'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
import { anmeldeSchluessel, hashSchluessel } from '../src/net/konto.js';
const { chromium } = createRequire(import.meta.url)('playwright'), BILDER = process.argv[2], ordner = fs.mkdtempSync(path.join(os.tmpdir(), 'ww-statistik-')), port = 20000 + Math.floor(Math.random() * 20000), PW = 'Drachenkaese-7', t0 = Date.now();
const konto = async (n) => ({ d: { ep: 5000 }, ts: 1, konto: await hashSchluessel(await anmeldeSchluessel(n, PW)) }), profile = path.join(ordner, 'profile.json');
fs.writeFileSync(profile, JSON.stringify({ kai: await konto('Kai'), ben: await konto('Ben') }));
const s = spawn(process.execPath, [fileURLToPath(new URL('../dist/weltenwanderer-server.cjs', import.meta.url)), String(port)], { env: { ...process.env, WW_PROFILE: profile }, stdio: ['ignore', 'pipe', 'inherit'] }); await new Promise(f => s.stdout.on('data', d => String(d).includes('läuft') && f()));
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), fehler = [], ok = (was) => console.log(((Date.now() - t0) / 1000).toFixed(0).padStart(4) + ' s ok', was);
async function geraet(name, zusatz = '') {
  const c = await b.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: BILDER ? 2 : 1 }), p = await c.newPage(); p.setDefaultTimeout(90000);
  await p.addInitScript(() => { // ohne Grafikkarte: nur für Aufnahmen zeichnen
    for (const n of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'drawRangeElements']) { const o = WebGL2RenderingContext.prototype[n]; WebGL2RenderingContext.prototype[n] = function (...a) { if (window.__malen) return o.apply(this, a); }; }
    const raf = requestAnimationFrame.bind(window); window.requestAnimationFrame = f => window.__malen ? raf(f) : setTimeout(() => raf(f), 250); HTMLCanvasElement.prototype.requestPointerLock = () => Promise.reject(new Error('im Test gesperrt'));
  });
  p.on('pageerror', e => fehler.push(name + ': ' + e.stack.slice(0, 500))); await p.goto(`http://localhost:${port}/?grafik=niedrig&test=1${zusatz}`);
  if (name !== 'Gast') { await p.click('.kontoBtn'); await p.fill('#kontoSet [name=username]', name); await p.fill('#kontoSet [name=password]', PW); await p.click('#kontoSet [type=submit]'); await p.waitForSelector('#kontoSet', { state: 'hidden' }); } else await p.fill('#pname', name);
  await p.click('#startbtn'); await p.waitForFunction(() => window.__ww?.me.id && !document.getElementById('lbHausBtn').hidden, null, { polling: 100 }); return p;
}
const bild = async (p, n) => { if (!BILDER) return; await p.evaluate(() => { window.__malen = 1; return new Promise(f => setTimeout(f, 3500)); }); await p.screenshot({ path: `${BILDER}/${n}.jpg`, type: 'jpeg', quality: 88 }); await p.evaluate(() => { window.__malen = 0; }); };
const text = (p, sel, re) => p.waitForFunction(([q, r]) => new RegExp(r).test(document.querySelector(q)?.textContent || ''), [sel, re.source], { polling: 100 });
const knopf = (p, was) => p.click(`#lbHaus [data-h=${was}]`), stand = (p) => p.evaluate(() => ({ leitet: __ww.me.id === __ww.game.host, leute: __ww.game.lobby.filter(x => !x.bot).map(x => x.name).sort().join(), figuren: [...__ww.remotes.values()].filter(r => !r.dummy).map(r => r.name).sort().join(), karte: __ww.world.map, spiel: __ww.game.map, phase: __ww.game.phase, modelle: __ww.scene.children.length }));
const bis = async (p, f, was) => { let x; for (let i = 0; i < 400; i++) { x = await stand(p); if (f(x)) return x; await new Promise(r => setTimeout(r, 150)); } assert.fail(`${was}: ${JSON.stringify(x)}`); };
const stat = (p, name) => p.evaluate((n) => JSON.parse(localStorage.getItem('ww-profil:' + n)).d, name);
try {
  const [kai, ben] = await Promise.all([geraet('Kai'), geraet('Ben')]);
  await kai.click('[data-tab=statistik]'); await text(kai, '#lbStatistik', /Häufigste Partner.*Noch keine/); await kai.click('[data-st=freunde]'); await text(kai, '#lbStatistik', /Noch keine Freunde/); ok('leerer Reiter');
  await kai.click('[data-tab=spielen]'); await kai.fill('#lbHaus [name=name]', 'Ben'); await kai.keyboard.press('Enter'); await text(ben, '#lbHaus', /Kai.*Möchte dein Freund sein/); await knopf(ben, 'annehmen'); await text(kai, '#lbHaus', /Ben.*Online/);
  await knopf(kai, 'einladen'); await ben.click('#einladung [data-h=wechsel]'); await bis(ben, x => x.leute === 'Ben,Kai' && x.figuren === 'Kai', 'Ben ist da');
  await kai.evaluate(() => __ww.net.send({ t: 'settings', spielart: 'tdm', botCount: 24 })); await bis(ben, x => x.karte === x.spiel && x.karte === 'viertel', 'kleine Karte'); await bis(kai, x => x.karte === 'viertel', 'kleine Karte');
  for (const p of [kai, ben]) await p.evaluate(() => __ww.net.send({ t: 'team', team: 1 })); await kai.evaluate(() => __ww.net.send({ t: 'start' })); await bis(ben, x => x.phase === 'match', 'Runde läuft'); ok('Runde läuft');
  // Kai trifft alle Gegner, bis sein Team die Runde gewinnt
  await kai.evaluate(() => new Promise((f) => { const i = setInterval(() => { if (__ww.game.phase !== 'match') { clearInterval(i); f(); return; } for (const [id, r] of __ww.remotes) if (r.alive && r.team !== __ww.me.team) __ww.net.send({ t: 'hit', target: id, dmg: 400, w: 'grenzer' }); }, 500); }));
  await new Promise(f => setTimeout(f, 500)); const a = await stat(kai, 'kai'), c = await stat(ben, 'ben'), w = a.stat.m.tdm; console.log('     Kai', JSON.stringify(a.stat), '\n     Ben', JSON.stringify(c.stat));
  assert.deepEqual([w.n, w.s], [1, 1]); assert(w.k > 20 && w.k === a.kills && w.h === 0 && w.b === w.k, 'Eliminierungen'); assert.deepEqual(a.stat.p, [['Ben', 1, 1]]); assert.deepEqual(c.stat.p, [['Kai', 1, 1]]); assert.deepEqual([a.matches, a.siege], [1, 1]); ok('Runde gezählt, Partner ohne Bots');
  await kai.evaluate(() => __ww.net.send({ t: 'returnLobby' })); await bis(kai, x => x.phase === 'lobby', 'zurück'); await bis(ben, x => x.phase === 'lobby', 'zurück'); assert.deepEqual((await stat(kai, 'kai')).stat.p, [['Ben', 1, 1]], 'nicht doppelt');
  // Ohne Sieger zurück in die Lobby (alle Menschen gehen): zählt trotzdem als gemeinsame Runde
  await kai.evaluate(() => __ww.net.send({ t: 'start' })); await bis(ben, x => x.phase === 'match', 'zweite Runde'); await new Promise(f => setTimeout(f, 1500)); for (const p of [kai, ben]) await p.evaluate(() => __ww.net.send({ t: 'returnLobby', aufgeben: 1 })); await bis(kai, x => x.phase === 'lobby', 'abgebrochen');
  const d = await stat(kai, 'kai'); assert.deepEqual(d.stat.p, [['Ben', 2, 1]]); assert.equal(d.stat.m.tdm.n, 2); assert.equal(d.stat.m.tdm.t, w.t + 1); ok('verlassene Runde');
  // Deathmatch: Kai erledigt Ben, das zählt als Spieler-Kill
  await kai.evaluate(() => __ww.net.send({ t: 'settings', spielart: 'dm', botCount: 3 })); await bis(kai, x => x.karte === x.spiel, 'Karte'); await kai.evaluate(() => __ww.net.send({ t: 'start' })); await bis(ben, x => x.phase === 'match', 'Deathmatch');
  await kai.evaluate(() => new Promise((f) => { const i = setInterval(() => { const r = [...__ww.remotes.values()].find(r => r.name === 'Ben'); if (!r.alive) { clearInterval(i); f(); } else __ww.net.send({ t: 'hit', target: r.id, dmg: 400, w: 'grenzer' }); }, 300); }));
  for (const p of [kai, ben]) await p.evaluate(() => __ww.net.send({ t: 'returnLobby', aufgeben: 1 })); await bis(kai, x => x.phase === 'lobby', 'zurück'); const e = (await stat(kai, 'kai')).stat.m; assert.deepEqual([e.dm.k, e.dm.h, e.tdm.h], [1, 1, 0]); ok('Spieler-Kill getrennt von Bot-Kills');
  await new Promise(f => setTimeout(f, 1500)); await kai.click('[data-tab=statistik]'); await kai.click('[data-st=eigene]'); await text(kai, '#lbStatistik', /Team-Deathmatch21[^]*Ben21/); await bild(kai, 'eigene');
  await kai.click('[data-st=freunde]'); await text(kai, '#lbStatistik', /1Kai.*2Ben/); await bild(kai, 'rangliste'); await kai.click('[data-st-art=dm]'); await kai.click('[data-st-nach=k]'); assert.equal(await kai.locator('[data-st-nach=k]').evaluate(x => x.parentElement.ariaSort), 'descending'); ok('Reiter und Rangliste');
  await ben.evaluate(() => __ww.net.send({ t: 'profil', profil: { d: { stat: { m: { surf: { n: 1, w: 1234 } } } } } })); await new Promise(f => setTimeout(f, 1200)); await kai.click('[data-st=eigene]'); await kai.click('[data-st=freunde]'); await kai.click('[data-st-art=surf]'); await text(kai, '#lbStatistik', /Ohne Sturz am weitesten[^]*1Ben1\.234 m[^]*2Kai–/); await bild(kai, 'surf'); ok('Surf-Bestenliste');
  await ben.evaluate(() => { for (const k of Object.keys(localStorage)) if (k.startsWith('ww-profil')) localStorage.removeItem(k); }); await ben.reload(); await ben.click('#startbtn'); await ben.waitForFunction(() => window.__ww?.me.id, null, { polling: 100 }); assert.deepEqual((await stat(ben, 'ben')).stat.p, [['Kai', 2, 1]]); ok('neues Gerät: Stand kommt vom Server');
  assert.deepEqual(fehler, []); console.log('OK · Statistiken im Browser');
} catch (e) { console.error(e); console.log(fehler.join('\n')); process.exitCode = 1; } finally { await b.close(); await new Promise(f => { s.on('exit', f); s.kill(); }); fs.rmSync(ordner, { recursive: true, force: true }); }
