// Werkbank im echten Browser: Freischaltung, An- und Abbauen, Vorschau unter der Maus, gespeicherte Auswahl, Wechsel zurück in den Spind.
//   node build.mjs && node tools/test-werkbank-browser.mjs [Bildordner]   (braucht Playwright)
import { createRequire } from 'node:module'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright');
const HTML = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../dist/index.html'), [ORDNER] = process.argv.slice(2), fehler = []; let offen = 0;
const pruef = (ok, was, info = '') => { if (!ok) offen++; console.log(ok ? 'ok    ' : 'FEHLER', was, info); };
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: ORDNER ? 1.5 : 1 }); p.setDefaultTimeout(60000);
p.on('console', m => { if (['error', 'warning'].includes(m.type()) && !/ReadPixels|GPU stall/.test(m.text())) fehler.push(m.text().slice(0, 400)); }); p.on('pageerror', e => fehler.push('Ausnahme: ' + e.stack.slice(0, 400)));
const profil = () => p.evaluate(() => JSON.parse(Object.entries(localStorage).find(([, v]) => v.includes('"waffen"'))?.[1] || '{}')), bild = async (n) => { if (ORDNER) { await p.waitForTimeout(250); await p.evaluate(() => { __zeichne(); }); await p.screenshot({ path: `${ORDNER}/${n}.png` }); } };
const teil = (id) => p.locator(`#lbWerkbank [data-teil=${id}]`), auf = () => p.evaluate(() => __ww.lobby.werk);
try {
  await p.goto(`file://${HTML}?grafik=niedrig&test=1`); await p.fill('#pname', 'Tester'); await p.locator('#pname').blur(); await p.waitForFunction(() => window.__ww?.lobby.buehne);
  await p.evaluate(() => { const B = __ww.lobby.buehne, r = B.render; let t = 0; B.render = (x) => { t = x; }; B.fotografiere = () => 'data:,'; window.__zeichne = () => r(t); }); // gezeichnet wird nur für Bilder
  await p.evaluate(() => { for (let i = 0; i < 80; i++) __ww.Fortschritt.addWaffenKill('grenzer'); }); // 80 Eliminierungen mit dem AR-556
  await p.click('[data-tab=spind]'); await p.click('[data-kat=werkbank]'); pruef(await p.locator('#lbWerkbank .wb-waffen button').count() === 10 && await p.locator('#lbSkins').isHidden() && await p.locator('#lbEquip').isHidden(), 'Werkbank offen, der Spind ist weg');
  await p.click('#lbWerkbank [data-waffe=grenzer]'); pruef(JSON.stringify(await auf()) === '["grenzer",[]]', 'AR-556 auf der Bühne'); pruef(await p.locator('#lbWerkbank .wb-teil[aria-disabled=false]').count() === 5, 'bei 80 Eliminierungen sind 5 von 9 frei');
  await teil('vordergriff').hover(); pruef((await auf())[1].join() === 'vordergriff' && await p.locator('#lbWerkbank .wb-werte .plus').count() > 0, 'Vorschau unter der Maus'); await bild('werkbank-1');
  await teil('vordergriff').click(); await teil('kompensator').click(); await teil('laser').click(); pruef((await auf())[1].join() === 'kompensator,laser', 'je Platz nur einer: der Laser löst den Vordergriff ab', JSON.stringify(await auf()));
  const zu = p.locator('#lbWerkbank .wb-teil[aria-disabled=true]').first(), id = await zu.getAttribute('data-teil'); await zu.click({ force: true }); await p.mouse.move(200, 300); pruef(!(await auf())[1].includes(id), 'Gesperrtes lässt sich ansehen, aber nicht anbauen', id);
  pruef(JSON.stringify((await profil()).aufbau?.grenzer) === '["kompensator","laser"]', 'im Profil gespeichert'); await bild('werkbank-2');
  await teil('laser').click(); await p.mouse.move(200, 300); pruef((await auf())[1].join() === 'kompensator', 'wieder abgebaut');
  await p.click('#lbWerkbank [data-waffe=falkenauge]'); pruef((await p.locator('.wb-kopf').innerText()).includes('AWR .300'), 'Waffe gewechselt'); await p.mouse.move(200, 300); await bild('werkbank-3');
  await p.click('[data-kat=messer]'); pruef(await p.locator('#lbWerkbank').isHidden() && await p.locator('#lbSkins').isVisible() && await p.locator('#lbEquip').isVisible() && !(await auf()), 'zurück zu den Messern');
  await p.click('[data-kat=werkbank]'); await p.click('[data-tab=shop]'); pruef(await p.locator('#lbWerkbank').isHidden() && await p.locator('[data-kat=werkbank]').isHidden(), 'im Shop gibt es keine Werkbank');
} catch (e) { offen++; console.log('ABBRUCH', e.stack.slice(0, 700)); if (ORDNER) await p.screenshot({ path: ORDNER + '/abbruch.png' }).catch(() => 0); }
pruef(!fehler.length, 'keine Fehler in der Konsole', fehler.slice(0, 4).join('\n')); await b.close(); process.exit(offen ? 1 : 0);
