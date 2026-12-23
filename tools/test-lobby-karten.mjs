// Kartenwahl im Browser: je Spielart die passenden Karten, getrennt gemerkt, Vor und Zurück, Taste K, neu geladen, Runde starten.
// Braucht Playwright und einen fertigen Build: node build.mjs && node tools/test-lobby-karten.mjs [Bildordner|-] [1|2|3|4] (Teil 1: wählen, Teil 2: neu laden und starten, Teil 3: zufällige Karte, Teil 4: Moduswechsel, einzeln gleichzeitig startbar)
import { STADTKARTEN } from '../src/world/extra-maps/staedte.mjs';
import { createRequire } from 'node:module'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright');
const HTML = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../dist/index.html'), ORDNER = process.argv[2] === '-' ? '' : process.argv[2], TEIL = process.argv[3] || '1234', t0 = Date.now(), fehler = []; let offen = 0;
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 1280, height: 720 } }); p.setDefaultTimeout(90000);
await p.addInitScript(() => { HTMLCanvasElement.prototype.requestPointerLock = () => Promise.reject(new Error('im Test gesperrt')); });
p.on('pageerror', e => fehler.push('Ausnahme: ' + e.stack.slice(0, 600)));
const w = (f, a) => p.evaluate(f, a), pruef = (ok, was, info = '') => { if (!ok) offen++; console.log(((Date.now() - t0) / 1000).toFixed(0).padStart(4) + ' s', ok ? 'ok    ' : 'FEHLER', was, info); };
const text = (s) => p.locator(s).first().textContent(), bild = async (n) => { if (ORDNER) await p.screenshot({ path: `${ORDNER}/${n}.jpg`, type: 'jpeg', quality: 90 }); };
const laden = async () => { await p.goto(`file://${HTML}?grafik=niedrig&test=1`); await p.waitForSelector('#lbMapName'); await p.waitForTimeout(800); };
// Ohne Grafikkarte nur jedes 60. Bild zeichnen
const start = async () => { await p.click('#startbtn'); await w(() => { const g = __ww.grafik, r = g.render; let n = 0; g.render = (dt, s) => { if (n++ % 60 === 0) r(dt, s); }; }); };
const karte = (id) => p.waitForFunction(k => __ww.net.server.map === k && document.querySelector('#lbParty .karte'), id, { polling: 100 }).then(() => true, () => false);
try {
  if (TEIL.includes('1')) {
  await laden(); await bild('start');
  pruef(await text('#lbMapPick') === '1 / 6', 'Battle Royale: fünf große Karten und Zufall', await text('#lbMapPick'));
  await w(() => localStorage.setItem('ww-spielart', 'dm')); await laden();
  const klein = STADTKARTEN.filter(m => m.arena).length;
  pruef(await text('#lbMapPick') === `1 / ${klein + 1}` && await text('#lbMapName') === 'Speicherviertel', 'Deathmatch: alle kleinen Karten und Zufall', await text('#lbMapName'));
  await p.locator('#join [data-step=map][data-dir="1"]').click(); const erste = await text('#lbMapName'); pruef(erste !== 'Speicherviertel', 'nächste Karte', erste); await bild('start-karte');
  await p.fill('#pname', 'Test'); await start(); pruef(await karte('weisseshaus'), 'beigetreten auf der gewählten Karte'); await p.waitForTimeout(1500); await bild('lobby');
  await p.locator('#lbParty [data-act=mapNext]').click(); pruef(await karte('bank'), 'Pfeil: Notenbank');
  await p.locator('#lbParty [data-act=mapPrev]').click(); await p.locator('#lbParty [data-act=mapPrev]').click(); pruef(await karte('viertel'), 'zweimal zurück');
  await p.locator('#lbParty [data-act=mapPrev]').click(); pruef(await p.waitForFunction(() => __ww.net.server.zufall, null, { polling: 100 }).then(() => true, () => false) && await text('#lbParty .karte b') === 'Zufällige Karte', 'zurück über den Anfang: Zufällige Karte'); await bild('lobby-zufall');
  // Neuere Karten stehen hinter dem Louvre: von hinten bis dorthin zurückblättern
  for (let i = 4; i < klein; i++) await p.locator('#lbParty [data-act=mapPrev]').click();
  pruef(await karte('louvre') && !await w(() => __ww.net.server.zufall), 'weiter zurück: Louvre');
  const art = async (id) => { await w(i => document.querySelector(`#lbParty [data-act="art-${i}"], #lbParty [data-art="${i}"], #lbParty [data-act="art${i}"]`).click(), id); };
  await art('royale'); await p.waitForFunction(() => __ww.game.spielart === 'royale');
  pruef(await text('#lbParty .karte b') === 'Lindenau-Insel' && await w(() => __ww.world.map === 'louvre'), 'Insel in der Vorschau, Louvre bleibt geladen');
  await art('ctf'); await p.waitForFunction(() => __ww.game.spielart === 'ctf');
  pruef(await text('#lbParty .karte b') === 'Louvre', 'Capture the Flag: Louvre gemerkt');
  pruef(await w(() => localStorage.getItem('ww-map') !== 'louvre' && localStorage.getItem('ww-arena-map') === 'louvre'), 'getrennt gemerkt');
  }
  if (TEIL.includes('2')) {
  await laden(); await w(() => { localStorage.setItem('ww-spielart', 'ctf'); localStorage.setItem('ww-arena-map', 'louvre'); });
  await laden(); pruef(await text('#lbMapName') === 'Louvre', 'nach dem Neuladen', await text('#lbMapName')); await start(); await karte('louvre'); await w(() => document.activeElement?.blur()); await p.waitForTimeout(800);
  await p.keyboard.press('Enter'); await p.waitForFunction(() => __ww.net.server.phase === 'match', null, { polling: 100 }); pruef(await w(() => __ww.net.server.map === 'louvre' && !!__ww.net.server.modus), 'Runde läuft im Louvre');
  }
  if (TEIL.includes('3')) { // Zufällige Karte: vor dem Beitreten wählen, wird gemerkt, beim Start ausgelost
  await laden(); await w(() => { localStorage.setItem('ww-spielart', 'royale'); localStorage.setItem('ww-map', 'insel'); }); await laden();
  await p.locator('#join [data-step=map][data-dir="-1"]').click(); pruef(await text('#lbMapName') === 'Zufällige Karte' && await text('#lbMapPick') === '6 / 6', 'Zufällige Karte vor dem Beitreten'); await bild('start-zufall');
  await laden(); pruef(await text('#lbMapName') === 'Zufällige Karte', 'nach dem Neuladen gemerkt'); await p.fill('#bots', '4'); await start();
  await p.waitForFunction(() => __ww.net?.server.zufall && document.querySelector('#lbParty .karte'), null, { polling: 100 }); await w(() => { document.activeElement?.blur(); Math.random = (r => () => window.__fest ?? r())(Math.random); __ww.net.server.gespielt = 'insel'; });
  await w(() => { window.__fest = 0; }); await p.keyboard.press('Enter'); await w(() => { delete window.__fest; });
  await p.waitForFunction(() => __ww.net.server.phase === 'match', null, { polling: 100 }); await p.waitForTimeout(500);
  pruef(await w(() => __ww.net.server.map === 'fjord' && !__ww.net.server.startWarten), 'Runde läuft auf der ausgelosten Karte', await w(() => __ww.net.server.map)); pruef(await text('#einsatz b') === 'Frostfjord', 'Einblendung nennt die Karte'); await bild('runde-zufall');
  }
  if (TEIL.includes('4')) {
    await p.addInitScript(() => {
      localStorage.setItem('ww-spielart', 'royale'); localStorage.setItem('ww-map', 'insel'); localStorage.setItem('ww-arena-map', 'viertel');
    });
    await laden(); await w(() => {
      __ww.renderer.render = __ww.grafik.render = () => {};
      window.__bau = []; const neu = __ww.grafik.neueWelt;
      __ww.grafik.neueWelt = t => { __bau.push(__ww.world.map); neu(t); };
      document.querySelector('#startbtn').click();
    });
    await p.waitForSelector('#lbParty [data-art=dm]');
    const wechsel = async id => {
      await w(i => document.querySelector('#lbParty [data-art=' + i + ']').click(), id);
      await p.waitForFunction(i => __ww.game.spielart === i, id);
    };
    await w(() => document.querySelector('#lbParty [data-act=mapNext]').click());
    await wechsel('dm'); await wechsel('ctf'); await wechsel('royale'); await wechsel('dm');
    await p.waitForTimeout(800); // die alte Kartenwahl per Pfeil darf nicht nachlaufen
    pruef(await w(() => !__bau.length && __ww.world.map === 'insel' && __ww.net.server.map === 'insel' && document.querySelector('#laden').hidden), 'kein Weltwechsel im Menü');
    pruef(await text('#lbParty .karte b') === 'Speicherviertel', 'Vorschau der letzten Wahl');
    await w(() => document.querySelector('#lbParty [data-act=start]').click());
    await p.waitForFunction(() => __ww.game.phase === 'match');
    pruef(await w(() => __bau.join() === 'viertel' && __ww.game.spielart === 'dm'), 'Rundenstart baut genau einmal die gewählte Karte');
  }
} catch (e) { offen++; console.log('FEHLER', e.message.slice(0, 500)); await bild('fehler'); }
await b.close(); if (fehler.length) console.log(fehler.join('\n')); console.log(offen || fehler.length ? 'NICHT OK' : 'OK · Kartenwahl in der Lobby'); process.exit(offen || fehler.length ? 1 : 0);
