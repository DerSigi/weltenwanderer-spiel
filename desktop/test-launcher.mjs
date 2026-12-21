// Ende-zu-Ende-Test des Launchers: zwei Apps in einem lokalen Test-Tailnet, ein Klick bis in die gemeinsame Lobby.
// Braucht Playwright, Electron und Go. Vorher: node build.mjs, desktop/spiel füllen (siehe DESKTOP-APP.md) und
//   (cd ../Spielrunde && go test -c -o /tmp/sr-test .)
//   xvfb-run -a node test-launcher.mjs /tmp/sr-test [Ordner für Bilder]
import { createRequire } from 'node:module'; import { spawn } from 'node:child_process';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import assert from 'node:assert/strict';
const require = createRequire(import.meta.url), { _electron } = require('playwright');
const starter = path.resolve(process.argv[2]), bilder = process.argv[3], tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ww-launcher-'));
const hier = import.meta.dirname, apps = [];
const netz = spawn(starter, ['-test.run', 'TestE2ETailnet', '-test.timeout', '11m'], { env: { ...process.env, E2E_SERVE: '1' }, stdio: ['ignore', 'pipe', 'inherit'] });
const ende = async (code) => { for (const a of apps) await a.close().catch(() => {}); netz.kill(); fs.rmSync(tmp, { recursive: true, force: true }); process.exit(code); };
// Großzügige Zeiten: Ohne Grafikkarte braucht das Spiel rund eine halbe Minute zum Laden.
const wache = setTimeout(() => { console.error('Zeitüberschreitung'); ende(1); }, 420000);
const bild = async (p, name) => { if (bilder) await p.screenshot({ path: path.join(bilder, name + '.png') }); };
try {
  const control = await new Promise(ok => { let t = ''; netz.stdout.on('data', d => { t += d; const m = t.match(/TAILNET (\S+)/); if (m) ok(m[1]); }); });
  const starte = async (name) => {
    const a = await _electron.launch({ executablePath: require('electron'), args: ['--no-sandbox', '--enable-unsafe-swiftshader', `--user-data-dir=${path.join(tmp, name)}`, hier],
      env: { ...process.env, WW_UPDATE_URL: 'http://127.0.0.1:9/', WW_SPIELRUNDE: starter, E2E_CONTROL: control } });
    // Niedrige Grafik: zwei Spiele gleichzeitig ohne Grafikkarte sind sonst zu langsam
    await a.context().addInitScript(() => { if (location.protocol === 'http:') localStorage.setItem('ww-grafik', 'niedrig'); });
    apps.push(a); const p = await a.firstWindow();
    p.on('pageerror', e => { console.error(name, e.message); });
    p.on('console', m => { if (m.type() === 'error' || process.env.LAUT) console.error(name, m.text()); });
    await p.waitForSelector('#start:enabled', { timeout: 15000 }); return p;
  };
  const namen = async (p) => (await p.locator('#lbParty li').allTextContents()).join('|');

  const kai = await starte('Kai');
  assert.equal(await kai.evaluate(() => document.fonts.load('700 20px Barlow').then(f => f.length)), 1);
  assert.ok(await kai.evaluate(() => document.querySelector('.szene img').naturalWidth) > 1000);
  await bild(kai, 'launcher-erster-start');
  await kai.fill('#name', 'Kai'); await kai.click('[data-modus="4"]'); await kai.click('#start');
  await kai.waitForURL(/^http:\/\/localhost:/, { timeout: 90000 });
  await kai.waitForSelector('#intro.connected', { timeout: 90000 });
  assert.match(await namen(kai), /Kai/); assert.match(await kai.locator('#lbParty .sub').first().textContent(), /Squads/);
  assert.equal(new URL(kai.url()).hash, '');
  console.log('✓ Ein Klick: eigene Lobby über Tailscale, Name und Modus übernommen');

  const mia = await starte('Mia'); await mia.fill('#name', 'Mia');
  await mia.click('#freunde .knopf');
  await mia.waitForSelector('#freunde li.lobby', { timeout: 90000 });
  assert.match(await mia.locator('#freunde li.lobby').textContent(), /Kai.*1 Spieler/);
  await bild(mia, 'launcher-freund-hostet');
  await mia.click('#freunde li.lobby .knopf');
  await mia.waitForSelector('#intro.connected', { timeout: 90000 });
  await kai.waitForFunction(() => /Mia/.test(document.getElementById('lbParty').textContent), null, { timeout: 90000 });
  assert.match(await namen(mia), /Kai/);
  await bild(kai, 'lobby-zu-zweit');
  console.log('✓ Freund findet die offene Lobby und tritt mit einem Klick bei');

  const adresse = mia.url(); await apps[1].close();
  const mia2 = await starte('Mia');
  assert.equal(await mia2.inputValue('#name'), 'Mia');
  await mia2.waitForSelector('#netz[data-phase=online]', { timeout: 90000 });
  await mia2.waitForSelector('#freunde li.lobby', { timeout: 90000 });
  assert.equal(await mia2.locator('#freunde li').count(), 1);
  console.log('✓ Neustart: verbindet sich ohne Klick, gleiches Gerät');
  await mia2.click('#lan'); await mia2.waitForURL(/^http:\/\/localhost:/, { timeout: 90000 });
  console.log('  Tailscale', adresse, '· WLAN', mia2.url());
  assert.equal(await mia2.evaluate(() => localStorage.getItem('ww-name')), 'Mia');
  assert.equal(new URL(mia2.url()).origin, new URL(adresse).origin);
  console.log('✓ WLAN und Tailscale teilen sich Name, Skins und Fortschritt');
  clearTimeout(wache); await ende(0);
} catch (e) { console.error(e);
  for (const a of apps) try { console.error(await a.windows()[0].evaluate(() => [location.href, document.getElementById('vpnSummary')?.textContent, document.getElementById('vpnError')?.textContent, document.getElementById('fehler')?.textContent].join(' | '))); } catch {}
  for (const [i, a] of apps.entries()) try { await bild(a.windows()[0], 'fehler-' + i); } catch {} await ende(1); }
