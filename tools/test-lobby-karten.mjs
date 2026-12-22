// Kartenwahl im Browser: je Spielart die passenden Karten, getrennt gemerkt, Vor und Zurück, Taste K, neu geladen, Runde starten.
// Braucht Playwright und einen fertigen Build: node build.mjs && node tools/test-lobby-karten.mjs [Bildordner|-] [1|2] (Teil 1: wählen, Teil 2: neu laden und starten, einzeln gleichzeitig startbar)
import { createRequire } from 'node:module'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright');
const HTML = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../dist/index.html'), ORDNER = process.argv[2] === '-' ? '' : process.argv[2], TEIL = process.argv[3] || '12', t0 = Date.now(), fehler = []; let offen = 0;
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
  pruef(await text('#lbMapPick') === '1 / 5', 'Battle Royale: fünf große Karten', await text('#lbMapPick'));
  await w(() => localStorage.setItem('ww-spielart', 'dm')); await laden();
  pruef(await text('#lbMapPick') === '1 / 5' && await text('#lbMapName') === 'Speicherviertel', 'Deathmatch: fünf kleine Karten', await text('#lbMapName'));
  await p.locator('#join [data-step=map][data-dir="1"]').click(); const erste = await text('#lbMapName'); pruef(erste !== 'Speicherviertel', 'nächste Karte', erste); await bild('start-karte');
  await p.fill('#pname', 'Test'); await start(); pruef(await karte('weisseshaus'), 'beigetreten auf der gewählten Karte'); await p.waitForTimeout(1500); await bild('lobby');
  await p.locator('#lbParty [data-act=mapNext]').click(); pruef(await karte('bank'), 'Pfeil: Notenbank');
  await p.locator('#lbParty [data-act=mapPrev]').click(); await p.locator('#lbParty [data-act=mapPrev]').click(); pruef(await karte('viertel'), 'zweimal zurück');
  await p.locator('#lbParty [data-act=mapPrev]').click(); pruef(await karte('louvre'), 'zurück über den Anfang: Louvre');
  const art = async (id) => { await w(i => document.querySelector(`#lbParty [data-act="art-${i}"], #lbParty [data-art="${i}"], #lbParty [data-act="art${i}"]`).click(), id); };
  await art('royale'); pruef(await karte('insel'), 'Battle Royale: zurück auf die Insel'); await art('ctf'); pruef(await karte('louvre'), 'Capture the Flag: Louvre gemerkt');
  pruef(await w(() => localStorage.getItem('ww-map') !== 'louvre' && localStorage.getItem('ww-arena-map') === 'louvre'), 'getrennt gemerkt');
  }
  if (TEIL.includes('2')) {
  await laden(); await w(() => { localStorage.setItem('ww-spielart', 'ctf'); localStorage.setItem('ww-arena-map', 'louvre'); });
  await laden(); pruef(await text('#lbMapName') === 'Louvre', 'nach dem Neuladen', await text('#lbMapName')); await start(); await karte('louvre'); await w(() => document.activeElement?.blur()); await p.waitForTimeout(800);
  await p.keyboard.press('Enter'); await p.waitForFunction(() => __ww.net.server.phase === 'match', null, { polling: 100 }); pruef(await w(() => __ww.net.server.map === 'louvre' && !!__ww.net.server.modus), 'Runde läuft im Louvre');
  }
} catch (e) { offen++; console.log('FEHLER', e.message.slice(0, 500)); await bild('fehler'); }
await b.close(); if (fehler.length) console.log(fehler.join('\n')); console.log(offen || fehler.length ? 'NICHT OK' : 'OK · Kartenwahl in der Lobby'); process.exit(offen || fehler.length ? 1 : 0);
