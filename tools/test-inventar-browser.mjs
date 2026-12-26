// Inventarfenster im echten Browser (Übungsplatz): öffnen, anklicken, ziehen, Hälfte ablegen, Aufsatz anbauen und abbauen, Rüstung, laufen bei offenem Fenster, schließen.
//   node build.mjs && node tools/test-inventar-browser.mjs [Bildordner]   (braucht Playwright)
import { createRequire } from 'node:module'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright');
const HTML = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../dist/index.html'), [ORDNER] = process.argv.slice(2), fehler = []; let offen = 0;
const pruef = (ok, was, info = '') => { if (!ok) offen++; console.log(ok ? 'ok    ' : 'FEHLER', was, info); };
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: ORDNER ? 1.5 : 1 }); p.setDefaultTimeout(120000);
await p.addInitScript(() => { HTMLCanvasElement.prototype.requestPointerLock = () => Promise.reject(new Error('im Test gesperrt')); localStorage.setItem('ww-map', 'insel'); });
p.on('console', m => { if (['error', 'warning'].includes(m.type()) && !/ReadPixels|GPU stall/.test(m.text())) fehler.push(m.text().slice(0, 500)); });
p.on('pageerror', e => fehler.push('Ausnahme: ' + e.stack.slice(0, 500)));
const w = (f, a) => p.evaluate(f, a), schritt = (n) => w((n) => __ww.schritt(n), n), warte = async (f, a) => { for (let i = 0; i < 60; i++) { if (await w(f, a)) return true; await schritt(2); await p.waitForTimeout(15); } return false; };
const bild = async (n) => { if (!ORDNER) return; await w(() => { for (let i = 0; i < 2; i++) window.__zeichne(1 / 30); }); await p.screenshot({ path: `${ORDNER}/${n}.png` }); };
const mitte = async (sel) => { const r = await p.locator(sel).first().boundingBox(); if (!r) throw new Error('nicht zu sehen: ' + sel); return [r.x + r.width / 2, r.y + r.height / 2]; };
const ziehe = async (von, nach) => { const a = await mitte(von), z = await mitte(nach); await p.mouse.move(...a); await p.mouse.down(); await p.mouse.move((a[0] + z[0]) / 2, (a[1] + z[1]) / 2, { steps: 3 }); await p.mouse.move(z[0], z[1], { steps: 2 }); await p.mouse.up(); };
const was = (o) => `#inv [data-was='${JSON.stringify(o)}']`, ich = () => w(() => ({ inv: __ww.me.inv.map(i => i && { w: i.w, ammo: i.ammo, auf: i.auf }), tasche: __ww.me.tasche, ammo: { ...__ww.me.ammo }, meds: { ...__ww.me.meds }, ruest: __ww.me.ruest }));
try {
  await p.goto(`file://${HTML}?grafik=niedrig&test=1`); await p.fill('#pname', 'Tester'); await p.click('#startbtn'); await p.waitForFunction(() => __ww.me.id && document.querySelector('#intro.connected'));
  await w(() => { const g = __ww.grafik, r = g.render; window.__zeichne = (dt) => r(dt); g.render = (dt, s) => { if (!window.__einmal && !__ww.lobby.visible) { window.__einmal = 1; r(dt, s); } }; document.activeElement?.blur(); });
  await p.keyboard.press('o'); await p.waitForFunction(() => !__ww.lobby.visible); await p.waitForFunction(() => window.__einmal); await w(() => { document.querySelector('#lobbyHint').style.display = 'none'; }); await schritt(20);
  // Ausrüsten
  await w(() => { const { inventar, me } = __ww; me.inv = [null, null]; me.ammo = {}; me.meds = {}; me.tasche = []; for (const it of [{ k: 'w', w: 'wespe', mag: 20, auf: ['fern3'] }, { k: 'w', w: 'flintbuechse', mag: 6 }]) inventar.nimm(it); Object.assign(me.ammo, { '9mm': 90, '12g': 12 }); Object.assign(me.meds, { bandage: 5, medkit: 1, flick: 1 }); me.tasche.push('vordergriff', 'daempfer'); __ww.onNet({ t: 'ruest', id: me.id, r: { weste: { r: 'weste2', h: 40 }, helm: { r: 'helm1', h: 20 } } }); });
  await p.keyboard.press('Tab'); pruef(await w(() => __ww.inventarFenster.offen && getComputedStyle(document.querySelector('#inv')).display === 'block' && document.querySelector('#scoreboard').style.display !== 'block'), 'Tab öffnet das Inventar statt der Spielerliste'); await schritt(4); await bild('1-inventar');
  const a = await ich(); pruef(a.inv[0]?.w && a.inv[1]?.w, 'zwei Waffen', JSON.stringify(a));
  const P = { k: 'a', a: '9mm' };
  // Anklicken zeigt die Aktionen, der Regler die Menge
  await p.click(was(P)); pruef(await p.locator('#inv .tun input[type=range]').count() === 1, 'Regler für die Menge'); await p.locator('#inv .tun input[type=range]').evaluate((e) => { e.value = 30; e.dispatchEvent(new Event('input', { bubbles: true })); }); await bild('2-menge'); await p.click('#inv [data-tun=leg]');
  pruef(await warte(() => [...__ww.items.values()].some(g => g.userData.item.a === '9mm' && g.userData.item.n === 30)), '30 Schuss abgelegt'); pruef(await warte(() => document.querySelectorAll('#inv [data-nah]').length > 0), 'Abgelegtes liegt in der Nähe');
  // Umschalt + Klick = Hälfte, Rechtsklick = alles
  await p.click(was({ k: 'm', m: 'bandage' }), { modifiers: ['Shift'] }); pruef((await ich()).meds.bandage === 2, 'Hälfte der Verbände abgelegt'); await p.click(was({ k: 'm', m: 'medkit' }), { button: 'right' }); pruef(!(await ich()).meds.medkit, 'Rechtsklick legt ab');
  // Ziehen: Waffe wechselt den Platz, loser Aufsatz auf die Waffe
  const w0 = (await ich()).inv.map(i => i.w); await ziehe(was({ k: 'w', platz: 0 }) + '>b', '#inv [data-ziel="waffe:1"]>b'); pruef((await ich()).inv.map(i => i.w).join() === [...w0].reverse().join(), 'Waffen getauscht'); await p.mouse.move(640, 350);
  const vi = (await ich()).inv.findIndex(i => i.w === 'wespe'); await ziehe(was({ k: 'u', i: 0 }), `#inv [data-ziel="waffe:${vi}"]>b`); const na = await ich(); pruef(na.inv[vi].auf.includes('vordergriff') && !na.tasche.includes('vordergriff'), 'Aufsatz durch Ziehen angebaut', JSON.stringify(na.inv[vi]));
  await p.click(was({ k: 'u', platz: vi, u: 'fern3' })); await bild('3-aufsatz'); await p.click('#inv [data-tun=ab]'); const nb = await ich(); pruef(!nb.inv[vi].auf.includes('fern3') && nb.tasche.includes('fern3'), 'Aufsatz abgebaut');
  // Aufheben mit einem Klick
  const nah = await w(() => document.querySelectorAll('#inv [data-nah]').length); pruef(nah >= 3, 'drei Sachen in der Nähe', nah); const id = await w(() => [...__ww.items.values()].find(g => g.userData.item.m === 'bandage').userData.item.id); await p.click(`#inv [data-nah="${id}"]`); pruef(await warte(() => __ww.me.meds.bandage === 5), 'Verbände mit einem Klick aufgehoben');
  // Rüstung ablegen
  await p.click(was({ k: 'r', teil: 'helm' })); await bild('4-ruestung');
  // Laufen bei offenem Fenster
  const x0 = await w(() => __ww.me.pos.toArray()); await p.keyboard.down('w'); await schritt(20); await p.keyboard.up('w'); const x1 = await w(() => __ww.me.pos.toArray()); pruef(Math.hypot(x1[0] - x0[0], x1[2] - x0[2]) > 0.8, 'laufen geht weiter');
  const am0 = await w(() => __ww.me.inv[__ww.me.slot].ammo); await p.mouse.move(640, 300); await p.mouse.wheel(0, 100);
  await p.click('#inv [data-reiter=liste]'); await bild('5-spieler'); pruef(await p.locator('#inv .rechts table, #inv .rechts [class*=sb]').count() > 0 || (await p.locator('#inv .rechts').innerText()).includes('Tester'), 'Spielerliste im selben Fenster');
  await p.keyboard.press('Tab'); pruef(await w(() => !__ww.inventarFenster.offen), 'Tab schließt'); pruef(await w((n) => __ww.me.inv[__ww.me.slot].ammo === n, am0), 'dabei fiel kein Schuss');
  await p.keyboard.press('Tab'); await p.keyboard.press('Escape'); pruef(await w(() => !__ww.inventarFenster.offen && !document.querySelector('#menu.open')), 'Escape schließt nur das Inventar');
} catch (e) { offen++; console.log('ABBRUCH', e.stack); if (ORDNER) await p.screenshot({ path: ORDNER + '/abbruch.png' }).catch(() => 0); }
pruef(!fehler.length, 'keine Fehler in der Konsole', fehler.slice(0, 5).join('\n')); await b.close(); process.exit(offen ? 1 : 0);
