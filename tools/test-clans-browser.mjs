// Reiter „Clan“ im Browser gegen den echten Server: gründen, einladen, beitreten, Challenge in einer Runde, Kürzel, Pausemenü.
// Braucht Playwright und einen fertigen Build: node build.mjs && node tools/test-clans-browser.mjs [Bildordner]
import './probe.mjs';
import assert from 'node:assert/strict'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { spawn } from 'node:child_process'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
import { anmeldeSchluessel, hashSchluessel } from '../src/net/konto.js'; import { wochenNr, challengesFuer } from '../src/net/clanAufgaben.js';
const { chromium } = createRequire(import.meta.url)('playwright'), BILDER = process.argv[2], ordner = fs.mkdtempSync(path.join(os.tmpdir(), 'ww-clans-')), port = 20000 + Math.floor(Math.random() * 20000), PW = 'Drachenkaese-7', t0 = Date.now(); if (BILDER) fs.mkdirSync(BILDER, { recursive: true });
const konto = async (n) => ({ d: { ep: 5000 }, ts: 1, konto: await hashSchluessel(await anmeldeSchluessel(n, PW)) }), profile = path.join(ordner, 'profile.json'), w = wochenNr(), l = challengesFuer(w, 3);
fs.writeFileSync(profile, JSON.stringify({ kai: await konto('Kai'), ben: await konto('Ben') }));
fs.writeFileSync(path.join(ordner, 'weltenwanderer-freunde.json'), JSON.stringify({ namen: { kai: 'Kai', ben: 'Ben', mia: 'Mia', olaf: 'Olaf' }, freunde: { kai: ['ben'], ben: ['kai'] } }));
// Ein Clan ist schon da, die schwere Challenge kurz vor dem Ziel
fs.writeFileSync(path.join(ordner, 'weltenwanderer-clans.json'), JSON.stringify({ clans: [{ id: 'a'.repeat(12), name: 'Nachteulen', tag: 'EULE', leiter: 'mia', offen: true, mit: { mia: 1, olaf: 2 }, ein: {}, geschafft: 4, woche: { w, n: 3, a: { [l[0].id]: { s: Math.floor(l[0].ziel * 0.6), von: { mia: Math.floor(l[0].ziel * 0.6) } }, [l[1].id]: { s: l[1].ziel, fertig: true, von: { olaf: l[1].ziel } }, [l[2].id]: { s: l[2].ziel - 1, von: { olaf: l[2].ziel - 1 } } } } }] }));
const s = spawn(process.execPath, [fileURLToPath(new URL('../dist/weltenwanderer-server.cjs', import.meta.url)), String(port)], { env: { ...process.env, WW_PROFILE: profile }, stdio: ['ignore', 'pipe', 'inherit'] }); await new Promise(f => s.stdout.on('data', d => String(d).includes('läuft') && f()));
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), fehler = [], ok = (was) => console.log(((Date.now() - t0) / 1000).toFixed(0).padStart(4) + ' s ok', was);
async function geraet(name) {
  const c = await b.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: BILDER ? 2 : 1 }), p = await c.newPage(); p.setDefaultTimeout(60000);
  await p.addInitScript(() => { // ohne Grafikkarte: nur für Aufnahmen zeichnen
    for (const n of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'drawRangeElements']) { const o = WebGL2RenderingContext.prototype[n]; WebGL2RenderingContext.prototype[n] = function (...a) { if (window.__malen) return o.apply(this, a); }; }
    const raf = requestAnimationFrame.bind(window); window.requestAnimationFrame = f => window.__malen ? raf(f) : setTimeout(() => raf(f), 250); HTMLCanvasElement.prototype.requestPointerLock = () => Promise.reject(new Error('im Test gesperrt'));
  });
  p.on('pageerror', e => fehler.push(name + ': ' + e.stack.slice(0, 500))); await p.goto(`http://localhost:${port}/?grafik=niedrig&test=1`);
  await reiter(p, 'clan'); assert.match(await p.textContent('#lbClan'), /sobald du beigetreten bist/); await reiter(p, 'spielen');
  await p.click('.kontoBtn'); await p.fill('#kontoSet [name=username]', name); await p.fill('#kontoSet [name=password]', PW); await p.click('#kontoSet [type=submit]'); await p.waitForSelector('#kontoSet', { state: 'hidden' });
  await p.click('#startbtn'); await p.waitForFunction(() => window.__ww?.me.id && !document.getElementById('lbHausBtn').hidden, null, { polling: 100 }); return p;
}
const reiter = async (p, n) => { if (n === 'clan') await p.click('.lb-tabs [data-tab=pass]'); await p.click(`#intro [data-tab=${n}]`); }, text = (p, sel, re) => p.waitForFunction(([q, r]) => new RegExp(r, 's').test(document.querySelector(q)?.textContent || ''), [sel, re.source], { polling: 100 });
const bild = async (p, n) => { if (!BILDER) return; await p.evaluate(() => { window.__malen = 1; return new Promise(f => setTimeout(f, 3000)); }); await p.screenshot({ path: `${BILDER}/${n}.jpg`, type: 'jpeg', quality: 88 }); await p.evaluate(() => { window.__malen = 0; }); };
const punkte = (p) => p.evaluate(() => +document.getElementById('lbShopTab').textContent);
try {
  const [kai, ben] = await Promise.all([geraet('Kai'), geraet('Ben')]); ok('beide beigetreten');
  // Gründen: falsches Kürzel wird abgelehnt, die Eingabe bleibt stehen
  await reiter(kai, 'clan'); await text(kai, '#lbClan', /Clan gründen.*Nachteulen/); await kai.fill('[name=clanname]', 'Die Wölfe'); await kai.fill('[name=clantag]', 'w'); await bild(kai, 'clan-gruenden'); await kai.keyboard.press('Enter'); await kai.waitForTimeout(500); assert.equal(await kai.inputValue('[name=clanname]'), 'Die Wölfe');
  await kai.fill('[name=clantag]', 'wlf'); await kai.click('[data-c=gruendenOffen]'); assert.equal(await kai.inputValue('[name=clantag]'), 'wlf'); await kai.keyboard.press('Tab'); await kai.click('[data-f=gruenden] .start'); await text(kai, '#lbClan .clan-kopf', /WLF.*Die Wölfe.*1 Mitglied/); assert.equal(await kai.locator('#lbClan .aufgaben li').count(), 3); ok('gegründet');
  // Freund einladen, er sieht die Zahl am Reiter und nimmt an
  await kai.click('[data-ca=leute]'); await kai.click('.clan-knoepfe [data-c=einladen][data-w=Ben]'); await text(ben, '#lbClanTab', /^1$/); await reiter(ben, 'clan'); await text(ben, '.clan-ein', /Die Wölfe.*eingeladen von Kai/); await bild(ben, 'clan-einladung'); await ben.click('.clan-ein [data-c=ablehnen]'); await text(ben, '#lbClanTab', /^$/);
  // Stattdessen in den offenen Clan, dessen Challenge fast geschafft ist
  await ben.click('.clan-tab [data-c=beitreten]'); await text(ben, '#lbClan .clan-kopf', /EULE.*Nachteulen.*3 Mitglieder/); ok('eingeladen, abgelehnt, anderem Clan beigetreten'); await bild(ben, 'clan-challenges'); const vorher = await punkte(ben);
  // Eine Runde: das passende Ereignis läuft durch denselben Weg wie im Spiel
  await ben.evaluate(() => __ww.net.send({ t: 'settings', spielart: 'dm', botCount: 2 })); await ben.waitForFunction(() => __ww.world.map === 'viertel', null, { polling: 100 }); await ben.evaluate(() => __ww.net.send({ t: 'start' })); await ben.waitForFunction(() => __ww.game.phase === 'match' && __ww.me.inMatch, null, { polling: 100 });
  await ben.evaluate(([was]) => __ww.aufgabe({ was, w: 'falkenauge', kopf: true, weit: 99, n: 1, runde: 1 }), [l[2].was]); if (l[2].id === 'messer') await ben.evaluate(() => __ww.aufgabe({ was: 'kill', w: 'messer' })); await text(ben, '#aufgabe', /Clan-Challenge geschafft/); await ben.waitForFunction(v => +document.getElementById('lbShopTab').textContent >= v + 5, vorher, { polling: 100 }); ok('Challenge geschafft, 5 Siegpunkte');
  await ben.keyboard.press('Escape'); await ben.waitForSelector('#menue:not([hidden])'); await ben.click('[data-b=aufgaben]'); await text(ben, '#menue', /Clan-Challenges.*Geschafft/); await bild(ben, 'clan-pause'); ok('Pausemenü');
  // Zusammen in der Lobby: Kürzel am Namen
  await ben.evaluate(() => __ww.net.send({ t: 'returnLobby', aufgeben: 1 })); await ben.waitForFunction(() => __ww.game.phase === 'lobby', null, { polling: 100 }); const code = await kai.evaluate(() => sessionStorage.getItem('ww-lobby')); await ben.evaluate(c => __ww.net.send({ t: 'haus', was: 'wechsel', code: c }), code);
  await reiter(kai, 'spielen'); await text(kai, '#lbTags', /WLF Kai.*EULE Ben/); await text(kai, '#lbHaus', /EULE Ben/); await bild(kai, 'clan-lobby'); ok('Kürzel in der Lobby');
  // Name ändern, dann auflösen (zwei Klicks)
  await reiter(kai, 'clan'); await kai.click('[data-ca=leute]'); await kai.click('[data-c=umbenennen]'); await kai.fill('[name=clanname]', 'Graue Wölfe'); await kai.click('[data-f=aendern] .knopf'); await text(kai, '.clan-kopf', /Graue Wölfe/); await bild(kai, 'clan-mitglieder'); await kai.click('[data-c=verlassen]'); await text(kai, '#lbClan', /Sicher\?/); await kai.click('[data-c=verlassen]'); await text(kai, '#lbClan', /Clan gründen/); ok('umbenannt und aufgelöst');
  assert.deepEqual(fehler, []); console.log('OK · Clans im Browser');
} catch (e) { console.error(e); console.log(fehler.join('\n')); process.exitCode = 1; } finally { await b.close(); await new Promise(f => { s.on('exit', f); s.kill(); }); fs.rmSync(ordner, { recursive: true, force: true }); }
