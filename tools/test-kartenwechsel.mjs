// Kartenwechsel im Browser: Dauer je Karte, Ladeanzeige, Durchblättern in der Lobby lädt nichts, Übungsplatz und Start laden genau die gewählte Karte.
// Braucht Playwright und einen fertigen Build: node build.mjs && node tools/test-kartenwechsel.mjs [Bildordner] [Karten, z. B. fjord,stadt]
// Die Zeiten gelten ohne Grafikkarte und ohne Zeichnen; Grenze 15 s, damit nur grobe Rückfälle auffallen.
import { createRequire } from 'node:module'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright');
const HTML = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../dist/index.html'), ORDNER = process.argv[2], KARTEN = (process.argv[3] || 'stadt,viertel,delta').split(',');
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 960, height: 540 } }); p.setDefaultTimeout(60000);
let offen = 0; const pruef = (ok, was, info = '') => { if (!ok) offen++; console.log(ok ? 'ok    ' : 'FEHLER', was, info); };
p.on('pageerror', e => pruef(false, 'Ausnahme', e.stack.slice(0, 500))); p.on('console', m => { if (m.type() === 'error') pruef(false, 'Konsole', m.text().slice(0, 300)); });
await p.addInitScript(() => {
  HTMLCanvasElement.prototype.requestPointerLock = () => Promise.reject(new Error('im Test gesperrt'));
  localStorage.setItem('ww-map', 'fjord'); window.__gebaut = [];
});
await p.goto(`file://${HTML}?grafik=niedrig&test=1`);
await p.evaluate(() => { // nichts zeichnen, nur mitschreiben, welche Karten gebaut werden
  __ww.renderer.render = () => {}; __ww.grafik.render = () => {};
  const n = __ww.grafik.neueWelt; __ww.grafik.neueWelt = (t) => { __gebaut.push(__ww.world.map); n(t); };
});
await p.evaluate(() => document.querySelector('#startbtn').click()); await p.waitForFunction(() => __ww.me.id && document.querySelector('#intro.connected')); await p.waitForTimeout(500);
const gebaut = () => p.evaluate(() => __gebaut.splice(0));
pruef(!(await gebaut()).length, 'Beitreten mit der gemerkten Karte baut nichts neu');
for (const k of KARTEN) {
  const r = await p.evaluate(async k => {
    const t = performance.now(); let anzeige = false; const l = document.querySelector('#laden');
    new MutationObserver(() => { if (!l.hidden) anzeige = l.textContent; }).observe(l, { attributes: true });
    __ww.net.send({ t: 'settings', spielart: k === 'viertel' ? 'dm' : 'royale', map: k });
    while (__ww.world.map !== k || !l.hidden) await new Promise(r => setTimeout(r, 5)); return { ms: Math.round(performance.now() - t), anzeige, boden: __ww.me.pos.y > -5 };
  }, k);
  pruef(r.ms < 15000 && r.anzeige && r.boden, `Wechsel auf ${k}`, `${r.ms} ms, Anzeige „${r.anzeige}“`);
}
await p.evaluate(() => __ww.net.send({ t: 'settings', spielart: 'royale', map: 'mesa' })); await p.waitForFunction(() => __ww.world.map === 'mesa' && document.querySelector('#laden').hidden); await gebaut();
// Durchblättern im Lobby-Bildschirm: fünf Klicks, gebaut wird nichts; erst der Weg zum Übungsplatz lädt die letzte Karte (mesa → delta → stadt → ahrweiler → zufällig → insel)
const klick = () => p.evaluate(() => document.querySelector('#lbParty [data-act=mapNext]').click()), name = () => p.evaluate(() => document.querySelector('#lbParty .karte b').textContent);
await klick(); const n1 = await name(); for (let i = 0; i < 4; i++) await klick(); const n3 = await name(); pruef(n1 !== n3 && /Insel/.test(n3), 'Name und Bild folgen sofort', `${n1} → ${n3}`);
await p.waitForTimeout(1200); pruef(!(await gebaut()).length && await p.evaluate(() => __ww.world.map === 'mesa' && document.querySelector('#laden').hidden && __ww.net.server.lobbyKarte === 'insel'), 'in der Lobby lädt nichts');
await p.evaluate(() => document.querySelector('#lbParty [data-act=welt]').click());
if (ORDNER) { await p.waitForFunction(() => !document.querySelector('#laden').hidden); await p.screenshot({ path: `${ORDNER}/ladeanzeige.png` }); }
await p.waitForFunction(() => __ww.world.map === 'insel' && document.querySelector('#laden').hidden); let g = await gebaut(); pruef(g.join() === 'insel', 'Übungsplatz lädt nur die letzte Karte', g.join()); await p.evaluate(() => __ww.lobby.show());
// Start direkt nach der Wahl: die Runde läuft auf der neuen Karte
await klick(); await p.evaluate(() => document.querySelector('#lbParty [data-act=start]').click()); await p.waitForFunction(() => __ww.game.phase !== 'lobby' && document.querySelector('#laden').hidden);
const s = await p.evaluate(() => [__ww.world.map, __ww.game.map, __ww.game.phase]); pruef(s[0] === 'fjord' && s[1] === 'fjord', 'Start direkt nach der Kartenwahl', s.join());
await b.close(); console.log(offen ? `${offen} Fehler` : 'Alles bestanden'); process.exit(offen ? 1 : 0);
