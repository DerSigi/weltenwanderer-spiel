// Siegerehrung im Browser: Team-Modus gewinnen und verlieren, alle Sieger auf der Bühne, weiter zur Tabelle, zurück in die Lobby.
// Braucht Playwright und einen fertigen Build: node build.mjs && node tools/test-siegerehrung-browser.mjs [Bildordner|-] [Breite] [Spielart] [Bots] [sieg|niederlage]
import { createRequire } from 'node:module'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright');
const HTML = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../dist/index.html'), ORDNER = process.argv[2] === '-' ? null : process.argv[2], B = +process.argv[3] || 640, ART = process.argv[4] || 'tdm', BOTS = process.argv[5] || '9', NUR = process.argv[6], fehler = [], t0 = Date.now(); let offen = 0;
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: B, height: Math.round(B * 9 / 16) } }); p.setDefaultTimeout(90000);
await p.addInitScript(([art, bots]) => { HTMLCanvasElement.prototype.requestPointerLock = () => Promise.reject(new Error('im Test gesperrt')); localStorage.setItem('ww-spielart', art); localStorage.setItem('ww-bots', bots); }, [ART, BOTS]);
p.on('console', m => { if (['error', 'warning'].includes(m.type()) && !/ReadPixels|GPU stall|requestPointerLock|im Test gesperrt/.test(m.text())) fehler.push(m.text().slice(0, 400)); }); p.on('pageerror', e => fehler.push('Ausnahme: ' + e.stack.slice(0, 600)));
const w = (f, a) => p.evaluate(f, a), pruef = (ok, was, info = '') => { if (!ok) offen++; console.log(((Date.now() - t0) / 1000).toFixed(0).padStart(4) + ' s', ok ? 'ok    ' : 'FEHLER', was, info); };
const bis = async (f, was) => { try { await p.waitForFunction(f, null, { timeout: 90000, polling: 60 }); pruef(true, was); } catch (e) { pruef(false, was); } };
// Ohne Grafikkarte dauert ein Bild der Bühne Sekunden: gezeichnet wird nur für Aufnahmen, die Abläufe rechnen trotzdem weiter
const sparen = () => w(() => { const B = __ww.lobby.buehne, r = B.render; B.render = (t) => { const f = window.__bild; if (!f) return; window.__bild = 0; r(t); requestAnimationFrame(() => f()); }; __ww.grafik.render = () => {}; });
const bild = async (n) => { if (!ORDNER) return; await w(() => new Promise(f => { window.__bild = f; })); await p.screenshot({ path: `${ORDNER}/${n}.jpg`, type: 'jpeg', quality: 90 }); };
try {
  await p.goto(`file://${HTML}?grafik=${process.env.GRAFIK || 'niedrig'}&test=1`); await p.fill('#pname', 'Kai'); await sparen();
  let erst = true;
  for (const sieg of [true, false]) {
    if (NUR && NUR !== (sieg ? 'sieg' : 'niederlage')) continue;
    if (erst) await p.click('#startbtn'); await bis(() => __ww.me.id && __ww.lobby.visible, 'in der Lobby'); erst = false;
    await w(() => document.activeElement?.blur()); await p.keyboard.press('Enter'); await bis(() => __ww.modus?.aktiv && __ww.me.alive, 'Runde läuft');
    await w((sieg) => { const S = __ww.net.server, M = S.modus; for (const q of M.spieler()) q.kills = q.punkte = (q.id * 7) % 12; const ich = S.players.get(__ww.me.id); M.ende(sieg ? ich.team : 3 - ich.team); S.timers.at(-1).at += 600000; }, sieg); await bis(() => __ww.ehrung.aktiv, 'Bühne'); await w(() => { __ww.ehrung.bis += 600000; });
    await bis(() => __ww.ehrung.laeuft && document.querySelectorAll('#ehrung .namen>div').length > 0, 'Siegerehrung beginnt');
    const z = await w(() => { const m = __ww.game.endInfo, S = __ww.net.server; return { n: m.sieger.length, mehr: m.mehr, soll: S.modus.spieler().filter(q => q.team === m.team).length, namen: document.querySelectorAll('#ehrung .namen>div').length, titel: document.querySelector('#ehrung .kopf b').textContent, posen: new Set(m.sieger.map(s => s.siegpose)).size, tab: document.querySelector('#endscreen').style.display }; });
    pruef(z.n + z.mehr === z.soll && z.namen === z.n, 'ganzes Siegerteam da', JSON.stringify(z)); pruef(z.titel === (sieg ? 'Sieg' : 'Niederlage'), 'Titel', z.titel); pruef(z.tab !== 'flex', 'Tabelle noch verdeckt'); pruef(z.posen > 1, 'verschiedene Posen', String(z.posen));
    await bis(() => __ww.ehrung.zeit > 0.9, 'Kamerafahrt'); await bild(`${ART}-${sieg ? 'sieg' : 'niederlage'}-1`); await bis(() => __ww.ehrung.zeit > 3.6 || !__ww.ehrung.laeuft, 'alle im Bild'); await bild(`${ART}-${sieg ? 'sieg' : 'niederlage'}-2`);
    if (sieg) await p.keyboard.press('Space'); else await w(() => { __ww.ehrung.bis -= 600000; }); await bis(() => !__ww.ehrung.laeuft && document.querySelector('#endscreen').style.display === 'flex', sieg ? 'Leertaste zeigt die Tabelle' : 'Tabelle kommt von selbst'); await p.waitForTimeout(1500); await bild(`${ART}-${sieg ? 'sieg' : 'niederlage'}-3`);
    if (await w(() => __ww.game.phase === 'end')) await p.keyboard.press('Enter'); await bis(() => __ww.game.phase === 'lobby' && !__ww.ehrung.aktiv && __ww.lobby.visible, 'zurück in der Lobby'); await p.waitForTimeout(800); if (sieg) await bild(`${ART}-lobby`);
  }
} catch (e) { offen++; console.log(e.stack); }
for (const f of new Set(fehler)) { offen++; console.log('KONSOLE', f); }
await b.close(); console.log(offen ? `${offen} Fehler` : 'OK · Siegerehrung im Browser'); process.exit(offen ? 1 : 0);
