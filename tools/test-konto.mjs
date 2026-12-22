// Anmeldung im Browser gegen den echten LAN-Server: Konto erstellen, Server neu starten, neues Gerät, falsches Passwort, Gast, Abmelden.
// Braucht Playwright (NODE_PATH darf darauf zeigen) und einen fertigen Build: node build.mjs && node tools/test-konto.mjs [neu|bleiben] [Bildordner]
// Ohne Teil laufen beide gleichzeitig als eigene Prozesse: „neu“ (erstellen, Neustart, neues Gerät), „bleiben“ (Neuladen, Abmelden, Gast)
import { createRequire } from 'node:module'; import path from 'node:path'; import fs from 'node:fs'; import os from 'node:os'; import { spawn } from 'node:child_process'; import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import { anmeldeSchluessel, hashSchluessel } from '../src/net/konto.js';
const { chromium } = createRequire(import.meta.url)('playwright');
const SERVER = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../dist/weltenwanderer-server.cjs'), TEIL = process.argv[2], ORDNER = process.argv[3], PORT = TEIL === 'neu' ? 8197 : 8198, URL = `http://localhost:${PORT}/?grafik=niedrig&test=1`;
const DATEI = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'ww-konto-')), 'profile.json'), PW = 'Drachenkaese-7';
if (!['neu', 'bleiben'].includes(TEIL)) {
  const codes = await Promise.all(['neu', 'bleiben'].map(t => new Promise(ok => spawn(process.execPath, [fileURLToPath(import.meta.url), t, ...(TEIL ? [TEIL] : [])], { stdio: 'inherit' }).on('exit', ok))));
  process.exit(codes.some(Boolean) ? 1 : 0);
}
let server; const starte = async () => { server = spawn(process.execPath, [SERVER, String(PORT)], { env: { ...process.env, WW_PROFILE: DATEI }, stdio: ['ignore', 'pipe', 'inherit'] }); await new Promise((ok, f) => { server.stdout.on('data', d => String(d).includes('läuft') && ok()); server.on('exit', c => f(new Error('Server beendet ' + c))); }); };
const stoppe = () => new Promise(ok => { server.removeAllListeners('exit'); server.on('exit', ok); server.kill('SIGTERM'); });
if (TEIL === 'bleiben') fs.writeFileSync(DATEI, JSON.stringify({ kai: { d: { ep: 5000 }, ts: 1, konto: await hashSchluessel(await anmeldeSchluessel('Kai', PW)) } }));
await starte();
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), fehler = [], t0 = Date.now();
const log = (x) => console.log(((Date.now() - t0) / 1000).toFixed(0).padStart(4) + ' s ok', TEIL + ':', x);
async function geraet() {
  const c = await b.newContext({ viewport: { width: 1280, height: 720 } }), p = await c.newPage(); p.setDefaultTimeout(60000);
  // Ohne Grafikkarte dauert jedes Bild Sekunden, geprüft wird aber die Anmeldung: nur für Aufnahmen zeichnen
  await p.addInitScript(() => {
    for (const n of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'drawRangeElements']) { const o = WebGL2RenderingContext.prototype[n]; WebGL2RenderingContext.prototype[n] = function (...a) { if (window.__malen) return o.apply(this, a); }; }
    const raf = requestAnimationFrame.bind(window); window.requestAnimationFrame = f => window.__malen ? raf(f) : setTimeout(() => raf(f), 250);
  });
  p.on('pageerror', e => fehler.push(e.stack.slice(0, 500))); p.on('console', m => { if (m.type() === 'error' && !/WebSocket/.test(m.text())) fehler.push(m.text().slice(0, 300)); });
  await p.goto(URL); return p;
}
const bild = async (p, n) => { if (!ORDNER) return; await p.evaluate(() => { window.__malen = 1; return new Promise(f => setTimeout(f, 2500)); }); await p.screenshot({ path: `${ORDNER}/${n}.jpg`, type: 'jpeg', quality: 88 }); await p.evaluate(() => { window.__malen = 0; }); };
const drin = (p) => p.waitForFunction(() => __ww.me.id && document.querySelector('#intro.connected'));
const fuelle = async (p, name, pw, wdh) => { await p.fill('#kontoSet [name=username]', name); await p.fill('#kontoSet [name=password]', pw); if (wdh != null) await p.fill('#kontoSet [name=wdh]', wdh); await p.click('#kontoSet [type=submit]'); };
const zu = (p) => p.waitForSelector('#kontoSet', { state: 'hidden' }), meldung = async (p, re) => { await p.waitForFunction(s => new RegExp(s).test(document.querySelector('#kontoSet .fehler:not([hidden])')?.textContent || ''), re.source); };
const stufe = async (p) => (await p.textContent('#lbLevel .lvl')).replace('Stufe ', '');
try {
  let p = await geraet();
  if (TEIL === 'neu') {
  await p.evaluate(() => localStorage.setItem('ww-profil:kai', JSON.stringify({ d: { sekunden: 9000, matches: 9, kills: 30, siege: 2, ep: 5000 }, skin: null, glider: null, ts: 1 }))); await p.reload();
  await p.fill('#pname', 'Kai'); const st = await stufe(p); assert.notEqual(st, '1'); await bild(p, 'lobby');
  await p.click('.kontoBtn'); await p.click('#kontoSet [data-a=modus]'); await bild(p, 'konto-erstellen');
  await fuelle(p, 'Kai', 'kurz', 'kurz'); await meldung(p, /mindestens 8/); await fuelle(p, 'Kai', PW, PW + 'x'); await meldung(p, /verschieden/);
  await fuelle(p, 'Kai', PW, PW); await zu(p); assert.equal(await p.textContent('.kontoBtn'), 'Konto');
  await p.click('#startbtn'); await drin(p); log('Konto erstellt und beigetreten');
  const lokal = await p.evaluate(() => JSON.stringify(localStorage)); assert.ok(!lokal.includes(PW)); await p.context().close();
  await stoppe(); const datei = fs.readFileSync(DATEI, 'utf8'); assert.ok(!datei.includes(PW)); assert.ok(JSON.parse(datei).kai.konto.hash); assert.equal(JSON.parse(datei).kai.d.ep >= 5000, true); assert.equal(fs.statSync(DATEI).mode & 0o77, process.platform === 'win32' ? fs.statSync(DATEI).mode & 0o77 : 0);
  await starte(); log('Server neu gestartet, Datei ohne Passwort');

  p = await geraet(); assert.equal(await stufe(p), '1');
  await p.fill('#pname', 'Kai'); await p.click('#startbtn'); await meldung(p, /gehört bei diesem Gastgeber/); await bild(p, 'name-vergeben');
  await fuelle(p, 'Kai', 'ganz falsch 1'); await meldung(p, /anderen Passwort/); log('ohne und mit falschem Passwort abgelehnt');
  await fuelle(p, 'Kai', PW); await drin(p); assert.equal(await stufe(p), st); log('neues Gerät: Stufe ' + st + ' zurück');
  } else {
  await p.click('.kontoBtn'); await fuelle(p, 'Kai', PW); await zu(p); await p.click('#startbtn'); await drin(p); assert.equal(await stufe(p), '10');
  await p.reload(); await p.click('#startbtn'); await drin(p); log('nach Neuladen weiter angemeldet');
  await p.reload(); await p.click('.kontoBtn'); await bild(p, 'konto'); await p.click('#kontoSet [data-a=modus]'); await zu(p); assert.equal(await stufe(p), '1');
  await p.fill('#pname', 'Kai'); assert.equal(await stufe(p), '1'); assert.equal(await p.textContent('.kontoBtn'), 'Passwort eingeben'); log('abgemeldet: Stand bleibt zu');
  await p.click('#startbtn'); await meldung(p, /gehört/); await p.click('#kontoSet [data-a=gast]'); await meldung(p, /anderen Namen/);
  await p.fill('#kontoSet [name=username]', 'Gästin'); await p.click('#kontoSet [data-a=gast]'); await drin(p); assert.equal(await p.evaluate(() => __ww.me.name), 'Gästin'); log('Gast mit anderem Namen');
  }
  assert.deepEqual(fehler, []); log('Teil fertig');
} catch (e) { console.error(e, fehler); process.exitCode = 1; }
await b.close(); await stoppe();
