// Basislager im Browser: Die gewählte Karte färbt Menü und Portal, jeder Reiter hat seinen Ort, Vorschaubilder entstehen im Licht der Halle, beim Schließen wird der Speicher frei.
// Braucht Playwright und einen fertigen Build: node build.mjs && node tools/test-kulissen-browser.mjs [Bildordner|-] [Karten mit Komma] [Breite=1280]
import { createRequire } from 'node:module'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { waehleArt } from './spielart-waehlen.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const HTML = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../dist/index.html'), ORDNER = process.argv[2] === '-' ? '' : process.argv[2], B = +(process.argv[4] || 1280), fehler = [], t0 = Date.now(); let offen = 0;
const KLEIN = ['viertel', 'weisseshaus', 'bank', 'alcatraz', 'louvre', 'wiesn', 'reichstag', 'grandcentral', 'luxor', 'himeji', 'calvarienberg'], KARTEN = process.argv[3]?.split(',') || ['insel', 'fjord', 'mesa', 'delta', 'stadt', 'ahrweiler', ...KLEIN];
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: B, height: Math.round(B * 9 / 16) } }); p.setDefaultTimeout(120000);
p.on('pageerror', e => fehler.push('Ausnahme: ' + e.stack.slice(0, 600))); p.on('console', m => { if (m.type() === 'error') fehler.push(m.text().slice(0, 600)); });
const w = (f, a) => p.evaluate(f, a), pruef = (ok, was, info = '') => { if (!ok) offen++; console.log(((Date.now() - t0) / 1000).toFixed(0).padStart(4) + ' s', ok ? 'ok    ' : 'FEHLER', was, info); };
try {
  await p.addInitScript(() => { if (!localStorage.getItem('ww-spielart')) localStorage.setItem('ww-spielart', 'royale'); });
  await p.goto(`file://${HTML}?grafik=${ORDNER ? 'hoch' : 'niedrig'}&test=1`); await p.waitForSelector('#lbMapName'); await p.waitForFunction(() => window.__ww?.lobby.buehne);
  // Uhr von Hand stellen: Die Bühne zeichnet nur, wenn der Test es will, die übrigen Bilder zählen nur die Zeit
  await w(() => {
    const B = __ww.lobby.buehne, r = B.render; let t = 1000; B.render = () => {};
    // Zwischenbilder laufen ohne Zeichnen durch (ohne Grafikkarte dauert jedes Sekunden), nur das letzte wird echt gezeichnet
    window.__zeichne = (n) => { const R = __ww.renderer, echt = R.render; try { R.render = () => {}; for (let i = 1; i < n; i++) r(t += 0.1); } finally { R.render = echt; } B.neu(); r(t += 0.1); };
  });
  const waehle = async (id) => { // über die Pfeile im Menü, wie ein Spieler
    const art = id === 'zufall' ? null : KLEIN.includes(id) ? 'dm' : 'royale'; if (art) await waehleArt(p, '#lbArten', art);
    for (let i = 0; i < KLEIN.length + 3; i++) { if (await w(k => localStorage.getItem(localStorage.getItem('ww-spielart') === 'royale' ? 'ww-map' : 'ww-arena-map') === k, id)) return; await w(() => document.querySelector('#join [data-step=map][data-dir="1"]').click()); }
    throw new Error('Karte nicht wählbar: ' + id);
  };
  const welt = () => w(() => [document.documentElement.dataset.welt, getComputedStyle(document.documentElement).getPropertyValue('--welt').trim(), __ww.lobby.buehne.kulisse]), farben0 = new Set();
  for (const id of KARTEN) {
    await waehle(id); await w(() => __zeichne(12)); const [ist, farbe, kulisse] = await welt(); farben0.add(farbe); pruef(ist === id && kulisse === 'lager', `${id}: Portal und Menü im Licht der Karte`, farbe);
    if (ORDNER) { await w(() => __zeichne(1)); await p.screenshot({ path: `${ORDNER}/lobby-${id}.jpg`, type: 'jpeg', quality: 90 }); }
  }
  pruef(farben0.size > KARTEN.length / 2, 'die Karten haben verschiedene Farben', farben0.size);
  await waehle('zufall'); await w(() => __zeichne(12)); pruef((await welt())[0] === 'zufall', 'Zufällige Karte: Portallicht');
  // Zu jedem Reiter fährt die Kamera an einen anderen Ort
  const orte = new Set(); for (const r of ['spielen', 'spind', 'pass', 'shop']) { await w(n => { document.querySelector(`.lb-tabs [data-tab=${n}]`).click(); __zeichne(40); }, r); orte.add(await w(() => __ww.lobby.buehne.camera.position.toArray().map(x => x.toFixed(1)).join())); }
  pruef(orte.size === 4, 'vier Reiter, vier Orte im Lager', [...orte].join(' | ')); await w(() => { document.querySelector('.lb-tabs [data-tab=spielen]').click(); __zeichne(40); });
  // Vorschaubilder entstehen immer im Licht der Halle
  const im = 0xff9d58, id = KARTEN[0];
  await waehle(id); await w(() => __zeichne(12)); const farben = await w(() => { const s = __ww.lobby.buehne.scene, l = s.children.find(o => o.isDirectionalLight), vor = l.color.getHex(); let da; const o = new s.constructor(); Object.defineProperty(o, 'position', { value: o.position }); o.onBeforeRender = () => { da = l.color.getHex(); }; o.updateMatrixWorld = function () { da = l.color.getHex(); }; __ww.lobby.buehne.fotografiere(o, { W: 8, H: 8, fov: 30, von: [0, 1, 5], auf: [0, 1, 0] }); return [vor, da, l.color.getHex()]; });
  pruef(farben[1] === im && farben[0] === farben[2] && farben[0] !== im, 'Vorschaubild im Licht der Halle, danach wieder die Kulisse', farben.map(f => f?.toString(16)).join(' '));
  // Schließen und wieder öffnen
  const kinder = () => w(() => __ww.lobby.buehne.scene.children.length), n = await kinder();
  await w(() => __ww.lobby.hide()); pruef(await kinder() === n - 1, 'Lobby zu: Kulisse freigegeben'); await w(() => { __ww.lobby.show(); __zeichne(2); }); pruef(await w(() => __ww.lobby.buehne.kulisse) === 'lager' && await kinder() === n, 'Lobby wieder auf: Kulisse steht sofort');
} catch (e) { offen++; console.log('FEHLER', e.message.slice(0, 500)); }
pruef(!fehler.length, 'keine Fehler im Browser', fehler.join('\n')); await b.close(); process.exit(offen ? 1 : 0);
