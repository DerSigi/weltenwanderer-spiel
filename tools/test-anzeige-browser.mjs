// Bedienung und Anzeigen im Browser: Reiter und Listen mit der Tastatur, Kartenübersicht, Filter im Spind, Bereich „Anzeige“ (F7),
// Meldungen untereinander, Magazinhinweis, Tastenhinweise, Tabelle bei Tab, Hinweis bei verlorener Verbindung.
// Braucht Playwright und einen fertigen Build: node build.mjs && node tools/test-anzeige-browser.mjs [Bildordner|-] [Breite=1280]
import assert from 'node:assert/strict'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { spawn } from 'node:child_process'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
import { waehleArt } from './spielart-waehlen.mjs';
const { chromium } = createRequire(import.meta.url)('playwright'), BILDER = process.argv[2] === '-' ? '' : process.argv[2], W = +(process.argv[3] || 1280), H = Math.round(W * 9 / 16), t0 = Date.now(), fehler = [];
const ordner = fs.mkdtempSync(path.join(os.tmpdir(), 'ww-anzeige-')), port = 20000 + Math.floor(Math.random() * 20000);
const server = () => { const s = spawn(process.execPath, [fileURLToPath(new URL('../dist/weltenwanderer-server.cjs', import.meta.url)), String(port)], { env: { ...process.env, WW_PROFILE: path.join(ordner, 'profile.json') }, stdio: ['ignore', 'pipe', 'inherit'] }); return new Promise(f => s.stdout.on('data', d => String(d).includes('läuft') && f(s))); };
let s = await server();
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const ok = (was) => console.log(((Date.now() - t0) / 1000).toFixed(0).padStart(4) + ' s ok', was);
const p = await (await b.newContext({ viewport: { width: W, height: H } })).newPage(); p.setDefaultTimeout(60000);
await p.addInitScript(() => { // ohne Grafikkarte: nur für Aufnahmen zeichnen
  for (const n of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'drawRangeElements']) { const o = WebGL2RenderingContext.prototype[n]; WebGL2RenderingContext.prototype[n] = function (...a) { if (window.__malen) return o.apply(this, a); }; }
  const raf = requestAnimationFrame.bind(window); window.requestAnimationFrame = f => window.__malen ? raf(f) : setTimeout(() => raf(f), 60); HTMLCanvasElement.prototype.requestPointerLock = () => Promise.reject(new Error('im Test gesperrt'));
});
p.on('pageerror', e => fehler.push(e.stack.slice(0, 500)));
const w = (f, a) => p.evaluate(f, a), bis = (f, was, a) => p.waitForFunction(f, a, { polling: 100, timeout: 60000 }).catch(() => assert.fail(was));
const bild = async (n, ms = 2500) => { if (!BILDER) return; await w(ms => { window.__malen = 1; return new Promise(f => setTimeout(f, ms)); }, ms); await p.screenshot({ path: `${BILDER}/${n}.jpg`, type: 'jpeg', quality: 88 }); await w(() => { window.__malen = 0; }); };
const tab = () => w(() => document.getElementById('intro').dataset.tab), kasten = (sel) => w(q => { const r = document.querySelector(q).getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom, h: r.height }; }, sel);
const frei = (x, y) => x.b <= y.t + 0.5 || y.b <= x.t + 0.5 || x.r <= y.l + 0.5 || y.r <= x.l + 0.5;
try {
  await p.goto(`http://localhost:${port}/?grafik=niedrig&test=1`); await p.fill('#pname', 'Torben'); await p.keyboard.press('Escape'); await p.waitForTimeout(300); await bild('start', 5000);

  // Reiter mit Q und E, Esc zurück, Esc auf „Spielen“ öffnet die Einstellungen
  await p.keyboard.press('KeyE'); assert.equal(await tab(), 'spind'); await p.keyboard.press('KeyQ'); await p.keyboard.press('KeyQ'); assert.equal(await tab(), 'shop'); await p.keyboard.press('Escape'); assert.equal(await tab(), 'spielen');
  await p.keyboard.press('Escape'); assert(await p.locator('#menue').isVisible(), 'Esc öffnet die Einstellungen'); await p.keyboard.press('Escape'); assert(await p.locator('#menue').isHidden(), 'Esc schließt sie wieder'); ok('Reiter und Einstellungen mit der Tastatur');

  // Kartenübersicht: Pfeile, Esc, Klick
  await p.click('#join [data-step=karten]'); const zahl = await p.locator('#lbKarten [data-karte]').count(); assert(zahl >= 7); await bild('karten'); const vor = await w(() => document.activeElement.dataset.karte);
  await p.keyboard.press('ArrowRight'); assert.notEqual(await w(() => document.activeElement.dataset.karte), vor, 'Pfeil bewegt die Auswahl'); await p.keyboard.press('Escape'); assert(await p.locator('#lbKarten').isHidden()); assert.equal(await tab(), 'spielen');
  await p.click('#join [data-step=karten]'); await p.click('#lbKarten [data-karte=mesa]'); assert.equal(await w(() => localStorage.getItem('ww-map')), 'mesa'); ok(`Kartenübersicht mit ${zahl} Karten`);

  // Spind: Filter und Sortierung
  await p.click('.lb-tabs [data-tab=spind]'); const alle = await p.locator('#lbSkins [data-item]').count(); await p.selectOption('#lbFilter', 'frei'); const offen = await p.locator('#lbSkins [data-item]').count(); assert(offen > 0 && offen < alle); assert.equal(await p.locator('#lbSkins .locked').count(), 0);
  await p.selectOption('#lbFilter', 'zu'); assert.equal(await p.locator('#lbSkins [data-item]').count(), alle - offen); await p.selectOption('#lbFilter', 'alle'); await p.selectOption('#lbSort', 'name'); const namen = await p.locator('#lbSkins .lb-card>b').allTextContents(); assert.deepEqual(namen, [...namen].sort((x, y) => x.localeCompare(y, 'de'))); await bild('spind', 4000);
  await p.click('.lb-tabs [data-tab=shop]'); await p.selectOption('#lbFilter', 'kann'); assert.equal(await p.locator('#lbSkins [data-item]').count(), 0, 'ohne Siegpunkte nichts bezahlbar'); assert.match(await p.textContent('#lbSkins'), /Filter auf „Alles“/); await p.selectOption('#lbFilter', 'alle'); await bild('shop', 4000); ok('Filter und Sortierung in Spind und Shop');

  // Bereich „Anzeige“
  await p.keyboard.press('Escape'); await p.keyboard.press('F7'); assert(await p.locator('#anzeigeSet').isVisible()); await p.click('#anzeigeSet [data-v=kreis]'); await p.click('#anzeigeSet [data-v="#4fe8ff"]'); await p.locator('#anzeigeSet [data-k=groesse]').fill('120'); await bild('anzeige', 800);
  assert.equal(await w(() => getComputedStyle(document.documentElement).getPropertyValue('--hud-k').trim()), '1.2'); assert.deepEqual(await w(() => JSON.parse(localStorage.getItem('ww-anzeige'))), { form: 'kreis', farbe: '#4fe8ff', groesse: 120 });
  await p.click('#anzeigeSet [data-a=standard]'); assert.equal(await w(() => localStorage.getItem('ww-anzeige')), '{}'); await p.keyboard.press('F7'); assert(await p.locator('#menue').isHidden()); ok('Fadenkreuz und Größe einstellen, zurücksetzen');

  // Beitreten: das Chatfeld verdeckt die Spielerkarte nicht
  await p.click('#startbtn'); await bis(() => window.__ww?.me.id && document.querySelector('#lbParty [data-act=start]'), 'beigetreten'); await p.waitForTimeout(1500);
  const schild = await kasten('.lb-tag.me'), chat = await kasten('#chat form'); assert(chat.h > 0 && frei(schild, chat), 'Spielerkarte und Chatfeld: ' + JSON.stringify([schild, chat])); await bild('lobby', 4000);
  await p.click('#lbParty [data-act=karten]'); await p.click('#lbKarten [data-karte=insel]'); await bis(() => document.querySelector('#lbParty .karte b').textContent === 'Lindenau-Insel', 'Karte aus der Übersicht übernommen'); ok('Lobby nach dem Beitreten');

  // Runde: Tabelle ganz im Bild, Munition ohne Überlappung, Magazin- und Tastenhinweis, Meldungen
  await waehleArt(p, '#lbParty', 'tdm'); await bis(() => __ww.game.spielart === 'tdm', 'Team-Deathmatch'); await p.click('#lbParty [data-act=start]'); await bis(() => __ww.game.phase === 'match' && !__ww.lobby.visible && __ww.me.alive && __ww.me.inv[0], 'Runde läuft'); await p.waitForTimeout(800);
  const slots = await w(() => [...document.querySelectorAll('#ammolist span,#slots .slot')].map(e => { const r = e.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom }; })); for (let i = 0; i < slots.length; i++) for (let j = 0; j < i; j++) assert(frei(slots[i], slots[j]), 'Munition und Waffen überlappen');
  await p.keyboard.down('Tab'); await bis(() => document.getElementById('scoreboard').style.display === 'block' && document.querySelector('#scoreboard table'), 'Tabelle'); const tafel = await kasten('#scoreboard'), inhalt = await kasten('#scoreboard .modustabelle'); assert(inhalt.r <= tafel.r && tafel.r <= W && tafel.l >= 0, 'Tabelle passt ins Bild'); await bild('tabelle', 1500); await p.keyboard.up('Tab');
  await bis(() => __ww.me.alive && __ww.me.inv[__ww.me.slot], 'am Leben'); await w(() => { __ww.me.inv[__ww.me.slot].ammo = 2; }); await bis(() => /Nachladen/.test(document.getElementById('magazin').textContent) && document.getElementById('magazin').style.display === 'block', 'Magazinhinweis'); ok('Tabelle, Munition und Magazinhinweis');
  await bis(() => document.querySelector('#hinweis.an kbd'), 'Tastenhinweis erscheint'); await bild('runde', 3500); ok('Tastenhinweis');
  for (const t of ['Eins', 'Zwei', 'Zwei', 'Drei', 'Vier']) await w(async t => (await 0, __ww.onNet({ t: 'toast', text: t })), t);
  assert.deepEqual((await p.locator('#toast div').allTextContents()).slice(-3), ['Zwei', 'Drei', 'Vier'], 'drei Meldungen untereinander, keine doppelt'); ok('Meldungen');

  // Server weg und wieder da: neu verbinden führt zurück ins Spiel
  await new Promise(f => { s.on('exit', f); s.kill(); }); await p.waitForSelector('#verbindung'); await bild('verbindung', 800); await p.click('#verbindung button'); await bis(() => /antwortet/.test(document.getElementById('verbindung')?.textContent), 'wartet auf den Server');
  s = await server(); await bis(() => !document.getElementById('verbindung') && window.__ww?.me.id, 'neu verbunden und beigetreten'); ok('neu verbunden');
  assert.deepEqual(fehler, []); console.log('OK · Bedienung und Anzeigen');
} catch (e) { console.error(e); console.log(fehler.join('\n')); if (BILDER) await p.screenshot({ path: `${BILDER}/fehler.jpg`, type: 'jpeg' }).catch(() => {}); process.exitCode = 1; } finally { await b.close(); await new Promise(f => { s.on('exit', f); s.kill(); }); fs.rmSync(ordner, { recursive: true, force: true }); }
